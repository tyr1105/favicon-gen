(function() {
  'use strict';

  // ===== 状态 =====
  let originalImage = null;
  let generatedFiles = {};

  // ===== DOM 元素 =====
  const uploadZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');
  const results = document.getElementById('results');
  const bgColor = document.getElementById('bgColor');
  const bgColorLabel = document.getElementById('bgColorLabel');
  const transparentBg = document.getElementById('transparentBg');
  const padding = document.getElementById('padding');
  const paddingLabel = document.getElementById('paddingLabel');
  const borderRadius = document.getElementById('borderRadius');
  const borderRadiusLabel = document.getElementById('borderRadiusLabel');
  const regenerateBtn = document.getElementById('regenerateBtn');
  const htmlCode = document.getElementById('htmlCode');
  const manifestCode = document.getElementById('manifestCode');
  const copyHtmlBtn = document.getElementById('copyHtmlBtn');
  const copyManifestBtn = document.getElementById('copyManifestBtn');
  const downloadZipBtn = document.getElementById('downloadZipBtn');
  const reUploadBtn = document.getElementById('reUploadBtn');

  // ===== 上传处理 =====
  uploadZone.addEventListener('click', function() { fileInput.click(); });

  uploadZone.addEventListener('dragover', function(e) {
    e.preventDefault();
    uploadZone.classList.add('drag-over');
  });

  uploadZone.addEventListener('dragleave', function() {
    uploadZone.classList.remove('drag-over');
  });

  uploadZone.addEventListener('drop', function(e) {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
  });

  fileInput.addEventListener('change', function() {
    if (fileInput.files.length > 0) handleFile(fileInput.files[0]);
  });

  reUploadBtn.addEventListener('click', function() {
    results.style.display = 'none';
    document.querySelector('.hero').style.display = '';
    fileInput.value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  function handleFile(file) {
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件');
      return;
    }

    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        originalImage = img;
        document.querySelector('.hero').style.display = 'none';
        results.style.display = '';
        generateAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ===== 设置事件 =====
  bgColor.addEventListener('input', function() {
    bgColorLabel.textContent = bgColor.value;
  });

  padding.addEventListener('input', function() {
    paddingLabel.textContent = padding.value + '%';
  });

  borderRadius.addEventListener('input', function() {
    borderRadiusLabel.textContent = borderRadius.value + '%';
  });

  regenerateBtn.addEventListener('click', generateAll);

  // ===== 生成 favicon =====
  var SIZES = {
    'favicon-16x16.png': 16,
    'favicon-32x32.png': 32,
    'apple-touch-icon.png': 180,
    'android-chrome-192x192.png': 192,
    'android-chrome-512x512.png': 512
  };

  function generateAll() {
    if (!originalImage) return;
    generatedFiles = {};

    // 绘制预览
    drawPreview('originalCanvas', originalImage, 120);
    for (var name in SIZES) {
      var size = SIZES[name];
      var canvas = generateFaviconCanvas(originalImage, size);
      var previewId = 'preview' + size;
      var previewEl = document.getElementById(previewId);
      if (previewEl) {
        var pctx = previewEl.getContext('2d');
        pctx.clearRect(0, 0, 64, 64);
        pctx.drawImage(canvas, 0, 0, 64, 64);
      }
      generatedFiles[name] = canvas;
    }

    // 生成 ICO (使用32x32)
    generatedFiles['favicon.ico'] = generatedFiles['favicon-32x32.png'];

    // 生成 HTML 代码
    generateHtmlCode();
    // 生成 manifest.json
    generateManifest();
  }

  function generateFaviconCanvas(img, size) {
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');

    var pad = parseInt(padding.value) / 100;
    var rad = parseInt(borderRadius.value) / 100;
    var isTransparent = transparentBg.checked;

    // 填充背景
    if (!isTransparent) {
      ctx.fillStyle = bgColor.value;
      if (rad > 0) {
        roundRect(ctx, 0, 0, size, size, size * rad);
        ctx.fill();
      } else {
        ctx.fillRect(0, 0, size, size);
      }
    }

    // 计算绘制区域（考虑 padding）
    var drawSize = size * (1 - pad * 2);
    var offsetX = size * pad;
    var offsetY = size * pad;

    // 保持宽高比
    var ratio = Math.min(drawSize / img.width, drawSize / img.height);
    var w = img.width * ratio;
    var h = img.height * ratio;
    var x = offsetX + (drawSize - w) / 2;
    var y = offsetY + (drawSize - h) / 2;

    // 圆角裁剪
    if (rad > 0 && isTransparent) {
      ctx.save();
      roundRect(ctx, 0, 0, size, size, size * rad);
      ctx.clip();
      ctx.drawImage(img, x, y, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y, w, h);
    }

    return canvas;
  }

  function drawPreview(canvasId, img, maxSize) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var ratio = Math.min(maxSize / img.width, maxSize / img.height);
    canvas.width = img.width * ratio;
    canvas.height = img.height * ratio;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // ===== HTML 代码生成 =====
  function generateHtmlCode() {
    var code = '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n' +
      '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">\n' +
      '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n' +
      '<link rel="manifest" href="/site.webmanifest">';
    htmlCode.textContent = code;
  }

  // ===== Manifest 生成 =====
  function generateManifest() {
    var manifest = {
      "name": "",
      "short_name": "",
      "icons": [
        { "src": "/android-chrome-192x192.png", "sizes": "192x192", "type": "image/png" },
        { "src": "/android-chrome-512x512.png", "sizes": "512x512", "type": "image/png" }
      ],
      "theme_color": "#ffffff",
      "background_color": "#ffffff",
      "display": "standalone"
    };
    manifestCode.textContent = JSON.stringify(manifest, null, 2);
  }

  // ===== 复制功能 =====
  copyHtmlBtn.addEventListener('click', function() {
    copyToClipboard(htmlCode.textContent, copyHtmlBtn);
  });

  copyManifestBtn.addEventListener('click', function() {
    copyToClipboard(manifestCode.textContent, copyManifestBtn);
  });

  function copyToClipboard(text, btn) {
    navigator.clipboard.writeText(text).then(function() {
      btn.textContent = '\u2705 已复制';
      btn.classList.add('copied');
      setTimeout(function() {
        btn.textContent = '\ud83d\udccb 复制';
        btn.classList.remove('copied');
      }, 2000);
    });
  }

  // ===== 下载功能 =====
  function downloadCanvasAsPng(canvas, filename) {
    var link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  // 单独下载按钮
  document.getElementById('downloadIcoBtn').addEventListener('click', function() {
    if (generatedFiles['favicon.ico']) downloadCanvasAsPng(generatedFiles['favicon.ico'], 'favicon.ico');
  });
  document.getElementById('downloadPng16Btn').addEventListener('click', function() {
    if (generatedFiles['favicon-16x16.png']) downloadCanvasAsPng(generatedFiles['favicon-16x16.png'], 'favicon-16x16.png');
  });
  document.getElementById('downloadPng32Btn').addEventListener('click', function() {
    if (generatedFiles['favicon-32x32.png']) downloadCanvasAsPng(generatedFiles['favicon-32x32.png'], 'favicon-32x32.png');
  });
  document.getElementById('downloadAppleBtn').addEventListener('click', function() {
    if (generatedFiles['apple-touch-icon.png']) downloadCanvasAsPng(generatedFiles['apple-touch-icon.png'], 'apple-touch-icon.png');
  });
  document.getElementById('downloadAndroid192Btn').addEventListener('click', function() {
    if (generatedFiles['android-chrome-192x192.png']) downloadCanvasAsPng(generatedFiles['android-chrome-192x192.png'], 'android-chrome-192x192.png');
  });
  document.getElementById('downloadAndroid512Btn').addEventListener('click', function() {
    if (generatedFiles['android-chrome-512x512.png']) downloadCanvasAsPng(generatedFiles['android-chrome-512x512.png'], 'android-chrome-512x512.png');
  });

  // ZIP 下载（简易实现：用 Blob + 手动构造 zip 或逐个下载）
  // 因为不想引入外部库，我们逐个下载所有文件
  downloadZipBtn.addEventListener('click', function() {
    // 下载所有文件 + manifest
    var files = ['favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png',
                 'android-chrome-192x192.png', 'android-chrome-512x512.png'];

    files.forEach(function(name, i) {
      setTimeout(function() {
        downloadCanvasAsPng(generatedFiles[name], name);
      }, i * 300);
    });

    // 下载 manifest
    setTimeout(function() {
      var blob = new Blob([manifestCode.textContent], { type: 'application/json' });
      var link = document.createElement('a');
      link.download = 'site.webmanifest';
      link.href = URL.createObjectURL(blob);
      link.click();
      URL.revokeObjectURL(link.href);
    }, files.length * 300);

    // 下载 HTML 代码
    setTimeout(function() {
      var blob = new Blob([htmlCode.textContent], { type: 'text/html' });
      var link = document.createElement('a');
      link.download = 'favicon-html-code.txt';
      link.href = URL.createObjectURL(blob);
      link.click();
      URL.revokeObjectURL(link.href);
    }, (files.length + 1) * 300);
  });

})();
