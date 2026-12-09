# SiberBox

**SiberBox**, ESP32-S3 ve ESP32 tabanlı, **ekransız (Headless WebUI)** veya opsiyonel **4" dokunmatik ekran** ile çalışabilen açık kaynaklı, modüler siber güvenlik araştırma donanımı ve firmware projesidir.

- **Repo:** [github.com/nopain61/siberbox](https://github.com/nopain61/siberbox)
- **Topluluk & Eğitim:** [siberkonsey.com](https://siberkonsey.com)
- **Donanım & PCB Dokümantasyonu:** [pcbs/SiberBox/README.md](./pcbs/SiberBox/README.md)

---

## Donanım Ailesi (70 × 50 mm, Elle Lehimlenebilir)

Tüm RF, NFC, FM, GPS ve ekran modülleri standart **2.54 mm soketlerle tak-çalıştır** bağlanır; pasif bileşenler elle lehimlemeye uygun **0805** (NRF24 47 µF kondansatörü **1206**) kılıftadır.

| Özellik | **SiberBox-S3 (Full)** | **SiberBox-Lite (Hafif)** |
|---|---|---|
| **MCU** | `ESP32-S3-WROOM-1-N16R8` (16 MB Flash / 8 MB OPI PSRAM) | `ESP32-WROOM-32` (4 MB Flash) |
| **Arayüz** | Headless **WebUI** *(+ opsiyonel 4" ST7796S 480×320 + XPT2046)* | Headless **WebUI** |
| **USB & BadUSB** | Native USB-C (`GPIO19/20`), USB-OTG HID BadUSB | USB-C + `CH340C` |
| **Sub-GHz (CC1101)** | 2×4 dişi header (ayrı RF SPI bus) | 2×4 dişi header (VSPI) |
| **2.4 GHz (NRF24L01+)** | 2×4 dişi header + yerel 47 µF (1206) | 2×4 dişi header + yerel 47 µF (1206) |
| **NFC / RFID (PN532)** | 4-pin I2C header | 4-pin I2C header |
| **FM Radio (Si4713)** | 5-pin I2C + RST header (opsiyonel) | I2C üzerinden opsiyonel |
| **IR TX / RX** | Transistörlü IR LED + VS1838B | Transistörlü IR LED + VS1838B |
| **Depolama** | microSD (ayrı SPI bus) + LittleFS | microSD (VSPI) + LittleFS |
| **Bildirim & Güç** | WS2812B RGB LED, Pasif Buzzer, TP4056 + Load-Sharing + Pil ADC | Durum LED'i, Pasif Buzzer, TP4056 + Pil ADC |
| **PlatformIO Hedefi** | `siberbox-s3` / `siberbox-s3-st7796s` | `siberbox-lite` |

---

## Hızlı Başlangıç & Kurulum (PlatformIO)

```bash
# SiberBox-S3 (Ekransız / Headless WebUI)
pio run -e siberbox-s3 -t upload

# SiberBox-S3 + 4" ST7796S (480x320) + XPT2046 Dokunmatik Ekran
pio run -e siberbox-s3-st7796s -t upload

# SiberBox-Lite (ESP32-WROOM-32, 4 MB Flash)
pio run -e siberbox-lite -t upload
```

Hazır derlenen tek dosya `.bin` çıktısı (`SiberBox-<env>.bin`) `esptool.py` ile doğrudan yazdırılabilir:

```bash
esptool.py --port COMx write_flash 0x0000 SiberBox-siberbox-s3.bin
```

---

## WebUI & Varsayılan Bağlantı Bilgileri

Headless sürümler açılışta **WebUI** sunucusunu otomatik başlatır:

- **Wi-Fi AP SSID:** `SiberBox`
- **Wi-Fi AP Şifresi:** `siberbox`
- **WebUI Adresi:** `http://siberbox.local` veya `http://172.0.0.1`
- **WebUI Giriş:** Kullanıcı `admin` / Şifre `siberbox`
- **BLE API Yayın Adı:** `SiberBox`

Özel WebUI dosyaları SD kartta veya LittleFS içinde `/SiberBoxWebUI/` dizinine yerleştirilerek özelleştirilebilir.

---

## Özellikler

- **Wi-Fi:** Tarama, AP / STA, Evil Portal, RAW Sniffer, Handshake yakalama, ARP/Host tarama, Telnet, SSH, WireGuard, Responder, Wardriving
- **Bluetooth (BLE):** BLE Scan, BadBLE (DuckyScript), BLE Keyboard, iBeacon, BLE Suite & Sniffer, BLE API
- **Sub-GHz RF (CC1101):** Sinyal okuma/kaydetme, Replay, Spektrum analizörü, özel protokol desteği
- **2.4 GHz (NRF24L01+):** 2.4 GHz spektrum ve analiz araçları
- **NFC / RFID (PN532):** Kart okuma, klonlama, NDEF yazma, dump kaydetme/yükleme, 125 kHz / Chameleon desteği
- **IR (Kızılötesi):** TV-B-Gone, IR alıcı/kaydedici, NEC / Samsung / RC5 / RC6 / Sony protokolleri
- **BadUSB & Scripts:** Native USB-OTG HID (S3), DuckyScript desteği ve dahili JavaScript yorumlayıcı
- **Wire Tools:** UART Terminal, I2C tarayıcı & register okuma/yazma, SPI flash tanıma, JTAG tarayıcı, Süreklilik (Multimetre) testi
- **Dosya & Sistem Yönetimi:** WebUI dosya yöneticisi (SD + LittleFS), yerleşik kod editörü, uzaktan ekran kontrolü (Navigator), Seri CLI

---

## Lisans & Yasal Uyarı

Bu proje **AGPL-3.0** lisansı ile dağıtılır; üçüncü parti kütüphane ve açık kaynak atıfları için [LICENSE](./LICENSE) ve [THIRD_PARTY.md](./THIRD_PARTY.md) dosyalarına bakınız.

**Yasal Uyarı:** SiberBox yalnızca yetkili güvenlik testleri, donanım araştırmaları ve eğitim amaçları için geliştirilmiştir. Açık izninizin bulunmadığı ağ, cihaz veya sistemlerde kullanılması yasaktır; tüm sorumluluk kullanıcıya aittir.
