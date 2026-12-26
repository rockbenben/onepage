import type { ComponentChildren } from "preact";
import { Icon } from "./Icon";
import { SitePreview, type PreviewMedia } from "./SitePreview";
import "./editor.css";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
// @ts-ignore -- 共享 ESM 模块无类型声明
import { loadConfig } from "../../scripts/helpers.mjs";
import { normalizeSite } from "../lib/schema";
import type { EditConfig } from "./types";
import { emptyWork } from "./types";
import { configToYaml } from "./serialize";
import { yamlToConfig, emptyConfig } from "./importer";
import { detectResidue, type ResidueKind } from "./residue";
import { hasLinkContent, hasStatContent, hasWorkContent, incompleteEntries } from "./issues";
import { readDraft, writeDraft, clearDraft, hasAnyContent } from "./draft";
import { Group, RowControls, Text, Area, Check, Select } from "./inputs";
import { EDITOR_STRINGS, resolveEditorLang, type EditorLang, type EditorUI } from "./ui";

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

// URL.canParse 在旧浏览器不存在，直接调用会白屏崩溃；try/catch 更兼容，
// 与 scripts/validate-config.mjs 同款语义。
function isHttpUrl(u: string): boolean {
  try {
    const p = new URL(u).protocol;
    return p === "http:" || p === "https:";
  } catch {
    return false;
  }
}

const LANG_KEY = "onepage-editor-lang";

// 残留 finding 的文案由 kind 映射到当前语言
const RESIDUE_TEXT: Record<ResidueKind, (t: EditorUI) => string> = {
  github: (t) => t.residueGithub,
  url: (t) => t.residueUrl,
  name: (t) => t.residueName,
  footer: (t) => t.residueFooter,
  enYaml: (t) => t.residueEnYaml,
};

// 列表增删移的纯函数：返回新数组，配 update 用
function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = arr.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

// 新条目追加在列表末尾；长列表里它可能落在视口外。添加后把它滚进来并聚焦第一格，
// 否则用户只看到计数 +1，却找不到新行。
function focusNewEntry(group: "links" | "works" | "stats") {
  setTimeout(() => {
    const section = document.querySelector(`[data-edit-group="${group}"]`);
    const entries = section?.querySelectorAll<HTMLElement>("[data-entry]");
    const entry = entries?.[entries.length - 1];
    const field = entry?.querySelector<HTMLElement>("input, textarea, select");
    if (!entry || !field) return;
    const rect = entry.getBoundingClientRect();
    // 吸顶栏高度随屏宽换行变化，不能写死；以它的实际底边为安全区上沿。
    const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    if (rect.top < headerBottom || rect.bottom > window.innerHeight) {
      entry.scrollIntoView({ block: "center" });
    }
    field.focus({ preventScroll: true });
  }, 0);
}

export default function EditApp(props: { initialYaml: string; enHasAuthorResidue?: boolean; siteLang?: string; media: PreviewMedia; children?: ComponentChildren }) {
  const [lang, setLang] = useState<EditorLang>(() => {
    // 有些锁死 storage 的浏览器连 getItem 自身都抛 SecurityError，整段包进 try/catch，
    // 取不到就回退站点语言，别让编辑器首屏白屏。
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "zh-CN" || saved === "en") return saved;
    } catch {
      /* storage 不可用，忽略 */
    }
    return resolveEditorLang(props.siteLang);
  });
  const t = EDITOR_STRINGS[lang];
  // <html lang> 构建时是静态的，改不了；由岛在客户端同步，保证读屏语言正确
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `${t.wordmark} · onepage`;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* 隐私模式等禁写 localStorage，忽略 */
    }
  }, [lang, t.wordmark]);

  // 默认起点：上次编辑的草稿（本机 localStorage）优先，其次空白最小模板。
  // 刷新/关页会丢表单，草稿是唯一的补救；与界面语言解耦，切中英不影响恢复。
  const [bootDraft] = useState<EditConfig | null>(() => readDraft());
  const [config, setConfig] = useState<EditConfig>(() => bootDraft ?? emptyConfig());
  const [draft, setDraft] = useState<string | null>(null);
  const [discardedDraft, setDiscardedDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const copyRequest = useRef(0);
  useEffect(() => () => {
    copyRequest.current++;
    clearTimeout(copyTimer.current);
  }, []);
  // 上一次复制的 1.5s 回执不能盖住下一次结果：编辑后、语言切换、被校验拦下、
  // 或再次复制时都要先清掉旧计时器，否则按钮可能在「这次没复制」时仍显示「已复制」。
  const resetCopied = () => {
    copyRequest.current++;
    if (copyTimer.current !== undefined) clearTimeout(copyTimer.current);
    copyTimer.current = undefined;
    setCopied(false);
  };
  // 是否点过「载入当前站配置」——只有这时才把 enYaml 残留 finding 纳入（#1a）；
  // 粘贴/上传是用户自己的内容，不代表载入了当前站配置，不触发这条门。
  const [loadedCurrent, setLoadedCurrent] = useState(false);
  const [view, setView] = useState<"form" | "preview" | "yaml">("form");
  const [importError, setImportError] = useState("");
  const switchView = (next: typeof view) => {
    setView(next);
    if (window.matchMedia("(width < 48rem)").matches) window.scrollTo({ top: 0, behavior: "instant" });
  };
  // 用户动过手没有（表单改过 或 导入过）。空模板的唯一错误必然是「名字必填」，
  // 而那一栏标题已经写着「名字（必填）」——一进页面就飘红条等于先训人一顿，
  // 说的还是他还没造成的错。touched 之前不报错；导入也置位，
  // 这样「粘进来的 YAML 少了名字」这种真问题照样立刻报出来。
  const [touched, setTouched] = useState(!!bootDraft);
  const [restored, setRestored] = useState(!!bootDraft);

  // 导出键跟界面语言走：中文界面出中文键、英文界面出英文键（parseSite 都认）
  const yamlOut = useMemo(() => configToYaml(config, lang), [config, lang]);
  const yamlLines = useMemo(() => (yamlOut ? yamlOut.trimEnd().split("\n").length : 0), [yamlOut]);
  // 校样被手改但还没导入时，顶部复制 / 下载不能拿表单里的旧 YAML 冒充可见内容。
  const yamlDirty = draft !== null && draft !== yamlOut;

  const update = (fn: (c: EditConfig) => void) => {
    setImportError("");
    const next = clone(config);
    fn(next);
    // 校样未导入时改表单会换掉校样；把它收进恢复条，不无声丢掉。
    if (yamlDirty && draft !== null) setDiscardedDraft(draft);
    setConfig(next);
    setDraft(null);
    setTouched(true);
    resetCopied();
    writeDraft(next);
  };

  const residue = useMemo(
    () => detectResidue(config, props.enHasAuthorResidue, loadedCurrent),
    [config, props.enHasAuthorResidue, loadedCurrent],
  );
  const original = useMemo(() => normalizeSite(loadConfig(props.initialYaml)), [props.initialYaml]);
  // 缺名字时也要预览其他字段。占位名仅用于展示，绝不写回 YAML 或草稿。
  const { preview, parseError } = useMemo(() => {
    try {
      const text = config.name.trim() ? yamlOut : configToYaml({ ...config, name: t.groupYou }, lang);
      return { preview: normalizeSite(loadConfig(text)) };
    } catch (error) {
      return { parseError: error instanceof Error ? error.message : String(error) };
    }
  }, [config, yamlOut, t, lang]);

  const validationError = useMemo(() => {
    if (!config.name.trim()) return t.needsName;
    if (config.url && !isHttpUrl(config.url)) return t.urlInvalid;
    const numberFields = [
      [config.opensource, t.fOpensource],
      [config.starLine, t.fStarLine],
      [config.opensourceMax, t.fOpensourceMax],
    ];
    const invalid = numberFields.find(([value], index) => {
      const trimmed = value.trim();
      if (!trimmed || (index === 0 && trimmed === "false")) return false;
      const number = Number(trimmed);
      return !Number.isFinite(number) || number < 0;
    });
    if (invalid) return t.numberInvalid.replace("{field}", invalid[1]);
    return null;
  }, [config, t]);

  // 列表条目半填：序列化会把它们静默剪掉（或把空标签写成空键），所以在导出前拦下。
  // 空条目本身不拦：用户加了一行还没填，不算错，导出时自然消失。
  const entryIssues = useMemo(
    () =>
      incompleteEntries(config).map((issue) => {
        const n = String(issue.index + 1);
        if (issue.kind === "link") {
          return issue.missing.includes("label")
            ? t.linkMissingLabel.replace("{n}", n)
            : t.linkMissingUrl.replace("{n}", n);
        }
        if (issue.kind === "work") return t.workMissingName.replace("{n}", n);
        return issue.missing.includes("label")
          ? t.statMissingLabel.replace("{n}", n)
          : t.statMissingValue.replace("{n}", n);
      }),
    [config, t],
  );
  const exportError = [parseError ?? validationError, ...entryIssues].filter(Boolean).join(lang === "en" ? "; " : "；");

  const revealExportError = () => {
    setTouched(true);
    resetCopied();
    setImportError("");
    if (!config.name.trim()) {
      switchView("form");
      requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[data-edit-group="profile"] input')?.focus());
      return;
    }
    switchView("form");
    requestAnimationFrame(() => document.querySelector(".editor-form .callout-error")?.scrollIntoView({ block: "center" }));
  };

  const revealUnimported = () => {
    switchView("yaml");
    setTimeout(() => {
      document.querySelector("[data-yaml-actions]")?.scrollIntoView({ block: "center" });
    }, 0);
  };

  const restoreDiscarded = () => {
    if (discardedDraft === null) return;
    setImportError("");
    setDraft(discardedDraft);
    setDiscardedDraft(null);
    revealUnimported();
  };

  const showImportError = (message: string) => {
    setImportError(message);
    switchView("yaml");
    requestAnimationFrame(() => document.querySelector(".callout-error")?.scrollIntoView({ block: "center" }));
  };

  const load = (text: string, current = false) => {
    const { config: c, error } = yamlToConfig(text);
    if (error) {
      showImportError(t.importFailed + error);
      return;
    }
    setImportError("");
    switchView("form");
    setConfig(c);
    setDraft(null);
    setDiscardedDraft(null);
    setTouched(true);
    setRestored(false);
    setLoadedCurrent(current);
    resetCopied();
    writeDraft(c);
  };
  const importDraft = () => {
    if (draft !== null) load(draft);
  };
  // 「载入当前站配置」专用：与粘贴/上传共用 load()，但额外标记 loadedCurrent——
  // 只有走这条路径才代表用户在看/改自己仓库里已有的配置，enYaml 残留提醒才该出现。
  const loadCurrentSite = () => {
    if ((hasAnyContent(config) || yamlDirty) && !window.confirm(t.replaceConfirm)) return;
    load(props.initialYaml, true);
  };
  const clearSavedDraft = () => {
    if (!window.confirm(t.clearConfirm)) return;
    setImportError("");
    clearDraft();
    setConfig(emptyConfig());
    setDraft(null);
    setDiscardedDraft(null);
    setTouched(false);
    setRestored(false);
    setLoadedCurrent(false);
    resetCopied();
    switchView("form");
  };

  const copy = async () => {
    if (yamlDirty) {
      resetCopied();
      revealUnimported();
      return;
    }
    if (exportError) {
      revealExportError();
      return;
    }
    resetCopied();
    const request = copyRequest.current;
    try {
      await navigator.clipboard.writeText(yamlOut);
      if (request !== copyRequest.current) return;
      setCopied(true);
      // 纯文案回执，非动画；global.css 的 reduced-motion 不受影响
      copyTimer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      if (request !== copyRequest.current) return;
      alert(t.copyFailed);
    }
  };
  const download = () => {
    if (yamlDirty) {
      resetCopied();
      revealUnimported();
      return;
    }
    if (exportError) {
      revealExportError();
      return;
    }
    const blob = new Blob([yamlOut], { type: "text/yaml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "projects.yaml";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const isExample = !hasAnyContent(config);
  const isYaml = view === "yaml";
  const fields = { config, update, t };
  const validation = !importError && touched && exportError && (
    <p class="callout-error" role="alert">{t.validationPrefix}{exportError}</p>
  );
  const viewButtons = (mobile: boolean) => (
    <div class={mobile ? "mobile-views" : "desk-views"}>
      {mobile && (
        <button aria-pressed={view === "form"} onClick={() => switchView("form")}>
          <Icon name="edit" />{t.form}
        </button>
      )}
      <button aria-pressed={mobile ? view === "preview" : !isYaml} onClick={() => switchView("preview")}>
        <Icon name="eye" />{t.preview}
      </button>
      <button aria-pressed={isYaml} onClick={() => switchView("yaml")}>
        <Icon name="code" />YAML{yamlDirty && <span class="pending-dot" aria-label={t.pending} />}
      </button>
    </div>
  );

  return (
    <div class="editor" data-view={view}>
      <header class="editor-bar">
        <div class="editor-width">
          <div class="tools">
            <a class="brand" href="/" aria-label={t.home} title={t.home}>
              <span class="seal" /><span>onepage</span>
            </a>
            <span class="tool-name">{t.wordmark}</span>
            <div class="editor-lang mono">
              {(["zh-CN", "en"] as const).map((code) => (
                <button lang={code} aria-pressed={code === lang} onClick={() => { setLang(code); resetCopied(); }}>
                  {code === "en" ? t.langEn : t.langZh}
                </button>
              ))}
            </div>
            <button class="btn copy-config" onClick={copy} title={copied ? t.copied : t.copyYaml} aria-label={copied ? t.copied : t.copyYaml}>
              <Icon name={copied ? "check" : "copy"} size={16} /><span>{copied ? t.copied : t.copyYaml}</span>
            </button>
            <span class="sr-only" role="status">{copied ? t.copied : ""}</span>
            <button class="btn btn-primary download-config" onClick={download} aria-label={t.download}>
              <Icon name="download" size={16} />{t.downloadShort}<span>projects.yaml</span>
            </button>
          </div>
          {viewButtons(true)}
        </div>
      </header>

      <main class="editor-width">
        <div class="start">
          <div><h1>{t.heading}</h1><p>{t.intro}</p></div>
          <div class="imports">
            <button class="btn" onClick={loadCurrentSite}><Icon name="file" size={16} />{t.loadCurrent}</button>
            <label class="btn">
              <Icon name="upload" size={16} />{t.uploadFile}
              <input
                type="file"
                accept=".yaml,.yml"
                class="sr-only"
                onChange={(e) => {
                  const input = e.currentTarget;
                  const file = input.files?.[0];
                  input.value = "";
                  if (!file) return;
                  if ((hasAnyContent(config) || yamlDirty) && !window.confirm(t.replaceConfirm)) return;
                  file.text().then((text) => load(text), () => showImportError(t.uploadFailed));
                }}
              />
            </label>
          </div>
        </div>

        <div class="workspace">
          <div class="editor-form">
            {discardedDraft !== null && (
              <div class="edit-notice">
                {t.draftDiscarded} <button class="link-quiet" onClick={restoreDiscarded}>{t.draftRestore}</button>
              </div>
            )}
            {restored && (
              <div class="edit-notice">
                {t.draftRestored} <button class="link-quiet" onClick={clearSavedDraft}>{t.draftClear}</button>
              </div>
            )}
            {residue.length > 0 && (
              <details class="edit-notice">
                <summary>{t.residueTitle} <span class="mono">{residue.length}</span></summary>
                <ul class="list-disc space-y-1 pl-5">
                  {residue.map((r) => <li>{RESIDUE_TEXT[r.kind](t)}</li>)}
                </ul>
              </details>
            )}
            {!isYaml && validation}
            <YouFields {...fields} />
            <LinksFields {...fields} />
            <WorksFields {...fields} />
            <MoreFields {...fields} />
            <p class="publish-note mobile-help"><strong>{t.nextStep}</strong> {t.exportHint}</p>
          </div>

          <aside class="proof">
            <div class="proof-head">
              {viewButtons(false)}
              <span class="mono">
                {isYaml ? t.lineCount.replace("{n}", String(yamlLines)) : isExample ? t.example : ""}
              </span>
            </div>
            {importError && <p class="callout-error" role="alert">{importError}</p>}
            {isYaml && validation}
            {isYaml ? (
              <>
                <textarea
                  aria-label={t.yamlAria}
                  class="yaml-pane mono"
                  value={draft ?? yamlOut}
                  onInput={(e) => {
                    setImportError("");
                    resetCopied();
                    setDraft(e.currentTarget.value);
                  }}
                />
                {yamlDirty ? (
                  <div data-yaml-actions>
                    <p>{t.draftUnimported}</p>
                    <div>
                      <button class="btn btn-primary" onClick={importDraft}>{t.importThis}</button>
                      <button class="btn" onClick={() => { setDraft(null); setImportError(""); }}>{t.discardDraft}</button>
                    </div>
                  </div>
                ) : <p>{t.pasteHint}</p>}
              </>
            ) : (
              <>
                {preview && (
                  <SitePreview site={isExample ? original : preview} original={original} media={props.media}>
                    {props.children}
                  </SitePreview>
                )}
                <p>{yamlDirty ? t.staleHint : isExample ? t.exampleHint : t.previewHint}</p>
              </>
            )}
            <div class="publish-note">
              <strong>{t.nextStep}</strong> {t.exportHint}
              {isHttpUrl(config.url) && (
                <a class="link-quiet" href={config.url} target="_blank" rel="noopener noreferrer">{t.openSite} ↗</a>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

// —— 分组子组件 ——

interface FieldProps {
  config: EditConfig;
  update: (fn: (c: EditConfig) => void) => void;
  t: EditorUI;
}

function YouFields({ config, update, t }: FieldProps) {
  return (
    <Group name="profile" title={t.groupYou}>
      <div class="flex flex-col gap-4">
        <div class="edit-pair">
          <Text label={t.fName} value={config.name} placeholder={t.pName} onInput={(v) => update((c) => (c.name = v))} />
          <Text label={t.fTitle} value={config.title} placeholder={t.pTitle} onInput={(v) => update((c) => (c.title = v))} />
        </div>
        <Area label={t.fIntro} value={config.intro} placeholder={t.pIntro} onInput={(v) => update((c) => (c.intro = v))} />
        <div>
          <Text label={t.fAvatar} value={config.avatar} placeholder={t.pAvatar} onInput={(v) => update((c) => (c.avatar = v))} />
          <p class="mt-1.5 text-xs text-(--color-ink-2)">{t.avatarHint}</p>
        </div>
      </div>
    </Group>
  );
}

function LinksFields({ config, update, t }: FieldProps) {
  const addLink = () => {
    update((c) => c.links.push({ label: "", url: "" }));
    focusNewEntry("links");
  };
  const removeLink = (i: number) => {
    const link = config.links[i];
    if (hasLinkContent(link)) {
      const name = link.label.trim() || link.url.trim();
      if (!window.confirm(t.removeLinkConfirm.replace("{name}", name))) return;
    }
    update((c) => c.links.splice(i, 1));
  };
  return (
    <Group name="links" title={t.groupLinks} list={{ count: config.links.length, addLabel: t.addLink, onAdd: addLink }}>
      {config.links.length === 0 ? (
        <p class="text-sm text-(--color-ink-2)">{t.emptyLinks}</p>
      ) : (
        <div class="flex flex-col gap-3">
          {config.links.map((link, i) => (
            <div class="edit-entry" data-entry>
              <Text label={t.fLinkLabel} value={link.label} placeholder={t.pLinkLabel} onInput={(v) => update((c) => (c.links[i].label = v))} />
              <Text label={t.fLinkUrl} value={link.url} placeholder={t.pLinkUrl} onInput={(v) => update((c) => (c.links[i].url = v))} />
              <RowControls
                index={i}
                count={config.links.length}
                upLabel={t.moveUp}
                downLabel={t.moveDown}
                removeLabel={t.remove}
                onUp={() => update((c) => (c.links = move(c.links, i, -1)))}
                onDown={() => update((c) => (c.links = move(c.links, i, 1)))}
                onRemove={() => removeLink(i)}
              />
            </div>
          ))}
        </div>
      )}
    </Group>
  );
}

function WorksFields({ config, update, t }: FieldProps) {
  const addWork = () => {
    update((c) => c.works.push(emptyWork()));
    focusNewEntry("works");
  };
  const removeWork = (i: number) => {
    const work = config.works[i];
    if (hasWorkContent(work)) {
      const name = work.name.trim() || `#${i + 1}`;
      if (!window.confirm(t.removeWorkConfirm.replace("{name}", name))) return;
    }
    update((c) => c.works.splice(i, 1));
  };
  return (
    <Group name="works" title={t.groupWorks} list={{ count: config.works.length, addLabel: t.addWork, onAdd: addWork }}>
      {config.works.length === 0 ? (
        <p class="text-sm text-(--color-ink-2)">{t.emptyWorks}</p>
      ) : (
        <div class="flex flex-col gap-6">
          {config.works.map((work, i) => (
            <div class="border-l border-(--color-line) pl-4" data-entry>
              <div class="mb-3 flex items-center justify-between gap-2">
                <span class="mono text-sm text-(--color-accent)">#{i + 1}</span>
                <RowControls
                  index={i}
                  count={config.works.length}
                  upLabel={t.moveUp}
                  downLabel={t.moveDown}
                  removeLabel={t.remove}
                  onUp={() => update((c) => (c.works = move(c.works, i, -1)))}
                  onDown={() => update((c) => (c.works = move(c.works, i, 1)))}
                  onRemove={() => removeWork(i)}
                />
              </div>
              <div class="flex flex-col gap-4">
                <Text label={t.fWorkName} value={work.name} placeholder={t.pWorkName} onInput={(v) => update((c) => (c.works[i].name = v))} />
                <Area label={t.fWorkDesc} value={work.desc} onInput={(v) => update((c) => (c.works[i].desc = v))} />
                <Text label={t.fWorkLink} value={work.link} onInput={(v) => update((c) => (c.works[i].link = v))} />
                <Check label={t.fWorkStar} checked={work.star} onToggle={(v) => update((c) => (c.works[i].star = v))} />
                <details class="rounded-md border border-(--color-line) bg-(--color-card) px-3 py-2">
                  <summary class="cursor-pointer text-sm font-medium text-(--color-ink-2)">{t.workMore}</summary>
                  <div class="mt-3 flex flex-col gap-4">
                    <Text label={t.fWorkSource} value={work.source} onInput={(v) => update((c) => (c.works[i].source = v))} />
                    <Text label={t.fWorkImage} value={work.image} onInput={(v) => update((c) => (c.works[i].image = v))} />
                    <Text label={t.fWorkDate} value={work.date} onInput={(v) => update((c) => (c.works[i].date = v))} />
                    <Text label={t.fWorkVia} value={work.via} onInput={(v) => update((c) => (c.works[i].via = v))} />
                    <Text label={t.fWorkGroup} value={work.group} onInput={(v) => update((c) => (c.works[i].group = v))} />
                  </div>
                </details>
              </div>
            </div>
          ))}
        </div>
      )}
    </Group>
  );
}

function MoreFields({ config, update, t }: FieldProps) {
  const addStat = () => {
    update((c) => c.stats.push({ label: "", value: "" }));
    focusNewEntry("stats");
  };
  const removeStat = (i: number) => {
    const stat = config.stats[i];
    if (hasStatContent(stat)) {
      const name = stat.label.trim() || String(stat.value);
      if (!window.confirm(t.removeStatConfirm.replace("{name}", name))) return;
    }
    update((c) => c.stats.splice(i, 1));
  };
  return (
    <Group name="more" title={t.groupMore}>
      <p class="mt-2 text-sm text-(--color-ink-2)">{t.moreHint}</p>
      <div class="mt-5 flex flex-col gap-6">
        <section class="flex flex-col gap-4">
          <h3 class="font-semibold">{t.styleGroup}</h3>
          <div class="edit-pair">
            <Select
              label={t.fTheme}
              value={config.theme === "朱砂" ? "" : config.theme}
              options={[
                { value: "", label: t.optThemeDefault },
                { value: "靛蓝", label: "靛蓝 / Indigo" },
                { value: "森绿", label: "森绿 / Pine" },
                { value: "暖褐", label: "暖褐 / Sepia" },
                { value: "墨黑", label: "墨黑 / Mono" },
              ]}
              onInput={(v) => update((c) => (c.theme = v))}
            />
            <Select
              label={t.fAppearance}
              value={config.appearance}
              options={[
                { value: "", label: t.optApDefault },
                { value: "自动", label: t.optApAuto },
                { value: "亮", label: t.optApLight },
                { value: "暗", label: t.optApDark },
              ]}
              onInput={(v) => update((c) => (c.appearance = v))}
            />
          </div>
          <Text label={t.fColor} value={config.color} onInput={(v) => update((c) => (c.color = v))} />
        </section>

        <section class="flex flex-col gap-4">
          <h3 class="font-semibold">{t.siteGroup}</h3>
          <Text label={t.fUrl} value={config.url} placeholder={t.fUrlPlaceholder} onInput={(v) => update((c) => (c.url = v))} />
          <Text label={t.fMark} value={config.mark} placeholder="365 · Open Source" onInput={(v) => update((c) => (c.mark = v))} />
          <Text label={t.fLang} value={config.lang} placeholder={t.fLangPlaceholder} onInput={(v) => update((c) => (c.lang = v))} />
          <Area label={t.fFooter} value={config.footer} onInput={(v) => update((c) => (c.footer = v))} />
        </section>

        <Group name="stats" title={t.statsGroup} list={{ count: config.stats.length, addLabel: t.addStat, onAdd: addStat }}>
          <div class="flex flex-col gap-3">
            <p class="text-sm text-(--color-ink-2)">{t.statHint}</p>
            {config.stats.map((stat, i) => (
              <div class="edit-entry" data-entry>
                <Text label={t.fStatLabel} value={stat.label} onInput={(v) => update((c) => (c.stats[i].label = v))} />
                <Text label={t.fStatValue} value={stat.value} onInput={(v) => update((c) => (c.stats[i].value = v))} />
                <RowControls
                  index={i}
                  count={config.stats.length}
                  upLabel={t.moveUp}
                  downLabel={t.moveDown}
                  removeLabel={t.remove}
                  onUp={() => update((c) => (c.stats = move(c.stats, i, -1)))}
                  onDown={() => update((c) => (c.stats = move(c.stats, i, 1)))}
                  onRemove={() => removeStat(i)}
                />
              </div>
            ))}
          </div>
        </Group>

        <section class="flex flex-col gap-4">
          <h3 class="font-semibold">{t.repoGroup}</h3>
          <p class="text-sm text-(--color-ink-2)">{t.repoHint}</p>
          <Text label={t.fOpensource} value={config.opensource} placeholder="10" onInput={(v) => update((c) => (c.opensource = v))} />
          <Text label={t.fOpensourceSince} value={config.opensourceSince} placeholder="2026-03" onInput={(v) => update((c) => (c.opensourceSince = v))} />
          <Text label={t.fStarLine} value={config.starLine} placeholder="30" onInput={(v) => update((c) => (c.starLine = v))} />
          <Text label={t.fOpensourceMax} value={config.opensourceMax} placeholder="15" onInput={(v) => update((c) => (c.opensourceMax = v))} />
        </section>
      </div>
    </Group>
  );
}
