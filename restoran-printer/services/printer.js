const { ThermalPrinter, PrinterTypes, CharacterSet } = require('node-thermal-printer');
const fs = require('fs');
const path = require('path');

class PrinterService {
  constructor() {
    this.printer = null;
    this.config = null;
    this.isConnected = false;
    this.currentInterface = null;
    this.watchdogInterval = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3;
  }

  /**
   * Tüm olası yazıcı portlarını tara
   */
  async scanForPrinters() {
    const possiblePorts = [
      '/dev/usb/lp0',
      '/dev/usb/lp1',
      '/dev/usb/lp2',
      '/dev/ttyUSB0',
      '/dev/ttyUSB1',
      '/dev/ttyUSB2',
      '/dev/serial/by-id/usb-*' // Wildcard - gerçekte glob kullanılmalı
    ];

    console.log('[SCAN] 🔍 Yazıcı taranıyor...');

    for (const port of possiblePorts) {
      // Wildcard kontrolü atla (gerçek uygulamada glob kullanılır)
      if (port.includes('*')) continue;

      try {
        // Port var mı kontrol et
        if (fs.existsSync(port)) {
          console.log(`[SCAN] ✓ Bulundu: ${port}`);
          
          // Bu port ile bağlantı dene
          const canConnect = await this.testConnection(port);
          if (canConnect) {
            console.log(`[SCAN] ✅ Çalışan yazıcı bulundu: ${port}`);
            return port;
          } else {
            console.log(`[SCAN] ⚠️  Port var ama bağlantı başarısız: ${port}`);
          }
        }
      } catch (error) {
        // Port erişilemez, devam et
        continue;
      }
    }

    console.log('[SCAN] ❌ Hiçbir yazıcı bulunamadı');
    return null;
  }

  /**
   * Belirli bir port ile bağlantı testi
   */
  async testConnection(port) {
    try {
      // Config yoksa default config kullan
      const testConfig = this.config || {
        type: 'epson',
        width: 48,
        characterSet: 'TURKEY'
      };

      const testPrinter = new ThermalPrinter({
        type: PrinterTypes[testConfig.type.toUpperCase()] || PrinterTypes.EPSON,
        interface: port,
        width: testConfig.width,
        removeSpecialCharacters: false,
        lineCharacter: '-',
        options: { timeout: 2000 } // Kısa timeout
      });

      const isConnected = await testPrinter.isPrinterConnected();
      return isConnected;

    } catch (error) {
      return false;
    }
  }

  /**
   * Yazıcıyı başlat (otomatik algılama ile)
   */
  async initialize() {
    try {
      // Config dosyasını oku (varsa)
      const configPath = path.join(__dirname, '../config/printer.json');
      if (fs.existsSync(configPath)) {
        this.config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        
        if (!this.config.enabled) {
          console.log('[PRINTER] ⚠️  Yazıcı devre dışı (config.enabled = false)');
          return false;
        }
      } else {
        // Config yoksa default config kullan
        this.config = {
          type: 'epson',
          width: 48,
          characterSet: 'TURKEY',
          enabled: true,
          testPrintOnStart: false
        };
        console.log('[PRINTER] ℹ️  Config bulunamadı, default ayarlar kullanılıyor');
      }

      console.log('[PRINTER] 🔧 Yazıcı başlatılıyor...');

      // Otomatik yazıcı tarama
      const foundPort = await this.scanForPrinters();

      if (!foundPort) {
        console.log('[PRINTER] ❌ Yazıcı bulunamadı!');
        console.log('[PRINTER] 💡 Kontrol edin:');
        console.log('[PRINTER]    - Yazıcı açık mı?');
        console.log('[PRINTER]    - USB kablosu bağlı mı?');
        console.log('[PRINTER] 🔄 Watchdog sistemi devrede, yazıcı takılınca otomatik algılanacak');
        
        // Watchdog'u başlat (sürekli kontrol)
        this.startWatchdog();
        return false;
      }

      // Yazıcıyı kur
      this.currentInterface = foundPort;
      return await this.connectToPrinter(foundPort);

    } catch (error) {
      console.error('[PRINTER] 💥 Başlatma hatası:', error.message);
      this.isConnected = false;
      
      // Watchdog'u başlat
      this.startWatchdog();
      return false;
    }
  }

  /**
   * Belirli bir port ile yazıcıya bağlan
   */
  async connectToPrinter(port) {
    try {
      console.log(`[PRINTER] 🔌 Bağlanılıyor: ${port}`);

      this.printer = new ThermalPrinter({
        type: PrinterTypes[this.config.type.toUpperCase()] || PrinterTypes.EPSON,
        interface: port,
        width: this.config.width,
        characterSet: this.config.characterSet || 'TURKEY',
        removeSpecialCharacters: false,
        lineCharacter: '-',
        options: this.config.options || { timeout: 5000 }
      });

      const isConnected = await this.printer.isPrinterConnected();
      this.isConnected = isConnected;
      this.currentInterface = port;

      if (isConnected) {
        console.log('[PRINTER] ✅ Yazıcı bağlantısı başarılı!');
        console.log(`[PRINTER] 📍 Port: ${port}`);
        console.log(`[PRINTER] 📏 Genişlik: ${this.config.width} karakter`);
        
        this.reconnectAttempts = 0;

        // Test fişi bas (istersen)
        if (this.config.testPrintOnStart) {
          await this.printTest();
        }

        // Watchdog'u başlat (bağlantı kopma kontrolü için)
        this.startWatchdog();
        
        return true;
      } else {
        console.log('[PRINTER] ❌ Bağlantı başarısız');
        return false;
      }

    } catch (error) {
      console.error('[PRINTER] 💥 Bağlantı hatası:', error.message);
      this.isConnected = false;
      return false;
    }
  }

  /**
   * Watchdog - Sürekli yazıcı durumunu kontrol et
   */
  startWatchdog() {
    // Varolan watchdog'u temizle
    if (this.watchdogInterval) {
      clearInterval(this.watchdogInterval);
    }

    console.log('[WATCHDOG] 🐕 Başlatıldı (Her 10 saniyede kontrol)');

    this.watchdogInterval = setInterval(async () => {
      try {
        if (!this.isConnected) {
          // Yazıcı bağlı değil, tekrar tara
          console.log('[WATCHDOG] 🔍 Yazıcı aranıyor...');
          const foundPort = await this.scanForPrinters();
          
          if (foundPort) {
            console.log(`[WATCHDOG] ✅ Yazıcı bulundu: ${foundPort}`);
            await this.connectToPrinter(foundPort);
          }
        } else {
          // Yazıcı bağlı, durumunu kontrol et
          const status = await this.checkStatus();
          if (!status.connected) {
            console.log('[WATCHDOG] ⚠️  Yazıcı bağlantısı koptu, yeniden taranıyor...');
            this.isConnected = false;
            this.printer = null;
          }
        }
      } catch (error) {
        // Sessizce devam et
      }
    }, 10000); // 10 saniye
  }

  /**
   * Watchdog'u durdur
   */
  stopWatchdog() {
    if (this.watchdogInterval) {
      clearInterval(this.watchdogInterval);
      this.watchdogInterval = null;
      console.log('[WATCHDOG] 🛑 Durduruldu');
    }
  }

  /**
   * Test fişi yazdır
   */
  async printTest() {
    if (!this.printer || !this.isConnected) {
      console.log('[PRINTER] ⚠️  Yazıcı bağlı değil, test yazdırılamadı');
      return false;
    }

    try {
      this.printer.alignCenter();
      this.printer.setTextSize(1, 1);
      this.printer.bold(true);
      this.printer.println('TEST FİŞİ');
      this.printer.bold(false);
      this.printer.drawLine();
      this.printer.alignLeft();
      this.printer.println('Yazıcı bağlantısı başarılı!');
      this.printer.println(`Port: ${this.currentInterface}`);
      this.printer.println(`Tarih: ${new Date().toLocaleString('tr-TR')}`);
      this.printer.drawLine();
      this.printer.cut();

      await this.printer.execute();
      console.log('[PRINTER] ✅ Test fişi yazdırıldı');
      return true;

    } catch (error) {
      console.error('[PRINTER] ❌ Test fişi hatası:', error.message);
      this.isConnected = false;
      return false;
    }
  }

  /**
   * Adisyon fişi yazdır
   */
  async printReceipt(orderData) {
    if (!this.printer || !this.isConnected) {
      console.log('[PRINTER] ⚠️  Yazıcı bağlı değil, fiş yazdırılamadı');
      console.log('[PRINTER] 🔄 Watchdog sistemi yazıcıyı arıyor...');
      return false;
    }

    try {
      console.log(`[PRINTER] 🖨️  Fiş yazdırılıyor: #${orderData.order_id}`);

      // Başlık
      this.printer.alignCenter();
      this.printer.setTextSize(1, 1);
      this.printer.bold(true);
      this.printer.println('RESTORAN ADI');
      this.printer.bold(false);
      this.printer.setTextSize(0, 0);
      this.printer.println('Adres: Buraya yazın');
      this.printer.println('Tel: +90 XXX XXX XX XX');
      this.printer.drawLine();

      // Sipariş bilgileri
      this.printer.alignLeft();
      this.printer.bold(true);
      this.printer.println(`Siparis No: ${orderData.order_id}`);
      this.printer.bold(false);
      
      // Timestamp'i parse et
      const timestamp = orderData.timestamp || '';
      const [datePart, timePart] = timestamp.split(' ');
      this.printer.println(`Tarih: ${datePart || 'N/A'}`);
      this.printer.println(`Saat: ${timePart || 'N/A'}`);
      this.printer.println(`Odeme: ${orderData.payment_type || 'N/A'}`);
      
      // Masa/Müşteri bilgisi
      if (orderData.customer && orderData.customer.name) {
        this.printer.println(`Musteri: ${orderData.customer.name}`);
      }
      if (orderData.customer && orderData.customer.phone) {
        this.printer.println(`Tel: ${orderData.customer.phone}`);
      }
      if (orderData.address && orderData.address.title) {
        this.printer.println(`Adres: ${orderData.address.title}`);
      }

      this.printer.drawLine();

      // Ürünler
      this.printer.bold(true);
      this.printer.println('URUNLER');
      this.printer.bold(false);
      this.printer.drawLine();

      if (orderData.items && orderData.items.length > 0) {
        orderData.items.forEach((item, index) => {
          // Ürün adı ve miktar
          this.printer.println(`${index + 1}. ${item.name || item.product_name || 'Urun'}`);
          
          // Miktar ve fiyat
          const unitPrice = item.unit_price || item.price || 0;
          const totalPrice = item.total || item.total_price || (item.quantity * unitPrice);
          const qtyPrice = `   ${item.quantity} x ${unitPrice} TL`;
          const totalPriceStr = `${totalPrice} TL`;
          this.printer.tableCustom([
            { text: qtyPrice, align: 'LEFT', width: 0.7 },
            { text: totalPriceStr, align: 'RIGHT', width: 0.3 }
          ]);

          // Opsiyonlar
          if (item.options) {
            this.printer.println(`   Secenek: ${item.options}`);
          }
          if (item.note) {
            this.printer.println(`   Not: ${item.note}`);
          }
          if (item.removed_ingredients) {
            this.printer.println(`   Cikarilan: ${item.removed_ingredients}`);
          }
        });
      }

      this.printer.drawLine();

      // Toplam
      this.printer.alignRight();
      this.printer.setTextSize(1, 1);
      this.printer.bold(true);
      this.printer.println(`TOPLAM: ${orderData.total_amount} TL`);
      this.printer.bold(false);
      this.printer.setTextSize(0, 0);

      // Alt bilgi
      this.printer.drawLine();
      this.printer.alignCenter();
      this.printer.println('Afiyet Olsun!');
      this.printer.println('');
      this.printer.println(`Olusturma: ${new Date().toLocaleString('tr-TR')}`);

      // Kes
      this.printer.cut();

      // Yazdır
      await this.printer.execute();
      
      // Buffer'ı temizle (bir sonraki yazdırma için)
      this.printer.clear();
      
      console.log(`[PRINTER] ✅ Fiş yazdırıldı: #${orderData.order_id}`);
      return true;

    } catch (error) {
      console.error(`[PRINTER] ❌ Yazdırma hatası:`, error.message);
      this.isConnected = false;
      
      // Hata durumunda da buffer'ı temizle
      try {
        this.printer.clear();
      } catch (e) {}
      
      return false;
    }
  }

  /**
   * Yazıcı durumunu kontrol et
   */
  async checkStatus() {
    if (!this.printer) {
      return { connected: false, message: 'Yazıcı başlatılmamış' };
    }

    try {
      const isConnected = await this.printer.isPrinterConnected();
      this.isConnected = isConnected;
      return {
        connected: isConnected,
        message: isConnected ? 'Bağlı' : 'Bağlı değil',
        interface: this.currentInterface || 'N/A'
      };
    } catch (error) {
      this.isConnected = false;
      return {
        connected: false,
        message: error.message,
        interface: this.currentInterface || 'N/A'
      };
    }
  }

  /**
   * Servisi temizle
   */
  cleanup() {
    this.stopWatchdog();
    this.printer = null;
    this.isConnected = false;
  }
}

// Singleton instance
let printerInstance = null;

/**
 * Printer servisini al (singleton)
 */
function getPrinterService() {
  if (!printerInstance) {
    printerInstance = new PrinterService();
  }
  return printerInstance;
}

module.exports = {
  PrinterService,
  getPrinterService
};
