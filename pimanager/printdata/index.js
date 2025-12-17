#!/usr/bin/env node

/**
 * PrintData Service
 * MQTT'den sipariş dinler ve scanprinter üzerinden yazdırır
 */

const mqtt = require('mqtt');
const axios = require('axios');
const config = require('./config.json');

// Duplicate kontrolü
const printedOrders = new Map();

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
 * Fiş yazdır
 */
async function printReceipt(orderData) {
  // Timestamp'i parse et
  const timestamp = orderData.timestamp || '';
  const [datePart, timePart] = timestamp.split(' ');

  // Yazdırma komutları
  const printCommands = [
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
    printCommands.push({ type: 'text', value: `Musteri: ${orderData.customer.name}` });
  }
  if (orderData.customer?.phone) {
    printCommands.push({ type: 'text', value: `Tel: ${orderData.customer.phone}` });
  }
  if (orderData.address?.street) {
    printCommands.push({ 
      type: 'text', 
      value: `Adres: ${orderData.address.street}, ${orderData.address.neighborhood}` 
    });
  }

  printCommands.push({ type: 'drawLine' });

  // Ürünler
  printCommands.push({ type: 'bold', value: true });
  printCommands.push({ type: 'text', value: 'URUNLER' });
  printCommands.push({ type: 'bold', value: false });
  printCommands.push({ type: 'drawLine' });

  if (orderData.items && orderData.items.length > 0) {
    orderData.items.forEach((item, index) => {
      const itemName = item.name || 'Bilinmeyen Urun';
      const quantity = item.quantity || 1;
      const unitPrice = item.unit_price || 0;
      const totalPrice = item.total || (quantity * unitPrice);

      printCommands.push({ type: 'text', value: `${index + 1}. ${itemName}` });
      printCommands.push({ 
        type: 'text', 
        value: `   ${quantity} x ${unitPrice.toFixed(2)} TL = ${totalPrice.toFixed(2)} TL` 
      });

      if (item.options) {
        printCommands.push({ type: 'text', value: `     Secenek: ${item.options}` });
      }
      if (item.note) {
        printCommands.push({ type: 'text', value: `     Not: ${item.note}` });
      }
    });
  }

  printCommands.push({ type: 'drawLine' });

  // Toplam
  printCommands.push({ type: 'alignRight' });
  printCommands.push({ type: 'bold', value: true });
  printCommands.push({ 
    type: 'text', 
    value: `TOPLAM: ${orderData.total_amount ? orderData.total_amount.toFixed(2) : '0.00'} TL` 
  });
  printCommands.push({ type: 'bold', value: false });
  printCommands.push({ type: 'drawLine' });

  // Not
  if (orderData.note) {
    printCommands.push({ type: 'alignLeft' });
    printCommands.push({ type: 'text', value: `Not: ${orderData.note}` });
    printCommands.push({ type: 'drawLine' });
  }

  // Alt bilgi
  printCommands.push({ type: 'alignCenter' });
  printCommands.push({ type: 'text', value: 'Afiyet Olsun!' });
  printCommands.push({ type: 'cut' });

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

