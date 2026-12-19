require("dotenv").config();
const mongoose = require("mongoose");

(async () => {
  const t0 = Date.now();
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Connected in ${Date.now() - t0} ms`);

  const db = mongoose.connection.db;
  const times = [];
  for (let i = 0; i < 5; i += 1) {
    const s = Date.now();
    await db.command({ ping: 1 });
    times.push(Date.now() - s);
  }

  const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
  console.log(`Round trips to the database (ms): ${times.join(", ")}  (average ${avg})`);
  console.log(
    avg < 60
      ? "Fast link."
      : avg < 150
        ? "Normal for a remote database. Fewer queries per click helps."
        : "Slow link. Every query costs this much, so a click that needs 10 queries takes seconds."
  );
  process.exit(0);
})();