const path = require("path");

// Loads each developer's module. One broken module never stops the whole server:
// it is reported in the terminal and the rest keeps working.
const makeMount = (app) => (prefix, file) => {
  try {
    app.use(prefix, require(file));
    console.log(`  mounted ${prefix}`);
  } catch (err) {
    console.error(`  NOT mounted ${prefix}: ${err.message}`);
  }
};

module.exports = (app) => {
  for (const name of ["customer", "employee"]) {
    try {
      const register = require(path.join(__dirname, name, "index.js"));
      console.log(`Loading the ${name} module`);
      register(makeMount(app));
    } catch (err) {
      console.error(`The ${name} module was not loaded: ${err.message}`);
    }
  }
};