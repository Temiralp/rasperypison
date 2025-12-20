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
- Yazıcıları sürekli tarar ve bağlantıyı yönetir
- HTTP API sağlar
- Watchdog sistemi ile otomatik yeniden bağlanma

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

## 🎯 Yazıcı Modları

Her Raspberry Pi 4 farklı modda çalışabilir:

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

- `scanprinter/config.json` - Yazıcı ayarları
- `printdata/config.json` - MQTT ayarları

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

## 🔍 Sorun Giderme

### Mod değişmiyor:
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



