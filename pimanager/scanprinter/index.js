#!/usr/bin/env node

/**
 * ScanPrinter Service
 * Yazıcıları tarar, bağlantıyı yönetir ve HTTP API sağlar
 * USB ve Network Printer desteği
 */

const express = require('express');
const fs = require('fs');
const net = require('net');
const { ThermalPrinter, PrinterTypes } = require('node-thermal-printer');

// Config yükle
const config = require('./config.json');

const app = express();
app.use(express.json());

// State
let printerState = {
  connected: false,
  mode: null, // 'usb' veya 'network'
  lastScan: null,
  error: null,
  usb: {
    available: false,
    port: null,
    printer: null
  },
  network: {
    available: false,
    ip: null,
    port: null
  }
};

/**
 * USB Yazıcıları Tara
 */
async function scanUSBPrinters() {
  if (!config.usb.enabled) {
    return null;
  }

  console.log('[SCAN] 🔍 USB yazıcı taranıyor...');
  
  for (const port of config.usb.ports) {
    if (!fs.existsSync(port)) continue;
    
    console.log(`[SCAN] ✓ USB port bulundu: ${port}`);
    
    try {
      const testPrinter = new ThermalPrinter({
        type: PrinterTypes[config.usb.printerConfig.type.toUpperCase()] || PrinterTypes.EPSON,
        interface: port,
        width: config.usb.printerConfig.width,
        characterSet: config.usb.printerConfig.characterSet,
        removeSpecialCharacters: false,
        lineCharacter: '-',
        options: config.usb.printerConfig.options
      });

      const isConnected = await testPrinter.isPrinterConnected();
      
      if (isConnected) {
        console.log(`[SCAN] ✅ Çalışan USB yazıcı: ${port}`);
        return { port, printer: testPrinter };
      }
    } catch (err) {
      console.log(`[SCAN] ⚠️  USB bağlantı hatası: ${port} - ${err.message}`);
    }
  }
  
  console.log('[SCAN] ❌ USB yazıcı bulunamadı');
  return null;
}

/**
 * Network Yazıcı Kontrol Et
 */
async function checkNetworkPrinter() {
  if (!config.network.enabled) {
    return false;
  }

  console.log('[SCAN] 🌐 Network yazıcı kontrol ediliyor...');
  console.log(`[SCAN] 📍 IP: ${config.network.printerIP}:${config.network.port}`);

  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timeout = config.network.timeout || 5000;

    socket.setTimeout(timeout);

    socket.on('connect', () => {
      console.log(`[SCAN] ✅ Network yazıcı bulundu: ${config.network.printerIP}`);
      socket.destroy();
      resolve(true);
    });

    socket.on('timeout', () => {
      console.log('[SCAN] ⏱️  Network yazıcı timeout');
      socket.destroy();
      resolve(false);
    });

    socket.on('error', (err) => {
      console.log(`[SCAN] ❌ Network yazıcı hatası: ${err.message}`);
      socket.destroy();
      resolve(false);
    });

    socket.connect(config.network.port, config.network.printerIP);
  });
}

/**
 * Yazıcı Bağlantısını Başlat (Otomatik Mod Seçimi)
 */
async function connectPrinter() {
  console.log('[CONNECT] 🔍 Yazıcı bağlantısı başlatılıyor...');
  console.log(`[CONNECT] 📋 Öncelik sırası: ${config.connectionPriority.join(' → ')}`);

  // Mevcut state'i sıfırla
  printerState.connected = false;
  printerState.mode = null;
  printerState.error = null;

  // Öncelik sırasına göre dene
  for (const mode of config.connectionPriority) {
    if (mode === 'usb') {
      const usbResult = await scanUSBPrinters();
      if (usbResult) {
        // USB bulundu, kullan
        printerState.connected = true;
        printerState.mode = 'usb';
        printerState.usb.available = true;
        printerState.usb.port = usbResult.port;
        printerState.usb.printer = usbResult.printer;
        printerState.lastScan = new Date();
        
        console.log('[CONNECT] ✅ Bağlantı başarılı!');
        console.log(`[CONNECT] 📌 Mod: USB`);
        console.log(`[CONNECT] 🔌 Port: ${usbResult.port}`);
        return;
      } else {
        printerState.usb.available = false;
        printerState.usb.port = null;
        printerState.usb.printer = null;
      }
    } else if (mode === 'network') {
      const networkAvailable = await checkNetworkPrinter();
      if (networkAvailable) {
        // Network bulundu, kullan
        printerState.connected = true;
        printerState.mode = 'network';
        printerState.network.available = true;
        printerState.network.ip = config.network.printerIP;
        printerState.network.port = config.network.port;
        printerState.lastScan = new Date();
        
        console.log('[CONNECT] ✅ Bağlantı başarılı!');
        console.log(`[CONNECT] 📌 Mod: NETWORK`);
        console.log(`[CONNECT] 🌐 IP: ${config.network.printerIP}:${config.network.port}`);
        return;
      } else {
        printerState.network.available = false;
        printerState.network.ip = null;
        printerState.network.port = null;
      }
    }
  }

  // Hiçbir yazıcı bulunamadı
  printerState.connected = false;
  printerState.mode = null;
  printerState.error = 'Hiçbir yazıcı bulunamadı';
  printerState.lastScan = new Date();
  console.log('[CONNECT] ❌ Yazıcı bağlantısı başarısız');
}

/**
 * USB Yazıcı ile Yazdır
 */
async function printUSB(content) {
  if (!printerState.usb.printer) {
    throw new Error('USB yazıcı bağlı değil');
  }

  console.log('[PRINT] 🖨️  USB üzerinden yazdırılıyor...');

  if (Array.isArray(content)) {
    for (const cmd of content) {
      switch (cmd.type) {
        case 'text':
          printerState.usb.printer.println(cmd.value);
          break;
        case 'bold':
          printerState.usb.printer.bold(cmd.value);
          break;
        case 'alignCenter':
          printerState.usb.printer.alignCenter();
          break;
        case 'alignLeft':
          printerState.usb.printer.alignLeft();
          break;
        case 'alignRight':
          printerState.usb.printer.alignRight();
          break;
        case 'drawLine':
          printerState.usb.printer.drawLine();
          break;
        case 'cut':
          printerState.usb.printer.cut();
          break;
        case 'setTextSize':
          printerState.usb.printer.setTextSize(cmd.width || 0, cmd.height || 0);
          break;
      }
    }
  }

  await printerState.usb.printer.execute();
  printerState.usb.printer.clear();

  console.log('[PRINT] ✅ USB yazdırma başarılı');
}

/**
 * Network Yazıcı ile Yazdır (RAW/ESC-POS)
 */
async function printNetwork(content) {
  console.log('[PRINT] 🌐 Network üzerinden yazdırılıyor...');

  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    
    socket.setTimeout(config.network.timeout || 5000);

    // ESC/POS komutlarını oluştur
    let escposData = Buffer.alloc(0);

    if (Array.isArray(content)) {
      for (const cmd of content) {
        switch (cmd.type) {
          case 'text':
            escposData = Buffer.concat([escposData, Buffer.from(cmd.value + '\n', 'utf8')]);
            break;
          case 'bold':
            // ESC E n (Bold on/off)
            escposData = Buffer.concat([escposData, Buffer.from([0x1B, 0x45, cmd.value ? 1 : 0])]);
            break;
          case 'alignCenter':
            // ESC a 1
            escposData = Buffer.concat([escposData, Buffer.from([0x1B, 0x61, 0x01])]);
            break;
          case 'alignLeft':
            // ESC a 0
            escposData = Buffer.concat([escposData, Buffer.from([0x1B, 0x61, 0x00])]);
            break;
          case 'alignRight':
            // ESC a 2
            escposData = Buffer.concat([escposData, Buffer.from([0x1B, 0x61, 0x02])]);
            break;
          case 'drawLine':
            escposData = Buffer.concat([escposData, Buffer.from('-'.repeat(48) + '\n', 'utf8')]);
            break;
          case 'cut':
            // GS V (Cut paper)
            escposData = Buffer.concat([escposData, Buffer.from([0x1D, 0x56, 0x00])]);
            break;
          case 'setTextSize':
            // GS ! n (Character size)
            const size = ((cmd.width || 0) << 4) | (cmd.height || 0);
            escposData = Buffer.concat([escposData, Buffer.from([0x1D, 0x21, size])]);
            break;
        }
      }
    }

    socket.on('connect', () => {
      socket.write(escposData, (err) => {
        if (err) {
          socket.destroy();
          reject(err);
        } else {
          console.log('[PRINT] ✅ Network yazdırma başarılı');
          socket.destroy();
          resolve();
        }
      });
    });

    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error('Network yazıcı timeout'));
    });

    socket.on('error', (err) => {
      socket.destroy();
      reject(err);
    });

    socket.connect(config.network.port, config.network.printerIP);
  });
}

/**
 * Watchdog - Dinamik Bağlantı Kontrolü
 */
setInterval(async () => {
  if (!printerState.connected) {
    console.log('[WATCHDOG] 🔍 Yazıcı aranıyor...');
    await connectPrinter();
  } else {
    // Mevcut modu kontrol et
    if (printerState.mode === 'usb') {
      try {
        if (printerState.usb.printer) {
          await printerState.usb.printer.isPrinterConnected();
        }
      } catch (err) {
        console.log('[WATCHDOG] ⚠️  USB bağlantısı koptu, yeniden taranıyor...');
        await connectPrinter();
      }
    } else if (printerState.mode === 'network') {
      const networkStillAvailable = await checkNetworkPrinter();
      if (!networkStillAvailable) {
        console.log('[WATCHDOG] ⚠️  Network bağlantısı koptu, yeniden taranıyor...');
        await connectPrinter();
      }
    }
  }
}, config.scanInterval);

// ========================================
// HTTP API
// ========================================

/**
 * GET /status - Detaylı yazıcı durumu
 */
app.get('/status', (req, res) => {
  res.json({
    connected: printerState.connected,
    mode: printerState.mode,
    lastScan: printerState.lastScan,
    error: printerState.error,
    details: {
      usb: {
        enabled: config.usb.enabled,
        available: printerState.usb.available,
        port: printerState.usb.port
      },
      network: {
        enabled: config.network.enabled,
        available: printerState.network.available,
        ip: printerState.network.ip,
        port: printerState.network.port
      }
    },
    priority: config.connectionPriority
  });
});

/**
 * GET /health - Health check
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'scanprinter' });
});

/**
 * POST /print - Fiş yazdır (Otomatik mod seçimi)
 */
app.post('/print', async (req, res) => {
  if (!printerState.connected) {
    return res.status(503).json({ 
      success: false, 
      error: 'Yazıcı bağlı değil' 
    });
  }

  const { content } = req.body;
  
  if (!content) {
    return res.status(400).json({ 
      success: false, 
      error: 'Content gerekli' 
    });
  }

  try {
    if (printerState.mode === 'usb') {
      await printUSB(content);
    } else if (printerState.mode === 'network') {
      await printNetwork(content);
    } else {
      throw new Error('Geçersiz yazıcı modu');
    }

    res.json({ 
      success: true,
      mode: printerState.mode 
    });
  } catch (err) {
    console.error('[PRINT] ❌ Yazdırma hatası:', err.message);
    
    // Hata durumunda bağlantıyı sıfırla
    if (printerState.mode === 'usb') {
      printerState.usb.available = false;
      printerState.connected = false;
    } else if (printerState.mode === 'network') {
      printerState.network.available = false;
      printerState.connected = false;
    }

    res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
});

/**
 * POST /scan - Manuel yeniden tarama
 */
app.post('/scan', async (req, res) => {
  console.log('[API] 📡 Manuel tarama istendi');
  await connectPrinter();
  res.json({
    connected: printerState.connected,
    mode: printerState.mode,
    usb: {
      available: printerState.usb.available,
      port: printerState.usb.port
    },
    network: {
      available: printerState.network.available,
      ip: printerState.network.ip
    }
  });
});

// ========================================
// BAŞLAT
// ========================================
async function main() {
  console.log('');
  console.log('═'.repeat(60));
  console.log('   🖨️  SCANPRINTER SERVICE v2.0');
  console.log('═'.repeat(60));
  console.log('');
  console.log('[CONFIG] 📋 Ayarlar:');
  console.log(`[CONFIG]    USB: ${config.usb.enabled ? '✅ Aktif' : '❌ Pasif'}`);
  console.log(`[CONFIG]    Network: ${config.network.enabled ? '✅ Aktif' : '❌ Pasif'}`);
  console.log(`[CONFIG]    Öncelik: ${config.connectionPriority.join(' → ')}`);
  console.log(`[CONFIG]    Tarama: Her ${config.scanInterval / 1000} saniye`);
  console.log('');

  // İlk tarama
  await connectPrinter();

  // HTTP Sunucusunu başlat
  app.listen(config.port, () => {
    console.log(`[HTTP] 🌐 API hazır: http://localhost:${config.port}`);
    console.log(`[HTTP] 📍 Endpoints:`);
    console.log(`[HTTP]    GET  /status`);
    console.log(`[HTTP]    GET  /health`);
    console.log(`[HTTP]    POST /print`);
    console.log(`[HTTP]    POST /scan`);
    console.log('');
    console.log('═'.repeat(60));
    console.log('   ✅ SERVİS ÇALIŞIYOR');
    console.log('═'.repeat(60));
    console.log('');
  });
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
