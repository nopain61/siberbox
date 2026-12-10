# SiberBox — `god` Terminal Menüsü Rehberi

`god`, **SiberBox** geliştiricileri için **PlatformIO / pioarduino** ve **ESP-IDF** derleme, flashlama, seri monitör, otomatik COM port seçimi ve Git işlemlerini tek bir etkileşimli terminal menüsünde toplayan Windows aracıdır.

- **Ana Script:** [`scripts/god.ps1`](./god.ps1)
- **Kök Başlatıcı (Kurulumsuz):** [`god.cmd`](../god.cmd)
- **Global Kurucu (Opsiyonel):** [`scripts/install-god.ps1`](./install-god.ps1)

---

## 1. Hızlı Başlangıç (Repoyu Klonladıktan Sonra)

### Yöntem A — Kurulumsuz (Doğrudan Proje Klasöründe)
```powershell
git clone https://github.com/nopain61/siberbox.git
cd siberbox
.\god
```

### Yöntem B — Global `god` Komutu (1 Kez Kurulum)
Herhangi bir klasörden sadece `god` yazabilmek için tek seferlik çalıştır:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-god.ps1
```
Ardından yeni bir PowerShell veya CMD penceresi açıp `god` yazman yeterli *(mevcut açık PowerShell penceresinde hemen yüklemek için: `. $PROFILE; god`)*.

---

## 2. Parametre ile Hızlı Başlatma

Hedef kartı ve COM portunu doğrudan komut satırından verebilirsin:

```powershell
# Varsayılan (siberbox-s3) + COM5 sabit
god -Port COM5

# 4" ST7796S ekranlı varyant + COM5
god -Env siberbox-s3-st7796s -Port COM5

# SiberBox-Lite (ESP32-WROOM-32)
god -Env siberbox-lite -Port COM6
```

---

## 3. Menü Seçenekleri

| Tuş | Kategori | İşlev |
|---|---|---|
| **`1`** | PlatformIO | Seçili hedefi derle (`pio run -e <env>`) |
| **`2`** | PlatformIO | Karta yükle / Flashla (`-t upload`) |
| **`3`** | PlatformIO | Derle + Flashla + Serial Monitor (`115200`) |
| **`4`** | PlatformIO | Serial Monitor aç (`115200`) |
| **`5`** | PlatformIO | Build önbelleğini temizle (`-t clean`) |
| **`6`** | PlatformIO | Hedef kartı değiştir (`siberbox-s3`, `siberbox-s3-st7796s`, `siberbox-lite` veya özel) |
| **`7`** | ESP-IDF | ESP-IDF ortamını aktif terminale yükle (`Initialize-Idf.ps1`) |
| **`8`** | ESP-IDF | `idf.py build` |
| **`9`** | ESP-IDF | `idf.py flash monitor` |
| **`10`** | ESP-IDF | `idf.py menuconfig` |
| **`11`** | ESP-IDF | `idf.py fullclean` veya `idf.py erase-flash` |
| **`C`** | Araçlar | Bağlı COM portlarını listele ve seç (USB/ESP32 portları yeşil vurgulanır) |
| **`G`** | Araçlar | `git status` görüntüle, commit mesajı gir ve pushla |
| **`0` / `Q`** | Çıkış | Menüden çık |

> **Akıllı COM Port Koruması:** Bilgisayarda birden fazla COM portu varsa ve port henüz seçilmediyse (`AUTO`), **`2` / `3` / `4` / `9`** seçildiğinde yanlış porta (ör. Bluetooth veya başka bir karta) atmamak için otomatik COM port seçme ekranı açılır.

---

## 4. Otomatik Kurulum Algılama

Script sabit kullanıcı yollarına bağımlı değildir; her bilgisayarda otomatik algılar:
- **PlatformIO / pioarduino:** `%USERPROFILE%\.platformio\penv\Scripts\pio.exe` veya `PATH` üzerindeki `pio`
- **ESP-IDF:** Sırasıyla `%IDF_TOOLS_PATH%`, `C:\Espressif`, `D:\Espressif` ve `%USERPROFILE%\.espressif`

---

## 5. Sık Karşılaşılan Durumlar

- **`Failed to connect to ESP32-S3: No serial data received`:**
  - Karttaki **`BOOT`** tuşuna basılı tut → **`RST`** tuşuna basıp bırak → **`BOOT`**'u bırak → hemen **`2` (Flashla)** seç.
  - Kablo sök-tak yaparak `C` menüsünden doğru COM portunu doğrulayın.
- **PowerShell profili yüklenmiyorsa:**
  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned -Force
  . $PROFILE; god
  ```
