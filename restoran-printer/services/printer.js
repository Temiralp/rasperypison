const { ThermalPrinter, PrinterTypes, CharacterSet } = require('node-thermal-printer');
const fs = require('fs');
const path = require('path');

class PrinterService {
  constructor() {
    this.printer = null;
    this.config = null;
    this.isConnected = false;
  }

  /**
   * Yazıcıyı başlat
   */
  async initialize() {
    try {
      // Config dosyasını oku
      const configPath = path.join(__dirname, '../config/printer.json');
      this.config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

      if (!this.config.enabled) {
        console.log('[PRINTER] ⚠️  Yazıcı devre dışı (config.enabled = false)');
        return false;
      }

      console.log('[PRINTER] 🔧 Yazıcı başlatılıyor...');
      console.log(`[PRINTER] 📍 Interface: ${this.config.interface}`);
      console.log(`[PRINTER] 📏 Width: ${this.config.width} karakter`);

      // Yazıcı nesnesi oluştur
      this.printer = new ThermalPrinter({
        type: PrinterTypes[this.config.type.toUpperCase()] || PrinterTypes.EPSON,
        interface: this.config.interface,
        width: this.config.width,
        characterSet: CharacterSet[this.config.characterSet] || CharacterSet.TURKEY,
        removeSpecialCharacters: false,
        lineCharacter: '-',
        options: this.config.options || { timeout: 5000 }
      });

      // Bağlantı testi
      const isConnected = await this.printer.isPrinterConnected();
      this.isConnected = isConnected;

      if (isConnected) {
        console.log('[PRINTER] ✅ Yazıcı bağlantısı başarılı!');
        
        // Test fişi bas (istersen)
        if (this.config.testPrintOnStart) {
          await this.printTest();
        }
        
        return true;
      } else {
        console.log('[PRINTER] ❌ Yazıcı bulunamadı!');
        console.log('[PRINTER] 💡 Kontrol edin:');
        console.log(`[PRINTER]    - ${this.config.interface} doğru mu?`);
        console.log(`[PRINTER]    - Yazıcı açık mı?`);
        console.log(`[PRINTER]    - USB kablosu bağlı mı?`);
        return false;
      }

    } catch (error) {
      console.error('[PRINTER] 💥 Başlatma hatası:', error.message);
      this.isConnected = false;
      return false;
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
      this.printer.println(`Tarih: ${new Date().toLocaleString('tr-TR')}`);
      this.printer.drawLine();
      this.printer.cut();

      await this.printer.execute();
      console.log('[PRINTER] ✅ Test fişi yazdırıldı');
      return true;

    } catch (error) {
      console.error('[PRINTER] ❌ Test fişi hatası:', error.message);
      return false;
    }
  }

  /**
   * Adisyon fişi yazdır
   * @param {Object} orderData - Sipariş verisi (MQTT'den gelen)
   */
  async printReceipt(orderData) {
    if (!this.printer || !this.isConnected) {
      console.log('[PRINTER] ⚠️  Yazıcı bağlı değil, fiş yazdırılamadı');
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
      this.printer.println(`Tarih: ${orderData.order_date || 'N/A'}`);
      this.printer.println(`Saat: ${orderData.order_time_only || 'N/A'}`);
      this.printer.println(`Tip: ${orderData.order_type || 'N/A'}`);
      
      // Masa/Müşteri bilgisi
      if (orderData.table_name) {
        this.printer.println(`Masa: ${orderData.table_name}`);
      }
      if (orderData.customer_name) {
        this.printer.println(`Musteri: ${orderData.customer_name}`);
      }
      if (orderData.customer_phone) {
        this.printer.println(`Tel: ${orderData.customer_phone}`);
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
          this.printer.println(`${index + 1}. ${item.product_name}`);
          
          // Miktar ve fiyat
          const qtyPrice = `   ${item.quantity} x ${item.unit_price || item.price || '0'} TL`;
          const totalPrice = `${item.total_price} TL`;
          this.printer.tableCustom([
            { text: qtyPrice, align: 'LEFT', width: 0.7 },
            { text: totalPrice, align: 'RIGHT', width: 0.3 }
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
      console.log(`[PRINTER] ✅ Fiş yazdırıldı: #${orderData.order_id}`);
      return true;

    } catch (error) {
      console.error(`[PRINTER] ❌ Yazdırma hatası:`, error.message);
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
        interface: this.config?.interface || 'N/A'
      };
    } catch (error) {
      return {
        connected: false,
        message: error.message,
        interface: this.config?.interface || 'N/A'
      };
    }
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

