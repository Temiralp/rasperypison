# 🥧 Restoran Printer Service

**Tam Otomatik MQTT → USB Termal Yazıcı Sistemi**

Raspberry Pi üzerinde çalışan, MQTT'den gelen siparişleri otomatik olarak USB termal yazıcıda yazdıran servis.

---

## ✨ ÖZELLİKLER

- ✅ **Otomatik Yazıcı Algılama**: USB'ye takılan yazıcıyı otomatik bulur
- ✅ **Plug & Play**: Manuel kurulum gerektirmez (SD kart imajı ile)
- ✅ **Watchdog Sistemi**: Yazıcı kopsa bile otomatik yeniden bağlanır
- ✅ **Otomatik Başlatma**: Sistem açılışında otomatik başlar
- ✅ **Crash Recovery**: Hata durumunda kendini yeniden başlatır
- ✅ **MQTT Entegrasyonu**: HiveMQ Cloud ile güvenli bağlantı
- ✅ **Türkçe Karakter Desteği**: Tam Türkçe karakter desteği
- ✅ **Zero Configuration**: Hiçbir ayar gerektirmez

---

## 🚀 HIZLI KURULUM (Raspberry Pi'de)

### Yöntem 1: Tek Komut ile Kurulum

```bash
# Projeyi kopyala
cd ~
# (Projeyi buraya kopyalayın veya git clone yapın)

# Kurulum
cd restoran-printer
chmod +x install.sh
./install.sh
```

**Hepsi bu kadar!** ✅ Sistem çalışıyor!

### Yöntem 2: Hazır SD Kart İmajı (ÖNERİLEN)

Detaylar için: [SD-KART-IMAJI-HAZIRLAMA.md](SD-KART-IMAJI-HAZIRLAMA.md)

1. İmajı SD karta yaz
2. Pi'ye tak
3. Yazıcıyı USB'ye tak
4. **Bitti!** 🎉

---

## 📋 GEREKSİNİMLER

### Donanım:
- Raspberry Pi (3/4/5 veya Zero 2 W)
- USB Termal Yazıcı (ESC/POS uyumlu)
- SD Kart (16GB+)
- Güç Adaptörü (5V 2.5A+)

### Yazılım:
- Raspberry Pi OS (Lite yeterli)
- Node.js 14+ ve NPM
- Internet bağlantısı (MQTT için)

---

## 📦 PROJE YAPISI

```
restoran-printer/
├── config/
│   └── printer.json          # Yazıcı ayarları (opsiyonel)
├── services/
│   └── printer.js            # Yazıcı servisi (otomatik algılama)
├── templates/
│   └── (gelecek: fiş şablonları)
├── index.js                  # Ana servis (MQTT + Printer)
├── install.sh                # Otomatik kurulum scripti
├── uninstall.sh              # Kaldırma scripti
├── restoran-printer.service  # Systemd servisi
├── SD-KART-IMAJI-HAZIRLAMA.md # SD kart imajı rehberi
├── package.json              # NPM bağımlılıkları
└── README.md                 # Bu dosya
```

---

## ⚙️ YAPILANDIRMA

### config/printer.json (Opsiyonel)

```json
{
  "type": "epson",           // veya "star"
  "width": 48,               // 58mm=32, 80mm=48 karakter
  "characterSet": "TURKEY",  // Türkçe karakter desteği
  "enabled": true,           // Yazıcı aktif mi?
  "testPrintOnStart": false, // Başlangıçta test fişi bas
  "options": {
    "timeout": 5000          // Bağlantı timeout (ms)
  }
}
```

**NOT:** Bu dosya olmasa bile sistem çalışır! Otomatik default ayarları kullanır.

### MQTT Ayarları

`index.js` dosyasında:

```javascript
const MQTT_CONFIG = {
  host: 'YOUR_BROKER.hivemq.cloud',
  port: 8883,
  protocol: 'mqtts',
  username: 'pi_restoran',
  password: 'YOUR_PASSWORD',
  // ...
};
```

---

## 🖨️ DESTEKLENEN YAZICILAR

Tüm **ESC/POS** uyumlu termal yazıcılar desteklenir:

- ✅ Epson TM serisi (TM-T20, TM-T82, vb.)
- ✅ Star Micronics
- ✅ Citizen
- ✅ GOOJPRT, Xprinter, Rongta vb. (USB termal yazıcılar)

---

## 📊 SERVİS YÖNETİMİ

### Durum Kontrol:
```bash
sudo systemctl status restoran-printer
```

### Logları Görüntüle:
```bash
sudo journalctl -u restoran-printer -f
```

### Servisi Yeniden Başlat:
```bash
sudo systemctl restart restoran-printer
```

### Servisi Durdur:
```bash
sudo systemctl stop restoran-printer
```

### Servisi Başlat:
```bash
sudo systemctl start restoran-printer
```

---

## 🔍 SORUN GİDERME

### Yazıcı Bulunamıyor

```bash
# USB portlarını kontrol et
ls -la /dev/usb/
ls -la /dev/ttyUSB*

# İzin kontrolü
groups
# "lp" grubu görünmeli

# İzin ver
sudo usermod -a -G lp pi
newgrp lp
```

### MQTT Bağlanamıyor

```bash
# İnternet kontrolü
ping -c 4 8.8.8.8

# MQTT şifresi kontrolü
cat ~/restoran-printer/index.js | grep password
```

### Servis Başlamıyor

```bash
# Manuel çalıştır (hataları gör)
cd ~/restoran-printer
node index.js

# Paketleri kontrol et
npm install
```

### Türkçe Karakterler Bozuk

`config/printer.json`:
```json
{
  "characterSet": "TURKEY"
}
```

---

## 📝 FİŞ FORMATI

Adisyon fişi içeriği:

```
================================
     RESTORAN ADI
================================
Sipariş No: 1234
Tarih: 17/12/2024
Saat: 15:30
Tip: Paket/Masa/Gel-Al
--------------------------------
ÜRÜNLER
--------------------------------
1. Hamburger x2      180.00 TL
2. Kola x1            30.00 TL
--------------------------------
                TOPLAM: 210.00 TL
================================
    Afiyet Olsun!
================================
```

---

## 🔄 GÜNCELLEME

```bash
cd ~/restoran-printer

# Yeni dosyaları kopyala veya git pull

# Yeniden kur
./install.sh

# Servisi yeniden başlat
sudo systemctl restart restoran-printer
```

---

## 🗑️ KALDIRMA

```bash
cd ~/restoran-printer
chmod +x uninstall.sh
./uninstall.sh
```

---

## 🎯 KULLANIM SENARYOSU

1. **Restoran sahibi sipariş oluşturur** (Mobil uygulama/Web)
2. **Uygulama MQTT'ye mesaj gönderir**
3. **Raspberry Pi mesajı alır**
4. **Yazıcı otomatik bulunur**
5. **Adisyon fişi yazdırılır** ✅

**Hiçbir manuel işlem yok!**

---

## 📞 DESTEK

Sorun yaşıyorsanız:

1. Logları kontrol edin: `sudo journalctl -u restoran-printer -n 50`
2. Manuel test yapın: `cd ~/restoran-printer && node index.js`
3. Yazıcı testi: `echo "TEST" > /dev/usb/lp0`

---

## 📄 LİSANS

Bu proje kendi dahili kullanımınız içindir.

---

## 🎉 TEŞ

EKKÜRLER

Raspberry Pi ve Node.js topluluğuna teşekkürler! 🙏

---

**Versiyon:** 1.0.0  
**Son Güncelleme:** 17 Aralık 2024  
**Durum:** ✅ Üretim Hazır

