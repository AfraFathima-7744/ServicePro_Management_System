require("dotenv").config();
const mongoose = require("mongoose");
const Category = require("../models/Category");

const APPLY = process.argv.includes("--apply");
const CI = { locale: "en", strength: 2 };

const skillKey = (s) =>
  String(s ?? "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

// The final skill list. Each one is a category.
const CATEGORIES = [
  "Cleaning",
  "Air Conditioning",
  "Appliances",
  "Plumbing",
  "Electrical & Security",
  "Pest Control & Gardening",
  "Handyman",
  "Automotive",
];

// Service name -> category
const SERVICE_CATEGORY = {
  "home cleaning": "Cleaning",
  "deep cleaning": "Cleaning",
  "sofa cleaning": "Cleaning",
  "water tank cleaning": "Cleaning",
  "ac repair": "Air Conditioning",
  "ac maintenance": "Air Conditioning",
  "appliance repair": "Appliances",
  plumbing: "Plumbing",
  "electrical repair": "Electrical & Security",
  "cctv installation": "Electrical & Security",
  "house painting": "Handyman",
  carpentry: "Handyman",
  "handyman service": "Handyman",
  "pest control": "Pest Control & Gardening",
  gardening: "Pest Control & Gardening",
  "car service": "Automotive",
};

// Older skill words an employee may already have -> the category they belong to
const SKILL_ALIASES = {
  "ac service": "Air Conditioning",
  ac: "Air Conditioning",
  "air conditioning": "Air Conditioning",
  hvac: "Air Conditioning",
  appliance: "Appliances",
  "appliance repair": "Appliances",
  electrical: "Electrical & Security",
  electrician: "Electrical & Security",
  cctv: "Electrical & Security",
  security: "Electrical & Security",
  painting: "Handyman",
  carpentry: "Handyman",
  "painting and carpentry": "Handyman",
  "pest control": "Pest Control & Gardening",
  gardening: "Pest Control & Gardening",
  vehicle: "Automotive",
  "car service": "Automotive",
};

const RETIRE = ["Painting & Carpentry"]; // switched off once empty

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(APPLY ? "APPLY MODE\n" : "DRY RUN (add --apply to write)\n");

  const db = mongoose.connection;
  const existing = await Category.find().lean();
  const nameById = new Map(existing.map((c) => [String(c._id), c.name]));

  // 1. categories
  const cats = new Map();
  for (const name of CATEGORIES) {
    let cat = await Category.findOne({ name }).collation(CI);
    if (!cat) {
      console.log(`Category to create: ${name}`);
      if (APPLY) cat = await Category.create({ name });
    }
    cats.set(skillKey(name), cat || { _id: null, name });
  }
  const canonical = new Map(CATEGORIES.map((n) => [skillKey(n), n]));

  // 2. services: right category, no old free-text skills
  const services = await db.collection("services").find({}).toArray();
  for (const s of services) {
    const target = SERVICE_CATEGORY[skillKey(s.name)];
    const set = {};
    const notes = [];

    if (target) {
      const cat = cats.get(skillKey(target));
      if (String(s.category) !== String(cat._id)) {
        const from = nameById.get(String(s.category)) || String(s.category || "none");
        notes.push(`category ${from} -> ${target}`);
        if (cat._id) set.category = cat._id;
      }
    } else {
      notes.push(`no rule for this service, category stays ${nameById.get(String(s.category)) || "unknown"}`);
    }

    if (Array.isArray(s.requiredSkills) && s.requiredSkills.length) {
      notes.push(`extra skills cleared (was: ${s.requiredSkills.join(", ")})`);
      set.requiredSkills = [];
    }

    if (notes.length) console.log(`Service ${s.name}: ${notes.join("; ")}`);
    if (APPLY && Object.keys(set).length) {
      await db.collection("services").updateOne({ _id: s._id }, { $set: set });
    }
  }

  // 3. employees: skills become category names
  const employees = await db.collection("users").find({ role: "employee" }).toArray();
  for (const e of employees) {
    const before = e.skills || [];
    const unknown = [];
    const after = [
      ...new Set(
        before.map((skill) => {
          const key = skillKey(skill);
          const name = canonical.get(key) || SKILL_ALIASES[key];
          if (!name) unknown.push(skill);
          return name || skill;
        })
      ),
    ];

    if (JSON.stringify(before) !== JSON.stringify(after)) {
      console.log(`Employee ${e.firstName} ${e.lastName}: [${before.join(", ")}] -> [${after.join(", ")}]`);
      if (APPLY) await db.collection("users").updateOne({ _id: e._id }, { $set: { skills: after } });
    }
    if (unknown.length) {
      console.log(`  CHECK BY HAND: ${e.firstName} ${e.lastName} has skill(s) with no match: ${unknown.join(", ")}`);
    }
  }

  // 4. switch off old categories that are now empty
  if (APPLY) {
    for (const name of RETIRE) {
      const cat = await Category.findOne({ name }).collation(CI);
      if (!cat) continue;
      const left = await db.collection("services").countDocuments({ category: cat._id });
      if (left === 0) {
        await db.collection("categories").updateOne({ _id: cat._id }, { $set: { status: "Inactive" } });
        console.log(`Category switched off: ${name}`);
      } else {
        console.log(`Category ${name} still has ${left} service(s), left active`);
      }
    }
  } else {
    console.log(`\nWhen applied, these are switched off if they end up empty: ${RETIRE.join(", ")}`);
  }

  process.exit(0);
})();