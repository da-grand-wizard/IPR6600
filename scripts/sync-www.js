const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const www = path.join(root, "www");
const files = ["index.html", "styles.css", "script.js", "config.js"];
const dirs = ["images"];

if (!fs.existsSync(www)) {
  fs.mkdirSync(www, { recursive: true });
}

for (const file of files) {
  fs.copyFileSync(path.join(root, file), path.join(www, file));
}

for (const dir of dirs) {
  fs.cpSync(path.join(root, dir), path.join(www, dir), { recursive: true });
}

console.log("Synced web assets to www/");
