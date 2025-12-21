# 🌐 Network Printer Kurulum Kılavuzu

Bu kılavuz, Raspberry Pi'yi **POS sistemi ile paylaşımlı** yazıcı ortamında nasıl kullanacağınızı anlatır.

---

## 🎯 Hedef

```
[POS Sistemi] ----\
                   \
                    [Network/Yazıcı] --> Tek yazıcı, iki sistem!
                   /
[Raspberry Pi] ----/
```

**Amaç:** Tek yazıcıyı hem POS hem Pi kullanacak, çakışma olmayacak!

---

## ✅ Ön Gereksinimler

### Yazıcıda Olması Gerekenler:

- [ ] **Ethernet portu** (RJ45 kablo girişi) **VEYA**
- [ ] **WiFi modülü** (bazı yazıcılarda)

**Kontrol:** Yazıcının arkasına bak, Ethernet girişi var mı?

### Yazıcı Modeli Örnekleri:

#### ✅ Destekleyen Yazıcılar (Ethernet/WiFi var):
- Epson TM-T20II Ethernet
- Epson TM-T88VI
- Star TSP143IIIW LAN
- Star TSP654II
- Bixolon SRP-350plusIII Ethernet
- Citizen CT-S310II Ethernet

#### ❌ Desteklemeyen (Sadece USB):
- Epson TM-T20 (temel model)
- XPrinter 80mm (temel modeller)
- Rongta RP80 (temel)

---

## 🔧 ADIM 1: Yazıcıyı Network'e Bağla

### Yöntem A: Yazıcı Menüsünden (Önerilen)

```
1. Yazıcının butonlarını kullan
2. Setup/Config menüsüne gir
3. Network Settings bul
4. Ayarlar:
   - DHCP: Enable (router otomatik IP verir)
     VEYA
   - Static IP: 192.168.1.100
   - Subnet Mask: 255.255.255.0
   - Gateway: 192.168.1.1 (router IP'si)
5. Save/Apply → Yazıcı yeniden başlar
6. Test Configuration yazdır → IP adresini göreceksin
```

### Yöntem B: Web Arayüzünden

Bazı yazıcılarda web arayüzü var:

```
1. Yazıcıyı USB ile bilgisayara bağla
2. Yazıcı yardımcı yazılımını kur (CD veya siteden)
3. Network ayarlarını yap
4. Yazıcıyı router'a Ethernet kablosu ile bağla
```

### Yöntem C: Router'dan

```
1. Yazıcıyı DHCP Enable ile router'a bağla
2. Router admin paneline gir (192.168.1.1)
3. Connected Devices → Yazıcının IP'sini gör
4. DHCP Reservation → IP'yi sabitlet
   MAC: XX:XX:XX:XX:XX:XX
   IP: 192.168.1.100
```

---

## 🔧 ADIM 2: Yazıcının IP'sini Öğren

### Test Yazdırması Yap:

Çoğu yazıcıda self-test/configuration page var:

```
1. Yazıcıyı kapat
2. FEED butonuna basılı tut
3. Yazıcıyı aç
4. 5 saniye basılı tut
5. Test sayfası basılır
6. Network Configuration bölümünü bul:
   IP Address: 192.168.1.100
```

### Ping Testi:

```bash
# Router'a bağlı bir bilgisayardan
ping 192.168.1.100

# Cevap geliyorsa yazıcı online
```

---

## 🔧 ADIM 3: Pi Config'i Güncelle

```bash
# Pi'de SSH ile
cd ~/pi/pimanager/scanprinter
sudo nano config.json
```

**Şunu güncelle:**

```json
{
  "connectionPriority": ["usb", "network"],
  
  "network": {
    "enabled": true,
    "printerIP": "192.168.1.100",  // ← Yazıcının IP'si
    "port": 9100,
    "protocol": "raw"
  }
}
```

**Kaydet:** `CTRL+X` → `Y` → `Enter`

---

## 🔧 ADIM 4: Servisi Restart ve Test

```bash
# Servisi restart et
sudo systemctl restart scanprinter

# 5 saniye bekle
sleep 5

# Durumu kontrol et
curl http://localhost:3001/status
```

**Beklenen çıktı:**

```json
{
  "connected": true,
  "mode": "network",
  "details": {
    "network": {
      "available": true,
      "ip": "192.168.1.100",
      "port": 9100
    }
  }
}
```

✅ **"mode": "network"** görüyorsan başarılı!

---

## 🧪 ADIM 5: Test Yazdırması

### Windows'tan Test Siparişi:

```powershell
cd "c:\Users\seman\OneDrive\Masaüstü\pi\pimanager"
node test-order.js
```

### Pi'de Logları İzle:

```bash
sudo journalctl -u printdata -f
```

**Görmeli:**
```
[MQTT] 📨 YENİ MESAJ!
[ORDER] 🎯 SİPARİŞ TESPİT EDİLDİ!
[CHECK] 🔍 Yazıcı durumu kontrol ediliyor...
[CHECK] ✅ Yazıcı hazır!
[PRINT] 🌐 Network üzerinden yazdırılıyor...
[PRINT] ✅ FİŞ BAŞARIYLA YAZDIRILDI!
```

✅ Fiş basıldıysa sistem çalışıyor!

---

## 🔄 POS Sistemi Entegrasyonu

### POS'a Network Printer Ekleme:

#### Genel Adımlar (Çoğu POS için):

```
1. POS yazılımı aç
2. Ayarlar → Yazıcılar → Yeni Yazıcı Ekle
3. Tip: Network Printer
4. Bağlantı:
   - Protokol: RAW / Socket / ESC-POS
   - IP Adresi: 192.168.1.100
   - Port: 9100
5. Test Yazdırması Yap
6. Kaydet
```

#### Windows Tabanlı POS:

```
1. Kontrol Paneli → Cihazlar ve Yazıcılar
2. Yazıcı Ekle → Network Yazıcı
3. Manuel Ayarlar:
   - Protocol: RAW
   - IP: 192.168.1.100
   - Port: 9100
4. Driver: Generic / ESC-POS
5. Test Page
```

#### Android Tablet POS:

```
1. POS App → Settings → Printers
2. Add Network Printer
3. IP: 192.168.1.100
4. Port: 9100
5. Test Print
```

---

## 🎉 Başarılı Kurulum Testi

### Her İki Sistemden de Yazdır:

**1. POS'tan yazdır:**
```
POS → Network → Yazıcı → ✅ Basıldı
```

**2. Hemen ardından Pi'den yazdır:**
```powershell
node test-order.js
```

**3. Yazıcıda göreceksin:**
```
[POS Fişi Basılıyor...]
[5 saniye]
[Pi Fişi Basılıyor...]
```

✅ İkisi de sırayla bastıysa → **Sistem çalışıyor!**

---

## 🔍 Sorun Giderme

### Yazıcının IP'si Değişti:

```bash
# Router'dan yeni IP'yi öğren
# Pi config'i güncelle
sudo nano ~/pi/pimanager/scanprinter/config.json

# printerIP'yi güncelle
# Servisi restart et
sudo systemctl restart scanprinter
```

### POS Network Printer Görmüyor:

```
Sorun: POS yazılımı network printer desteklemiyor

Çözüm:
1. USB Print Server al (TP-Link TL-PS110U)
2. Yazıcıyı Print Server'a bağla
3. Hem POS hem Pi Print Server IP'sine bağlanır
```

### İki Taraftan da Yazdırınca Karışıyor:

```
Sorun: Yazıcı çoklu interface desteklemiyor

Test:
1. POS'u USB'den çıkar
2. Sadece Pi'den yazdır → Çalışıyor mu?
3. POS'u USB'ye tak
4. Hem POS hem Pi'den yazdır → Çalışıyor mu?

Eğer hayır:
- Yazıcı tek interface modunda
- Çözüm: İkinci yazıcı al veya her ikisini Ethernet'e al
```

---

## 📊 Mod Karşılaştırması

| Özellik | USB Mod | Network Mod |
|---------|---------|-------------|
| Hız | ⭐⭐⭐⭐⭐ En hızlı | ⭐⭐⭐⭐ Hızlı |
| Paylaşım | ❌ Sadece Pi | ✅ POS + Pi |
| Kablo | USB (kısa) | Ethernet (uzun) |
| Mesafe | Max 5m | Max 100m |
| Kurulum | Tak-çalıştır | IP ayarı gerekir |

---

## 💡 Öneriler

### ✅ Network Printer Ne Zaman Kullanılır:

1. **POS ile paylaşımlı kullanım gerekiyorsa**
2. **Uzak mesafe** (yazıcı 5m+ uzakta)
3. **Birden fazla Pi** aynı yazıcıya yazdıracaksa
4. **Merkezi yazıcı** (restoran ortasında)

### ✅ USB Ne Zaman Kullanılır:

1. **Tek sistem** (sadece Pi kullanacak)
2. **Yakın mesafe** (Pi yanında)
3. **En hızlı performans** gerekiyorsa
4. **Basit kurulum** istiyorsan

---

## 🎯 Sonuç

**scanprinter servisi otomatik tespit eder:**
- USB varsa → USB kullan
- USB yoksa → Network kullan
- İkisi de yoksa → Hata ver

**Sen sadece config'e IP yazarsın, gerisi otomatik!** 🚀

