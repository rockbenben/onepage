import { describe, expect, it, vi } from "vitest";
import render from "preact-render-to-string";
import { normalizeSite } from "../src/lib/schema";
import { SitePreview, type PreviewMedia } from "../src/edit/SitePreview";

const original = normalizeSite({
  name: "Sam",
  links: [{ GitHub: "https://github.com/sam" }],
  stats: [{ Stars: "auto" }],
  works: [{ name: "Notes", link: "https://example.com", star: true }],
});

const media: PreviewMedia = {
  github: "sam",
  avatar: "/avatar-auto.webp",
  shots: { notes: "/shots/notes.webp" },
  stats: { stars: "760+", repos: null, forks: null },
};

describe("排版台主页预览", () => {
  it("只在作者和作品匹配时使用本站缓存，更换作者或同名作品的地址不会沿用旧图", () => {
    vi.stubGlobal("location", new URL("https://example.org/edit/"));
    try {
      const current = render(<SitePreview site={original} original={original} media={media} />);
      expect(current).toContain("/avatar-auto.webp");
      expect(current).toContain("/shots/notes.webp");
      expect(current).toContain("760+");

      const site = normalizeSite({
        name: "Kai",
        links: [{ GitHub: "https://github.com/kai" }],
        stats: [{ Stars: "auto" }],
        works: [{ name: "Notes", link: "https://new.example.com", star: true }],
      });
      const next = render(<SitePreview site={site} original={original} media={media} />);
      expect(next).toContain("Kai");
      expect(next).not.toContain("<img");
      expect(next).not.toContain("760+");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("跟随发布语言、分组和配色，导入的 HTML 和远程图片不在编辑器执行或加载", () => {
    const site = normalizeSite({
      name: "Kai",
      lang: "en",
      theme: "pine",
      appearance: "dark",
      intro: "<script>alert(1)</script>",
      avatar: "https://example.org/avatar.png",
      footer: "<img src=/unknown>",
      works: [{ name: "Gallery", group: "Design" }, { name: "Notebook", star: true }],
    });
    const html = render(<SitePreview site={site} original={original} media={media} />);
    expect(html).toContain('data-theme="森绿"');
    expect(html).toContain('data-appearance="暗"');
    expect(html).toContain("Featured");
    expect(html).toContain("Design");
    expect(html.indexOf("Notebook")).toBeLessThan(html.indexOf("Gallery"));
    expect(html).not.toMatch(/<script|<img|https:\/\//);
  });
});
