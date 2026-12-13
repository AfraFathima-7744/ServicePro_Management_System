require("dotenv").config();
const mongoose = require("mongoose");

const show = (value) => {
  if (value === null || value === undefined) return String(value);
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if (value._bsontype === "ObjectId" || value._bsontype === "ObjectID") return String(value);
    return JSON.stringify(value).slice(0, 120);
  }
  const text = String(value);
  return JSON.stringify(text.length > 90 ? `${text.slice(0, 90)}...` : text);
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
  const matches = names.filter((n) => /contact/i.test(n));

  if (!matches.length) {
    console.log("No collection with 'contact' in its name. These collections exist:");
    console.log(names.join(", "));
    process.exit(0);
  }

  for (const name of matches) {
    const count = await db.collection(name).countDocuments();
    console.log(`\nCollection "${name}": ${count} document(s)`);

    const docs = await db.collection(name).find({}).limit(3).toArray();
    docs.forEach((doc, i) => {
      console.log(`--- document ${i + 1} ---`);
      Object.entries(doc).forEach(([key, value]) => console.log(`${key}: ${show(value)}`));
    });
  }
  process.exit(0);
})();