#!/bin/bash

################################################################################
# Restoran Printer Service - Kaldırma Scripti
################################################################################

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "  🗑️  RESTORAN PRINTER SERVICE - KALDIRMA"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Onay iste
read -p "Servisi kaldırmak istediğinizden emin misiniz? (evet/hayır): " confirm
if [ "$confirm" != "evet" ]; then
    echo "İptal edildi."
    exit 0
fi

echo ""
echo -e "${BLUE}[1/4]${NC} 🛑 Servis durduruluyor..."
sudo systemctl stop restoran-printer.service || true
echo "      ✅ Servis durduruldu"

echo ""
echo -e "${BLUE}[2/4]${NC} 🔓 Otomatik başlatma devre dışı bırakılıyor..."
sudo systemctl disable restoran-printer.service || true
echo "      ✅ Otomatik başlatma kapatıldı"

echo ""
echo -e "${BLUE}[3/4]${NC} 🗑️  Service dosyası siliniyor..."
sudo rm -f /etc/systemd/system/restoran-printer.service
echo "      ✅ Service dosyası silindi"

echo ""
echo -e "${BLUE}[4/4]${NC} 🔄 Systemd yeniden yükleniyor..."
sudo systemctl daemon-reload
echo "      ✅ Systemd yenilendi"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo -e "  ${GREEN}✅ KALDIRMA TAMAMLANDI!${NC}"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "📂 Proje dosyaları hala mevcut:"
echo "   $(pwd)"
echo ""
echo "Tamamen silmek için: rm -rf $(pwd)"
echo ""

