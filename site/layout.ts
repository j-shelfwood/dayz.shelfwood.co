/**
 * Page shell for every built page except the Moon map (which has its own full-screen shell in moon/tools/site/).
 * One top bar with the site sections, an optional section sidebar, and the article. Styling is talos-ui plus
 * site/style.css, inlined so a page is one request besides the vendored talos files.
 */
export const ORIGIN = "https://dayz.shelfwood.co";
export const TALOS = "/vendor/talos-ui/0.17.0";

const LEAFLET_HEAD = `<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">\n`;
const LEAFLET_BODY = `<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>\n<script src="/assets/embed-map.js"></script>\n`;

export type NavLink = { href: string; label: string; group?: string; external?: boolean };

export type Page = {
  path: string;
  title: string;
  description: string;
  body: string;
  section?: string;
  nav?: NavLink[];
  maps?: boolean;
};

const SECTIONS: NavLink[] = [
  { href: "/deerisle/", label: "Deer Isle" },
  { href: "/moon/", label: "The Moon" },
  { href: "https://github.com/j-shelfwood/nasdara-bunker-morse", label: "Nasdara", external: true },
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Groups sidebar links under their group label, keeping first-seen order. */
function sidebar(nav: NavLink[], current: string): string {
  const groups = new Map<string, NavLink[]>();
  for (const l of nav) groups.set(l.group ?? "", [...(groups.get(l.group ?? "") ?? []), l]);
  return [...groups].map(([g, links]) =>
    `<div class="talos-nav-group">${g ? `<div class="talos-nav-group__label">${esc(g)}</div>` : ""}${links.map((l) =>
      `<a class="talos-nav-item${l.href === current ? " talos-nav-item--active" : ""}" href="${l.href}"${l.href === current ? ' aria-current="page"' : ""}><span class="talos-nav-item__label">${esc(l.label)}</span></a>`).join("")}</div>`,
  ).join("");
}

export function render(p: Page, css: string): string {
  const title = p.path === "/" ? p.title : `${p.title} · DayZ guides`;
  const sections = SECTIONS.map((s) => s.external
    ? `<a href="${s.href}" rel="noopener">${s.label}<span class="ext" aria-label="(GitHub)">↗</span></a>`
    : `<a href="${s.href}"${p.section === s.href ? ' aria-current="true"' : ""}>${s.label}</a>`).join("");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="darkreader-lock">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${ORIGIN}${p.path}">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DayZ guides by Shelfwood">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${ORIGIN}${p.path}">
<link rel="preload" href="${TALOS}/fonts/oxanium-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${TALOS}/talos-ui.css">
<style>${css}</style>
${p.maps ? LEAFLET_HEAD : ""}</head><body>
<header id="bar">
  <h1 class="talos-hud"><a href="/">DayZ <span>guides</span></a></h1>
  <nav class="sections" aria-label="Sections">${sections}</nav>
</header>
<div class="shell${p.nav ? "" : " shell--wide"}">
${p.nav ? `<aside class="side" aria-label="Pages"><details class="side__menu" open><summary>${esc(p.nav.find((l) => l.href === p.path)?.label ?? "Pages")}</summary>${sidebar(p.nav, p.path)}</details></aside>
<script>if(matchMedia("(max-width:820px)").matches)document.querySelector(".side__menu").open=false</script>` : ""}
<main class="doc">${p.body}</main>
</div>
${p.maps ? LEAFLET_BODY : ""}</body></html>
`;
}
