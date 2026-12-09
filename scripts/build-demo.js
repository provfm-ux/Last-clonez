// Builds the 20-wave demo as ONE self-contained file: dist/Last_CloneZ_Demo_20_Waves.html.
// Starts from dist/single.html (scripts/build.js: code, styles, sounds) and embeds everything the farm still loads at run time:
// the sprite index and the small ("mini") sheets of the farm's characters, the effects and ground atlases and the item icons.
// The story bosses' sheets are left out. A small shim answers those asset URLs from the embedded copies, so the file needs no
// network and no assets folder; anything not embedded is refused locally instead of downloaded.
"use strict";
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const root = path.resolve(__dirname, ".."), game = path.join(root, "game"), dist = path.join(root, "dist");
execFileSync(process.execPath, [path.join(__dirname, "build.js")], {stdio: "inherit"});
let html = fs.readFileSync(path.join(dist, "single.html"), "utf8");
const mime = {png: "image/png", json: "application/json"};
const dataUri = (file, buffer = fs.readFileSync(path.join(game, file))) => "data:" + mime[path.extname(file).slice(1)] + ";base64," + buffer.toString("base64");
const assets = {};
// Characters: everything but the story bosses (spoilers, and never on the farm), small tier only.
const bosses = new Set(["woman", "david", "friend", "pip"]);
const index = JSON.parse(fs.readFileSync(path.join(game, "assets/characters/index.json"), "utf8"));
index.characters = index.characters.filter(c => !bosses.has(c.id));
assets["assets/characters/index.json"] = dataUri("assets/characters/index.json", Buffer.from(JSON.stringify(index)));
const pngs = new Set();
(function walk(v) {
  if (typeof v === "string") { if (v.endsWith(".png")) pngs.add(v); }
  else if (v && typeof v === "object") for (const x of Object.values(v)) walk(x);
})({characters: index.characters, poses: index.poses});
for (const file of pngs) {
  if (/_(game|hd)(_|\.)/.test(file)) continue;                    // the demo runs the mini tier (view.js default)
  const rel = "assets/characters/" + file;
  if (fs.existsSync(path.join(game, rel))) assets[rel] = dataUri(rel);
}
for (const rel of ["assets/fx/fx.png", "assets/ground/ground.png", "assets/icons/items.json"]) assets[rel] = dataUri(rel);
// Item icons are a CSS background: swap the URL in the inlined stylesheet.
html = html.replace(/url\("assets\/icons\/items\.png[^"]*"\)/g, () => 'url("' + dataUri("assets/icons/items.png") + '")');
html = html.replace(/<link rel="manifest"[^>]*>\s*/, "");          // no install prompt, no manifest request
html = html.replace(/<title>[^<]*<\/title>/, "<title>Last CloneZ • 20-Wave Demo</title>");
const shim = "<script>\nwindow.CLONEZ_DEMO = true;\n(() => {\n" +
  "  const embedded = " + JSON.stringify(assets) + ";\n" +
  "  const key = url => String(url).split(/[?#]/)[0].replace(/^\\.\\//, \"\");\n" +
  "  const local = url => embedded[key(url)] ?? (key(url).startsWith(\"assets/\") ? \"data:,\" : null);\n" +
  "  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, \"src\");\n" +
  "  Object.defineProperty(HTMLImageElement.prototype, \"src\", {configurable: true, enumerable: true,\n" +
  "    get() { return src.get.call(this); }, set(url) { src.set.call(this, local(url) ?? url); }});\n" +
  "  const fetchNet = window.fetch?.bind(window);\n" +
  "  window.fetch = (url, options) => {\n" +
  "    const found = local(typeof url === \"string\" ? url : url?.url);\n" +
  "    if (found === \"data:,\") return Promise.reject(new Error(\"Not in the demo file\"));\n" +
  "    return found ? fetchNet(found) : fetchNet(url, options);\n" +
  "  };\n})();\n</script>\n";
if ((shim.match(/<\/script/g) ?? []).length !== 1) throw new Error("asset data contains </script");
html = html.replace(/<script>/, () => shim + "<script>");
const out = path.join(dist, "Last_CloneZ_Demo_20_Waves.html");
fs.writeFileSync(out, html);
console.log("demo ready: " + path.relative(root, out) + " " + (html.length / 1048576).toFixed(2) + " MB, " + Object.keys(assets).length + " embedded assets");
