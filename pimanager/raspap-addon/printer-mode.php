<?php
/**
 * Printer Mode Configuration Page for RaspAP
 * Bu sayfa RaspAP menüsüne eklenecek
 */

// Mod dosyası yolu
$modeFile = '/boot/printer-mode.txt';

// Mevcut modu oku
function getCurrentMode() {
    global $modeFile;
    if (file_exists($modeFile)) {
        $mode = trim(file_get_contents($modeFile));
        return strtoupper($mode);
    }
    return 'DEFAULT';
}

// Mod değiştir
$message = '';
$messageType = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['mode'])) {
    $newMode = strtoupper(trim($_POST['mode']));
    $validModes = ['KASA', 'MUTFAK', 'PAKETLEME', 'DEFAULT'];
    
    if (in_array($newMode, $validModes)) {
        // Dosyayı yaz
        $result = file_put_contents($modeFile, $newMode);
        
        if ($result !== false) {
            $message = "✅ Mod başarıyla değiştirildi: <strong>$newMode</strong>";
            $messageType = 'success';
            
            // Dosya izinlerini ayarla (okunaklı olsun)
            chmod($modeFile, 0644);
        } else {
            $message = "❌ Hata: Mod dosyası yazılamadı. Lütfen izinleri kontrol edin.";
            $messageType = 'danger';
        }
    } else {
        $message = "❌ Geçersiz mod seçimi!";
        $messageType = 'danger';
    }
}

$currentMode = getCurrentMode();
?>

<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Yazıcı Modu - RaspAP</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.0/dist/css/bootstrap.min.css">
    <style>
        body {
            background-color: #f5f5f5;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        .container {
            max-width: 600px;
            margin-top: 50px;
        }
        .card {
            border-radius: 15px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .card-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-radius: 15px 15px 0 0 !important;
            padding: 20px;
        }
        .mode-option {
            padding: 15px;
            margin: 10px 0;
            border: 2px solid #e0e0e0;
            border-radius: 10px;
            cursor: pointer;
            transition: all 0.3s;
        }
        .mode-option:hover {
            border-color: #667eea;
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(102, 126, 234, 0.2);
        }
        .mode-option.active {
            border-color: #667eea;
            background-color: #f0f4ff;
        }
        .mode-icon {
            font-size: 2em;
            margin-bottom: 10px;
        }
        .btn-save {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border: none;
            padding: 12px 40px;
            font-size: 16px;
            border-radius: 25px;
            transition: transform 0.2s;
        }
        .btn-save:hover {
            transform: scale(1.05);
        }
        .info-box {
            background-color: #fff;
            border-left: 4px solid #667eea;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="card-header text-center">
                <h2>🖨️ Yazıcı Modu Ayarları</h2>
                <p class="mb-0">Raspberry Pi yazıcı modunu seçin</p>
            </div>
            <div class="card-body">
                <?php if ($message): ?>
                    <div class="alert alert-<?php echo $messageType; ?> alert-dismissible fade show" role="alert">
                        <?php echo $message; ?>
                        <button type="button" class="close" data-dismiss="alert">
                            <span>&times;</span>
                        </button>
                    </div>
                <?php endif; ?>

                <div class="info-box">
                    <strong>📍 Mevcut Mod:</strong> 
                    <span class="badge badge-primary" style="font-size: 16px; padding: 8px 15px;">
                        <?php echo $currentMode; ?>
                    </span>
                </div>

                <form method="POST" id="modeForm">
                    <div class="row">
                        <!-- KASA -->
                        <div class="col-md-6">
                            <label>
                                <input type="radio" name="mode" value="KASA" <?php echo $currentMode === 'KASA' ? 'checked' : ''; ?> style="display:none;">
                                <div class="mode-option text-center <?php echo $currentMode === 'KASA' ? 'active' : ''; ?>">
                                    <div class="mode-icon">🏪</div>
                                    <h5>KASA</h5>
                                    <small>Ödeme ve toplam bilgileri</small>
                                </div>
                            </label>
                        </div>

                        <!-- MUTFAK -->
                        <div class="col-md-6">
                            <label>
                                <input type="radio" name="mode" value="MUTFAK" <?php echo $currentMode === 'MUTFAK' ? 'checked' : ''; ?> style="display:none;">
                                <div class="mode-option text-center <?php echo $currentMode === 'MUTFAK' ? 'active' : ''; ?>">
                                    <div class="mode-icon">👨‍🍳</div>
                                    <h5>MUTFAK</h5>
                                    <small>Ürün detayları ve notlar</small>
                                </div>
                            </label>
                        </div>

                        <!-- PAKETLEME -->
                        <div class="col-md-6">
                            <label>
                                <input type="radio" name="mode" value="PAKETLEME" <?php echo $currentMode === 'PAKETLEME' ? 'checked' : ''; ?> style="display:none;">
                                <div class="mode-option text-center <?php echo $currentMode === 'PAKETLEME' ? 'active' : ''; ?>">
                                    <div class="mode-icon">📦</div>
                                    <h5>PAKETLEME</h5>
                                    <small>Teslimat ve adres bilgileri</small>
                                </div>
                            </label>
                        </div>

                        <!-- DEFAULT -->
                        <div class="col-md-6">
                            <label>
                                <input type="radio" name="mode" value="DEFAULT" <?php echo $currentMode === 'DEFAULT' ? 'checked' : ''; ?> style="display:none;">
                                <div class="mode-option text-center <?php echo $currentMode === 'DEFAULT' ? 'active' : ''; ?>">
                                    <div class="mode-icon">📋</div>
                                    <h5>TAM FİŞ</h5>
                                    <small>Tüm bilgiler (varsayılan)</small>
                                </div>
                            </label>
                        </div>
                    </div>

                    <div class="text-center mt-4">
                        <button type="submit" class="btn btn-primary btn-save">
                            💾 Kaydet
                        </button>
                    </div>
                </form>

                <hr class="my-4">

                <div class="info-box">
                    <h6><strong>ℹ️ Mod Açıklamaları:</strong></h6>
                    <ul class="mb-0">
                        <li><strong>KASA:</strong> Müşteri, ödeme ve toplam tutar</li>
                        <li><strong>MUTFAK:</strong> Ürünler, seçenekler, hazırlık notları</li>
                        <li><strong>PAKETLEME:</strong> Teslimat adresi ve iletişim bilgileri</li>
                        <li><strong>TAM FİŞ:</strong> Tüm bilgileri içeren detaylı fiş</li>
                    </ul>
                </div>

                <div class="text-center mt-3">
                    <small class="text-muted">
                        Değişiklik anında etkinleşir, yeniden başlatma gerekmez
                    </small>
                </div>
            </div>
        </div>

        <div class="text-center mt-3">
            <a href="/" class="btn btn-secondary">← RaspAP'e Dön</a>
        </div>
    </div>

    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@4.6.0/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        // Mod seçildiğinde görsel güncelle
        $('input[name="mode"]').on('change', function() {
            $('.mode-option').removeClass('active');
            $(this).parent().find('.mode-option').addClass('active');
        });
    </script>
</body>
</html>

