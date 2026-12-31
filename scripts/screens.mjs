// Screenshots of every blade against a stand-in for Silo, for a by-eye check:
//   npm run build && node scripts/screens.mjs <out-dir> [settings-json]
import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const [outDir = "screens", settings] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

const hues = [12, 340, 210, 160, 45, 280, 190, 0, 100, 250, 30, 320];
const names = [
  "Ember Line",
  "Night Shift",
  "Deep Blue",
  "Green Valley",
  "Gold Rush",
  "Violet Hour",
  "Tidal",
  "Red Signal",
  "Field Notes",
  "Northern Sky",
  "Copper Town",
  "Neon Rain",
];
const poster = (i) => `/img/p${i}.svg`;
const tmdbPoster = (i) => `/img/p${i}.svg`;
const item = (i) => ({
  content_id: `c${i}`,
  title: names[i % 12],
  poster_url: poster(i % 12),
  backdrop_url: `/img/b${i % 12}.svg`,
  year: 2010 + (i % 15),
  runtime: 88 + ((i * 7) % 60),
  content_rating: ["PG", "PG-13", "R"][i % 3],
  rating_imdb: 6 + (i % 30) / 10,
  genres: [["Drama"], ["Sci-Fi", "Thriller"], ["Comedy", "Romance"]][i % 3],
  overview:
    "A stand-in synopsis. Two strangers cross paths on a long night and find that the city has other plans for them both.",
});
const items = (n, from = 0) => Array.from({ length: n }, (_, i) => item(from + i));

const api = {
  "/api/v2/auth/refresh": { access_token: "a", refresh_token: "r" },
  "/api/v2/home/sections": {
    sections: [
      { id: "1", title: "Continue Watching", items: items(9) },
      { id: "2", title: "Recently Added Movies", items: items(9, 3) },
      { id: "3", title: "New Episodes", items: items(9, 6) },
    ],
  },
  "/api/v2/recommendations/recently-added": { items: items(8, 2) },
  "/api/v2/user/libraries": {
    items: [
      { id: "m", name: "Movies", type: "movie" },
      { id: "s", name: "Series", type: "series" },
      { id: "k", name: "Kids", type: "movie" },
      { id: "a", name: "Audiobooks", type: "audiobook" },
      { id: "mu", name: "Music", type: "music" },
      { id: "y", name: "YouTube", type: "series" },
    ],
  },
  "/api/v2/catalog": { items: items(24), page: { has_more: false } },
  "/api/v2/library/m/sections": {
    sections: [
      { id: "t", title: "Trending", items: items(10, 1) },
      { id: "n", title: "New Releases", items: items(10, 5) },
      {
        id: "c",
        title: "Collections",
        items: [],
        collections: [0, 1, 2, 3, 4, 5].map((i) => ({
          id: `k${i}`,
          title: `${names[i]} Collection`,
          item_count: 3 + i,
          poster_url: poster(i),
        })),
      },
      { id: "r", title: "Recently Added", items: items(10, 8) },
    ],
  },
  "/api/v2/requests/discover": {
    items: [
      {
        key: "trending_movies",
        title: "Trending Movies",
        results: names.slice(0, 8).map((title, i) => ({
          tmdb_id: i,
          title,
          poster_path: `/p${i}.jpg`,
          media_type: "movie",
          year: 2020 + (i % 5),
          availability: i === 2 ? "available" : "missing",
          library_content_id: "c2",
          overview:
            "A stand-in overview for a title that isn't in the library yet, a couple of sentences long so the sheet has something to show.",
          request: i === 4 ? { state: "processing" } : { requestable: true },
        })),
      },
      {
        key: "popular_series",
        title: "Popular Series",
        results: names.slice(4).map((title, i) => ({
          tmdb_id: 100 + i,
          title,
          poster_path: `/p${i + 4}.jpg`,
          media_type: "tv",
          availability: "missing",
          request: { requestable: true },
        })),
      },
    ],
  },
  "/api/v2/requests/mine": {
    items: [
      { id: "r1", title: "Copper Town", state: "processing" },
      { id: "r2", title: "Tidal", state: "pending" },
      { id: "r3", title: "Neon Rain", state: "available" },
    ],
  },
  "/api/v2/profiles": {
    items: [
      { id: "1", name: "Neil" },
      { id: "2", name: "Sam", has_pin: true },
      { id: "3", name: "Kids" },
    ],
  },
  "/api/v2/account/me": { id: "u", role: "admin" },
  "/api/v2/catalog/filters": { genres: ["Action", "Comedy", "Drama", "Horror", "Sci-Fi"] },
  "/api/v2/library/m/collections": {
    collections: [0, 1, 2, 3, 4, 5, 6].map((i) => ({
      id: `k${i}`,
      title: `${names[i]} Collection`,
      item_count: 3 + i,
      poster_url: poster(i),
    })),
    groups: [],
  },
  "/api/v2/profiles/household/sessions": {
    items: [{ profile_id: "3", media_title: "Green Valley", is_paused: false }],
  },
};

const svg = (kind, i) => {
  const h = hues[i];
  return kind === "p"
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},70%,55%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},60%,18%)"/></linearGradient></defs><rect width="200" height="300" fill="url(#g)"/><circle cx="140" cy="90" r="55" fill="hsla(${(h + 180) % 360},80%,70%,.35)"/><text x="16" y="270" font-family="Arial Black,Arial" font-weight="900" font-size="24" fill="#fff">${names[i].toUpperCase()}</text></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><radialGradient id="g" cx=".7" cy=".3" r=".9"><stop offset="0" stop-color="hsl(${h},70%,45%)"/><stop offset="1" stop-color="hsl(${(h + 30) % 360},50%,8%)"/></radialGradient></defs><rect width="1600" height="900" fill="url(#g)"/></svg>`;
};

const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html" };
const server = createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  const img = path.match(/^\/img\/([pb])(\d+)\.svg$/);
  if (img) return res.writeHead(200, { "Content-Type": "image/svg+xml" }).end(svg(img[1], +img[2]));
  if (path.startsWith("/api/")) {
    return res
      .writeHead(200, { "Content-Type": "application/json" })
      .end(JSON.stringify(api[path] ?? {}));
  }
  const file = path.replace(/^\/blades\/?/, "");
  try {
    res
      .writeHead(200, { "Content-Type": types[extname(file)] ?? "text/html" })
      .end(await readFile(join("dist", file || "index.html")));
  } catch {
    res.writeHead(200, { "Content-Type": "text/html" }).end(await readFile("dist/index.html"));
  }
}).listen(0);

const phone = process.env.PHONE === "1";
const browser = await chromium.launch();
const page = await browser.newPage(
  phone
    ? {
        viewport: { width: 412, height: 915 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
      }
    : { viewport: { width: 1280, height: 720 } },
);
await page.route("https://image.tmdb.org/**", (route) =>
  route.fulfill({
    contentType: "image/svg+xml",
    body: svg(
      "p",
      Number(
        route
          .request()
          .url()
          .match(/p(\d+)\.jpg/)?.[1] ?? 0,
      ) % 12,
    ),
  }),
);
await page.addInitScript((s) => {
  localStorage.setItem("refresh_token", "r");
  localStorage.setItem("profile_id", "1");
  if (s) localStorage.setItem("neilflix-blades:settings", s);
}, settings ?? null);
const base = `http://127.0.0.1:${server.address().port}`;
if (process.env.XMB === "1")
  await page.context().addCookies([{ name: "neilflix_ui", value: "xmb", url: base }]);
if (process.env.CHANNELS === "1")
  await page.context().addCookies([{ name: "neilflix_ui", value: "channels", url: base }]);
await page.goto(`${base}/blades/`);
const snap = async (name) => {
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(outDir, `${name}.png`) });
};
if (process.env.CHANNELS === "1") {
  const open = (name) => page.getByRole("button", { name: `Open ${name}` }).click();
  await page.waitForTimeout(1500);
  await snap("ch-home");
  await open("Movies");
  await snap("ch-library");
  await page.getByTestId("wall-scroll").evaluate((el) => (el.scrollLeft = 400));
  await snap("ch-library-scrolled");
  await page.getByRole("button", { name: /^Rows:/ }).click();
  await snap("ch-rows-menu");
  await page.getByRole("menuitemradio", { name: "Collections" }).click();
  await snap("ch-collections");
  await page.locator(".ch-cover").first().click();
  await snap("ch-collection");
  await page.locator(".ch-cover").first().click();
  await snap("ch-card");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Home" }).click();
  await open("Discover");
  await snap("ch-discover");
  await page.getByRole("button", { name: "Home" }).click();
  await open("Settings");
  await snap("ch-settings");
  await browser.close();
  server.close();
  process.exit(0);
}
if (process.env.XMB === "1") {
  const cat = (name) => page.getByRole("tab", { name, exact: true }).dispatchEvent("click");
  await snap("xmb-new");
  // Rows run the full width: a scrolled row slides out under the categories to the edge.
  await page
    .locator(".xmb-row-scroll")
    .first()
    .evaluate((el) => (el.scrollLeft = 300));
  await snap("xmb-new-scrolled");
  await cat("Movies");
  await snap("xmb-library");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await snap("xmb-library-preview");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await snap("xmb-library-open");
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await snap("xmb-collection");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await cat("Discover");
  await snap("xmb-discover");
  await page
    .getByRole("button", { name: /Ember Line/ })
    .first()
    .click();
  await snap("xmb-discover-sheet");
  await page.getByRole("button", { name: "Close" }).click();
  await cat("Search");
  await page.getByRole("searchbox", { name: "Search your libraries" }).fill("ne");
  await snap("xmb-search");
  await cat("Profiles");
  await snap("xmb-profiles");
  await cat("Settings");
  await page.getByRole("button", { name: "Look: XMB" }).click();
  await snap("xmb-settings-menu");
  await browser.close();
  server.close();
  process.exit(0);
}
const tap = (name) => page.getByRole("tab", { name }).locator(".blade-label").click();
await snap("libraries");
await page.getByRole("radio", { name: "Collections" }).click();
await snap("libraries-collections");
await page.getByRole("radio", { name: "Titles" }).click();
await tap("what's new");
await snap("whats-new");
await tap("discover");
await snap("discover");
await page.getByRole("button", { name: "Ember Line" }).click();
await snap("discover-sheet");
await page.getByRole("button", { name: "Close" }).click();
await page.getByRole("button", { name: "Search your libraries" }).click();
await page.getByRole("searchbox").fill("ne");
await snap("search");
await tap("settings");
await page.getByRole("button", { name: /^Profile/ }).click();
await page.getByRole("button", { name: /Sam/ }).click();
await snap("settings-profile");
await page.getByRole("button", { name: /^Admin/ }).click();
await snap("settings-admin");
await page.getByRole("button", { name: /Glass/ }).click();
await snap("settings");
await browser.close();
server.close();
