#!/usr/bin/env node

/**
 * Restoran Printer Service
 * MQTT'den gelen siparişleri dinler ve USB yazıcıda fiş yazdırır
 */

const mqtt = require('mqtt');
const { getPrinterService } = require('./services/printer');

// ========================================
// MQTT AYARLARI
// ========================================
const MQTT_CONFIG = {
  host: '7a3a45932d6d425d8e6222e4e781d423.s1.eu.hivemq.cloud',
  port: 8883,
  protocol: 'mqtts',
  username: 'pi_restoran',
  password: 'Khal18811881..',
  clientId: `pi_restoran_${Math.random().toString(16).substr(2, 8)}`,
  clean: true,
  reconnectPeriod: 5000,
  keepalive: 60,
};

const TOPIC = '#'; // Tüm topic'leri dinle

// ========================================
// SERVİS BAŞLAT
// ========================================
console.log('');
console.log('═'.repeat(60));
console.log('   🥧 RESTORAN PRINTER SERVICE');
console.log('═'.repeat(60));
console.log('');

let printerService = null;
let mqttClient = null;

/**
 * Yazıcıyı başlat
 */
async function initializePrinter() {
  console.log('[INIT] 🖨️  Yazıcı başlatılıyor...');
  printerService = getPrinterService();
  const success = await printerService.initialize();
  
  if (success) {
    console.log('[INIT] ✅ Yazıcı hazır!');
  } else {
    console.log('[INIT] ⚠️  Yazıcı başlatılamadı - sadece log modunda çalışacak');
  }
  console.log('');
}

/**
 * MQTT'ye bağlan
 */
function connectMQTT() {
  console.log('[MQTT] 📡 Broker\'a bağlanılıyor...');
  console.log(`[MQTT] 🌐 ${MQTT_CONFIG.host}:${MQTT_CONFIG.port}`);
  console.log(`[MQTT] 👤 User: ${MQTT_CONFIG.username}`);
  console.log(`[MQTT] 🆔 Client: ${MQTT_CONFIG.clientId}`);
  console.log('');

  mqttClient = mqtt.connect(MQTT_CONFIG);

  // Bağlantı başarılı
  mqttClient.on('connect', () => {
    console.log('═'.repeat(60));
    console.log('   ✅ MQTT BROKER\'A BAĞLANDI!');
    console.log('═'.repeat(60));
    console.log(`[MQTT] 🕐 ${new Date().toLocaleString('tr-TR')}`);
    console.log('');

    // Topic'e subscribe ol
    mqttClient.subscribe(TOPIC, { qos: 1 }, (err) => {
      if (err) {
        console.error('[MQTT] ❌ Subscribe hatası:', err.message);
      } else {
        console.log(`[MQTT] 🎧 "${TOPIC}" dinleniyor...`);
        console.log('[MQTT] ⏳ Sipariş bekleniyor...');
        console.log('');
      }
    });
  });

  // Mesaj geldi
  mqttClient.on('message', async (topic, message) => {
    console.log('\n' + '═'.repeat(60));
    console.log('📨 YENİ MESAJ!');
    console.log('═'.repeat(60));
    console.log(`[MQTT] Topic: ${topic}`);
    console.log(`[MQTT] Zaman: ${new Date().toLocaleString('tr-TR')}`);
    console.log(`[MQTT] Boyut: ${message.length} bytes`);
    console.log('─'.repeat(60));

    try {
      // JSON parse et
      const data = JSON.parse(message.toString());

      // Sipariş mi kontrol et
      if (data.order_id) {
        console.log('[ORDER] 🎯 SİPARİŞ TESPİT EDİLDİ!\n');
        console.log(`[ORDER] 🆔 Sipariş No: ${data.order_id}`);
        console.log(`[ORDER] 💰 Toplam: ${data.total_amount} TL`);
        console.log(`[ORDER] 📦 Ürün Sayısı: ${data.items?.length || 0}`);
        console.log('');

        // FİŞ YAZDIR!
        if (printerService && printerService.isConnected) {
          const success = await printerService.printReceipt(data);
          if (success) {
            console.log('[SUCCESS] ✅ Fiş başarıyla yazdırıldı!');
          } else {
            console.log('[ERROR] ❌ Fiş yazdırılamadı!');
          }
        } else {
          console.log('[WARNING] ⚠️  Yazıcı bağlı değil - sadece log:');
          console.log(JSON.stringify(data, null, 2));
        }

      } else {
        // Sipariş değil
        console.log('[INFO] ℹ️  Sipariş dışı mesaj');
        console.log(JSON.stringify(data, null, 2));
      }

    } catch (err) {
      // JSON değil
      console.log('[INFO] ⚠️  JSON formatında değil, raw data:');
      console.log(message.toString().substring(0, 200));
    }

    console.log('═'.repeat(60));
    console.log('⏳ Yeni sipariş bekleniyor...\n');
  });

  // MQTT hata yönetimi
  mqttClient.on('error', (err) => {
    console.error('\n[MQTT] ❌ Hata:', err.message);
  });

  mqttClient.on('close', () => {
    console.warn('\n[MQTT] ⚠️  Bağlantı kapandı');
  });

  mqttClient.on('offline', () => {
    console.warn('\n[MQTT] 📴 Offline durumda');
  });

  mqttClient.on('reconnect', () => {
    console.log('\n[MQTT] 🔄 Yeniden bağlanılıyor...');
  });
}

/**
 * Ana başlatma fonksiyonu
 */
async function main() {
  try {
    // 1. Yazıcıyı başlat
    await initializePrinter();

    // 2. MQTT'ye bağlan
    connectMQTT();

    console.log('═'.repeat(60));
    console.log('   🚀 SERVİS ÇALIŞIYOR');
    console.log('═'.repeat(60));
    console.log('');

  } catch (error) {
    console.error('\n💥 Başlatma hatası:', error);
    process.exit(1);
  }
}

// ========================================
// KAPANMA YÖNETİMİ
// ========================================
process.on('SIGINT', () => {
  console.log('\n\n🛑 Servis durduruluyor...');
  if (mqttClient) {
    mqttClient.end(() => {
      console.log('✅ MQTT bağlantısı kapatıldı');
      console.log('👋 Güle güle!\n');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

process.on('SIGTERM', () => {
  console.log('\n🛑 SIGTERM alındı, servis durduruluyor...');
  if (mqttClient) {
    mqttClient.end(() => process.exit(0));
  } else {
    process.exit(0);
  }
});

// Beklenmeyen hatalar
process.on('uncaughtException', (err) => {
  console.error('\n💥 Beklenmeyen hata:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n💥 Promise hatası:', reason);
});

// ========================================
// BAŞLAT!
// ========================================
main();

