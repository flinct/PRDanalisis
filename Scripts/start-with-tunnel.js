#!/usr/bin/env node
// scripts/start-with-tunnel.js — QA Browser server + Cloudflare quick tunnel (satu paket).
// Dipakai via `npm start` (VSCode terminal): server jalan foreground + URL publik
// ditampilkan di terminal yang sama. Ctrl+C = server & tunnel berhenti bersama.
//
// Catatan:
// - Quick tunnel URL BERUBAH tiap kali dijalankan (sifat trycloudflare.com) — bagikan ulang ke tim.
// - Guard singleton: bila sudah ada proses cloudflared lain, TIDAK membuat tunnel kedua
//   (dua URL live untuk satu service membingungkan tim).
// - File Desktop\QA-TUNNEL-URL.txt tetap ditulis + clipboard diisi (cadangan share manual).
const { spawn, execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const TARGET = "http://localhost:3001";
const CF_CANDIDATES = [
  "C:\\Program Files (x86)\\cloudflared\\cloudflared.exe",
  "C:\\Program Files\\cloudflared\\cloudflared.exe",
];
const CF = CF_CANDIDATES.find((p) => fs.existsSync(p));
const URLFILE = path.join(
  process.env.USERPROFILE || process.env.HOME || ".",
  "Desktop",
  "QA-TUNNEL-URL.txt",
);
const URL_RE = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/;

function cloudflaredRunning() {
  try {
    const out = execSync('tasklist /FI "IMAGENAME eq cloudflared.exe" /NH', {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return /cloudflared\.exe/i.test(out);
  } catch {
    return false;
  }
}

function publish(url) {
  const stamp = new Date().toLocaleString("id-ID");
  const lines = [
    "========================================================",
    " URL PUBLIK QA BROWSER",
    " (berlaku selama proses npm start ini masih jalan)",
    "",
    "   " + url,
    "",
    " Dibuat : " + stamp,
    " CATATAN: URL BERUBAH setiap npm start. Bagikan ulang ke tim.",
    "========================================================",
  ];
  try {
    fs.writeFileSync(URLFILE, lines.join("\n"), "utf8");
  } catch {}
  try {
    execSync("powershell -NoProfile -Command Set-Clipboard -Value '" + url + "'", {
      stdio: "ignore",
    });
  } catch {}
  const pad = "  ";
  console.log("");
  console.log("\x1b[32m========================================================\x1b[0m");
  console.log("\x1b[32m" + pad + "URL PUBLIK QA BROWSER (siap dibagikan ke tim):\x1b[0m");
  console.log("\x1b[1;32m" + pad + url + "\x1b[0m");
  console.log("\x1b[32m" + pad + "(tersalin ke clipboard + Desktop\\QA-TUNNEL-URL.txt)\x1b[0m");
  console.log("\x1b[32m========================================================\x1b[0m");
  console.log("");
}

let tunnel = null;
if (!CF) {
  console.log("[tunnel] cloudflared tidak ditemukan — tunnel tidak dijalankan.");
  console.log('[tunnel] install dulu: winget install --id Cloudflare.cloudflared --source winget');
} else if (cloudflaredRunning()) {
  console.log("[tunnel] sudah ada proses cloudflared berjalan — tunnel KEDUA tidak dibuat.");
  try {
    const cur = fs.readFileSync(URLFILE, "utf8");
    const m = cur.match(URL_RE);
    if (m) console.log("[tunnel] URL aktif saat ini: " + m[0]);
  } catch {}
} else {
  console.log("[tunnel] quick tunnel -> " + TARGET);
  console.log("[tunnel] menunggu URL dari Cloudflare (beberapa detik)…");
  tunnel = spawn(CF, ["tunnel", "--url", TARGET], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  let found = false;
  const onChunk = (buf) => {
    const s = String(buf);
    const m = s.match(URL_RE);
    if (m && !found) {
      found = true;
      publish(m[0]);
    }
  };
  tunnel.stdout.on("data", onChunk);
  tunnel.stderr.on("data", onChunk);
  tunnel.on("exit", (code) => {
    if (!found) console.log("[tunnel] tunnel berhenti sebelum URL didapat (exit " + code + ").");
    else console.log("[tunnel] tunnel berhenti — URL terakhir sudah TIDAK berlaku.");
  });
}

// Server di foreground: log tampil penuh di terminal yang sama.
const server = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
  stdio: "inherit",
  cwd: path.join(__dirname, ".."),
});

function shutdown() {
  if (tunnel && !tunnel.killed) {
    try {
      tunnel.kill();
    } catch {}
  }
}
server.on("exit", (code) => {
  shutdown();
  process.exit(code === null ? 0 : code);
});
process.on("SIGINT", () => {
  shutdown();
  try {
    server.kill("SIGINT");
  } catch {}
});
process.on("SIGTERM", () => {
  shutdown();
  try {
    server.kill("SIGTERM");
  } catch {}
});
