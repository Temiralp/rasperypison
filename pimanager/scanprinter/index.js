#!/usr/bin/env node

/**
 * ScanPrinter Service
 * Yazıcıları tarar, bağlantıyı yönetir ve HTTP API sağlar
 */

const express = require('express');
const fs = require('fs');
const { ThermalPrinter, PrinterTypes } = require('node-thermal-printer');

// Config yükle
const config = require('./config.json');

const app = express();
app.use(express.json());

// State
let printerState = {
  connected: false,
  port: null,
  lastScan: null,
  error: null,
  printer: null
};

/**
 * Yazıcı portlarını tara
 */
async function scanPrinters() {
  console.log('[SCAN] 🔍 Yazıcı taranıyor...');
  
  for (const port of config.ports) {
    if (!fs.existsSync(port)) continue;
    
    console.log(`[SCAN] ✓ Port bulundu: ${port}`);
    
    try {
      const testPrinter = new ThermalPrinter({
        type: PrinterTypes[config.printerConfig.type.toUpperCase()] || PrinterTypes.EPSON,
        interface: port,
        width: config.printerConfig.width,
        characterSet: config.printerConfig.characterSet,
        removeSpecialCharacters: false,
        lineCharacter: '-',
        options: config.printerConfig.options
      });

      const isConnected = await testPrinter.isPrinterConnected();
      
      if (isConnected) {
        console.log(`[SCAN] ✅ Çalışan yazıcı: ${port}`);
        return { port, printer: testPrinter };
      }
    } catch (err) {
      console.log(`[SCAN] ⚠️  Bağlantı hatası: ${port} - ${err.message}`);
    }
  }
  
  console.log('[SCAN] ❌ Hiçbir yazıcı bulunamadı');
  return null;
}

/**
 * Yazıcı bağlantısını başlat
 */
async function connectPrinter() {
  const result = await scanPrinters();
  
  if (result) {
    printerState.connected = true;
    printerState.port = result.port;
    printerState.printer = result.printer;
    printerState.lastScan = new Date();
    printerState.error = null;
    console.log(`[PRINTER] ✅ Bağlandı: ${result.port}`);
  } else {
    printerState.connected = false;
    printerState.port = null;
    printerState.printer = null;
    printerState.lastScan = new Date();
    printerState.error = 'Yazıcı bulunamadı';
    console.log('[PRINTER] ❌ Bağlantı yok');
  }
}

/**
 * Watchdog - Sürekli kontrol
 */
setInterval(async () => {
  if (!printerState.connected) {
    console.log('[WATCHDOG] 🔍 Yazıcı aranıyor...');
    await connectPrinter();
  } else {
    try {
      await printerState.printer.isPrinterConnected();
    } catch (err) {
      console.log('[WATCHDOG] ⚠️  Bağlantı koptu, yeniden taranıyor...');
      printerState.connected = false;
      printerState.printer = null;
      await connectPrinter();
    }
  }
}, config.scanInterval);

// ========================================
// HTTP API
// ========================================

/**
 * GET /status - Yazıcı durumunu döndür
 */
app.get('/status', (req, res) => {
  res.json({
    connected: printerState.connected,
    port: printerState.port,
    lastScan: printerState.lastScan,
    error: printerState.error
  });
});

/**
 * GET /health - Health check
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'scanprinter' });
});

/**
 * POST /print - Fiş yazdır
 */
app.post('/print', async (req, res) => {
  if (!printerState.connected || !printerState.printer) {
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
    // Content bir array ise (komutlar dizisi)
    if (Array.isArray(content)) {
      for (const cmd of content) {
        switch (cmd.type) {
          case 'text':
            printerState.printer.println(cmd.value);
            break;
          case 'bold':
            printerState.printer.bold(cmd.value);
            break;
          case 'alignCenter':
            printerState.printer.alignCenter();
            break;
          case 'alignLeft':
            printerState.printer.alignLeft();
            break;
          case 'alignRight':
            printerState.printer.alignRight();
            break;
          case 'drawLine':
            printerState.printer.drawLine();
            break;
          case 'cut':
            printerState.printer.cut();
            break;
          case 'setTextSize':
            printerState.printer.setTextSize(cmd.width || 0, cmd.height || 0);
            break;
        }
      }
    }

    await printerState.printer.execute();
    printerState.printer.clear();

    res.json({ success: true });
  } catch (err) {
    console.error('[PRINT] ❌ Yazdırma hatası:', err.message);
    printerState.connected = false;
    res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
});

/**
 * POST /scan - Manuel tarama
 */
app.post('/scan', async (req, res) => {
  await connectPrinter();
  res.json({
    connected: printerState.connected,
    port: printerState.port
  });
});

// ========================================
// BAŞLAT
// ========================================
async function main() {
  console.log('');
  console.log('═'.repeat(60));
  console.log('   🖨️  SCANPRINTER SERVICE');
  console.log('═'.repeat(60));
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



