import baseYaml from "../data/projects.yaml?raw";
import { normalizeSite, type SiteData, type WorkItem } from "./schema";
import { mergeLocale } from "./merge";
import { buildLocales, type Locale } from "./locales";
// @ts-ignore -- 纯 ESM 模块无类型声明
import { repoFromUrl, ghUserFrom, remoteImageUrl, safeHttpUrl, loadConfig, selectOpensourceRepos, DEFAULT_STAR_LINE } from "../../scripts/helpers.mjs";

export type { Locale };

export interface GhRepo {
  stars: number;
  language: string | null;
  updated: string;
  /** 默认分支上最后一条非 bot 提交；开源节「最近更新」排序优先用它，取不到才回落 updated */
  humanUpdated?: string;
  url: string;
  description: string | null;
  homepage?: string | null;
  fork?: boolean;
  archived?: boolean;
  created?: string;
}

export interface GhData {
  fetched: string;
  totalStars: number;
  repoCount: number; // 公开仓库总数（含 fork 与归档，数据条「项目数」自动值用）
  totalForks: number; // 公开仓库累计 Fork 数（含 fork 与归档，数据条「forks」自动值用）
  repos: Record<string, GhRepo>;
}

export interface Assets {
  avatar?: string;
  shots: Record<string, string>;
}

// loadConfig 固定用 CORE_SCHEMA 解析（见 scripts/helpers.mjs）：防未加引号的「日期: 2024-01-15」
// 被解析成 JS Date，正式页面渲染出带时区的乱码
export const baseRaw: unknown = loadConfig(baseYaml);

/** 主文件：站点的唯一结构来源 */
export const baseSite: SiteData = normalizeSite(baseRaw);

// 把翻译作为模块依赖：开发预览才能在改译文、增删语言文件时一并刷新页面与路由。
const overlays = import.meta.glob<string>("../data/projects.*.yaml", {
  eager: true, query: "?raw", import: "default",
});
const filenames = Object.keys(overlays).map((path) => path.slice("../data/".length));
const built = buildLocales(filenames, baseSite.lang);
for (const w of built.warnings) console.warn(`[onepage] ${w}`);

/** 要发布的语言，locales[0] 住在 / */
export const locales: Locale[] = built.locales;

const localeCache = new Map<string, SiteData>();

export function translationYaml(code: string): string | undefined {
  return overlays[`../data/projects.${code}.yaml`];
}

/** 按语言取站点数据；主语言直接返回主文件，其余合并翻译覆盖文件 */
export function siteFor(code: string): SiteData {
  if (code === baseSite.lang) return baseSite;
  const cached = localeCache.get(code);
  if (cached) return cached;
  const file = `projects.${code}.yaml`;
  const yaml = translationYaml(code);
  if (yaml === undefined) throw new Error(`找不到翻译文件 ${file}`);
  const { site, warnings } = mergeLocale(
    baseSite,
    loadConfig(yaml),
    code,
    file,
  );
  for (const w of warnings) console.warn(`[onepage] ${w}`);
  localeCache.set(code, site);
  return site;
}

// 缓存文件在首次 fetch 前可以不存在；生成后也要让正在运行的开发预览读到它们。
const githubFiles = import.meta.glob<GhData>("../data/github.json", { eager: true, import: "default" });
export const gh: GhData = githubFiles["../data/github.json"]
  ?? { fetched: "", totalStars: 0, repoCount: 0, totalForks: 0, repos: {} };

const assetFiles = import.meta.glob<Assets>("../data/assets.json", { eager: true, import: "default" });
export const assets: Assets = assetFiles["../data/assets.json"] ?? { shots: {} };

// 站主的 GitHub 用户名：取「链接」里第一条 github 链接的用户名（仓库链接或纯主页均可）
export const ghUser: string | undefined = (() => {
  for (const l of baseSite.links) {
    const user = ghUserFrom(l.url);
    if (user) return user;
  }
  return undefined;
})();

/**
 * 作品对应的 GitHub 仓库数据（star 等）：从 源码（优先）或 链接 里提取仓库形状的 URL，
 * 且用户名等于站主本人时才查——他人仓库不显示 star，避免把别人的星数挂到自己名下。
 */
export function repoOf(work: WorkItem): GhRepo | undefined {
  const r = repoFromUrl(work.source) ?? repoFromUrl(work.link);
  if (!r || !ghUser || r.owner.toLowerCase() !== ghUser.toLowerCase()) return undefined;
  const repo = Object.keys(gh.repos).find((name) => name.toLowerCase() === r.repo.toLowerCase());
  return repo ? gh.repos[repo] : undefined;
}

export function fmtStars(n?: number): string {
  if (!n) return "";
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

/**
 * 格式化自动统计项：未抓取过 github.json 返回 null（页面跳过该项，不显示假的 0+）；
 * 小于 10 直接显示原数字，达到 10 才向下取整到十位加「+」。
 */
export function formatAutoStat(
  kind: "stars" | "repos" | "forks",
  data: Pick<GhData, "fetched" | "totalStars" | "repoCount" | "totalForks">,
): string | null {
  if (!data.fetched) return null;
  const n = kind === "repos" ? data.repoCount : kind === "forks" ? data.totalForks : data.totalStars;
  if (n < 10) return String(n);
  return `${(Math.floor(n / 10) * 10).toLocaleString()}+`;
}

/** 缩略图：本地 image 直用；否则用跨语言稳定的身份键查构建时缓存 */
export function thumbOf(item: WorkItem): string | undefined {
  if (item.image && !remoteImageUrl(item.image)) return item.image;
  return assets.shots[item.key];
}

/**
 * 从抓来的仓库列表装配「开源项目」节：
 * 过滤（非 fork/归档、与重点/手列去重、star≥阈值 或 创建于 since 之后），
 * 排序：star > starLine 的高星作品排前、按 star 降序；其余排后、按最近更新（humanUpdated，
 * 缺省回落 pushed_at，见 helpers.selectOpensourceRepos）降序。映射成 WorkItem。
 * max（开源上限）只截断尾巴（star ≤ starLine），高星组永远全显——规则见 helpers.selectOpensourceRepos。
 * 纯函数（不读全局 gh/baseSite），便于单测。
 */
export function buildOpensourceItems(
  repos: Record<string, GhRepo>,
  site: Pick<SiteData, "featured" | "groups" | "opensource" | "opensourceSince" | "starLine" | "opensourceNames" | "opensourceExclude">,
  user?: string,
  max?: number,
): WorkItem[] {
  if (site.opensource === undefined) return [];
  const used = new Set<string>();
  const collect = (w: WorkItem) => {
    const rp = repoFromUrl(w.source) ?? repoFromUrl(w.link);
    if (rp && user && rp.owner.toLowerCase() === user.toLowerCase()) used.add(rp.repo.toLowerCase());
  };
  site.featured.forEach(collect);
  site.groups.forEach((g) => g.items.forEach(collect));
  // 显示名映射：仓库名→漂亮名，大小写不敏感。key 仍用原 repo 名（缩略图/去重按它），只改 name。
  const nameMap = new Map(
    Object.entries(site.opensourceNames ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
  );
  // 选取逻辑（过滤/去重/排序/上限）在 helpers.selectOpensourceRepos，与 fetch 抓图共用，单一权威
  return (
    selectOpensourceRepos(repos, {
      usedRepos: used,
      threshold: site.opensource,
      since: site.opensourceSince,
      starLine: site.starLine ?? DEFAULT_STAR_LINE,
      max,
      exclude: new Set((site.opensourceExclude ?? []).map((s) => s.toLowerCase())),
    }) as [string, GhRepo][]
  ).map(([name, r]) => {
    const home = safeHttpUrl(r.homepage);
    return {
      key: name,
      name: nameMap.get(name.toLowerCase()) ?? name,
      ...(r.description && { desc: r.description }),
      ...(home && { link: home }),
      source: r.url,
    };
  });
}

/** 开源节的全部候选条目（不截断），只用来数总数 / 给测试校验截断规则 */
export const opensourceAll: WorkItem[] = buildOpensourceItems(gh.repos, baseSite, ghUser);

/**
 * 站点「开源项目」节实际渲染的条目（构建时装配，语言无关）：
 * 高星组（star > 星标线）永远全显，尾巴按「开源上限」截断。
 */
export const opensourceItems: WorkItem[] = buildOpensourceItems(
  gh.repos,
  baseSite,
  ghUser,
  baseSite.opensourceMax,
);

/** 开源节候选总数；大于 opensourceItems.length 时页面出折叠清单与 GitHub 兜底链接 */
export const opensourceTotal: number = opensourceAll.length;

/** 被「开源上限」截断的其余开源仓库，供首页零 JS 原生 <details> 折叠清单展示 */
export const opensourceRest: WorkItem[] = opensourceAll.slice(opensourceItems.length);
