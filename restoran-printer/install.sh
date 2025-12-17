#!/bin/bash

################################################################################
# Restoran Printer Service - Otomatik Kurulum Scripti
# Bu script her şeyi otomatik kurar: npm paketleri, izinler, systemd servisi
################################################################################

set -e  # Hata durumunda dur

# Renkler
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Başlık
echo ""
echo "═══════════════════════════════════════════════════════════"
echo "  🥧 RESTORAN PRINTER SERVICE - KURULUM"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Root kontrolü
if [ "$EUID" -eq 0 ]; then 
   echo -e "${RED}❌ Bu scripti root olarak çalıştırmayın!${NC}"
   echo -e "${YELLOW}💡 Şu şekilde çalıştırın: ./install.sh${NC}"
   exit 1
fi

# Dizin kontrolü
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo -e "${BLUE}[1/8]${NC} 📂 Dizin kontrol ediliyor..."
echo "      Konum: $SCRIPT_DIR"

# Node.js kontrolü
echo ""
echo -e "${BLUE}[2/8]${NC} 🔍 Node.js kontrol ediliyor..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js bulunamadı!${NC}"
    echo -e "${YELLOW}💡 Node.js kurmak için:${NC}"
    echo "      curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -"
    echo "      sudo apt-get install -y nodejs"
    exit 1
fi
echo "      ✅ Node.js: $(node --version)"
echo "      ✅ NPM: $(npm --version)"

# NPM paketlerini kur
echo ""
echo -e "${BLUE}[3/8]${NC} 📦 NPM paketleri kuruluyor..."
npm install
echo "      ✅ Paketler kuruldu"

# Kullanıcıyı lp grubuna ekle (yazıcı erişimi için)
echo ""
echo -e "${BLUE}[4/8]${NC} 👤 Kullanıcı izinleri ayarlanıyor..."
if groups $USER | grep -q '\blp\b'; then
    echo "      ✅ Kullanıcı zaten 'lp' grubunda"
else
    echo "      Kullanıcı 'lp' grubuna ekleniyor..."
    sudo usermod -a -G lp $USER
    echo "      ✅ Kullanıcı 'lp' grubuna eklendi"
    echo -e "${YELLOW}      ⚠️  Değişikliklerin aktif olması için oturum kapatıp açın veya: newgrp lp${NC}"
fi

# Dizin izinlerini düzenle
echo ""
echo -e "${BLUE}[5/8]${NC} 🔐 Dizin izinleri ayarlanıyor..."
chmod +x index.js
echo "      ✅ index.js çalıştırılabilir yapıldı"

# Config dosyası kontrolü
echo ""
echo -e "${BLUE}[6/8]${NC} ⚙️  Config dosyası kontrol ediliyor..."
if [ ! -f "config/printer.json" ]; then
    echo "      Config dosyası oluşturuluyor..."
    mkdir -p config
    cat > config/printer.json <<EOF
{
  "type": "epson",
  "width": 48,
  "characterSet": "TURKEY",
  "enabled": true,
  "testPrintOnStart": false,
  "options": {
    "timeout": 5000
  }
}
EOF
    echo "      ✅ Config dosyası oluşturuldu"
else
    echo "      ✅ Config dosyası mevcut"
fi

# Systemd servisini kur
echo ""
echo -e "${BLUE}[7/8]${NC} 🚀 Systemd servisi kuruluyor..."

# Service dosyasını kopyala
sudo cp restoran-printer.service /etc/systemd/system/
echo "      ✅ Service dosyası kopyalandı"

# Systemd'yi yeniden yükle
sudo systemctl daemon-reload
echo "      ✅ Systemd yeniden yüklendi"

# Servisi etkinleştir (otomatik başlatma)
sudo systemctl enable restoran-printer.service
echo "      ✅ Servis otomatik başlatma için etkinleştirildi"

# Servisi başlat
sudo systemctl start restoran-printer.service
echo "      ✅ Servis başlatıldı"

# Durum kontrolü
echo ""
echo -e "${BLUE}[8/8]${NC} 📊 Servis durumu kontrol ediliyor..."
sleep 2
if sudo systemctl is-active --quiet restoran-printer.service; then
    echo -e "      ${GREEN}✅ Servis ÇALIŞIYOR!${NC}"
else
    echo -e "      ${RED}⚠️  Servis durumu belirsiz${NC}"
fi

# Özet
echo ""
echo "═══════════════════════════════════════════════════════════"
echo -e "  ${GREEN}✅ KURULUM TAMAMLANDI!${NC}"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "📋 KULLANIM:"
echo ""
echo "  • Servis durumu:      sudo systemctl status restoran-printer"
echo "  • Logları görüntüle:  sudo journalctl -u restoran-printer -f"
echo "  • Servisi durdur:     sudo systemctl stop restoran-printer"
echo "  • Servisi başlat:     sudo systemctl start restoran-printer"
echo "  • Servisi yeniden başlat: sudo systemctl restart restoran-printer"
echo ""
echo "🖨️  SİSTEM:"
echo ""
echo "  • Yazıcı otomatik algılanacak (USB takılınca)"
echo "  • Sistem açılışında otomatik başlayacak"
echo "  • MQTT'den gelen siparişler otomatik yazdırılacak"
echo ""
echo "📝 ÖNEMLİ:"
echo ""
echo "  • Yazıcıyı USB'ye takın"
echo "  • Sistem otomatik algılayacak ve yazdırmaya hazır olacak"
echo ""
echo "═══════════════════════════════════════════════════════════"
echo ""
echo -e "${GREEN}Artık yazıcınızı takın ve sipariş gönderin! 🎉${NC}"
echo ""

