# 💾 SD KART İMAJI HAZIRLAMA REHBERİ

Bu rehber, hazır bir SD kart imajı oluşturmak için adım adım talimatları içerir.  
Bu imajı tüm Raspberry Pi'lere yazarak **sıfır kurulum** ile sistemi çalıştırabilirsiniz.

---

## 🎯 HEDEF

```
SD Kartı Yaz → Pi'ye Tak → Yazıcıyı Tak → ÇALIŞIR! ✅
```

---

## 📋 GEREKLİ ARAÇLAR

- **Bir adet Raspberry Pi** (Master Pi - imaj hazırlamak için)
- **SD Kart** (16GB veya daha büyük, Class 10 önerilir)
- **SD Kart Okuyucu** (bilgisayara takmak için)
- **Balena Etcher** veya **Raspberry Pi Imager** (imaj yazmak için)
- **Win32 Disk Imager** (Windows'ta imaj oluşturmak için)

---

## 🔧 ADIM 1: Master Pi Hazırlama

### 1.1. Temiz Raspberry Pi OS Kur

```bash
# Raspberry Pi Imager kullanarak Raspberry Pi OS Lite kur
# (GUI gereksiz, hafif olsun)

# İlk açılışta:
- Hostname: restoran-printer
- Kullanıcı: pi
- Şifre: [Güvenli bir şifre belirle]
- WiFi: [İsteğe bağlı, network kurulumu için]
- SSH: Etkinleştir
```

### 1.2. Sistemi Güncelle

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y git nodejs npm
```

### 1.3. Projeyi Kur

```bash
# Projeyi home dizinine kopyala
cd ~
# Git clone veya SCP ile projeyi aktar

# Kurulumu yap
cd ~/restoran-printer
chmod +x install.sh
./install.sh

# Servisi durdur (imaj hazırlanırken çalışmasın)
sudo systemctl stop restoran-printer
```

### 1.4. Gereksiz Dosyaları Temizle

```bash
# Önbellek temizliği
sudo apt clean
sudo apt autoremove -y

# Bash history temizle
history -c
cat /dev/null > ~/.bash_history

# Log dosyalarını temizle
sudo rm -rf /var/log/*
sudo rm -rf /tmp/*

# SSH host keys'leri sil (her Pi'de yeniden oluşsun)
sudo rm -f /etc/ssh/ssh_host_*
```

### 1.5. İlk Açılışta Yapılacakları Ayarla

SSH host keys'leri yeniden oluşturmak için:

```bash
# /etc/rc.local dosyasını düzenle
sudo nano /etc/rc.local

# Şunu ekle (exit 0'dan önce):
```

```bash
# SSH host keys yoksa oluştur
test -f /etc/ssh/ssh_host_rsa_key || dpkg-reconfigure openssh-server

# Restoran printer servisini başlat
systemctl start restoran-printer.service

exit 0
```

### 1.6. Pi'yi Kapat

```bash
sudo shutdown -h now
```

---

## 💾 ADIM 2: SD Kart İmajı Oluşturma

### Windows'ta:

1. **SD kartı çıkar** ve bilgisayara tak
2. **Win32 Disk Imager** indir ve çalıştır
   - https://sourceforge.net/projects/win32diskimager/
3. **Read** seçeneğini kullan
   - Device: SD kartın sürücüsü (örn: E:)
   - Image File: `restoran-printer-master.img` (kayıt yeri)
4. **Read** butonuna bas ve bekle (15-30 dakika)
5. İmaj hazır! 🎉

### Linux/Mac'te:

```bash
# SD kartın device adını bul
lsblk

# İmajı oluştur (örnek: /dev/sdb)
sudo dd if=/dev/sdb of=~/restoran-printer-master.img bs=4M status=progress

# Sıkıştır (daha küçük olsun)
gzip ~/restoran-printer-master.img
```

---

## 📝 ADIM 3: İmajı Yeni SD Kartlara Yazma

### 3.1. Balena Etcher ile (En Kolay)

1. **Balena Etcher** indir: https://www.balena.io/etcher/
2. **Flash from file**: `restoran-printer-master.img` seç
3. **Select target**: Yeni SD kartı seç
4. **Flash!** butonuna bas
5. Tamamlandı! SD kartı çıkar.

### 3.2. Raspberry Pi Imager ile

1. **Raspberry Pi Imager** aç
2. **Choose OS** → **Use custom** → İmajı seç
3. **Choose Storage** → SD kartı seç
4. **Write** butonuna bas

### 3.3. Komut satırı ile (Linux/Mac)

```bash
# SD kartın device adını bul
lsblk

# İmajı yaz (DİKKATLİ OL! Doğru device'ı seç)
sudo dd if=~/restoran-printer-master.img of=/dev/sdb bs=4M status=progress

# Sync et
sudo sync
```

---

## 🚀 ADIM 4: Kullanıma Hazır!

### Yeni Bir Restoran İçin:

1. **SD kartı yaz** (yukarıdaki adımlar)
2. **SD kartı Pi'ye tak**
3. **Pi'yi başlat** (güç kablosunu tak)
4. **Yazıcıyı USB'ye tak**
5. **Bekle** (2-3 dakika)
6. **Sipariş gönder** → Fiş yazdırılır! ✅

**Hiçbir manuel işlem yok!** 🎉

---

## 🔧 İLERİ SEVİYE: WiFi Otomatik Kurulumu

Her restoran için WiFi ayarını otomatik yapmak isterseniz:

### wpa_supplicant.conf Dosyası

SD kartın **boot** bölümüne `wpa_supplicant.conf` dosyası ekleyin:

```
country=TR
ctrl_interface=DIR=/var/run/wpa_supplicant GROUP=netdev
update_config=1

network={
    ssid="RESTORAN_WIFI_ADI"
    psk="RESTORAN_WIFI_SIFRESI"
    key_mgmt=WPA-PSK
}
```

**VEYA:** Ethernet kablosu kullanın (daha stabil).

---

## 📊 KONTROL VE TEST

### Yeni SD Kartı Test Etme:

```bash
# Pi'ye SSH yap
ssh pi@restoran-printer.local

# Servis durumu
sudo systemctl status restoran-printer

# Logları izle
sudo journalctl -u restoran-printer -f

# Yazıcı var mı kontrol et
ls -la /dev/usb/

# Test yazısı
echo "TEST" > /dev/usb/lp0
```

---

## 🎉 SONUÇ

Artık elinizde **hazır SD kart imajı** var!

### Bu İmajla:
- ✅ Sınırsız sayıda Pi'ye kurulum yapabilirsiniz
- ✅ Her Pi aynı şekilde çalışır
- ✅ Restoran hiçbir şey yapmaz, sadece takar
- ✅ Güncelleme gelince tek bir Pi'de test edip yeni imaj oluşturursunuz

### Saklama:
- İmajı güvenli bir yere kaydedin
- Yedek alın (Cloud storage önerilir)
- Versiyon numarası verin: `restoran-printer-v1.0.img`

---

## 📞 SORUN GİDERME

### Yazıcı çalışmıyor:
```bash
sudo journalctl -u restoran-printer -n 50
```

### MQTT bağlanmıyor:
```bash
# İnternet bağlantısını kontrol et
ping -c 4 google.com

# Broker şifresini kontrol et
cat ~/restoran-printer/index.js | grep password
```

### Servis başlamıyor:
```bash
# Manuel başlat ve hataları gör
cd ~/restoran-printer
node index.js
```

---

## 🔄 GÜNCELLEME YAPMA

Yeni özellik eklendiğinde:

1. Bir Master Pi'de güncellemeleri test et
2. Çalışıyorsa yeni imaj oluştur
3. Yeni versiyonu dağıt

```bash
# Master Pi'de:
cd ~/restoran-printer
git pull  # veya yeni dosyaları kopyala
./install.sh
sudo systemctl restart restoran-printer

# Test et, sorun yoksa yeni imaj oluştur
```

---

## ✅ ÖZET

**Tek Sefer:**
- Master Pi hazırla
- İmaj oluştur

**Her Restoran İçin:**
- İmajı SD karta yaz
- Tak ve çalıştır

**Sonuç: %100 Otomatik Sistem!** 🎉

