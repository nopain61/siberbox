# SiberBox

**SiberBox**, ESP32-S3 ve ESP32 tabanlı, **ekransız (Headless SiberKonsey Web Dashboard)** veya opsiyonel **4" dokunmatik ekran** ile çalışabilen açık kaynaklı, modüler siber güvenlik araştırma donanımı ve firmware projesidir.

- **Repo:** [github.com/nopain61/siberbox](https://github.com/nopain61/siberbox)
- **Topluluk & Tema İlhamı:** [siberkonsey.com](https://siberkonsey.com)
- **Donanım & PCB Dokümantasyonu (`80 × 55 mm`, 0 DRC):** [pcbs/SiberBox/README.md](./pcbs/SiberBox/README.md)
- **Hızlı Alışveriş Listesi & BOM:** [pcbs/SiberBox/SHOPPING_LIST.md](./pcbs/SiberBox/SHOPPING_LIST.md) | [SiberBox-S3_BOM.csv](./pcbs/SiberBox/SiberBox-S3_BOM.csv)

---

## Donanım Ailesi (80 × 55 mm, Elle Lehimlenebilir)

Tüm RF, NFC, FM, GPS ve ekran modülleri standart **2.54 mm soketlerle tak-çalıştır** bağlanır; pasif bileşenler elle lehimlemeye uygun **0805** (NRF24 47 µF kondansatörü **1206**) kılıftadır.

| Özellik | **SiberBox-S3 (Full)** | **SiberBox-Lite (Hafif)** |
|---|---|---|
| **MCU** | `ESP32-S3-WROOM-1-N16R8` (16 MB Flash / 8 MB OPI PSRAM) | `ESP32-WROOM-32` (4 MB Flash) |
| **Arayüz** | Headless **SiberBox Web Dashboard** *(+ opsiyonel 4" ST7796S 480×320 + XPT2046)* | Headless **WebUI** |
| **USB & BadUSB** | Native USB-C (`GPIO19/20`), USB-OTG HID BadUSB | USB-C + `CH340C` |
| **Sub-GHz (CC1101)** | Yeşil 2×4 SMA dişi header (ayrı RF SPI bus) | 2×4 dişi header (VSPI) |
| **2.4 GHz (NRF24L01+)** | 2×4 dişi header + yerel 47 µF (1206) | 2×4 dişi header + yerel 47 µF (1206) |
| **NFC / RFID (PN532)** | 4-pin I2C header | 4-pin I2C header |
| **FM Radio (Si4713)** | 5-pin I2C + RST header (opsiyonel) | I2C üzerinden opsiyonel |
| **IR TX / RX** | Transistörlü IR LED + VS1838B | Transistörlü IR LED + VS1838B |
| **Depolama** | microSD (ayrı SPI bus) + LittleFS | microSD (VSPI) + LittleFS |
| **Bildirim & Güç** | WS2812B RGB LED, Pasif Buzzer, `AP2114H-3.3` LDO, TP4056 + Load-Sharing + Pil ADC (`Sertec 803035` Li-Po uyumlu) | Durum LED'i, Pasif Buzzer, TP4056 + Pil ADC |
| **PlatformIO Hedefi** | `siberbox-s3` / `siberbox-s3-st7796s` | `siberbox-lite` |

---

## Hızlı Başlangıç & Kurulum (PlatformIO / `god` Menü)

```bash
# SiberBox-S3 (Ekransız / Headless Web Dashboard)
pio run -e siberbox-s3 -t upload

# SiberBox-S3 + 4" ST7796S (480x320) + XPT2046 Dokunmatik Ekran
pio run -e siberbox-s3-st7796s -t upload

# SiberBox-Lite (ESP32-WROOM-32, 4 MB Flash)
pio run -e siberbox-lite -t upload
```

Windows geliştiricileri için otomatik COM port seçicili **PlatformIO + ESP-IDF terminal menüsü** ([scripts/god.ps1](./scripts/god.ps1) — detaylı rehber: [scripts/GOD_MENU.md](./scripts/GOD_MENU.md)) dahildir:

```powershell
# Repoyu klonladıktan sonra doğrudan proje klasöründe çalıştır:
.\god

# (Opsiyonel) Herhangi bir klasörden direkt `god` yazabilmek için 1 kez kur:
powershell -ExecutionPolicy Bypass -File .\scripts\install-god.ps1
```

Hazır derlenen tek dosya `.bin` çıktısı (`SiberBox-<env>.bin`) `esptool.py` ile doğrudan yazdırılabilir:

```bash
esptool.py --port COMx write_flash 0x0000 SiberBox-siberbox-s3.bin
```

---

## SiberBox Web Dashboard & Bağlantı Bilgileri

Headless sürümler açılışta **SiberKonsey neon temalı mobil Web Dashboard** sunucusunu otomatik başlatır:

- **Varsayılan Wi-Fi AP SSID:** `SiberBox`
- **Varsayılan Wi-Fi AP Şifresi:** `siberbox`
- **WebUI Adresi:** `http://siberbox.local` veya `http://172.0.0.1`
- **WebUI Giriş:** Kullanıcı `admin` / Şifre `siberbox`
- **BLE API Yayın Adı:** `SiberBox`

### Dashboard Sekmeleri & API'ler
1. **Panel:** Canlı sistem telemetrisi (`/systeminfo` — RAM, PSRAM, LittleFS/SD, Wi-Fi IP/RSSI, çalışma süresi), **WS2812B RGB LED renk seçici**, Buzzer test, I2C tarama, Uyku/Reboot.
2. **Wi-Fi (AP+STA & Koklama):**
   - **Wi-Fi / Hotspot'a Bağlan (`POST /api/wifi/connect`):** Ev Wi-Fi veya telefon Hotspot'una `AP+STA` modda bağlanarak **telefonun internetini kesmeden** `siberbox.local` ve AI erişimi sağlar.
   - **Canlı Wi-Fi Tarayıcı (`GET /api/wifiscan`):** Tek dokunuşla tarama, SSID otomatik doldurma, `.log` raporu indirme ve **Paket Kokla (Sniffer) / ARP Tara**.
3. **RF & IR:** Canlı cihaz çıktı terminali (`/api/log`) + CC1101 Sub-GHz (`Frekans Tara`, `433.92/315 MHz Dinle`, `Test`), IR (`Oku`, `NEC TX`), NFC PN532 (`Oku`, `Bilgi`, `Klonla`, `Test`) ve **BadUSB hızlı çalıştırıcı**.
4. **AI Asistan (OpenRouter Ücretsiz Modeller / Gemini / OpenAI):**
   - Varsayılan **OpenRouter (`openrouter/free` + canlı `:free` model listesi yenileme)** ile tarayıcıda saklanan API anahtarı üzerinden sohbet, **Son Çıktıyı Yorumlat**, Wi-Fi/RF/IR/NFC analizi ve AI'ın ürettiği komutları tek tıkla **`SiberBox'ta Çalıştır`**.
5. **Dosyalar & Konsol:** SD/LittleFS dosya yöneticisi, yerleşik kod editörü, canlı seri konsol, çıktıyı **telefona `.log` indirme** ve **cihaza (`/logs/`) kaydetme (`POST /api/log/save`)**.

---

## Özellikler

- **Wi-Fi:** Tarama, AP+STA, Evil Portal, RAW Sniffer, Handshake yakalama, ARP/Host tarama, Telnet, SSH, WireGuard, Responder, Wardriving
- **Bluetooth (BLE):** BLE Scan, BadBLE (DuckyScript), BLE Keyboard, iBeacon, BLE Suite & Sniffer, BLE API
- **Sub-GHz RF (CC1101):** Sinyal okuma/kaydetme, Replay, Spektrum analizörü, özel protokol desteği
- **2.4 GHz (NRF24L01+):** 2.4 GHz spektrum ve analiz araçları
- **NFC / RFID (PN532):** Kart okuma, klonlama, NDEF yazma, dump kaydetme/yükleme, 125 kHz / Chameleon desteği
- **IR (Kızılötesi):** TV-B-Gone, IR alıcı/kaydedici, NEC / Samsung / RC5 / RC6 / Sony protokolleri
- **BadUSB & Scripts:** Native USB-OTG HID (S3), DuckyScript desteği ve dahili JavaScript yorumlayıcı
- **Wire Tools:** UART Terminal, I2C tarayıcı & register okuma/yazma, SPI flash tanıma, JTAG tarayıcı, Süreklilik testi
- **Loglama & AI:** Canlı `/api/log` ring-buffer akışı, tek tıkla telefona `.log` indirme veya SD/LittleFS `/logs/` kaydı, OpenRouter ücretsiz AI analizi

---

## Lisans & Yasal Uyarı

Bu proje **AGPL-3.0** lisansı ile dağıtılır; üçüncü parti kütüphane ve açık kaynak atıfları için [LICENSE](./LICENSE) ve [THIRD_PARTY.md](./THIRD_PARTY.md) dosyalarına bakınız.

**Yasal Uyarı:** SiberBox yalnızca yetkili güvenlik testleri, donanım araştırmaları ve eğitim amaçları için geliştirilmiştir. Açık izninizin bulunmadığı ağ, cihaz veya sistemlerde kullanılması yasaktır; tüm sorumluluk kullanıcıya aittir.
