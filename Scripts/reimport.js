// Re-run import dengan wsList yang benar (setelah reorganisasi root per-project).
const path = require("path");
const { loadWorkspaces } = require("../Scripts/workspaces");
const { importAll } = require("./import");
const { DatabaseSync } = require("node:sqlite");

const BASE = path.join(__dirname, "..");
const WS = loadWorkspaces(BASE);
const db = new DatabaseSync(path.join(BASE, "qa.db"));

const counts = importAll(BASE, db, WS.list);
console.log("Re-import done:", JSON.stringify(counts));
db.close();
