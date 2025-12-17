const mqtt = require('mqtt');

// ========================================
// MQTT AYARLARI
// ========================================
const MQTT_CONFIG = {
  host: '7a3a45932d6d425d8e6222e4e781d423.s1.eu.hivemq.cloud',
  port: 8883,
  protocol: 'mqtts',
  username: 'pi_restoran',
  password: 'Khal18811881..',  // ⚠️ HiveMQ şifreni buraya yaz!
  clientId: `pi_restoran_${Math.random().toString(16).substr(2, 8)}`,
  clean: true,
  reconnectPeriod: 1000,
  keepalive: 60,
};

const TOPIC = '#';  // TÜM TOPIC'LERİ DİNLE (Debug için)

// ========================================
// BAŞLAT
// ========================================
console.log('🥧 Raspberry Pi MQTT Listener Başlatılıyor...');
console.log('=' .repeat(60));
console.log(`📡 Broker: ${MQTT_CONFIG.host}:${MQTT_CONFIG.port}`);
console.log(`👤 User: ${MQTT_CONFIG.username}`);
console.log(`🆔 Client ID: ${MQTT_CONFIG.clientId}`);
console.log(`🎯 Topic: ${TOPIC}`);
console.log('='.repeat(60));
console.log();

// ========================================
// MQTT CLIENT OLUŞTUR
// ========================================
const client = mqtt.connect(MQTT_CONFIG);

// ========================================
// BAĞLANTI BAŞARILI
// ========================================
client.on('connect', () => {
  console.log('✅ MQTT Broker\'a BAĞLANDI!');
  console.log(`🕐 ${new Date().toLocaleString('tr-TR')}`);
  console.log();
  
  // TÜM TOPIC'LERE SUBSCRIBE OL
  client.subscribe(TOPIC, { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Subscribe hatası:', err.message);
    } else {
      console.log(`🎧 "${TOPIC}" DİNLENİYOR...`);
      console.log('⏳ Sipariş bekleniyor...');
      console.log();
    }
  });
});

// ========================================
// MESAJ GELDİ!
// ========================================
client.on('message', (topic, message) => {
  console.log('\n' + '='.repeat(60));
  console.log('📨 YENİ MESAJ GELDİ!');
  console.log('='.repeat(60));
  console.log(`📍 Topic: ${topic}`);
  console.log(`🕐 Zaman: ${new Date().toLocaleString('tr-TR')}`);
  console.log(`📦 Boyut: ${message.length} bytes`);
  console.log('-'.repeat(60));
  
  try {
    // JSON parse et
    const data = JSON.parse(message.toString());
    
    // Sipariş mesajı mı kontrol et
    if (data.order_id) {
      console.log('🎯 SİPARİŞ TESPİT EDİLDİ!\n');
      
      // Temel bilgiler
      console.log(`🆔 Sipariş No: ${data.order_id}`);
      console.log(`📅 Tarih: ${data.order_date || 'N/A'}`);
      console.log(`⏰ Saat: ${data.order_time_only || 'N/A'}`);
      console.log(`📋 Tip: ${data.order_type || 'N/A'}`);
      console.log(`💰 Toplam: ${data.total_amount} TL`);
      console.log(`💳 Ödeme: ${data.payment_type || 'N/A'}`);
      
      // Ürünler
      if (data.items && data.items.length > 0) {
        console.log('\n🍽️  ÜRÜNLER:');
        data.items.forEach((item, index) => {
          console.log(`  ${index + 1}. ${item.product_name} x${item.quantity} = ${item.total_price} TL`);
          if (item.options) {
            console.log(`     ↳ Seçenek: ${item.options}`);
          }
          if (item.note) {
            console.log(`     ↳ Not: ${item.note}`);
          }
          if (item.removed_ingredients) {
            console.log(`     ↳ Çıkarılan: ${item.removed_ingredients}`);
          }
        });
      }
      
      // Adres (delivery için)
      if (data.delivery_address) {
        console.log('\n📍 TESLİMAT ADRESİ:');
        console.log(data.delivery_address.split('\n').map(line => `   ${line}`).join('\n'));
      }
      
      // Müşteri bilgisi
      if (data.customer_name || data.customer_phone) {
        console.log('\n👤 MÜŞTERİ:');
        if (data.customer_name) console.log(`   İsim: ${data.customer_name}`);
        if (data.customer_phone) console.log(`   Tel: ${data.customer_phone}`);
      }
      
      // Masa bilgisi (table için)
      if (data.table_name) {
        console.log('\n🪑 MASA BİLGİSİ:');
        console.log(`   Salon: ${data.salon_name || 'N/A'}`);
        console.log(`   Masa: ${data.table_name}`);
        console.log(`   Ödeme: ${data.payment_place || 'N/A'}`);
      }
      
      // Genel not
      if (data.note) {
        console.log(`\n📝 Not: ${data.note}`);
      }
      
      // Kupon
      if (data.coupon_code) {
        console.log(`\n🎫 Kupon: ${data.coupon_code} (-${data.discount_amount} TL)`);
      }
      
      console.log('\n' + '🖨️ '.repeat(20));
      console.log('   *** BU NOKTADA FİŞ YAZDIRILACAK ***');
      console.log('🖨️ '.repeat(20));
      
    } else {
      // Sipariş değil, başka bir mesaj
      console.log('ℹ️  Sipariş dışı mesaj\n');
      console.log(JSON.stringify(data, null, 2));
    }
    
  } catch (err) {
    // JSON değil, raw mesaj
    console.log('⚠️  JSON formatında değil, raw data:\n');
    console.log(message.toString());
  }
  
  console.log('='.repeat(60));
  console.log('⏳ Yeni sipariş bekleniyor...\n');
});

// ========================================
// BAĞLANTI HATALARI
// ========================================
client.on('error', (err) => {
  console.error('\n❌ MQTT HATASI:', err.message);
  console.error('Stack:', err.stack);
});

client.on('close', () => {
  console.warn('\n⚠️  Bağlantı kapandı');
});

client.on('offline', () => {
  console.warn('\n📴 Offline durumda');
});

client.on('reconnect', () => {
  console.log('\n🔄 Yeniden bağlanılıyor...');
});

// ========================================
// PROGRAM KAPANIRKEN
// ========================================
process.on('SIGINT', () => {
  console.log('\n\n🛑 Program durduruluyor...');
  client.end(() => {
    console.log('✅ Bağlantı kapatıldı');
    console.log('👋 Güle güle!');
    process.exit(0);
  });
});

// ========================================
// HATA YÖNETİMİ
// ========================================
process.on('uncaughtException', (err) => {
  console.error('\n💥 Beklenmeyen hata:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n💥 Promise hatası:', reason);
});
