# =====================================================================
# start-qa-tunnel.ps1 - Quick Tunnel QA Browser (TANPA domain / akun)
#
# Cara pakai : double-click "start-qa-tunnel.bat" (atau jalankan file ini dari PowerShell)
# Prasyarat  : cloudflared terpasang  +  server QA Browser jalan di :3001
# Berhenti   : tutup jendela ini / Ctrl+C  (tunnel mati, URL lama tidak berlaku lagi)
# Catatan    : URL BARU setiap kali script dijalankan - bagikan ulang ke tim.
# =====================================================================

$ErrorActionPreference = "Continue"

# --- lokasi cloudflared (hasil install winget) ---
$CF = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
if (-not (Test-Path $CF)) { $CF = "C:\Program Files\cloudflared\cloudflared.exe" }

$TARGET  = "http://localhost:3001"
$URLFILE = Join-Path ([Environment]::GetFolderPath("Desktop")) "QA-TUNNEL-URL.txt"

function Test-Port([int]$Port) {
  try {
    $c = New-Object Net.Sockets.TcpClient
    $r = $c.BeginConnect("127.0.0.1", $Port, $null, $null)
    $ok = $r.AsyncWaitHandle.WaitOne(1000)
    $c.Close()
    return $ok
  } catch { return $false }
}

if (-not (Test-Path $CF)) {
  Write-Host "cloudflared belum terpasang." -ForegroundColor Red
  Write-Host "Install dulu:  winget install --id Cloudflare.cloudflared --source winget"
  exit 1
}

# --- peringatan bila sudah ada tunnel lain (jangan sampai dobel) ---
$other = Get-Process cloudflared -ErrorAction SilentlyContinue
if ($other) {
  Write-Host "PERINGATAN: sudah ada proses cloudflared berjalan (PID: $($other.Id -join ', '))." -ForegroundColor Yellow
  Write-Host "Tutup dulu jendela tunnel lama agar tidak ada 2 URL sekaligus." -ForegroundColor Yellow
  Write-Host ""
}

while ($true) {
  if (-not (Test-Port 3001)) {
    Write-Host "Server QA Browser (:3001) belum terdeteksi - jalankan servernya dulu." -ForegroundColor Yellow
    Write-Host "Tunnel tetap dibuat, tapi halaman akan error sampai server hidup." -ForegroundColor Yellow
    Write-Host ""
  }

  Write-Host "Menjalankan quick tunnel -> $TARGET   (tutup jendela = berhenti)" -ForegroundColor Cyan
  $found = $null

  & $CF tunnel --url $TARGET 2>&1 | ForEach-Object {
    $s = "$_"
    if (-not $found -and $s -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
      $found = $Matches[0]
      $stamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

      $lines = @(
        "========================================================",
        " URL PUBLIK QA BROWSER",
        " (berlaku selama jendela tunnel masih terbuka)",
        "",
        "   $found",
        "",
        " Dibuat : $stamp",
        " CATATAN: URL BERUBAH setiap kali script ini dijalankan ulang.",
        "========================================================"
      )
      Set-Content -Path $URLFILE -Value $lines -Encoding UTF8

      try { Set-Clipboard -Value $found } catch {}

      Write-Host ""
      Write-Host "========================================================" -ForegroundColor Green
      Write-Host "  URL BARU siap dibagikan ke tim:" -ForegroundColor Green
      Write-Host "  $found" -ForegroundColor Green
      Write-Host "  (tersalin ke clipboard + disimpan di Desktop\QA-TUNNEL-URL.txt)" -ForegroundColor Green
      Write-Host "========================================================" -ForegroundColor Green
      Write-Host ""
    }
  }

  Write-Host "Tunnel berhenti. Start ulang 5 detik lagi (akan dapat URL baru)..." -ForegroundColor Yellow
  Start-Sleep -Seconds 5
}
