#!/usr/bin/env node

/**
 * Test Siparişi Gönder
 */

const mqtt = require('mqtt');

const MQTT_CONFIG = {
  host: '7a3a45932d6d425d8e6222e4e781d423.s1.eu.hivemq.cloud',
  port: 8883,
  protocol: 'mqtts',
  username: 'pi_restoran',
  password: 'Khal18811881..',
  clientId: `test_${Math.random().toString(16).substr(2, 8)}`,
};

const testOrder = {
  order_id: Math.floor(Math.random() * 10000),
  timestamp: new Date().toLocaleString('tr-TR', { 
    day: '2-digit',
    month: '2-digit', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).replace(',', ''),
  customer: {
    name: 'Test Müşteri',
    phone: '0555 123 45 67'
  },
  address: {
    title: 'Ev',
    city: 'İSTANBUL',
    district: 'KADIKÖY',
    neighborhood: 'MODA',
    street: 'Test Sokak No:1'
  },
  items: [
    {
      name: 'MARGARİTA PİZZA',
      quantity: 2,
      unit_price: 89.90,
      options: 'Ekstra Peynir',
      total: 179.80
    },
    {
      name: 'COCA-COLA',
      quantity: 2,
      unit_price: 15.00,
      total: 30.00
    }
  ],
  payment_type: 'Nakit',
  total_amount: 209.80
};

console.log('\n🧪 TEST SİPARİŞİ GÖNDERİLİYOR...\n');
console.log(`🆔 Sipariş No: ${testOrder.order_id}`);
console.log(`💰 Toplam: ${testOrder.total_amount} TL\n`);

const client = mqtt.connect(MQTT_CONFIG);

client.on('connect', () => {
  console.log('✅ MQTT Bağlandı\n');
  
  client.publish('restaurant/orders/new', JSON.stringify(testOrder), { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Hata:', err.message);
    } else {
      console.log('✅ Sipariş gönderildi!');
      console.log('\n💡 Pi\'deki logları kontrol et:\n');
      console.log('   Terminal 1: sudo journalctl -u scanprinter -f');
      console.log('   Terminal 2: sudo journalctl -u printdata -f\n');
    }
    
    setTimeout(() => {
      client.end();
      process.exit(0);
    }, 1000);
  });
});

client.on('error', (err) => {
  console.error('❌ MQTT Hatası:', err.message);
  process.exit(1);
});



