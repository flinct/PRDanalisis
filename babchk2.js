
const babel = require("C:/Users/MyBook SAGA 12/Desktop/PRDanalisis/node_modules/@babel/standalone");
const fs = require("fs");
try { babel.transform(fs.readFileSync("C:/Users/MyBook SAGA 12/Desktop/PRDanalisis/Test/modules/ui-tracker-v2.js","utf8"), { presets: ["react"] }); console.log("TRACKER_V2 BABEL_OK"); }
catch(e){ console.log("TRACKER_V2 ERR:", e.message.split("\n")[0]); }
