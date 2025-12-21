# 🚀 Hızlı Başlangıç Kılavuzu

5 dakikada sistem kurulumu!

---

## 📋 WINDOWS'TAN (Kod Hazırlama)

```powershell
# 1. GitHub'a push yap
cd "c:\Users\seman\OneDrive\Masaüstü\pi\pimanager"
git add .
git commit -m "USB ve Network printer otomatik tespit sistemi eklendi"
git push origin main
```

✅ Kod GitHub'da!

---

## 🔧 RASPBERRY Pi'DE (Kurulum)

```bash
# 1. SSH ile bağlan
ssh pi@PI_IP_ADRESI

# 2. Kodu çek
cd ~/pi/pimanager
git pull origin main

# 3. RaspAP eklentisini kur (ilk defa ise)
cd raspap-addon
sudo bash install.sh

# 4. Config düzenle (Network printer varsa)
nano scanprinter/config.json
# "printerIP": "192.168.1.100"  ← Yazıcının IP'sini yaz

# 5. Servisleri restart et
sudo systemctl restart scanprinter printdata

# 6. Durumu kontrol et
curl http://localhost:3001/status
```

---

## ✅ Test

### Hızlı Test:

```bash
# USB veya Network bağlantısını test et
bash test-connection.sh
```

### Manuel Test:

```bash
# 1. Mod kontrolü
cat /boot/printer-mode.txt

# 2. Yazıcı durumu
curl http://localhost:3001/status

# 3. Logları izle
sudo journalctl -u printdata -f
```

### Windows'tan Test Siparişi:

```powershell
node test-order.js
```

---

## 🎯 Mod Değiştirme

### Tarayıcıdan (Önerilen):

```
1. http://192.168.50.1 aç
2. Dashboard'da "Yazıcı Modu" kartı
3. Dropdown'dan mod seç
4. Kaydet
```

### SSH'dan:

```bash
echo "MUTFAK" | sudo tee /boot/printer-mode.txt
sudo systemctl restart printdata
```

---

## 🆘 Sorun mu Var?

```bash
# Tam durum raporu
curl http://localhost:3001/status | python3 -m json.tool

# Servis logları
sudo journalctl -u scanprinter -n 50
sudo journalctl -u printdata -n 50

# Manuel tarama
curl -X POST http://localhost:3001/scan
```

---

## 📚 Detaylı Dokümantasyon

- **README.md** - Genel sistem dokümantasyonu
- **KURULUM.md** - Sıfırdan kurulum kılavuzu
- **NETWORK-PRINTER.md** - Network printer detaylı kurulum
- **raspap-addon/README.md** - RaspAP eklentisi

---

## ✅ Başarılı Kurulum Kontrolü

Tüm bunlar çalışıyorsa hazır:

- [ ] `git pull` başarılı
- [ ] `curl http://localhost:3001/status` çalışıyor
- [ ] `"connected": true` görünüyor
- [ ] `"mode": "usb"` veya `"network"` görünüyor
- [ ] RaspAP dashboard'da "Yazıcı Modu" kartı var
- [ ] Mod değiştirme çalışıyor
- [ ] Test siparişi basılıyor

🎉 **Sistem Hazır!**

