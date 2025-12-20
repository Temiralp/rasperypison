#!/usr/bin/env node

/**
 * PrintData Service
 * MQTT'den sipariş dinler ve scanprinter üzerinden yazdırır
 */

const mqtt = require('mqtt');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const config = require('./config.json');

// Duplicate kontrolü
const printedOrders = new Map();

// Mod dosyası yolu
const MODE_FILE = '/boot/printer-mode.txt';

/**
 * Yazıcı modunu oku
 */
function getPrinterMode() {
  try {
    if (fs.existsSync(MODE_FILE)) {
      const mode = fs.readFileSync(MODE_FILE, 'utf8').trim().toUpperCase();
      const validModes = ['KASA', 'MUTFAK', 'PAKETLEME', 'DEFAULT'];
      
      if (validModes.includes(mode)) {
        return mode;
      }
    }
  } catch (err) {
    console.error('[MODE] ⚠️ Mod dosyası okunamadı:', err.message);
  }
  
  return 'DEFAULT'; // Varsayılan
}

// Her dakika eski kayıtları temizle
setInterval(() => {
  const now = Date.now();
  for (const [orderId, timestamp] of printedOrders.entries()) {
    if (now - timestamp > config.duplicateTimeout) {
      printedOrders.delete(orderId);
      console.log(`[CLEANUP] 🗑️  Eski sipariş temizlendi: #${orderId}`);
    }
  }
}, 60000);

/**
 * Yazıcı durumunu kontrol et
 */
async function checkPrinterStatus() {
  try {
    const response = await axios.get(`${config.scanprinter.url}/status`, {
      timeout: 2000
    });
    return response.data;
  } catch (err) {
    console.error('[PRINTER] ❌ Durum kontrolü hatası:', err.message);
    return { connected: false, error: err.message };
  }
}

/**
 * Fiş yazdır (Mod bazlı)
 */
async function printReceipt(orderData) {
  const mode = getPrinterMode();
  console.log(`[MODE] 🎯 Mod: ${mode}`);

  // Timestamp'i parse et
  const timestamp = orderData.timestamp || '';
  const [datePart, timePart] = timestamp.split(' ');

  let printCommands = [];

  // Mod bazlı yazdırma
  switch (mode) {
    case 'KASA':
      printCommands = buildKasaReceipt(orderData, datePart, timePart);
      break;
    case 'MUTFAK':
      printCommands = buildMutfakReceipt(orderData, datePart, timePart);
      break;
    case 'PAKETLEME':
      printCommands = buildPaketlemeReceipt(orderData, datePart, timePart);
      break;
    case 'DEFAULT':
    default:
      printCommands = buildDefaultReceipt(orderData, datePart, timePart);
      break;
  }

  // scanprinter'a gönder
  try {
    const response = await axios.post(`${config.scanprinter.url}/print`, {
      content: printCommands
    }, {
      timeout: 10000
    });

    return response.data.success;
  } catch (err) {
    console.error('[PRINT] ❌ Yazdırma hatası:', err.message);
    return false;
  }
}

/**
 * KASA Modu - Sadece ödeme bilgileri
 */
function buildKasaReceipt(orderData, datePart, timePart) {
  const commands = [
    { type: 'alignCenter' },
    { type: 'setTextSize', width: 1, height: 1 },
    { type: 'bold', value: true },
    { type: 'text', value: '=== KASA ===' },
    { type: 'bold', value: false },
    { type: 'setTextSize', width: 0, height: 0 },
    { type: 'drawLine' },

    // Sipariş bilgileri
    { type: 'alignLeft' },
    { type: 'bold', value: true },
    { type: 'text', value: `Siparis No: ${orderData.order_id}` },
    { type: 'bold', value: false },
    { type: 'text', value: `Tarih: ${datePart || 'N/A'}` },
    { type: 'text', value: `Saat: ${timePart || 'N/A'}` },
    { type: 'drawLine' }
  ];

  // Müşteri bilgisi (sadece isim)
  if (orderData.customer?.name) {
    commands.push({ type: 'text', value: `Musteri: ${orderData.customer.name}` });
  }
  if (orderData.customer?.phone) {
    commands.push({ type: 'text', value: `Tel: ${orderData.customer.phone}` });
  }

  commands.push({ type: 'drawLine' });

  // Ürünler (sadece toplam fiyatlar)
  commands.push({ type: 'bold', value: true });
  commands.push({ type: 'text', value: 'URUNLER' });
  commands.push({ type: 'bold', value: false });

  if (orderData.items && orderData.items.length > 0) {
    orderData.items.forEach((item, index) => {
      const itemName = item.name || 'Bilinmeyen Urun';
      const quantity = item.quantity || 1;
      const totalPrice = item.total || (quantity * (item.unit_price || 0));

      commands.push({ 
        type: 'text', 
        value: `${index + 1}. ${itemName} x${quantity}` 
      });
      commands.push({ 
        type: 'text', 
        value: `   ${totalPrice.toFixed(2)} TL` 
      });
    });
  }

  commands.push({ type: 'drawLine' });

  // Ödeme ve Toplam
  commands.push({ type: 'alignLeft' });
  commands.push({ type: 'bold', value: true });
  commands.push({ type: 'text', value: `Odeme: ${orderData.payment_type || 'N/A'}` });
  commands.push({ type: 'alignRight' });
  commands.push({ 
    type: 'text', 
    value: `TOPLAM: ${orderData.total_amount ? orderData.total_amount.toFixed(2) : '0.00'} TL` 
  });
  commands.push({ type: 'bold', value: false });
  commands.push({ type: 'drawLine' });

  commands.push({ type: 'alignCenter' });
  commands.push({ type: 'text', value: 'Tesekkurler!' });
  commands.push({ type: 'cut' });

  return commands;
}

/**
 * MUTFAK Modu - Sadece ürün detayları
 */
function buildMutfakReceipt(orderData, datePart, timePart) {
  const commands = [
    { type: 'alignCenter' },
    { type: 'setTextSize', width: 2, height: 2 },
    { type: 'bold', value: true },
    { type: 'text', value: '*** MUTFAK ***' },
    { type: 'bold', value: false },
    { type: 'setTextSize', width: 0, height: 0 },
    { type: 'drawLine' },

    // Sipariş No (büyük)
    { type: 'alignCenter' },
    { type: 'setTextSize', width: 1, height: 1 },
    { type: 'bold', value: true },
    { type: 'text', value: `#${orderData.order_id}` },
    { type: 'bold', value: false },
    { type: 'setTextSize', width: 0, height: 0 },
    
    { type: 'alignLeft' },
    { type: 'text', value: `Saat: ${timePart || 'N/A'}` },
    { type: 'drawLine' }
  ];

  // Ürünler (detaylı)
  commands.push({ type: 'bold', value: true });
  commands.push({ type: 'text', value: 'URUNLER:' });
  commands.push({ type: 'bold', value: false });
  commands.push({ type: 'text', value: '' }); // Boş satır

  if (orderData.items && orderData.items.length > 0) {
    orderData.items.forEach((item, index) => {
      const itemName = item.name || 'Bilinmeyen Urun';
      const quantity = item.quantity || 1;

      commands.push({ type: 'setTextSize', width: 1, height: 1 });
      commands.push({ type: 'bold', value: true });
      commands.push({ type: 'text', value: `${index + 1}. ${itemName}` });
      commands.push({ type: 'bold', value: false });
      commands.push({ type: 'setTextSize', width: 0, height: 0 });
      commands.push({ type: 'text', value: `   Adet: ${quantity}` });

      // Seçenekler (ÖNEMLİ!)
      if (item.options) {
        commands.push({ type: 'bold', value: true });
        commands.push({ type: 'text', value: `   >>> ${item.options}` });
        commands.push({ type: 'bold', value: false });
      }

      // Notlar (ÖNEMLİ!)
      if (item.note) {
        commands.push({ type: 'bold', value: true });
        commands.push({ type: 'text', value: `   NOT: ${item.note}` });
        commands.push({ type: 'bold', value: false });
      }

      commands.push({ type: 'text', value: '' }); // Boş satır
    });
  }

  // Genel not
  if (orderData.note) {
    commands.push({ type: 'drawLine' });
    commands.push({ type: 'bold', value: true });
    commands.push({ type: 'text', value: 'GENEL NOT:' });
    commands.push({ type: 'bold', value: false });
    commands.push({ type: 'text', value: orderData.note });
  }

  commands.push({ type: 'drawLine' });
  commands.push({ type: 'alignCenter' });
  commands.push({ type: 'text', value: 'Afiyet Olsun!' });
  commands.push({ type: 'cut' });

  return commands;
}

/**
 * PAKETLEME Modu - Teslimat bilgileri
 */
function buildPaketlemeReceipt(orderData, datePart, timePart) {
  const commands = [
    { type: 'alignCenter' },
    { type: 'setTextSize', width: 1, height: 1 },
    { type: 'bold', value: true },
    { type: 'text', value: '=== PAKETLEME ===' },
    { type: 'bold', value: false },
    { type: 'setTextSize', width: 0, height: 0 },
    { type: 'drawLine' },

    // Sipariş No
    { type: 'alignLeft' },
    { type: 'bold', value: true },
    { type: 'text', value: `Siparis No: ${orderData.order_id}` },
    { type: 'bold', value: false },
    { type: 'text', value: `Saat: ${timePart || 'N/A'}` },
    { type: 'drawLine' }
  ];

  // Müşteri bilgisi (detaylı)
  commands.push({ type: 'bold', value: true });
  commands.push({ type: 'text', value: 'MUSTERI:' });
  commands.push({ type: 'bold', value: false });

  if (orderData.customer?.name) {
    commands.push({ type: 'text', value: `Ad: ${orderData.customer.name}` });
  }
  if (orderData.customer?.phone) {
    commands.push({ type: 'setTextSize', width: 1, height: 1 });
    commands.push({ type: 'text', value: `Tel: ${orderData.customer.phone}` });
    commands.push({ type: 'setTextSize', width: 0, height: 0 });
  }

  // Adres (ÖNEMLİ!)
  if (orderData.address?.street) {
    commands.push({ type: 'drawLine' });
    commands.push({ type: 'bold', value: true });
    commands.push({ type: 'text', value: 'ADRES:' });
    commands.push({ type: 'bold', value: false });
    commands.push({ type: 'text', value: orderData.address.street });
    if (orderData.address.neighborhood) {
      commands.push({ type: 'text', value: orderData.address.neighborhood });
    }
    if (orderData.address.city) {
      commands.push({ type: 'text', value: orderData.address.city });
    }
  }

  commands.push({ type: 'drawLine' });

  // Ürünler (basit liste)
  commands.push({ type: 'bold', value: true });
  commands.push({ type: 'text', value: 'URUNLER:' });
  commands.push({ type: 'bold', value: false });

  if (orderData.items && orderData.items.length > 0) {
    orderData.items.forEach((item, index) => {
      const itemName = item.name || 'Bilinmeyen Urun';
      const quantity = item.quantity || 1;

      commands.push({ 
        type: 'text', 
        value: `${index + 1}. ${itemName} x${quantity}` 
      });
    });
  }

  // Ödeme tipi
  commands.push({ type: 'drawLine' });
  commands.push({ type: 'bold', value: true });
  commands.push({ type: 'text', value: `Odeme: ${orderData.payment_type || 'N/A'}` });
  commands.push({ type: 'text', value: `Toplam: ${orderData.total_amount ? orderData.total_amount.toFixed(2) : '0.00'} TL` });
  commands.push({ type: 'bold', value: false });

  // Not
  if (orderData.note) {
    commands.push({ type: 'drawLine' });
    commands.push({ type: 'text', value: `Not: ${orderData.note}` });
  }

  commands.push({ type: 'drawLine' });
  commands.push({ type: 'alignCenter' });
  commands.push({ type: 'text', value: 'Iyi Yolculuklar!' });
  commands.push({ type: 'cut' });

  return commands;
}

/**
 * DEFAULT Modu - Tam fiş (eski versiyon)
 */
function buildDefaultReceipt(orderData, datePart, timePart) {
  const commands = [
    // Başlık
    { type: 'alignCenter' },
    { type: 'setTextSize', width: 1, height: 1 },
    { type: 'bold', value: true },
    { type: 'text', value: 'RESTORAN ADI' },
    { type: 'bold', value: false },
    { type: 'setTextSize', width: 0, height: 0 },
    { type: 'text', value: 'Adres: Buraya yazın' },
    { type: 'text', value: 'Tel: +90 XXX XXX XX XX' },
    { type: 'drawLine' },

    // Sipariş bilgileri
    { type: 'alignLeft' },
    { type: 'bold', value: true },
    { type: 'text', value: `Siparis No: ${orderData.order_id}` },
    { type: 'bold', value: false },
    { type: 'text', value: `Tarih: ${datePart || 'N/A'}` },
    { type: 'text', value: `Saat: ${timePart || 'N/A'}` },
    { type: 'text', value: `Odeme: ${orderData.payment_type || 'N/A'}` }
  ];

  // Müşteri bilgisi
  if (orderData.customer?.name) {
    commands.push({ type: 'text', value: `Musteri: ${orderData.customer.name}` });
  }
  if (orderData.customer?.phone) {
    commands.push({ type: 'text', value: `Tel: ${orderData.customer.phone}` });
  }
  if (orderData.address?.street) {
    commands.push({ 
      type: 'text', 
      value: `Adres: ${orderData.address.street}, ${orderData.address.neighborhood}` 
    });
  }

  commands.push({ type: 'drawLine' });

  // Ürünler
  commands.push({ type: 'bold', value: true });
  commands.push({ type: 'text', value: 'URUNLER' });
  commands.push({ type: 'bold', value: false });
  commands.push({ type: 'drawLine' });

  if (orderData.items && orderData.items.length > 0) {
    orderData.items.forEach((item, index) => {
      const itemName = item.name || 'Bilinmeyen Urun';
      const quantity = item.quantity || 1;
      const unitPrice = item.unit_price || 0;
      const totalPrice = item.total || (quantity * unitPrice);

      commands.push({ type: 'text', value: `${index + 1}. ${itemName}` });
      commands.push({ 
        type: 'text', 
        value: `   ${quantity} x ${unitPrice.toFixed(2)} TL = ${totalPrice.toFixed(2)} TL` 
      });

      if (item.options) {
        commands.push({ type: 'text', value: `     Secenek: ${item.options}` });
      }
      if (item.note) {
        commands.push({ type: 'text', value: `     Not: ${item.note}` });
      }
    });
  }

  commands.push({ type: 'drawLine' });

  // Toplam
  commands.push({ type: 'alignRight' });
  commands.push({ type: 'bold', value: true });
  commands.push({ 
    type: 'text', 
    value: `TOPLAM: ${orderData.total_amount ? orderData.total_amount.toFixed(2) : '0.00'} TL` 
  });
  commands.push({ type: 'bold', value: false });
  commands.push({ type: 'drawLine' });

  // Not
  if (orderData.note) {
    commands.push({ type: 'alignLeft' });
    commands.push({ type: 'text', value: `Not: ${orderData.note}` });
    commands.push({ type: 'drawLine' });
  }

  // Alt bilgi
  commands.push({ type: 'alignCenter' });
  commands.push({ type: 'text', value: 'Afiyet Olsun!' });
  commands.push({ type: 'cut' });

  return commands;
}

/**
 * MQTT bağlantısı
 */
function connectMQTT() {
  const mqttConfig = {
    host: config.mqtt.host,
    port: config.mqtt.port,
    protocol: config.mqtt.protocol,
    username: config.mqtt.username,
    password: config.mqtt.password,
    clientId: `${config.mqtt.clientId}_${Math.random().toString(16).substr(2, 8)}`,
    clean: true,
    reconnectPeriod: 5000,
    keepalive: 60
  };

  console.log('[MQTT] 📡 Broker\'a bağlanılıyor...');
  console.log(`[MQTT] 🌐 ${mqttConfig.host}:${mqttConfig.port}`);

  const client = mqtt.connect(mqttConfig);

  client.on('connect', () => {
    console.log('[MQTT] ✅ Bağlandı!');
    
    client.subscribe(config.mqtt.topic, { qos: 1 }, (err) => {
      if (err) {
        console.error('[MQTT] ❌ Subscribe hatası:', err.message);
      } else {
        console.log(`[MQTT] 🎧 Topic dinleniyor: ${config.mqtt.topic}`);
        console.log('[MQTT] ⏳ Sipariş bekleniyor...');
        console.log('');
      }
    });
  });

  client.on('message', async (topic, message, packet) => {
    console.log('\n' + '═'.repeat(60));
    console.log('📨 YENİ MESAJ!');
    console.log('═'.repeat(60));
    console.log(`[MQTT] Topic: ${topic}`);
    console.log(`[MQTT] Zaman: ${new Date().toLocaleString('tr-TR')}`);
    console.log(`[MQTT] Boyut: ${message.length} bytes`);
    console.log('─'.repeat(60));

    try {
      const data = JSON.parse(message.toString());

      if (data.order_id) {
        console.log('[ORDER] 🎯 SİPARİŞ TESPİT EDİLDİ!');
        console.log(`[ORDER] 🆔 Sipariş No: ${data.order_id}`);
        console.log(`[ORDER] 💰 Toplam: ${data.total_amount} TL`);
        console.log(`[ORDER] 📦 Ürün Sayısı: ${data.items?.length || 0}`);
        console.log('');

        // Duplicate kontrolü
        if (printedOrders.has(data.order_id)) {
          console.log('[DUPLICATE] ⚠️  AYNI SİPARİŞ TEKRAR GELDİ!');
          console.log(`[DUPLICATE] 🆔 Sipariş: #${data.order_id}`);
          console.log('[DUPLICATE] ⏭️  ATLANACAK!');
          console.log('');
          console.log('═'.repeat(60));
          console.log('⏳ Yeni sipariş bekleniyor...\n');
          return;
        }

        // Yazıcı durumunu kontrol et
        console.log('[CHECK] 🔍 Yazıcı durumu kontrol ediliyor...');
        const printerStatus = await checkPrinterStatus();

        if (!printerStatus.connected) {
          console.log('[WARNING] ⚠️  Yazıcı bağlı değil!');
          console.log('[WARNING] 📋 Sipariş loglandı ama yazdırılamadı');
          console.log(JSON.stringify(data, null, 2));
        } else {
          console.log('[CHECK] ✅ Yazıcı hazır!');
          console.log('[PRINT] ⏱️  YAZDIRMA BAŞLIYOR...');

          const success = await printReceipt(data);

          if (success) {
            console.log('[PRINT] ✅ FİŞ BAŞARIYLA YAZDIRILDI!');
            printedOrders.set(data.order_id, Date.now());
            console.log('[PRINT] 💾 Sipariş kaydedildi (duplicate kontrolü)');
          } else {
            console.log('[PRINT] ❌ FİŞ YAZDIRILAMADI!');
          }
        }
      } else {
        console.log('[INFO] ℹ️  Sipariş dışı mesaj');
      }
    } catch (err) {
      console.error('[ERROR] 💥 Mesaj işleme hatası:', err.message);
    }

    console.log('═'.repeat(60));
    console.log('⏳ Yeni sipariş bekleniyor...\n');
  });

  client.on('error', (err) => {
    console.error('\n[MQTT] ❌ Hata:', err.message);
  });

  client.on('close', () => {
    console.warn('\n[MQTT] ⚠️  Bağlantı kapandı');
  });

  client.on('reconnect', () => {
    console.log('\n[MQTT] 🔄 Yeniden bağlanılıyor...');
  });
}

/**
 * Ana başlatma
 */
async function main() {
  console.log('');
  console.log('═'.repeat(60));
  console.log('   📡 PRINTDATA SERVICE');
  console.log('═'.repeat(60));
  console.log('');

  // Yazıcı modunu göster
  const mode = getPrinterMode();
  console.log('[MODE] 🎯 Yazıcı Modu:', mode);
  console.log('');

  // scanprinter durumunu kontrol et
  console.log('[INIT] 🔍 ScanPrinter servisi kontrol ediliyor...');
  const printerStatus = await checkPrinterStatus();

  if (printerStatus.connected) {
    console.log('[INIT] ✅ Yazıcı hazır!');
    console.log(`[INIT] 📍 Port: ${printerStatus.port}`);
  } else {
    console.log('[INIT] ⚠️  Yazıcı bağlı değil - sadece log modunda çalışacak');
  }
  console.log('');

  // MQTT'ye bağlan
  connectMQTT();

  console.log('═'.repeat(60));
  console.log('   ✅ SERVİS ÇALIŞIYOR');
  console.log('═'.repeat(60));
  console.log('');
}

// Kapanma yönetimi
process.on('SIGINT', () => {
  console.log('\n🛑 Servis durduruluyor...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 SIGTERM alındı...');
  process.exit(0);
});

main();



