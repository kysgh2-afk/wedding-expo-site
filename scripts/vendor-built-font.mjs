// One-time, mechanical vendoring of an already successfully compiled font.
// Preserves the original unicode ranges, weights, fallback metrics and bytes.
import fs from "node:fs/promises";
import path from "node:path";
const cssDir = ".next/static/css";
const files = await fs.readdir(cssDir);
const candidates = await Promise.all(files.filter(x => x.endsWith(".css")).map(async file => fs.readFile(path.join(cssDir, file), "utf8")));
const css = candidates.find(text => text.includes("@font-face{font-family:Noto Sans KR;"));
if (!css) throw new Error("No successfully compiled Noto Sans KR stylesheet found");
const faces = css.match(/@font-face\{[^}]+\}/g);
if (!faces?.length || faces.some(face => !face.includes("font-family:Noto Sans KR"))) throw new Error("Unexpected font stylesheet");
await fs.mkdir("public/fonts", { recursive: true });
const urls = [...new Set([...faces.join("").matchAll(/url\(\/?_next\/static\/media\/([^)]+)\)/g)].map(match => match[1]))];
for (const file of urls) {
  if (!/^[a-zA-Z0-9.-]+\.woff2$/.test(file)) throw new Error("Unexpected font pathname");
  const bytes = await fs.readFile(path.join(".next/static/media", file));
  if (bytes.subarray(0, 4).toString() !== "wOF2") throw new Error("Invalid WOFF2");
  await fs.copyFile(path.join(".next/static/media", file), path.join("public/fonts", file));
}
const localCss = faces.join("\n").replaceAll("/_next/static/media/", "/fonts/");
await fs.writeFile("src/app/noto-sans-kr.css",
  "/* Noto Sans KR, SIL OFL 1.1. See /fonts/OFL.txt. Self-hosted unicode subsets. */\n" +
  localCss + '\n:root{--font-noto-sans-kr:"Noto Sans KR","Noto Sans KR Fallback"}\n');
const license = await fetch("https://raw.githubusercontent.com/google/fonts/main/ofl/notosanskr/OFL.txt");
if (!license.ok) throw new Error("Could not obtain font redistribution license");
await fs.writeFile("public/fonts/OFL.txt", await license.text());
console.log("Vendored unchanged font subsets:", urls.length);
