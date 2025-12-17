#!/usr/bin/env node

const mqtt = require('mqtt');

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

console.log('[BAŞLAT] Restoran Printer Service başlatılıyor...');
console.log(`[INFO] Broker: ${MQTT_CONFIG.host}`);

const client = mqtt.connect(MQTT_CONFIG);

client.on('connect', () => {
  console.log('[BAĞLANDI] MQTT Broker bağlantısı başarılı');
  client.subscribe('#', { qos: 1 }, (err) => {
    if (!err) {
      console.log('[DİNLE] Siparişler dinleniyor...');
    }
  });
});

client.on('message', (topic, message) => {
  console.log(`\n[MESAJ] ${new Date().toISOString()} - Topic: ${topic}`);
  
  try {
    const data = JSON.parse(message.toString());
    if (data.order_id) {
      console.log(`[SİPARİŞ] #${data.order_id} - ${data.total_amount} TL`);
      console.log(`[DETAY] ${data.items?.length || 0} ürün`);
      // TODO: Fiş yazdırma buraya gelecek
      console.log('[YAZDIR] Fiş yazdırılacak (henüz printer yok)');
    }
  } catch (err) {
    console.log('[RAW]', message.toString().substring(0, 100));
  }
});

client.on('error', (err) => console.error('[HATA]', err.message));
client.on('reconnect', () => console.log('[YENİDEN] Bağlanılıyor...'));

process.on('SIGTERM', () => {
  console.log('[KAPAT] Service durduruluyor...');
  client.end(() => process.exit(0));
});
