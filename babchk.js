
const babel = require("C:/Users/MyBook SAGA 12/Desktop/PRDanalisis/node_modules/@babel/standalone");
const fs = require("fs");
const code = fs.readFileSync("C:/Users/MyBook SAGA 12/Desktop/PRDanalisis/Test/modules/ui-tracker-v2.js","utf8");
try {
  babel.transform(code, { presets: ["react"] });
  console.log("BABEL_OK");
} catch(e){ console.log("BABEL_ERR:", e.message.split("\n")[0]); }
