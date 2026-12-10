# SiberBox // GOD Terminal Menu (PlatformIO / pioarduino + ESP-IDF v5.5.1)
param(
    [string]$Env = "siberbox-s3",
    [string]$Port = ""
)

$ErrorActionPreference = "Continue"

# --- Tool Paths ---
$PioExe = Join-Path $env:USERPROFILE ".platformio\penv\Scripts\pio.exe"
if (-not (Test-Path $PioExe)) {
    $cmdPio = Get-Command pio -ErrorAction SilentlyContinue
    if ($cmdPio) { $PioExe = $cmdPio.Source }
}

$IdfToolsPath = $env:IDF_TOOLS_PATH
if (-not $IdfToolsPath -or -not (Test-Path $IdfToolsPath)) {
    foreach ($cand in @("C:\Espressif", "D:\Espressif", (Join-Path $env:USERPROFILE ".espressif"))) {
        if (Test-Path (Join-Path $cand "Initialize-Idf.ps1")) {
            $IdfToolsPath = $cand
            break
        }
    }
}
if (-not $IdfToolsPath) { $IdfToolsPath = "C:\Espressif" }

$IdfRoot = $env:IDF_PATH
if (-not $IdfRoot -or -not (Test-Path $IdfRoot)) {
    $fwDir = Join-Path $IdfToolsPath "frameworks"
    if (Test-Path $fwDir) {
        $first = Get-ChildItem $fwDir -Directory | Sort-Object Name -Descending | Select-Object -First 1
        if ($first) { $IdfRoot = $first.FullName }
    }
}
if (-not $IdfRoot) { $IdfRoot = Join-Path $IdfToolsPath "frameworks\esp-idf" }
$IdfInitScript = Join-Path $IdfToolsPath "Initialize-Idf.ps1"
$script:IdfLoaded = $false
$script:SelectedEnv = $Env
$script:SelectedPort = $Port

function Get-SerialPorts {
    try {
        $ports = Get-CimInstance Win32_PnPEntity -Filter "Name LIKE '%(COM%'" -ErrorAction SilentlyContinue |
            ForEach-Object {
                if ($_.Name -match '\((COM\d+)\)') {
                    [PSCustomObject]@{ Port = $Matches[1]; Name = $_.Name }
                }
            } | Sort-Object Port
        return @($ports)
    } catch {
        $raw = [System.IO.Ports.SerialPort]::GetPortNames() | Sort-Object
        return @($raw | ForEach-Object { [PSCustomObject]@{ Port = $_; Name = $_ } })
    }
}

function Ensure-ComPort {
    if (-not [string]::IsNullOrWhiteSpace($script:SelectedPort)) {
        return $true
    }
    $ports = Get-SerialPorts
    if ($ports.Count -eq 0) {
        Write-Host "`nUYARI: Hic COM portu bulunamadi! USB kablosunu kontrol et." -ForegroundColor Yellow
        $manual = Read-Host "Elle COM portu gir (ornek: COM5) veya bos birak (AUTO)"
        if (-not [string]::IsNullOrWhiteSpace($manual)) {
            $script:SelectedPort = $manual.Trim().ToUpper()
        }
        return $true
    }
    if ($ports.Count -eq 1) {
        $script:SelectedPort = $ports[0].Port
        Write-Host "`nTek port bulundu, otomatik secildi: $($script:SelectedPort) ($($ports[0].Name))" -ForegroundColor Green
        return $true
    }
    Write-Host "`nBirden fazla COM portu var! Yanlis porta (ornek: Bluetooth COM) atmamak icin sec:" -ForegroundColor Yellow
    Select-ComPort
    return $true
}

function Select-ComPort {
    Write-Host "`n--- Bagli COM Portlari ---" -ForegroundColor Cyan
    $ports = Get-SerialPorts
    if ($ports.Count -eq 0) {
        Write-Host "  Hic COM portu bulunamadi. ESP32 USB baglantisini kontrol et." -ForegroundColor Yellow
        $manual = Read-Host "Elle COM portu gir (ornek: COM5) veya bos birak"
        if (-not [string]::IsNullOrWhiteSpace($manual)) {
            $script:SelectedPort = $manual.Trim().ToUpper()
        } else {
            $script:SelectedPort = ""
        }
        return
    }
    Write-Host "  [0] AUTO (Otomatik algila)" -ForegroundColor Gray
    for ($i = 0; $i -lt $ports.Count; $i++) {
        $color = if ($ports[$i].Name -match 'USB|JTAG|CP210|CH340|CH910|ESP|Serial Device') { "Green" } else { "DarkGray" }
        Write-Host ("  [{0}] {1} - {2}" -f ($i + 1), $ports[$i].Port, $ports[$i].Name) -ForegroundColor $color
    }
    Write-Host "  [M] Elle yaz (ornek: COM5)" -ForegroundColor Gray
    $pick = (Read-Host "Port sec (numara veya COM5)").Trim().ToUpper()
    if ($pick -eq "0" -or [string]::IsNullOrWhiteSpace($pick)) {
        $script:SelectedPort = ""
        Write-Host "  Port: AUTO" -ForegroundColor Yellow
    } elseif ($pick -match '^COM\d+$') {
        $script:SelectedPort = $pick
        Write-Host "  Secilen Port: $($script:SelectedPort)" -ForegroundColor Green
    } elseif ($pick -eq "M") {
        $manual = (Read-Host "COM portunu yaz (ornek: COM5)").Trim().ToUpper()
        if ($manual -match '^\d+$') { $manual = "COM$manual" }
        $script:SelectedPort = $manual
        Write-Host "  Secilen Port: $($script:SelectedPort)" -ForegroundColor Green
    } elseif ($pick -match '^\d+$' -and [int]$pick -ge 1 -and [int]$pick -le $ports.Count) {
        $script:SelectedPort = $ports[[int]$pick - 1].Port
        Write-Host "  Secilen Port: $($script:SelectedPort)" -ForegroundColor Green
    }
}

function Ensure-Idf {
    if ($script:IdfLoaded -and (Get-Command idf.py -ErrorAction SilentlyContinue)) {
        return $true
    }
    if (-not (Test-Path $IdfInitScript)) {
        Write-Host "HATA: ESP-IDF bulunamadi ($IdfInitScript)" -ForegroundColor Red
        return $false
    }
    Write-Host "`nESP-IDF ortami yukleniyor ($IdfRoot)..." -ForegroundColor Cyan
    $env:IDF_TOOLS_PATH = $IdfToolsPath
    $env:IDF_PATH = $IdfRoot
    & $IdfInitScript
    $script:IdfLoaded = $true
    return $true
}

function Run-Pio {
    param([string[]]$PioArgs)
    if (-not (Test-Path $PioExe)) {
        Write-Host "HATA: pio.exe bulunamadi! ($PioExe)" -ForegroundColor Red
        return
    }
    Write-Host "`n> pio $($PioArgs -join ' ')" -ForegroundColor DarkCyan
    & $PioExe @PioArgs
}

function Select-PioEnv {
    Write-Host "`n--- PlatformIO Hedef Kart Secimi ---" -ForegroundColor Cyan
    $presets = @("siberbox-s3", "siberbox-s3-st7796s", "siberbox-lite")
    for ($i = 0; $i -lt $presets.Count; $i++) {
        Write-Host ("  [{0}] {1}" -f ($i + 1), $presets[$i]) -ForegroundColor White
    }
    Write-Host "  [4] Ozel env adi gir" -ForegroundColor Gray
    $pick = Read-Host "Secim"
    switch ($pick) {
        "1" { $script:SelectedEnv = "siberbox-s3" }
        "2" { $script:SelectedEnv = "siberbox-s3-st7796s" }
        "3" { $script:SelectedEnv = "siberbox-lite" }
        "4" {
            $custom = Read-Host "Env adi"
            if (-not [string]::IsNullOrWhiteSpace($custom)) { $script:SelectedEnv = $custom.Trim() }
        }
    }
}

function Show-Header {
    Clear-Host
    $pioStatus = if (Test-Path $PioExe) { "OK" } else { "YOK" }
    $idfStatus = if (Test-Path $IdfRoot) { Split-Path $IdfRoot -Leaf } else { "YOK" }
    $portLabel = if ($script:SelectedPort) { $script:SelectedPort } else { "AUTO (Flash oncesi sorar)" }
    $livePorts = Get-SerialPorts
    $liveStr = if ($livePorts.Count -gt 0) { ($livePorts | ForEach-Object { $_.Port }) -join ", " } else { "yok" }

    Write-Host "============================================================" -ForegroundColor DarkCyan
    Write-Host "   SIBERBOX // GOD TERMINAL MENU" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor DarkCyan
    Write-Host ("  Klasor : {0}" -f (Get-Location).Path) -ForegroundColor Gray
    Write-Host ("  PIO    : {0}  |  Hedef: {1}" -f $pioStatus, $script:SelectedEnv) -ForegroundColor Green
    Write-Host ("  COM    : {0}  (Bagli: {1})" -f $portLabel, $liveStr) -ForegroundColor Cyan
    Write-Host ("  ESP-IDF: {0}  (Yuklu: {1})" -f $idfStatus, $script:IdfLoaded) -ForegroundColor Yellow
    Write-Host "------------------------------------------------------------" -ForegroundColor DarkGray
    Write-Host "  [PlatformIO / pioarduino]" -ForegroundColor Cyan
    Write-Host "   1) Derle (Build)"
    Write-Host "   2) Flashla (Upload)"
    Write-Host "   3) Derle + Flashla + Serial Monitor"
    Write-Host "   4) Serial Monitor (115200)"
    Write-Host "   5) Temizle (Clean)"
    Write-Host "   6) Hedef Kart Degistir ($($script:SelectedEnv))"
    Write-Host ""
    Write-Host "  [ESP-IDF]" -ForegroundColor Yellow
    Write-Host "   7) ESP-IDF Ortamini Yukle (Shell'de hazirla)"
    Write-Host "   8) idf.py build"
    Write-Host "   9) idf.py flash monitor"
    Write-Host "  10) idf.py menuconfig"
    Write-Host "  11) idf.py fullclean / erase-flash"
    Write-Host ""
    Write-Host "  [Araclar]" -ForegroundColor Magenta
    Write-Host "   C) COM Port Sec / Yenile"
    Write-Host "   G) Git Status & Hizli Push"
    Write-Host "   0) Cikis"
    Write-Host "============================================================" -ForegroundColor DarkCyan
}

while ($true) {
    Show-Header
    $choice = (Read-Host "Secimin").Trim().ToUpper()

    switch ($choice) {
        "1" {
            Run-Pio @("run", "-e", $script:SelectedEnv)
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "2" {
            Ensure-ComPort | Out-Null
            $a = @("run", "-e", $script:SelectedEnv, "-t", "upload")
            if ($script:SelectedPort) { $a += @("--upload-port", $script:SelectedPort) }
            Run-Pio $a
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "3" {
            Ensure-ComPort | Out-Null
            $a = @("run", "-e", $script:SelectedEnv, "-t", "upload")
            if ($script:SelectedPort) { $a += @("--upload-port", $script:SelectedPort) }
            Run-Pio $a
            if ($LASTEXITCODE -eq 0) {
                $m = @("device", "monitor", "-b", "115200")
                if ($script:SelectedPort) { $m += @("-p", $script:SelectedPort) }
                Run-Pio $m
            }
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "4" {
            Ensure-ComPort | Out-Null
            $m = @("device", "monitor", "-b", "115200")
            if ($script:SelectedPort) { $m += @("-p", $script:SelectedPort) }
            Run-Pio $m
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "5" {
            Run-Pio @("run", "-e", $script:SelectedEnv, "-t", "clean")
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "6" {
            Select-PioEnv
        }
        "7" {
            if (Ensure-Idf) {
                Write-Host "`nESP-IDF ortami aktif! Menuden cikarsan ayni terminalde idf.py kullanabilirsin." -ForegroundColor Green
            }
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "8" {
            if (Ensure-Idf) { idf.py build }
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "9" {
            if (Ensure-Idf) {
                Ensure-ComPort | Out-Null
                if ($script:SelectedPort) { idf.py -p $script:SelectedPort flash monitor }
                else { idf.py flash monitor }
            }
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "10" {
            if (Ensure-Idf) { idf.py menuconfig }
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "11" {
            if (Ensure-Idf) {
                $sub = Read-Host "  [1] fullclean  |  [2] erase-flash"
                if ($sub -eq "1") { idf.py fullclean }
                elseif ($sub -eq "2") {
                    Ensure-ComPort | Out-Null
                    if ($script:SelectedPort) { idf.py -p $script:SelectedPort erase-flash }
                    else { idf.py erase-flash }
                }
            }
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "C" {
            Select-ComPort
            Start-Sleep -Milliseconds 600
        }
        "G" {
            git status -s
            $msg = Read-Host "`nCommit mesaji (bos birakirsan iptal)"
            if (-not [string]::IsNullOrWhiteSpace($msg)) {
                git add -A
                git commit -m $msg
                git push
            }
            Read-Host "`nDevam etmek icin Enter'a bas"
        }
        "0" {
            break
        }
        "Q" {
            break
        }
        default {
            Write-Host "Gecersiz secim!" -ForegroundColor Red
            Start-Sleep -Milliseconds 600
        }
    }
    if ($choice -eq "0" -or $choice -eq "Q") { break }
}
