# 🖨️ Pi Manager - Modüler Yazıcı Yönetim Sistemi

## 📁 Proje Yapısı

```
pimanager/
├── scanprinter/     # Yazıcı Tarama & Bağlantı Servisi
│   ├── index.js
│   ├── package.json
│   └── config.json
│
├── printdata/       # MQTT & Yazdırma Servisi
│   ├── index.js
│   ├── package.json
│   └── config.json
│
├── raspap-addon/    # RaspAP Yazıcı Modu Eklentisi
│   ├── printer-mode.php
│   ├── install.sh
│   └── README.md
│
├── printer-mode.txt # Varsayılan mod dosyası şablonu
└── test-order.js    # Test siparişi gönderme
```

## 🎯 Mimari

### scanprinter (Port: 3001)
- **USB ve Network yazıcı desteği** (otomatik tespit)
- Yazıcıları sürekli tarar ve bağlantıyı yönetir
- HTTP API sağlar
- Watchdog sistemi ile otomatik yeniden bağlanma ve mod geçişi
- Öncelik bazlı bağlantı (USB → Network veya tersi)

### printdata
- MQTT'den sipariş dinler
- scanprinter API'sine yazıcı durumunu sorar
- Fişleri yazdırır
- Duplicate kontrolü yapar
- **Mod bazlı yazdırma** (KASA, MUTFAK, PAKETLEME, DEFAULT)

### raspap-addon
- RaspAP'e entegre edilebilen web arayüzü
- Yazıcı modunu telefondan değiştirme
- `/boot/printer-mode.txt` dosyasını yönetir

## 🔌 Yazıcı Bağlantı Tipleri

scanprinter servisi **otomatik olarak** yazıcıyı bulur ve bağlanır:

### **USB Mod**
```
[Raspberry Pi] --USB--> [Yazıcı]
```
- Yazıcı USB kablosu ile Pi'ye takılı
- Otomatik tespit edilir (`/dev/usb/lp0`)
- En hızlı ve direkt bağlantı

### **Network Mod**
```
[Raspberry Pi] --WiFi/LAN--> [Router] --Ethernet--> [Yazıcı]
```
- Yazıcıda Ethernet veya WiFi var
- `config.json`'da IP adresi belirtilir
- Birden fazla cihaz aynı yazıcıya yazdırabilir
- **POS sistemi ile paylaşımlı kullanım için ideal!**

### **Otomatik Mod Seçimi**

scanprinter öncelik sırasına göre otomatik bağlanır:

```
1. USB kontrol et → Bulundu mu?
   ✅ EVET → USB modunda çalış
   ❌ HAYIR → 2. adıma geç

2. Network kontrol et → Bulundu mu?
   ✅ EVET → Network modunda çalış
   ❌ HAYIR → Yazıcı yok (hata)
```

**Watchdog:** Her 30 saniyede kontrol eder. USB takılırsa/çıkarsa otomatik geçiş yapar.

---

## 🎯 Yazıcı Modları (Fiş Tipleri)

Her Raspberry Pi 4 farklı mod da çalışabilir:

### 🏪 KASA Modu
Sadece ödeme ve toplam bilgileri:
- Müşteri bilgileri
- Ödeme tipi
- Toplam tutar
- Ürün listesi (basit)

### 👨‍🍳 MUTFAK Modu
Sadece hazırlık bilgileri:
- Sipariş numarası (büyük)
- Ürünler (detaylı)
- Seçenekler (sos, boy, vb.)
- Hazırlık notları
- **Fiyat bilgisi YOK**

### 📦 PAKETLEME Modu
Sadece teslimat bilgileri:
- Müşteri adı ve telefon
- Teslimat adresi (detaylı)
- Ürün listesi (basit)
- Ödeme tipi

### 📋 TAM FİŞ (DEFAULT)
Tüm bilgiler:
- Restoran bilgileri
- Tüm sipariş detayları
- Tüm müşteri/adres bilgileri
- Tüm ürün detayları

## 🚀 Kurulum

### 1. Servis Kurulumu

```bash
# Her iki servise npm install
cd ~/pimanager/scanprinter
npm install

cd ~/pimanager/printdata
npm install
```

### 2. Yazıcı Modu Kurulumu (RaspAP Eklentisi)

```bash
cd ~/pimanager/raspap-addon
sudo bash install.sh
```

Bu script şunları yapar:
- ✅ `printer-mode.php` sayfasını RaspAP'e kopyalar
- ✅ `/boot/printer-mode.txt` dosyasını oluşturur (DEFAULT)
- ✅ Gerekli izinleri ayarlar

### 3. Config Dosyalarını Düzenle

#### scanprinter/config.json - Yazıcı Bağlantısı

```json
{
  "connectionPriority": ["usb", "network"],  // Önce USB, sonra Network dene
  
  "usb": {
    "enabled": true,  // USB desteği aktif
    "ports": ["/dev/usb/lp0", "/dev/usb/lp1"]
  },
  
  "network": {
    "enabled": true,  // Network desteği aktif
    "printerIP": "192.168.1.100",  // Yazıcının IP adresi
    "port": 9100  // RAW printing portu
  }
}
```

**USB Yazıcı:** Yazıcı USB ile Pi'ye bağlıysa otomatik bulunur.

**Network Yazıcı:** 
- Yazıcı Ethernet/WiFi ile network'e bağlıysa IP adresini `printerIP`'ye yaz
- Yazıcının IP'sini öğrenmek için: Router admin panelinden veya yazıcı ayarlarından

**Öncelik Sistemi:**
- `["usb", "network"]` → Önce USB dener, yoksa Network
- `["network", "usb"]` → Önce Network dener, yoksa USB

#### printdata/config.json - MQTT Ayarları

- `printdata/config.json` - MQTT broker bilgileri

### 4. Mod Ayarlama (3 Yöntem)

#### Yöntem 1: Telefondan (Önerilen)
1. Telefonu RaspAP WiFi'sine bağla
2. Tarayıcıda aç: `http://10.3.141.1/printer-mode.php`
3. Mod seç ve kaydet

#### Yöntem 2: SD Kart (Elle)
1. Pi'yi kapat, SD kartı çıkar
2. `boot/printer-mode.txt` dosyasını düzenle
3. İçine yaz: `KASA`, `MUTFAK`, `PAKETLEME` veya `DEFAULT`

#### Yöntem 3: SSH
```bash
echo "MUTFAK" | sudo tee /boot/printer-mode.txt
```

### 5. Servisleri Başlat

**Systemd ile (Önerilen):**
```bash
# Systemd servislerini kopyala
sudo cp systemd/scanprinter.service /etc/systemd/system/
sudo cp systemd/printdata.service /etc/systemd/system/

# Başlat
sudo systemctl daemon-reload
sudo systemctl enable scanprinter printdata
sudo systemctl start scanprinter printdata
```

**Manuel test için:**
```bash
# Terminal 1
cd ~/pimanager/scanprinter
node index.js

# Terminal 2
cd ~/pimanager/printdata
node index.js
```

## 📡 API Endpoints (scanprinter)

- `GET /status` - Yazıcı durumu
- `GET /health` - Health check
- `POST /print` - Fiş yazdır
- `POST /scan` - Manuel tarama

## 🔧 Systemd Servisleri

### scanprinter.service:
```bash
sudo nano /etc/systemd/system/scanprinter.service
```

```ini
[Unit]
Description=ScanPrinter Service
After=network.target

[Service]
ExecStart=/usr/bin/node /home/pi/pimanager/scanprinter/index.js
WorkingDirectory=/home/pi/pimanager/scanprinter
Restart=always
RestartSec=10
User=pi

[Install]
WantedBy=multi-user.target
```

### printdata.service:
```bash
sudo nano /etc/systemd/system/printdata.service
```

```ini
[Unit]
Description=PrintData Service
After=network.target scanprinter.service
Requires=scanprinter.service

[Service]
ExecStart=/usr/bin/node /home/pi/pimanager/printdata/index.js
WorkingDirectory=/home/pi/pimanager/printdata
Restart=always
RestartSec=10
User=pi

[Install]
WantedBy=multi-user.target
```

### Servisleri Başlat:
```bash
sudo systemctl daemon-reload
sudo systemctl enable scanprinter printdata
sudo systemctl start scanprinter printdata

# Logları izle
sudo journalctl -u scanprinter -f
sudo journalctl -u printdata -f
```

## ✅ Avantajlar

- ✅ **Modüler**: Her servis bağımsız çalışır
- ✅ **Mod Bazlı**: Her Pi farklı tipte fiş basabilir
- ✅ **Kolay Ayar**: Telefonla mod değiştirilebilir
- ✅ **Bakım Kolay**: Her servisi ayrı güncelleyebilirsin
- ✅ **Test Kolay**: Her servisi ayrı test edebilirsin
- ✅ **Genişletilebilir**: Yeni servisler eklenebilir
- ✅ **HTTP API**: Diğer uygulamalardan kullanılabilir
- ✅ **Offline Çalışır**: Internet olmadan da ayarlanabilir

## 🎨 Örnek Kullanım Senaryoları

### Senaryo 1: Küçük Restoran
- **1 Pi:** DEFAULT modda (kasa + mutfak + paketleme)
- Tek yazıcı her şeyi yazdırır

### Senaryo 2: Orta Boy Restoran
- **Pi 1:** KASA modda (kasada)
- **Pi 2:** MUTFAK modda (mutfakta)
- **Pi 3:** PAKETLEME modda (kurye masasında)

### Senaryo 3: Büyük Restoran
- **Pi 1:** KASA modda (kasa 1)
- **Pi 2:** KASA modda (kasa 2)
- **Pi 3:** MUTFAK modda (ana mutfak)
- **Pi 4:** MUTFAK modda (pizza fırını)
- **Pi 5:** PAKETLEME modda (paket servis)
- **Pi 6:** DEFAULT modda (yönetim ofisi)

## 💡 Kullanım Senaryoları

### **Senaryo 1: Sadece USB Yazıcı**
```
Kurulum:
- Yazıcıyı USB ile Pi'ye bağla
- Pi otomatik bulur
- USB modunda çalışır

Config:
"connectionPriority": ["usb", "network"]
```

### **Senaryo 2: Sadece Network Yazıcı**
```
Kurulum:
- Yazıcıyı router'a Ethernet ile bağla
- config.json'a IP yaz
- Pi otomatik bulur
- Network modunda çalışır

Config:
"network": {
  "printerIP": "192.168.1.100"
}
```

### **Senaryo 3: POS + Pi (Paylaşımlı)**
```
[POS Sistemi] ----\
                   \
                    [Network] --> [Yazıcı (Ethernet)]
                   /
[Raspberry Pi] ----/

Kurulum:
- Yazıcıda Ethernet portu olmalı
- Yazıcıyı router'a bağla
- POS'u network printer olarak ayarla (IP: 192.168.1.100)
- Pi config'e aynı IP'yi yaz
- İkisi de aynı yazıcıya yazdırır (kuyruk sistemi)
```

### **Senaryo 4: İki Yazıcı (USB + Network)**
```
[Pi] --USB--> [Yazıcı 1]  (Online siparişler için)
[Pi] --Network--> [Yazıcı 2]  (POS ile paylaşımlı)

Config:
"connectionPriority": ["usb"]  // USB öncelikli
```

---

## 🔍 Sorun Giderme

### Yazıcı bağlanamıyor (USB veya Network):
```bash
# Yazıcı durumunu kontrol et
curl http://localhost:3001/status

# Detaylı bilgi göreceksin:
# - connected: true/false
# - mode: "usb" veya "network"
# - usb.available, network.available

# Manuel yeniden tarama
curl -X POST http://localhost:3001/scan

# Logları izle
sudo journalctl -u scanprinter -f
```

### Network yazıcı bulunamıyor:
```bash
# Yazıcının IP'sine ping atabilir misin?
ping 192.168.1.100

# Port 9100 açık mı?
nc -zv 192.168.1.100 9100

# Config'i kontrol et
cat ~/pimanager/scanprinter/config.json
```

### USB yazıcı bulunamıyor:
```bash
# USB portları kontrol et
ls -la /dev/usb/lp*
ls -la /dev/ttyUSB*

# Yazıcı takılı mı?
lsusb

# Servisi restart et
sudo systemctl restart scanprinter
```

### Mod değişmiyor (Fiş Tipi):
```bash
# 1. Mod dosyasını kontrol et
cat /boot/printer-mode.txt

# 2. Servisi restart et
sudo systemctl restart printdata

# 3. Logları kontrol et
sudo journalctl -u printdata -n 30
```

### Yanlış format basılıyor:
```bash
# Mod dosyasının içeriği sadece şunlardan biri olmalı:
# KASA, MUTFAK, PAKETLEME, DEFAULT

# Kontrol et:
cat /boot/printer-mode.txt

# Düzelt:
echo "KASA" | sudo tee /boot/printer-mode.txt
sudo systemctl restart printdata
```

### Web sayfası mod değiştiremiyor:
```bash
# Sudo izinlerini kontrol et
sudo cat /etc/sudoers.d/printer-mode

# Yoksa ekle:
cd ~/pimanager/raspap-addon
sudo bash install.sh
```

## 🧪 Test

### 1. Servisleri kontrol et:
```bash
# Durum kontrol
sudo systemctl status scanprinter
sudo systemctl status printdata

# Logları izle
sudo journalctl -u printdata -f
```

### 2. Yazıcı durumu:
```bash
curl http://localhost:3001/status
```

### 3. Mod kontrolü:
```bash
# Mevcut modu göster
cat /boot/printer-mode.txt

# Servis başlatıldığında logda görünmeli:
# [MODE] 🎯 Yazıcı Modu: KASA
```

### 4. Test siparişi gönder:
```bash
# Windows'tan test siparişi gönder
node test-order.js

# Sipariş geldiğinde logda görünmeli:
# [MODE] 🎯 Mod: KASA
# [PRINT] ⏱️  YAZDIRMA BAŞLIYOR...
```

## 🌐 Network Printer Kurulumu

### Yazıcıyı Network'e Bağlama:

#### 1. Yazıcının IP Adresini Ayarla

**A) Yazıcının Kendi Menüsünden:**
```
Yazıcı → Setup/Config → Network Settings
- DHCP: Enable (Otomatik IP) 
  VEYA
- Static IP: 192.168.1.100
- Subnet: 255.255.255.0
- Gateway: 192.168.1.1
```

**B) Router'dan:**
- Yazıcıya sabit IP ata (MAC adresine göre)
- Örnek: 192.168.1.100

#### 2. Pi Config'i Güncelle

```bash
sudo nano ~/pi/pimanager/scanprinter/config.json
```

```json
"network": {
  "enabled": true,
  "printerIP": "192.168.1.100",  // Yazıcının IP'si
  "port": 9100
}
```

#### 3. Test Et

```bash
# Yazıcıya ping at
ping 192.168.1.100

# Port 9100 açık mı?
nc -zv 192.168.1.100 9100

# Servisi restart et
sudo systemctl restart scanprinter

# Durumu kontrol et
curl http://localhost:3001/status
# "mode": "network" görünmeli
```

---

### POS Sistemi ile Paylaşımlı Kullanım:

```
[POS] --USB--> [Yazıcı] <--Ethernet-- [Pi]
          VEYA
[POS] --Ethernet--> [Yazıcı] <--Ethernet-- [Pi]
```

**Avantajlar:**
- ✅ Tek yazıcı, iki sistem
- ✅ Otomatik kuyruk sistemi
- ✅ Çakışma olmaz
- ✅ POS'a dokunmadan kurulum

**Not:** POS'u USB'den çıkarıp Ethernet'e almak isterseniz, POS ayarlarından "Network Printer" olarak aynı IP'yi girin.

---

## 📱 Restoranda Kurulum

### Adım 1: Pi'yi Hazırla
1. Tüm servisleri kur ve test et
2. Yazıcıyı bağla ve test et
3. MQTT bağlantısını test et

### Adım 2: Modunu Ayarla
1. Telefonla RaspAP WiFi'sine bağlan (`10.3.141.1`)
2. Yazıcı Modu sayfasını aç
3. Restoran ihtiyacına göre seç:
   - **Kasada mı?** → KASA
   - **Mutfakta mı?** → MUTFAK
   - **Paketleme/Kurye mı?** → PAKETLEME
   - **Yönetim/Arşiv mi?** → TAM FİŞ

### Adım 3: WiFi'ye Bağla
1. RaspAP arayüzünden restoran WiFi'sine bağla
2. Pi otomatik olarak WiFi'ye bağlanır
3. MQTT bağlantısı kurulur

### Adım 4: Test Et
1. Test siparişi gönder
2. Fişin doğru modda basıldığını kontrol et
3. ✅ Hazır!

## 🔄 Mod Değiştirme (Canlı Sistemde)

Pi çalışırken mod değiştirmek için:

```bash
# 1. Modu değiştir
echo "MUTFAK" | sudo tee /boot/printer-mode.txt

# 2. Servisi restart et
sudo systemctl restart printdata

# 3. Kontrol et
sudo journalctl -u printdata -n 20
# [MODE] 🎯 Yazıcı Modu: MUTFAK görünmeli
```

Veya telefon ile:
1. RaspAP WiFi'sine bağlan
2. `http://10.3.141.1/printer-mode.php` aç
3. Yeni mod seç, kaydet
4. `sudo systemctl restart printdata` (SSH ile)



