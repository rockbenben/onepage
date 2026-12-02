import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { dev } from "astro";
import { expect, it, vi } from "vitest";

it("开发服务器随主文件和翻译文件的修改、增删更新首页及语言路由", async () => {
  // Windows 的 TEMP 可能是 8.3 短路径，监听事件与 Vite 模块 ID 必须使用同一个目录名。
  const root = mkdtempSync(join(realpathSync.native(tmpdir()), "onepage-preview-"));
  const data = join(root, "src/data");
  let server;
  try {
    // 复用真实页面和已安装的包，只在临时目录里编辑配置，不碰站主的内容。
    cpSync("src", join(root, "src"), { recursive: true, filter: (path) => resolve(path) !== resolve("src/data") });
    mkdirSync(data);
    mkdirSync(join(root, "scripts"));
    cpSync("scripts/helpers.mjs", join(root, "scripts/helpers.mjs"));
    symlinkSync(resolve("node_modules"), join(root, "node_modules"), "junction");
    const main = join(data, "projects.yaml");
    const en = join(data, "projects.en.yaml");
    const fr = join(data, "projects.fr.yaml");
    writeFileSync(main, "name: First profile");
    writeFileSync(en, "title: First translation");

    vi.stubEnv("ASTRO_DISABLE_UPDATE_CHECK", "true");
    server = await dev({
      root, configFile: false, logLevel: "silent", devToolbar: { enabled: false },
      cacheDir: join(root, ".astro-cache"),
      server: { host: "127.0.0.1", port: 0 },
      // Astro 在 NODE_ENV=test 时会关闭 HMR；这里要走和 npm run dev 相同的文件监听。
      vite: { cacheDir: join(root, ".vite"), server: { hmr: true } },
    });
    const get = (path) => fetch(`http://127.0.0.1:${server.address.port}${path}`);
    const html = async (path) => (await get(path)).text();
    const title = async (path) => /<title>(.*?)<\/title>/.exec(await html(path))?.[1];
    const linksToFrench = async () => (await html("/")).includes('href="/fr/"');
    expect(await title("/en/")).toBe("First profile · First translation");

    writeFileSync(main, "name: Updated profile");
    await expect.poll(() => title("/"), { timeout: 5000 }).toBe("Updated profile");
    writeFileSync(en, "title: Updated translation");
    await expect.poll(() => title("/en/"), { timeout: 5000 }).toBe("Updated profile · Updated translation");

    writeFileSync(fr, "title: French translation");
    await expect.poll(linksToFrench, { timeout: 5000 }).toBe(true);
    expect(await title("/fr/")).toBe("Updated profile · French translation");
    rmSync(fr);
    await expect.poll(linksToFrench, { timeout: 5000 }).toBe(false);
    expect((await get("/fr/")).status).toBe(404);
  } finally {
    await server?.stop();
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  }
}, 30000);
