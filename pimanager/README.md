# 🖨️ Pi Manager - Modüler Yazıcı Yönetim Sistemi

## 📁 Proje Yapısı

```
pimanager/
├── scanprinter/     # Yazıcı Tarama & Bağlantı Servisi
│   ├── index.js
│   ├── package.json
│   └── config.json
│
└── printdata/       # MQTT & Yazdırma Servisi
    ├── index.js
    ├── package.json
    └── config.json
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

## 🚀 Kurulum

### 1. Her iki servise npm install:

```bash
cd pimanager/scanprinter
npm install

cd ../printdata
npm install
```

### 2. Config dosyalarını düzenle:

- `scanprinter/config.json` - Yazıcı ayarları
- `printdata/config.json` - MQTT ayarları

### 3. Çalıştır:

**Terminal 1 - scanprinter:**
```bash
cd pimanager/scanprinter
node index.js
```

**Terminal 2 - printdata:**
```bash
cd pimanager/printdata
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
- ✅ **Bakım Kolay**: Her servisi ayrı güncelleyebilirsin
- ✅ **Test Kolay**: Her servisi ayrı test edebilirsin
- ✅ **Genişletilebilir**: Yeni servisler eklenebilir
- ✅ **HTTP API**: Diğer uygulamalardan kullanılabilir

## 🧪 Test

### scanprinter testi:
```bash
# Durum kontrol
curl http://localhost:3001/status

# Health check
curl http://localhost:3001/health

# Manuel tarama
curl -X POST http://localhost:3001/scan
```

### printdata testi:
```bash
# Windows'tan test siparişi gönder
node test-order.js
```

