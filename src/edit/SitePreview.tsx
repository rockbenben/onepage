import type { ComponentChildren } from "preact";
import type { SiteData, StatItem } from "../lib/schema";
import { getUI } from "../i18n/ui";
import { ghUserFrom } from "../../scripts/helpers.mjs";
import { Icon } from "./Icon";

export interface PreviewMedia {
  github?: string;
  avatar?: string;
  shots: Record<string, string | undefined>;
  stats: Record<NonNullable<StatItem["auto"]>, string | null>;
}

// 输入和导入的地址都未经信任。预览只使用本站的构建缓存，不在打字时向外站发请求。
function localImage(path?: string) {
  if (!path) return;
  try {
    const url = new URL(path, location.origin);
    if (url.origin === location.origin && url.protocol === location.protocol) return url.href;
  } catch {
    return;
  }
}

export function SitePreview({ site, original, media, children }: {
  site: SiteData;
  original: SiteData;
  media: PreviewMedia;
  children?: ComponentChildren;
}) {
  const t = getUI(site.lang);
  const sameUser = media.github && site.links.map(({ url }) => ghUserFrom(url)).find(Boolean) === media.github;
  const avatar = site.avatar === original.avatar && (site.avatar || sameUser)
    ? localImage(site.avatar) ?? localImage(media.avatar)
    : undefined;
  const style = site.accent && /^#[0-9a-f]{6}$/i.test(site.accent.accent)
    ? { "--color-accent": site.accent.accent, "--color-accent-2": site.accent.accent2 }
    : undefined;

  return (
    <div class="page-proof" data-theme={site.themeName} data-appearance={site.appearance} style={style} lang={site.lang}>
      {site.mark && <div class="proof-mark eyebrow"><span class="seal" />{site.mark}</div>}
      <div class="proof-hero">
        <div>
          <div class="proof-name">
            {avatar && <img src={avatar} alt="" width="44" height="44" />}
            <div><strong>{site.name}</strong>{site.title && <div>{site.title}</div>}</div>
          </div>
          {site.intro && <p>{site.intro}</p>}
          {site.links.length > 0 && (
            <div class="proof-links">
              {site.links.map(({ label }) => <span>{label}</span>)}
            </div>
          )}
        </div>
        {site.stats.length > 0 && (
          <div class="proof-stats">
            {children}
            <dl>
              {site.stats.map(({ auto, label, value }) => (
                <div>
                  <dt>{label}</dt>
                  <dd class="mono">{auto ? (sameUser && media.stats[auto]) || "…" : value.toLocaleString()}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
      {site.featured.length > 0 && (
        <>
          <h3><Icon name="grid" size={16} />{t.featuredTitle}</h3>
          <div class="proof-grid">
            {site.featured.map((work) => {
              const saved = original.featured.find((item) => item.key === work.key);
              const shot = saved && saved.image === work.image && saved.source === work.source && saved.link === work.link
                ? localImage(media.shots[work.key]) : undefined;
              return (
                <div class="proof-project">
                  {shot && <img src={shot} alt="" />}
                  <strong>{work.name}</strong>
                  {work.desc && <p>{work.desc}</p>}
                </div>
              );
            })}
          </div>
        </>
      )}
      {site.groups.map((group) => (
        <section>
          <h3>{group.title ?? t.worksTitle}</h3>
          {group.items.map((item) => (
            <div class="proof-item">
              {item.date && <span class="mono">{item.date}</span>}
              <strong>{item.name}</strong>
              {item.desc && <p>{item.desc}</p>}
              {item.via && <small>{item.via}</small>}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
