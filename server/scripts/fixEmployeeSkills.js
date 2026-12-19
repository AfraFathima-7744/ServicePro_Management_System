require("dotenv").config();
const mongoose = require("mongoose");

const APPLY = process.argv.includes("--apply");

const skillKey = (s) =>
  String(s ?? "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(APPLY ? "APPLY MODE\n" : "DRY RUN (add --apply to write)\n");

  const db = mongoose.connection;
  const categories = await db.collection("categories").find({}).toArray();
  const categoryName = new Map(categories.map((c) => [String(c._id), c.name]));

  const employees = await db.collection("users").find({ role: "employee" }).toArray();
  const profiles = await db.collection("employeeprofiles").find({}).toArray();
  const profileOf = new Map(profiles.filter((p) => p.user).map((p) => [String(p.user), p]));

  for (const e of employees) {
    const name = `${e.firstName} ${e.lastName}`;
    const skills = Array.isArray(e.skills) ? e.skills : [];
    const profile = profileOf.get(String(e._id));
    const registered = profile ? categoryName.get(String(profile.skillCategory)) : null;

    console.log(
      `${name}: skills [${skills.join(", ") || "none"}]` +
        (registered ? `, registered as ${registered}` : ", no registration form")
    );

    if (registered && !skills.some((s) => skillKey(s) === skillKey(registered))) {
      console.log(`   -> add "${registered}" (from the registration form)`);
      if (APPLY) {
        await db.collection("users").updateOne({ _id: e._id }, { $set: { skills: [...skills, registered] } });
      }
    }
    if (!skills.length && !registered) {
      console.log("   CHECK BY HAND: no skills at all. Add them in Users.");
    }
  }
  process.exit(0);
})();