require("dotenv").config();
const mongoose = require("mongoose");
const Category = require("../models/Category");
const Service = require("../models/Service");
const ChecklistTemplate = require("../models/ChecklistTemplate");
const CATALOG = require("./data/serviceCatalog");

const APPLY = process.argv.includes("--apply");
const CI = { locale: "en", strength: 2 }; // case-insensitive matching

const STARTER_TASKS = [
  { title: "Inspect the site and take before photos", essential: true },
  { title: "Complete the service work", essential: true },
  { title: "Clean up the work area", essential: true },
  { title: "Take after photos and confirm with the customer", essential: true },
];

const isEmpty = (v) =>
  v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

// "1 - 3 Days" -> 24, "1 - 2 Hours" -> 2
const parseHours = (text) => {
  const nums = String(text || "").match(/\d+(\.\d+)?/g);
  if (!nums) return null;
  const max = Math.max(...nums.map(Number));
  const hours = /day/i.test(text) ? max * 8 : max;
  return Number.isFinite(hours) && hours > 0 ? hours : null;
};

const TEXT_ARRAYS = ["features", "excluded", "prerequisites", "toolsRequired", "safetyPrecautions"];
const DETAIL_FIELDS = ["shortDescription", "description", "warranty", ...TEXT_ARRAYS, "faqs"];

const reshapeFaqs = (list) =>
  list
    .map((f) =>
      f && typeof f === "object"
        ? {
            question: String(f.question ?? f.q ?? f.title ?? "").trim(),
            answer: String(f.answer ?? f.a ?? f.content ?? "").trim(),
          }
        : null
    )
    .filter((f) => f && f.question && f.answer);

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(APPLY ? "APPLY MODE: changes are being written.\n" : "DRY RUN: nothing is written. Add --apply to write.\n");

  const raw = Service.collection;
  const docs = await raw.find({}).toArray();
  const defs = new Map(CATALOG.map((d) => [d.name.toLowerCase(), d]));
  const present = new Set();
  const cats = new Map();

  const getCategory = async (name) => {
    const key = name.toLowerCase();
    if (!cats.has(key)) {
      let cat = await Category.findOne({ name }).collation(CI);
      if (!cat && APPLY) cat = await Category.create({ name });
      cats.set(key, cat || { _id: null, name });
    }
    return cats.get(key);
  };

  let changed = 0;
  let unchanged = 0;

  for (const doc of docs) {
    const nameKey = String(doc.name || "").toLowerCase();
    present.add(nameKey);
    const def = defs.get(nameKey);
    const set = {};
    const notes = [];
    const put = (field, value, note) => {
      set[field] = value;
      notes.push(note);
    };

       if (typeof doc.category === "string" || isEmpty(doc.category)) {
      const legacy = typeof doc.category === "string" ? doc.category.trim() : "";
      // the 15 catalog services always get the category from the table above
      const catName = def?.category || legacy || "General";
      const cat = await getCategory(catName);
      put("category", cat._id, `category ${legacy ? `"${legacy}" -> ` : ""}"${catName}"`);
    }
    
    if (typeof doc.basePrice !== "number") {
      const v = typeof doc.price === "number" ? doc.price : def?.basePrice ?? 0;
      put("basePrice", v, `basePrice = ${v}${typeof doc.price === "number" ? " (from price)" : " (default)"}`);
    }
    if (typeof doc.durationHrs !== "number") {
      const v = parseHours(doc.duration) ?? def?.durationHrs ?? 1;
      put("durationHrs", v, `durationHrs = ${v}${doc.duration ? ` (from "${doc.duration}")` : " (default)"}`);
    }
    if (isEmpty(doc.durationLabel)) {
      const v = (typeof doc.duration === "string" && doc.duration.trim()) || def?.durationLabel || "";
      if (v) put("durationLabel", v, `durationLabel = "${v}"`);
    }
    if (isEmpty(doc.coverImage)) {
      const v = doc.image || def?.coverImage || "";
      if (v) put("coverImage", v, `coverImage = ${v}`);
    }
    if (!["Active", "Inactive"].includes(doc.status)) {
      const v = doc.isActive === false ? "Inactive" : "Active";
      put("status", v, `status = ${v}${doc.isActive !== undefined ? " (from isActive)" : " (default)"}`);
    }
    if (typeof doc.discountable !== "boolean" && def) put("discountable", def.discountable, "discountable (default)");
    if (typeof doc.maxDiscountPercent !== "number" && def) put("maxDiscountPercent", def.maxDiscountPercent, "maxDiscountPercent (default)");
    if (isEmpty(doc.requiredSkills) && def) put("requiredSkills", def.requiredSkills, "requiredSkills (default)");

    for (const field of DETAIL_FIELDS) {
      if (isEmpty(doc[field]) && def && !isEmpty(def[field])) put(field, def[field], `${field} filled`);
    }

    if (Array.isArray(doc.faqs) && doc.faqs.length) {
      const bad = doc.faqs.some((f) => !f || typeof f.question !== "string" || typeof f.answer !== "string");
      if (bad) {
        const fixed = reshapeFaqs(doc.faqs);
        put("faqs", fixed, `faqs reshaped to { question, answer } (${fixed.length} of ${doc.faqs.length} kept)`);
      }
    }
    for (const f of TEXT_ARRAYS) {
      if (Array.isArray(doc[f]) && doc[f].some((x) => typeof x !== "string")) {
        console.log(`  WARNING: ${doc.name} -> ${f} has items that are not plain text. Check it by hand.`);
      }
    }

    if (Object.keys(set).length) {
      console.log(`${doc.name}: ${notes.join("; ")}`);
      if (APPLY) await raw.updateOne({ _id: doc._id }, { $set: set });
      changed += 1;
    } else {
      console.log(`${doc.name}: already in the new structure`);
      unchanged += 1;
    }
  }

  let created = 0;
  for (const def of CATALOG) {
    if (present.has(def.name.toLowerCase())) continue;
    const cat = await getCategory(def.category);
    console.log(`${def.name}: ${APPLY ? "created" : "would be created"} in category "${cat.name}"`);
    if (APPLY) await Service.create({ ...def, category: cat._id, status: "Active" });
    created += 1;
  }

  if (APPLY) {
    for (const cat of await Category.find()) {
      const has = await ChecklistTemplate.findOne({ category: cat._id });
      if (!has) {
        await ChecklistTemplate.create({
          category: cat._id,
          tasks: STARTER_TASKS.map((t, i) => ({ ...t, order: i })),
        });
        console.log(`Created a starter SOP checklist for category "${cat.name}"`);
      }
    }
  } else {
    console.log("\nA starter SOP checklist will be added for every category that has none.");
  }

  console.log(`\nServices converted: ${changed}, already fine: ${unchanged}, new: ${created}`);
  process.exit(0);
})();