/**
 * GitHub Pages serves 404.html for unknown paths. Copy index.html so SPA routes work.
 * Run after build: node scripts/gh-pages-404.cjs
 */
const fs = require("fs");
const path = require("path");

const dist = path.join(__dirname, "..", "dist");
const index = path.join(dist, "index.html");
const dest = path.join(dist, "404.html");

if (!fs.existsSync(index)) {
  console.error("dist/index.html not found — run npm run build first.");
  process.exit(1);
}
fs.copyFileSync(index, dest);
console.log("Wrote dist/404.html (SPA fallback for GitHub Pages).");
