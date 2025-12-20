#!/bin/bash

# Pi Manager Kurulum Script'i

echo "════════════════════════════════════════════════════════════"
echo "   🖨️  Pi Manager Kurulum"
echo "════════════════════════════════════════════════════════════"
echo ""

# Root kontrolü
if [ "$EUID" -ne 0 ]; then 
  echo "❌ Bu script'i 'sudo' ile çalıştırın!"
  exit 1
fi

# 1. NPM install
echo "[1/5] 📦 NPM paketleri kuruluyor..."
cd /home/pi/pimanager/scanprinter
sudo -u pi npm install
echo "✅ scanprinter paketleri kuruldu"

cd /home/pi/pimanager/printdata
sudo -u pi npm install
echo "✅ printdata paketleri kuruldu"
echo ""

# 2. Service dosyalarını kopyala
echo "[2/5] 📄 Service dosyaları kopyalanıyor..."
cp /home/pi/pimanager/systemd/scanprinter.service /etc/systemd/system/
cp /home/pi/pimanager/systemd/printdata.service /etc/systemd/system/
echo "✅ Service dosyaları kopyalandı"
echo ""

# 3. Systemd reload
echo "[3/5] 🔄 Systemd reload..."
systemctl daemon-reload
echo "✅ Systemd reload tamamlandı"
echo ""

# 4. Servisleri enable et
echo "[4/5] ⚙️  Servisler aktif ediliyor..."
systemctl enable scanprinter.service
systemctl enable printdata.service
echo "✅ Servisler aktif edildi"
echo ""

# 5. Servisleri başlat
echo "[5/5] 🚀 Servisler başlatılıyor..."
systemctl start scanprinter.service
sleep 2
systemctl start printdata.service
echo "✅ Servisler başlatıldı"
echo ""

# Durum kontrolü
echo "════════════════════════════════════════════════════════════"
echo "   ✅ KURULUM TAMAMLANDI!"
echo "════════════════════════════════════════════════════════════"
echo ""
echo "📊 Servis Durumları:"
echo ""
systemctl status scanprinter.service --no-pager -l | head -5
echo ""
systemctl status printdata.service --no-pager -l | head -5
echo ""
echo "📋 Log İzleme:"
echo "   sudo journalctl -u scanprinter -f"
echo "   sudo journalctl -u printdata -f"
echo ""
echo "🔧 Servis Yönetimi:"
echo "   sudo systemctl restart scanprinter"
echo "   sudo systemctl restart printdata"
echo "   sudo systemctl stop scanprinter printdata"
echo ""



