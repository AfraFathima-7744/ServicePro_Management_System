const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "modules");

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? walk(path.join(dir, e.name))
      : e.name.endsWith(".js")
        ? [path.join(dir, e.name)]
        : []
  );

let bad = 0;
for (const file of walk(root)) {
  try {
    require(file);
    console.log(`OK    ${path.relative(root, file)}`);
  } catch (err) {
    bad += 1;
    console.log(`FAIL  ${path.relative(root, file)}\n      ${err.message.split("\n")[0]}`);
  }
}

console.log(bad ? `\n${bad} file(s) need fixing.` : "\nEvery file loads.");
process.exit(bad ? 1 : 0);