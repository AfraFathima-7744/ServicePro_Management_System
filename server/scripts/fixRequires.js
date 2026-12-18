const fs = require("fs");
const path = require("path");

const name = process.argv[2];
if (!["customer", "employee"].includes(name)) {
  console.log("Usage: node scripts/fixRequires.js customer   (or employee)");
  process.exit(1);
}

const root = path.join(__dirname, "..", "modules", name);

// shared files that live in server/models, server/middleware and server/utils
const RULES = [
  [/require\((["'])\.\.\/models\//g, "require($1../../../models/"],
  [/require\((["'])\.\.\/middleware\/authMiddleware/g, "require($1../../../middleware/authMiddleware"],
  [/require\((["'])\.\.\/utils\/getNextId/g, "require($1../../../utils/getNextId"],
  [/require\((["'])\.\.\/utils\/asyncHandler/g, "require($1../../../utils/asyncHandler"],
];

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith(".js") ? [path.join(dir, e.name)] : []
  );

let changed = 0;
for (const file of walk(root)) {
  const before = fs.readFileSync(file, "utf8");
  let after = before;
  for (const [pattern, replacement] of RULES) after = after.replace(pattern, replacement);

  if (after !== before) {
    fs.writeFileSync(file, after);
    changed += 1;
    console.log(`fixed  ${path.relative(root, file)}`);
  }
}
console.log(`\n${changed} file(s) changed.`);