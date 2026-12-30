// Quick look at the built app: node scripts/shot.mjs <out.png> [settings-json] [keys...]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");

const [out, settings, ...keys] = process.argv.slice(2);
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".svg": "image/svg+xml",
};
const server = createServer(async (req, res) => {
  const path = req.url.replace(/^\/blades\//, "").split("?")[0];
  try {
    const body = await readFile(join("dist", path || "index.html"));
    res.writeHead(200, { "Content-Type": types[extname(path)] ?? "text/html" }).end(body);
  } catch {
    res.writeHead(200, { "Content-Type": "text/html" }).end(await readFile("dist/index.html"));
  }
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
if (settings)
  await page.addInitScript((s) => localStorage.setItem("neilflix-blades:settings", s), settings);
await page.goto(`http://127.0.0.1:${port}/blades/`);
for (const key of keys) await page.keyboard.press(key);
await page.waitForTimeout(900);
await page.screenshot({ path: out });
await browser.close();
server.close();
