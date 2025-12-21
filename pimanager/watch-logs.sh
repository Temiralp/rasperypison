#!/bin/bash

###############################################################################
# Canlı Log İzleme Script'i
# Tüm servislerin loglarını renkli ve düzenli gösterir
###############################################################################

clear
echo "════════════════════════════════════════════════════════════"
echo "  🔴 CANLI LOG İZLEME - BAŞLATILIYOR..."
echo "════════════════════════════════════════════════════════════"
echo ""
echo "📋 İzlenen Servisler:"
echo "   - scanprinter (Yazıcı bağlantı)"
echo "   - printdata   (Sipariş yazdırma)"
echo ""
echo "💡 İpuçları:"
echo "   - CTRL+C ile durdur"
echo "   - Sipariş göndermek için: Windows'tan 'node test-order.js'"
echo ""
echo "════════════════════════════════════════════════════════════"
echo ""
sleep 2

# Son 20 satır + canlı izle
sudo journalctl -u scanprinter -u printdata -n 20 -f --output=short-iso

