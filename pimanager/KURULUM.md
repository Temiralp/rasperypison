# 🚀 Raspberry Pi Yazıcı Sistemi - Kurulum Kılavuzu

Bu döküman Raspberry Pi'yi restorana göndermeden önce yapılması gerekenleri içerir.

## ✅ Kurulum Öncesi Kontrol Listesi

### Donanım
- [ ] Raspberry Pi (model: _______)
- [ ] SD Kart (en az 8GB)
- [ ] Güç adaptörü (5V 3A)
- [ ] Termal yazıcı (USB)
- [ ] USB Kablosu

### Yazılım Gereksinimleri
- [ ] Raspberry Pi OS (Lite veya Desktop)
- [ ] Node.js kurulu (v14 veya üzeri)
- [ ] RaspAP kurulu
- [ ] Git kurulu

---

## 📦 Adım 1: Temel Sistem Kurulumu

```bash
# Sistem güncelle
sudo apt update && sudo apt upgrade -y

# Node.js kur (eğer yoksa)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Git kur
sudo apt install -y git

# Node.js versiyonunu kontrol et
node --version  # v18.x.x
npm --version   # 9.x.x
```

---

## 🌐 Adım 2: RaspAP Kurulumu

```bash
# RaspAP'i kur
curl -sL https://install.raspap.com | bash

# Kurulum sırasında:
# - Install admin interface? → Yes
# - Install OpenVPN? → No (isteğe bağlı)
# - Install WireGuard? → No (isteğe bağlı)
# - Reboot? → Yes

# Pi yeniden başlayacak
```

**RaspAP Varsayılan Bilgileri:**
- WiFi SSID: `raspi-webgui`
- WiFi Şifresi: `ChangeMe`
- Web Paneli: `http://10.3.141.1`
- Admin Kullanıcı: `admin`
- Admin Şifre: `secret`

⚠️ **Önemli:** Bu bilgileri mutlaka değiştir!

---

## 📥 Adım 3: PiManager Kurulumu

```bash
# Projeyi klonla veya kopyala
cd ~
git clone https://github.com/KULLANICIADIN/pi.git
# VEYA
# SD karta kopyala

# pimanager klasörüne git
cd ~/pimanager

# Servislere npm install
cd scanprinter
npm install

cd ../printdata
npm install
```

---

## 🖨️ Adım 4: Yazıcı Modu Sistemi Kurulumu

```bash
cd ~/pimanager/raspap-addon
sudo bash install.sh
```

Kurulum tamamlandığında:
```
✅ KURULUM TAMAMLANDI!

📱 Kullanım:
   1. Tarayıcıda açın: http://10.3.141.1/printer-mode.php
   2. Mod seçin (KASA, MUTFAK, PAKETLEME, DEFAULT)
   3. Kaydet'e basın
```

---

## ⚙️ Adım 5: Config Dosyalarını Düzenle

### scanprinter/config.json
```json
{
  "port": 3001,
  "scanInterval": 10000,
  "printerConfig": {
    "type": "epson",
    "width": 48,
    "characterSet": "PC857_TURKISH"
  },
  "ports": [
    "/dev/usb/lp0",
    "/dev/usb/lp1",
    "/dev/ttyUSB0"
  ]
}
```

### printdata/config.json
```json
{
  "mqtt": {
    "host": "MQTT_BROKER_ADRESI",
    "port": 8883,
    "protocol": "mqtts",
    "username": "KULLANICI_ADI",
    "password": "SIFRE",
    "clientId": "pi_printdata",
    "topic": "restaurant/orders/new"
  },
  "scanprinter": {
    "url": "http://localhost:3001"
  },
  "duplicateTimeout": 3600000
}
```

⚠️ **Önemli:** MQTT bilgilerini güncelle!

---

## 🔧 Adım 6: Systemd Servislerini Kur

```bash
# Servis dosyalarını kopyala
sudo cp ~/pimanager/systemd/scanprinter.service /etc/systemd/system/
sudo cp ~/pimanager/systemd/printdata.service /etc/systemd/system/

# Daemon'u yenile
sudo systemctl daemon-reload

# Servisleri etkinleştir (boot'ta başlasın)
sudo systemctl enable scanprinter
sudo systemctl enable printdata

# Servisleri başlat
sudo systemctl start scanprinter
sudo systemctl start printdata

# Durumu kontrol et
sudo systemctl status scanprinter
sudo systemctl status printdata
```

✅ Her ikisi de `active (running)` olmalı!

---

## 🧪 Adım 7: Test

### 7.1 Yazıcı Bağlantısı
```bash
# Yazıcı durumunu kontrol et
curl http://localhost:3001/status

# Çıktı:
# {"connected":true,"port":"/dev/usb/lp0"}
```

### 7.2 Mod Sistemi
```bash
# Modu kontrol et
cat /boot/printer-mode.txt
# Çıktı: DEFAULT

# Mod değiştir
echo "MUTFAK" | sudo tee /boot/printer-mode.txt

# Servisi restart et
sudo systemctl restart printdata

# Logları kontrol et
sudo journalctl -u printdata -n 20
# [MODE] 🎯 Yazıcı Modu: MUTFAK görünmeli
```

### 7.3 Web Arayüzü
1. Telefonu RaspAP WiFi'sine bağla
2. Tarayıcıda aç: `http://10.3.141.1/printer-mode.php`
3. Mod değiştir ve kaydet
4. ✅ "Mod başarıyla değiştirildi" mesajı görmeli

### 7.4 Test Siparişi
```bash
# Windows'tan veya başka bilgisayardan
node test-order.js

# Pi'de logları izle
sudo journalctl -u printdata -f

# Görmeli:
# [MQTT] 📨 YENİ MESAJ!
# [ORDER] 🎯 SİPARİŞ TESPİT EDİLDİ!
# [MODE] 🎯 Mod: MUTFAK
# [PRINT] ✅ FİŞ BAŞARIYLA YAZDIRILDI!
```

---

## 🏪 Adım 8: Restoran Özelleştirmesi

### 8.1 Restoran Bilgilerini Güncelle

`printdata/index.js` dosyasında:
```javascript
// buildDefaultReceipt fonksiyonunda:
{ type: 'text', value: 'RESTORAN ADI' },  // ← Buraya restoran adını yaz
{ type: 'text', value: 'Adres: Buraya yazın' },  // ← Restoran adresi
{ type: 'text', value: 'Tel: +90 XXX XXX XX XX' },  // ← Restoran telefonu
```

### 8.2 RaspAP WiFi Bilgilerini Değiştir
1. `http://10.3.141.1` aç
2. Hotspot → Wireless Options
3. SSID: `RestoranAdi-Yazici` (örn: `MehmetinYeri-Mutfak`)
4. Şifre: Güçlü bir şifre belirle
5. Save

### 8.3 Yazıcı Modunu Ayarla
1. `http://10.3.141.1/printer-mode.php` aç
2. Restoranın ihtiyacına göre seç:
   - Kasada kullanılacaksa → **KASA**
   - Mutfakta kullanılacaksa → **MUTFAK**
   - Paketleme/Kurye masasında → **PAKETLEME**
   - Genel kullanım → **TAM FİŞ**
3. Kaydet

---

## 📦 Adım 9: Gönderim Öncesi Final Kontrol

### Kontrol Listesi:
- [ ] Tüm servisler çalışıyor (`systemctl status`)
- [ ] Yazıcı bağlı ve test edildi
- [ ] Mod sistemi çalışıyor
- [ ] Test siparişi başarıyla basıldı
- [ ] RaspAP şifresi değiştirildi
- [ ] WiFi SSID özelleştirildi
- [ ] Restoran bilgileri güncellendi
- [ ] MQTT bağlantısı test edildi

### Son Testler:
```bash
# 1. Servisler
sudo systemctl status scanprinter printdata
# Her ikisi de active (running)

# 2. Boot'ta başlatılıyor mu?
sudo systemctl is-enabled scanprinter
sudo systemctl is-enabled printdata
# Her ikisi de "enabled"

# 3. Loglar temiz mi?
sudo journalctl -u printdata -n 50
# Hata mesajı olmamalı

# 4. Yazıcı
curl http://localhost:3001/status
# {"connected":true}

# 5. Mod
cat /boot/printer-mode.txt
# Doğru mod yazıyor mu?
```

---

## 📱 Adım 10: Restoranda Kurulum

### Pi'yi Götürdükten Sonra:

1. **Pi'yi kur:**
   - Yazıcıyı USB'ye bağla
   - Güç kablosunu tak
   - Yeşil LED yanana kadar bekle (~60 saniye)

2. **WiFi'ye bağla:**
   - Telefon ile RaspAP WiFi'sine bağlan
   - `http://10.3.141.1` aç
   - Login: admin / secret (veya değiştirdiysen)
   - WiFi → Client Settings → Restoran WiFi'sini seç
   - Şifreyi gir → Save

3. **Kontrol et:**
   - Pi otomatik olarak WiFi'ye bağlanacak
   - 1-2 dakika bekle
   - Logları kontrol et (SSH ile)

4. **Test siparişi:**
   - Sistemden test siparişi gönder
   - Fiş basılmalı
   - Doğru modda mı kontrol et

---

## 🆘 Sorun Giderme

### Yazıcı bağlanmıyor:
```bash
# USB cihazlarını listele
lsusb
# Yazıcı görünüyor mu?

# Yazıcı portlarını kontrol et
ls -la /dev/usb/lp*
ls -la /dev/ttyUSB*

# Servisi restart et
sudo systemctl restart scanprinter

# Manuel tarama
curl -X POST http://localhost:3001/scan
```

### Servis başlamıyor:
```bash
# Hata loglarını gör
sudo journalctl -u printdata -n 100

# Manuel başlat (test için)
cd ~/pimanager/printdata
node index.js
```

### MQTT bağlanmıyor:
```bash
# Config'i kontrol et
cat ~/pimanager/printdata/config.json

# Internet bağlantısını kontrol et
ping google.com

# Logları izle
sudo journalctl -u printdata -f
```

---

## 📞 Destek

Sorun yaşarsan:
1. Logları kontrol et: `sudo journalctl -u printdata -f`
2. Yazıcı durumunu kontrol et: `curl http://localhost:3001/status`
3. Servisleri restart et: `sudo systemctl restart scanprinter printdata`

---

## ✅ Başarılı Kurulum!

Pi başarıyla kuruldu ve çalışıyor! 🎉

**Özet:**
- ✅ Yazıcı bağlı ve çalışıyor
- ✅ Servisler otomatik başlıyor
- ✅ Mod sistemi aktif
- ✅ RaspAP web paneli aktif
- ✅ MQTT bağlantısı çalışıyor
- ✅ Test siparişi başarılı

**Kullanım:**
- Mod değiştirmek için: `http://10.3.141.1/printer-mode.php`
- RaspAP paneli: `http://10.3.141.1`
- Logları izlemek için: `sudo journalctl -u printdata -f`

