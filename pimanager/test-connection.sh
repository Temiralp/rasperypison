#!/bin/bash

###############################################################################
# Yazıcı Bağlantı Test Script'i
# USB ve Network yazıcı durumunu kontrol eder
###############################################################################

echo ""
echo "═══════════════════════════════════════════════════"
echo "  🔍 Yazıcı Bağlantı Testi"
echo "═══════════════════════════════════════════════════"
echo ""

# Renk kodları
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: USB Portları
echo "📋 Test 1: USB Portları"
echo "───────────────────────────────────────────────────"
if ls /dev/usb/lp* >/dev/null 2>&1; then
    echo -e "${GREEN}✅ USB portları bulundu:${NC}"
    ls -la /dev/usb/lp* 2>/dev/null | awk '{print "   "$9}'
else
    echo -e "${YELLOW}⚠️  USB port bulunamadı${NC}"
fi

if ls /dev/ttyUSB* >/dev/null 2>&1; then
    echo -e "${GREEN}✅ TTY USB portları:${NC}"
    ls -la /dev/ttyUSB* 2>/dev/null | awk '{print "   "$9}'
fi

echo ""

# Test 2: USB Cihazları (lsusb)
echo "📋 Test 2: USB Cihazları"
echo "───────────────────────────────────────────────────"
if command -v lsusb &> /dev/null; then
    lsusb | grep -i "printer\|epson\|star\|bixolon\|citizen" || echo "Yazıcı bulunamadı"
else
    echo "lsusb yüklü değil (sudo apt install usbutils)"
fi

echo ""

# Test 3: scanprinter Servisi
echo "📋 Test 3: scanprinter Servisi"
echo "───────────────────────────────────────────────────"
if systemctl is-active --quiet scanprinter; then
    echo -e "${GREEN}✅ scanprinter çalışıyor${NC}"
    echo "   Son loglar:"
    sudo journalctl -u scanprinter -n 5 --no-pager | tail -5
else
    echo -e "${RED}❌ scanprinter çalışmıyor${NC}"
    echo "   Başlatmak için: sudo systemctl start scanprinter"
fi

echo ""

# Test 4: API Status
echo "📋 Test 4: API Durumu"
echo "───────────────────────────────────────────────────"
if command -v curl &> /dev/null; then
    STATUS=$(curl -s http://localhost:3001/status 2>/dev/null)
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ API çalışıyor${NC}"
        echo "$STATUS" | python3 -m json.tool 2>/dev/null || echo "$STATUS"
    else
        echo -e "${RED}❌ API'ye bağlanılamadı${NC}"
    fi
else
    echo "curl yüklü değil"
fi

echo ""

# Test 5: Network Yazıcı (eğer config'de varsa)
echo "📋 Test 5: Network Yazıcı"
echo "───────────────────────────────────────────────────"

# Config'den IP'yi oku
CONFIG_FILE="$(dirname "$0")/scanprinter/config.json"
if [ -f "$CONFIG_FILE" ]; then
    PRINTER_IP=$(grep -o '"printerIP"[[:space:]]*:[[:space:]]*"[^"]*"' "$CONFIG_FILE" | cut -d'"' -f4)
    PRINTER_PORT=$(grep -o '"port"[[:space:]]*:[[:space:]]*[0-9]*' "$CONFIG_FILE" | grep -v "3001" | awk '{print $NF}')
    
    if [ ! -z "$PRINTER_IP" ]; then
        echo "Config'de network yazıcı: $PRINTER_IP:$PRINTER_PORT"
        
        # Ping testi
        if ping -c 1 -W 2 "$PRINTER_IP" >/dev/null 2>&1; then
            echo -e "${GREEN}✅ Yazıcıya ping atılabiliyor${NC}"
        else
            echo -e "${RED}❌ Yazıcıya ping atılamıyor${NC}"
        fi
        
        # Port testi (nc varsa)
        if command -v nc &> /dev/null; then
            if nc -zv -w 2 "$PRINTER_IP" "$PRINTER_PORT" 2>&1 | grep -q "succeeded\|open"; then
                echo -e "${GREEN}✅ Port $PRINTER_PORT açık${NC}"
            else
                echo -e "${RED}❌ Port $PRINTER_PORT kapalı${NC}"
            fi
        fi
    else
        echo -e "${YELLOW}⚠️  Config'de network IP bulunamadı${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  Config dosyası bulunamadı${NC}"
fi

echo ""
echo "═══════════════════════════════════════════════════"
echo "  ✅ Test Tamamlandı"
echo "═══════════════════════════════════════════════════"
echo ""
echo "💡 Sonraki Adımlar:"
echo "   - Sorun varsa: sudo journalctl -u scanprinter -f"
echo "   - Manuel tarama: curl -X POST http://localhost:3001/scan"
echo "   - Test yazdırma: node test-order.js (Windows'tan)"
echo ""

