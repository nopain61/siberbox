# SiberBox — Modular Hand-Solderable Security Hardware

**SiberBox** ([github.com/nopain61/siberbox](https://github.com/nopain61/siberbox) • [siberkonsey.com](https://siberkonsey.com)), **ekransız (Headless WebUI)** çalışabilen ve tüm RF/NFC/IR/Depolama modüllerinin **2.54 mm soketlerle tak-çalıştır** bağlanabildiği açık kaynaklı modüler ESP32 PCB ailesidir.

İki kardeş karttan oluşur (**SiberBox-S3:** `80 × 55 mm` 0-DRC tamamlanmış PCB, **SiberBox-Lite:** `ESP32-WROOM-32` hafif sürüm):

| Özellik | **SiberBox-S3 (Full)** | **SiberBox-Lite (Hafif)** |
|---|---|---|
| **MCU Modülü** | `ESP32-S3-WROOM-1-N16R8` (16 MB Flash / 8 MB OPI PSRAM) | `ESP32-WROOM-32` (4 MB Flash) |
| **Arayüz** | Headless **WebUI** *(+ opsiyonel 4" ST7796S + XPT2046 soketi)* | Headless **WebUI** |
| **USB & Programlama** | Native USB-C (`GPIO19/20`, USB-UART çipi gerekmez) | USB-C + `CH340C` (SOIC-16, kristalsiz) |
| **BadUSB (HID)** | ✅ Native USB-OTG | ❌ *(Opsiyonel harici CH9329)* |
| **CC1101 (Sub-GHz)** | ✅ 2×4 dişi header (ayrı RF SPI bus) | ✅ 2×4 dişi header (VSPI) |
| **NRF24L01+ (2.4 GHz)** | ✅ 2×4 dişi header + yerel 47 µF (1206) | ✅ 2×4 dişi header + yerel 47 µF (1206) |
| **NFC / RFID (PN532)** | ✅ 4-pin I2C header | ✅ 4-pin I2C header |
| **FM Radio (Si4713)** | ✅ 5-pin I2C + RST header (opsiyonel modül) | ⚡ I2C üzerinden opsiyonel |
| **IR TX / RX** | ✅ Transistörlü IR LED + VS1838B / TSOP38238 | ✅ Transistörlü IR LED + VS1838B / TSOP38238 |
| **microSD** | ✅ Ayrı SPI bus (RF ile sıfır çakışma) | ✅ Paylaşımlı VSPI (`SD_CS=GPIO5`) |
| **Audio / Bildirim** | ✅ Pasif Buzzer + **WS2812B RGB LED** | ✅ Pasif Buzzer + Durum LED'i |
| **Batarya Ölçümü** | ✅ ADC1 (`GPIO1`, 100k/100k bölücü) | ✅ ADC1 (`GPIO36`, 100k/100k bölücü) |
| **Wi-Fi AP / mDNS** | `SiberBox` / `siberbox` • `http://siberbox.local` | `SiberBox` / `siberbox` • `http://siberbox.local` |
| **PlatformIO Env** | `siberbox-s3` / `siberbox-s3-st7796s` | `siberbox-lite` |

---

## 1. Fiziksel Tasarım ve Elle Lehimleme Kuralları

- **PCB Boyutu (SiberBox-S3 Final):** `80 mm × 55 mm`, 2 katmanlı FR4, 1.6 mm kalınlık — **EasyEDA Pro DRC: `PASSED` (0 hata, 0 uyarı, 56 bileşen, 699 yol, 59 via, Top+Bottom U-kesitli GND bakır dökümü)**.
- **Üretim & Malzeme Dosyaları:** [SHOPPING_LIST.md (Hızlı Alışveriş Listesi)](./SHOPPING_LIST.md) • [SiberBox-S3_BOM.csv](./SiberBox-S3_BOM.csv)

![SiberBox-S3 3D Önizleme](./SiberBox-S3_PCB_3D.png)
![SiberBox-S3 2D PCB Yerleşimi](./SiberBox-S3_PCB_Preview.png)
- **Elle Lehimleme Standartları:**
  - Tüm direnç ve kondansatörler: **0805** (`C11` 47 µF NRF24 kondansatörü **1206**).
  - Transistörler: **SOT-23** (`SS8050` NPN, `AO3401A` P-MOSFET).
  - 3.3V Regülatör (`U2`): **SOT-223 Low-Dropout LDO** — **`AP2114H-3.3TRG1`** (LCSC `C150716`, `1=GND, 2/Tab=VOUT, 3=VIN`, 1A, ~200 mV dropout, 60 µA bekleme akımı) veya **`AP7361C-33ER-13`** (*Not:* Standart `AMS1117-3.3` ~1.1V dropout nedeniyle sadece 5V USB'de çalışır, 3.7V Li-Po'da düşük düşümlü `AP2114H-3.3` kullanılmalıdır).
  - Li-Po Şarj: **TP4056 (SOP-8)** + `JST-PH 2-pin` batarya konnektörü + `AO3401A`/`SS34` load-sharing.
  - USB-C: **16-pin elle lehimlenebilir** (`TYPE-C-31-M-12`).
  - Tüm RF/NFC/GPS/Ekran bağlantıları: **2.54 mm dişi pin header**.

### Kart Yerleşimi (`80 × 55 mm`)

```text
+-------------------------------------------------------------------+
|  [CC1101 2x4]      [ESP32 Anten Keep-Out ↑]       [NRF24 2x4]     |  <- Üst: RF bölgesi (antenler dışarı bakar)
|  (anten dışarı)       WROOM Modülü (18x25.5)      (anten dışarı)  |
|                                                                   |
|  [IR TX LED]       [3.3V LDO + 22uF/100nF]        [PN532 I2C 4p]  |
|  [IR RX VS1838B]   [TP4056 + 100k/100k ADC]       [FM Si4713 5p]  |
|  [WS2812B]         [Buzzer + SS8050]              [UART/GPS 4p]   |
|                                                                   |
|  [Opsiyonel 4" ST7796S + XPT2046 Header (S3)]                     |
|  [LiPo JST]  [PWR SW]  [USB-C]  [BOOT][RST]       [microSD]       |  <- Alt: Güç, USB, butonlar, SD kart
+-------------------------------------------------------------------+
```

> **RF Keep-Out Kuralı:** ESP32 modülünün anten bölgesi, CC1101 ve NRF24 anten uçları PCB'nin üst kenarına hizalanmalı ve altındaki/üstündeki tüm bakır dökümler (GND pour dahil) en az **5–6 mm** temizlenmelidir.

---

## 2. GPIO Pin Haritası — SiberBox-S3 (`ESP32-S3-WROOM-1-N16R8`)

> **Yasaklı / Ayrılmış Pinler:** `GPIO35, 36, 37` (dahili Octal PSRAM — **BOŞ BIRAK**), `GPIO45, 46` (strapping — **BOŞ BIRAK**), `GPIO3` (JTAG strapping — **BOŞ BIRAK**).

| İşlev | Pin / Sinyal | ESP32-S3 GPIO | Donanım Notu |
|---|---|---:|---|
| **USB-C (Native + BadUSB)** | `USB D-` / `USB D+` | `19` / `20` | CC1 & CC2 bacaklarına ayrı ayrı **5.1 kΩ (0805)** GND pull-down |
| **BOOT Butonu** | `BOOT / OK` | `0` | 10 kΩ pull-up + GND'ye buton |
| **RF SPI Bus (SPI2)** | `SCK` / `MISO` / `MOSI` | `12` / `13` / `11` | CC1101 & NRF24 ortak RF SPI hattı |
| **CC1101 (Sub-GHz)** | `CS` / `GDO0` / `GDO2` | `10` / `9` / `14` | `CS` pinine 10 kΩ pull-up (3.3V) |
| **NRF24L01+ (2.4 GHz)** | `CSN` / `CE` | `15` / `16` | `CSN` pinine 10 kΩ pull-up; VCC-GND arasına **47 µF (1206) + 100 nF** |
| **microSD SPI Bus (SPI3)** | `SCK` / `MISO` / `MOSI` / `CS` | `39` / `40` / `38` / `41` | Ayrı SPI hattı; `CS` pinine 10 kΩ pull-up |
| **I2C Bus (PN532 + FM)** | `SDA` / `SCL` | `8` / `7` | Her iki hatta **4.7 kΩ** pull-up (3.3V) |
| **FM Radio (Si4713)** | `RST` *(opsiyonel)* | `17` | I2C `8/7` paylaşır (adres `0x63`) |
| **IR TX / RX** | `IR_TX` / `IR_RX` | `5` / `6` | `IR_TX`: 1 kΩ → SS8050 → IR LED (22 Ω); `IR_RX`: VS1838B |
| **RGB LED (WS2812B)** | `DIN` | `2` | 330 Ω seri direnç + 100 nF besleme kapasitörü |
| **Audio (Pasif Buzzer)** | `BUZZER` | `4` | 1 kΩ → SS8050 + 1N4148W flyback diyot |
| **Batarya Ölçümü** | `BAT_ADC` | `1` | ADC1_CH0 — `VBAT` → 100 kΩ → `GPIO1` → 100 kΩ → GND (+ 100 nF) |
| **UART / GPS Header** | `TX` / `RX` | `43` / `44` | 4-pin header (`3V3, GND, TX, RX`) |
| **Opsiyonel 4" ST7796S + XPT2046** | `TFT_CS` / `DC` / `RST` / `BL` / `T_CS` | `42` / `21` / `47` / `48` / `18` | `SD SPI (39/40/38)` hattını paylaşır (`siberbox-s3-st7796s` env) |

---

## 3. GPIO Pin Haritası — SiberBox-Lite (`ESP32-WROOM-32`)

> **Yasaklı / Kaçınılan Pinler:** `GPIO6–11` (dahili Flash), `GPIO12` (boot voltaj strapping — **BOŞ BIRAK**), `GPIO2, 15` (strapping).

| İşlev | Pin / Sinyal | ESP32 GPIO | Donanım Notu |
|---|---|---:|---|
| **USB-UART (CH340C)** | `TX0` / `RX0` | `1` / `3` | Otomatik programlama için RTS/DTR → 2× SS8050 (EN/IO0) |
| **BOOT Butonu** | `BOOT / OK` | `0` | 10 kΩ pull-up + GND'ye buton |
| **Ortak SPI Bus (VSPI)** | `SCK` / `MISO` / `MOSI` | `18` / `19` / `23` | CC1101 + NRF24 + microSD (ayrı CS hatları) |
| **microSD** | `SD_CS` | `5` | 10 kΩ pull-up (3.3V) |
| **CC1101 (Sub-GHz)** | `CS` / `GDO0` / `GDO2` | `16` / `4` / `35` | `CS` 10 kΩ pull-up; `GPIO35` sadece giriş |
| **NRF24L01+ (2.4 GHz)** | `CSN` / `CE` | `17` / `25` | `CSN` 10 kΩ pull-up; VCC-GND **47 µF + 100 nF** |
| **I2C Bus (PN532 + FM)** | `SDA` / `SCL` | `21` / `22` | 4.7 kΩ pull-up (3.3V) |
| **IR TX / RX** | `IR_TX` / `IR_RX` | `26` / `34` | `GPIO34` sadece giriş |
| **Durum LED'i** | `LED` | `27` | 330 Ω seri direnç *(4 MB flash'ta FastLED kapalı)* |
| **Audio (Pasif Buzzer)** | `BUZZER` | `32` | 1 kΩ → SS8050 + 1N4148W |
| **Batarya Ölçümü** | `BAT_ADC` | `36` | VP / ADC1_CH0 — 100 kΩ / 100 kΩ bölücü (+ 100 nF) |
| **Boş / iButton / Yedek** | `AUX` | `33` | İleride iButton / harici sensör için |

---

## 4. Derleme (PlatformIO)

```bash
# SiberBox-S3 (Ekransız / WebUI)
pio run -e siberbox-s3 -t upload

# SiberBox-S3 + 4" ST7796S (480x320) + XPT2046 Dokunmatik
pio run -e siberbox-s3-st7796s -t upload

# SiberBox-Lite (ESP32-WROOM-32, Ekransız / WebUI)
pio run -e siberbox-lite -t upload
```

### Varsayılan WebUI & Ağ Bilgileri
- **Wi-Fi AP:** `SiberBox` / Şifre: `siberbox`
- **WebUI Adresi:** `http://siberbox.local` veya `http://172.0.0.1`
- **WebUI Giriş:** `admin` / `siberbox`
- **BLE API Adı:** `SiberBox`
