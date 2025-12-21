# 🖨️ RaspAP Yazıcı Modu Eklentisi

Bu eklenti, RaspAP'e yazıcı modu seçimi özelliği ekler. Raspberry Pi'leriniz farklı modlarda çalışabilir: KASA, MUTFAK, PAKETLEME veya TAM FİŞ.

## 🎯 Modlar

### 🏪 KASA
- Müşteri bilgileri
- Ödeme tipi
- Toplam tutar
- Ürün listesi (sadece fiyatlar)

### 👨‍🍳 MUTFAK
- Sipariş numarası (büyük)
- Ürünler (detaylı)
- Seçenekler (sos, boy, vb.)
- Hazırlık notları
- **Fiyat bilgisi YOK**

### 📦 PAKETLEME
- Müşteri adı ve telefon
- Teslimat adresi (detaylı)
- Ürün listesi (basit)
- Ödeme tipi
- Toplam tutar

### 📋 TAM FİŞ (DEFAULT)
- Restoran bilgileri
- Tüm sipariş detayları
- Tüm müşteri bilgileri
- Tüm ürün bilgileri
- Notlar ve toplam

## 🚀 Kurulum

### Raspberry Pi'de:

```bash
# 1. pimanager klasörüne git
cd ~/pimanager/raspap-addon

# 2. Kurulum script'ini çalıştır
sudo bash install.sh
```

### Manuel Kurulum:

```bash
# PHP sayfasını kopyala
sudo cp printer-mode.php /var/www/html/

# Varsayılan mod dosyası oluştur
echo "DEFAULT" | sudo tee /boot/printer-mode.txt

# Sudo izni ekle
echo "www-data ALL=(ALL) NOPASSWD: /usr/bin/tee /boot/printer-mode.txt" | sudo tee /etc/sudoers.d/printer-mode
sudo chmod 440 /etc/sudoers.d/printer-mode

# İzinleri ayarla
sudo chown www-data:www-data /var/www/html/printer-mode.php
sudo chmod 644 /var/www/html/printer-mode.php
sudo chmod 644 /boot/printer-mode.txt
```

## 📱 Kullanım

### Telefondan Ayarlama:

1. **Telefonu RaspAP WiFi'sine bağla** (örn: `PiYazici`)
2. **Tarayıcıda aç:** `http://10.3.141.1/printer-mode.php`
3. **Mod seç:** KASA, MUTFAK, PAKETLEME veya TAM FİŞ
4. **Kaydet**'e bas
5. ✅ **Değişiklik anında etkinleşir!** (Restart gerekmez)

### Manuel Ayarlama (SD Kart):

1. Raspberry Pi'yi kapat
2. SD kartı bilgisayara tak
3. `boot` klasöründe `printer-mode.txt` dosyasını aç
4. İçine yaz: `KASA`, `MUTFAK`, `PAKETLEME` veya `DEFAULT`
5. Kaydet ve SD kartı Pi'ye tak
6. Pi'yi başlat

### SSH ile Ayarlama:

```bash
# Modu değiştir
echo "MUTFAK" | sudo tee /boot/printer-mode.txt

# Mevcut modu kontrol et
cat /boot/printer-mode.txt

# Servisleri restart et (opsiyonel, gerekli değil)
sudo systemctl restart printdata
```

## 🔧 RaspAP Menüsüne Ekleme (İsteğe Bağlı)

Yazıcı Modu sayfasını RaspAP ana menüsüne eklemek için:

1. RaspAP'in `index.php` dosyasını düzenle:
```bash
sudo nano /var/www/html/index.php
```

2. Menü bölümüne ekle:
```php
// Mevcut menü linklerinin yanına ekle:
<li>
    <a href="printer-mode.php">
        <i class="fa fa-print"></i> Yazıcı Modu
    </a>
</li>
```

3. Kaydet ve çık (`Ctrl+X`, `Y`, `Enter`)

## 📁 Dosyalar

```
raspap-addon/
├── printer-mode.php    # RaspAP için PHP sayfası
├── install.sh          # Otomatik kurulum script'i
└── README.md           # Bu dosya
```

## 🧪 Test

Kurulum sonrası test:

```bash
# 1. Mod dosyasını kontrol et
cat /boot/printer-mode.txt

# 2. printdata servisini restart et
sudo systemctl restart printdata

# 3. Logları izle
sudo journalctl -u printdata -f

# 4. Test siparişi gönder (Windows'tan)
node test-order.js
```

## 🔍 Sorun Giderme

### "Mod dosyası yazılamadı" hatası:

```bash
# İzinleri kontrol et
ls -la /boot/printer-mode.txt
sudo chmod 644 /boot/printer-mode.txt

# Sudo izinlerini kontrol et
sudo cat /etc/sudoers.d/printer-mode
```

### Sayfa açılmıyor:

```bash
# Apache/nginx durumunu kontrol et
sudo systemctl status lighttpd  # veya apache2/nginx

# PHP dosyasının yerini kontrol et
ls -la /var/www/html/printer-mode.php
```

### Mod değişmiyor:

```bash
# printdata servisini restart et
sudo systemctl restart printdata

# Mod dosyasını kontrol et
cat /boot/printer-mode.txt

# printdata loglarını izle
sudo journalctl -u printdata -n 50
```

## 💡 İpuçları

- 📱 Telefon ile WiFi'ye bağlanıp ayarlayabilirsiniz
- 💾 SD kartı taka dosyayı düzenleyebilirsiniz
- 🔄 Değişiklik anında etkinleşir, restart gerekmez
- 🎯 Her Pi için ayrı mod ayarlayabilirsiniz
- 🖨️ Mutfakta birden fazla Pi varsa hepsini MUTFAK moduna alın

## 📞 Destek

Sorun yaşarsanız:
1. Logları kontrol edin: `sudo journalctl -u printdata -f`
2. Mod dosyasını kontrol edin: `cat /boot/printer-mode.txt`
3. Servisi restart edin: `sudo systemctl restart printdata`

## 🎉 Başarılı Kurulum Kontrolü

Web sayfasını açtığınızda şöyle görünmeli:

```
═══════════════════════════════════════
   🖨️ Yazıcı Modu Ayarları
═══════════════════════════════════════

📍 Mevcut Mod: DEFAULT

[🏪 KASA]  [👨‍🍳 MUTFAK]
[📦 PAKETLEME]  [📋 TAM FİŞ]

[💾 Kaydet]
```

✅ Tebrikler! Artık yazıcı modunu kolayca değiştirebilirsiniz.

