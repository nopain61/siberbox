# SiberBox-S3 Hızlı Alışveriş Listesi (Shopping List)

> **Kart:** SiberBox-S3 v1.0 (`80 × 55 mm`, 2 katmanlı, 0805 elle lehimlenebilir)  
> **Tam CSV BOM (JLCPCB/LCSC için):** [SiberBox-S3_BOM.csv](./SiberBox-S3_BOM.csv)

---

## 1. Ana Çipler ve Güç Devresi (PCB Üstü)

| ✓ | Adet | Parça | Kılıf | LCSC Kodu | Not |
|:-:|:---:|---|---|---|---|
| [ ] | **1** | **ESP32-S3-WROOM-1-N16R8** | SMD Modül (18×25.5 mm) | `C2913202` | 16 MB Flash / 8 MB OPI PSRAM |
| [ ] | **1** | **AP2114H-3.3TRG1** *(1A Low-Dropout LDO)* | SOT-223 | `C150716` | **Önemli:** `AMS1117` değil `AP2114H-3.3` al (`1=GND, 2/Tab=OUT, 3=IN`, 3.7V Li-Po uyumlu!) |
| [ ] | **1** | **TP4056** *(Li-Po Şarj Entegresi)* | ESOP-8 | `C16581` | 1S 4.2V şarj (`R3=2.2k` ile ~545 mA) |
| [ ] | **1** | **AO3401A** *(P-Kanal MOSFET)* | SOT-23 | `C22439053` | USB/Pil load-sharing geçişi |
| [ ] | **1** | **SS34** *(Schottky Diyot, 3A 40V)* | SMA | `C9900004127` | USB 5V ters akım koruması |
| [ ] | **1** | **USB-C 16-pin Konnektör** (`TYPE-C-31-M-12`) | SMD (Elle lehimlenebilir) | `C165948` | Veri + 5V + BadUSB |
| [ ] | **1** | **JST-PH 2-pin Soket** (`B2B-PH-K-S`) | THT 2.0 mm | `C131337` | 3.7V Li-Po girişi (`J2`) |
| [ ] | **1** | **Sürgülü Güç Anahtarı** (`SS-12D00-G3`) | THT 3-pin (2.5 mm) | `C22355741` | Pil Aç/Kapa (`SW3`) |

---

## 2. Buton, LED, Ses, IR ve microSD (PCB Üstü)

| ✓ | Adet | Parça | Kılıf | LCSC Kodu | Not |
|:-:|:---:|---|---|---|---|
| [ ] | **2** | **Tactile Buton** (`TS-1187A`, 5.1×5.1 mm) | SMD 4-pin | `C318884` | `BOOT` (`SW1`) + `RST` (`SW2`) |
| [ ] | **1** | **WS2812B RGB LED** | SMD 5050 | `C114586` | Durum / bildirim RGB (`LED1`) |
| [ ] | **1** | **Pasif SMD Buzzer** (`MLT-8530`, 8.5×8.5 mm, 2.7 kHz) | SMD 4-pin | `C94599` | Sesli bildirim (`BZ1`) |
| [ ] | **1** | **1N4148W** *(Flyback Diyot)* | SOD-123 | `C81598` | Buzzer koruma diyotu (`D2`) |
| [ ] | **2** | **SS8050** *(NPN Transistör)* | SOT-23 | `C50229520` | IR TX (`Q1`) + Buzzer (`Q2`) sürücü |
| [ ] | **1** | **IR Verici LED** (`IR333C`, 5 mm 940 nm) | THT 5 mm | `C5200795` | Kızılötesi verici (`IR1`) |
| [ ] | **1** | **IR Alıcı Sensör** (`VS1838B`, 38 kHz) | THT 3-pin | `C9900002107` | Kızılötesi alıcı (`IR2`, sol kenara dönük) |
| [ ] | **1** | **microSD Kart Yuvası** (`TF-15x15` push-push) | SMD | `C111196` | Sağ kenar depolama yuvası (`SD1`) |

---

## 3. 2.54 mm Dişi Pin Header'lar (Tak-Çalıştır Soketler)

| ✓ | Adet | Parça | Kullanım Yeri | LCSC Kodu |
|:-:|:---:|---|---|---|
| [ ] | **2** | **2×4 (8-pin) 2.54 mm Dişi Header** | `H1` (CC1101) + `H2` (NRF24) | Standart 2×4P |
| [ ] | **2** | **1×4 (4-pin) 2.54 mm Dişi Header** | `H3` (PN532 I2C) + `H5` (UART/GPS) | `C2718488` |
| [ ] | **1** | **1×5 (5-pin) 2.54 mm Dişi Header** | `H4` (FM Si4713) | `C50950` |
| [ ] | **1** | **1×14 (14-pin) 2.54 mm Dişi Header** | `H6` (Opsiyonel 4" ST7796S TFT + Touch) | `C56435438` |

---

## 4. Dirençler — Tümü **0805** *(Toplam 17 adet — yedekli 10'arlı paket önerilir)*

| ✓ | Adet | Değer | LCSC Kodu | Karttaki Kodlar |
|:-:|:---:|---|---|---|
| [ ] | **1** | **22 Ω** | `C17561` | `R17` (IR LED akım sınırlama) |
| [ ] | **1** | **330 Ω** | `C17630` | `R14` (WS2812B veri direnci) |
| [ ] | **2** | **1 kΩ** | `C17513` | `R15, R16` (Q1/Q2 baz dirençleri) |
| [ ] | **1** | **2.2 kΩ** | `C17520` | `R3` (TP4056 şarj akımı ~545 mA) |
| [ ] | **2** | **4.7 kΩ** | `C17673` | `R11, R12` (I2C SDA/SCL pull-up) |
| [ ] | **2** | **5.1 kΩ** | `C27834` | `R1, R2` (USB-C CC1/CC2) |
| [ ] | **6** | **10 kΩ** | `C17414` | `R4, R7, R8, R9, R10, R13` (EN, BOOT, CS pull-up) |
| [ ] | **2** | **100 kΩ** | `C149504` | `R5, R6` (Batarya ADC voltaj bölücü) |

---

## 5. Kondansatörler — **0805** + 1× **1206** *(Toplam 15 adet)*

| ✓ | Adet | Değer | Kılıf | LCSC Kodu | Karttaki Kodlar |
|:-:|:---:|---|---|---|---|
| [ ] | **8** | **100 nF** (0.1 µF) | **0805** | `C49678` | `C5, C6, C9, C10, C12, C13, C14, C15` |
| [ ] | **1** | **1 µF** | **0805** | `C28323` | `C7` (ESP32 EN gecikme) |
| [ ] | **3** | **10 µF** | **0805** | `C15850` | `C1, C2, C8` (TP4056 + ESP32) |
| [ ] | **2** | **22 µF** | **0805** | `C45783` | `C3, C4` (LDO giriş/çıkış) |
| [ ] | **1** | **47 µF** *(10V+)* | **1206** | `C96123` | `C11` (NRF24 stabilite kapasitörü) |

---

## 6. Tak-Çalıştır Harici Modüller ve Pil *(İhtiyaca Göre)*

| ✓ | Adet | Ürün | Not |
|:-:|:---:|---|---|
| [ ] | **1** | **3.7V Korumalı (PCM/BMS'li) Li-Po Pil** *(örn. Sertec 803035 800 mAh)* | JST-PH 2.0 mm uçlu — takmadan önce `+ / -` kutup yönünü kontrol et! |
| [ ] | **1** | **CC1101 Sub-GHz Modül** (433/868 MHz, 2×4 pin) | `H1` soketine direkt takılır |
| [ ] | **1** | **NRF24L01+ 2.4 GHz Modül** (standart veya PA+LNA, 2×4 pin) | `H2` soketine direkt takılır |
| [ ] | **1** | **PN532 NFC / RFID v3 Modül** | I2C anahtar konumunda `H3`'e bağlanır |
| [ ] | **1** | **microSD Kart** (4–32 GB, FAT32) | Log, IR/Sub-GHz/BadUSB dosyaları için |
| [ ] | *(Ops.)* | **Si4713 FM Verici Modülü** | `H4` soketine takılır |
| [ ] | *(Ops.)* | **4.0" ST7796S (480×320) + XPT2046 SPI Ekran** | `H6` soketine takılır (`siberbox-s3-st7796s` env) |
| [ ] | *(Ops.)* | **NEO-6M / NEO-8M GPS Modülü** | `H5` (UART) soketine bağlanır |

---

### Hızlı Lehimleme Kontrol Listesi
- **U2 LDO:** Mutlaka **`AP2114H-3.3`** (veya `AP7361C-33ER-13`) kullan; `AMS1117-3.3` Li-Po pilde voltaj düşümü yüzünden reset attırır.
- **Li-Po Pil:** Korumalı (PCM devreli) pil kullan; `J2` soketinde **sağ pin `+` (VBAT)**, **sol pin `-` (GND)**'dir.
- **5V Giriş:** Sadece **`J1` USB-C** portundan verilir (`J2` veya `3V3` pinlerine kesinlikle 5V verme).
