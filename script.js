// DOM元素
const fileInput = document.getElementById('fileInput');
const fileName = document.getElementById('fileName');
const subtitleHeight = document.getElementById('subtitleHeight');
const fontSize = document.getElementById('fontSize');
const fontColor = document.getElementById('fontColor');
const outlineColor = document.getElementById('outlineColor');
const bgColor = document.getElementById('bgColor');
const bgOpacity = document.getElementById('bgOpacity');
const bgOpacityValue = document.getElementById('bgOpacityValue');
const subtitleText = document.getElementById('subtitleText');
const generateBtn = document.getElementById('generateBtn');
const saveBtn = document.getElementById('saveBtn');
const previewArea = document.getElementById('previewArea');

// 全局变量
let originalImage = null;
let generatedCanvas = null;

// 更新透明度显示
bgOpacity.addEventListener('input', (e) => {
    bgOpacityValue.textContent = e.target.value + '%';
});

// 文件上传处理
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) {
        fileName.textContent = '未选择文件';
        originalImage = null;
        return;
    }

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
        alert('请选择图片文件！');
        fileInput.value = '';
        fileName.textContent = '未选择文件';
        return;
    }

    fileName.textContent = file.name;

    // 加载图片
    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            originalImage = img;
            // 如果有字幕内容，可以自动生成预览
            if (subtitleText.value.trim()) {
                generateSubtitle();
            }
        };
        img.onerror = () => {
            alert('图片加载失败，请重试！');
            originalImage = null;
        };
        img.src = event.target.result;
    };
    reader.onerror = () => {
        alert('文件读取失败，请重试！');
    };
    reader.readAsDataURL(file);
});

// 生成字幕图片
generateBtn.addEventListener('click', generateSubtitle);

function generateSubtitle() {
    // 验证输入
    if (!originalImage) {
        alert('请先选择图片文件！');
        return;
    }

    const text = subtitleText.value.trim();
    if (!text) {
        alert('请输入字幕内容！');
        return;
    }

    // 获取参数
    const height = parseInt(subtitleHeight.value) || 40;
    const size = parseInt(fontSize.value) || 20;
    const fColor = fontColor.value;
    const oColor = outlineColor.value;
    const bg = bgColor.value;
    const opacity = parseInt(bgOpacity.value) / 100;

    // 验证参数
    if (height < 20 || height > 200) {
        alert('字幕高度必须在20-200px之间！');
        return;
    }

    if (size < 10 || size > 100) {
        alert('字体大小必须在10-100px之间！');
        return;
    }

    if (size > height * 0.9) {
        alert('字体大小不能超过字幕高度的90%！');
        return;
    }

    // 分割文本为多行
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    if (lines.length === 0) {
        alert('请输入有效的字幕内容！');
        return;
    }

    // 计算Canvas尺寸
    const imgWidth = originalImage.width;
    const imgHeight = originalImage.height;
    const subtitleAreaHeight = lines.length * height;
    const canvasWidth = imgWidth;
    const canvasHeight = imgHeight + subtitleAreaHeight;

    // 创建Canvas
    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');

    // 绘制原图
    ctx.drawImage(originalImage, 0, 0);

    // 创建透明磨砂质感背景（关键：切割感效果，无分段）
    // 磨砂效果 = 原图底部区域的模糊版本 + 半透明色彩叠加
    
    // 步骤1: 截取原图底部区域（包含字幕区域对应的位置，稍微向上扩展以获取更多内容）
    const blurExtend = 150; // 向上扩展的高度，让模糊效果更自然
    const blurSourceHeight = Math.min(subtitleAreaHeight + blurExtend, imgHeight);
    const blurSourceY = imgHeight - blurSourceHeight;
    
    // 创建临时canvas用于获取和模糊原图底部区域
    const blurSourceCanvas = document.createElement('canvas');
    blurSourceCanvas.width = canvasWidth;
    blurSourceCanvas.height = blurSourceHeight;
    const blurSourceCtx = blurSourceCanvas.getContext('2d');
    
    // 从原图底部截取区域
    blurSourceCtx.drawImage(
        originalImage,
        0, blurSourceY, canvasWidth, blurSourceHeight,
        0, 0, canvasWidth, blurSourceHeight
    );
    
    // 步骤2: 对截取的区域应用模糊效果（磨砂质感的核心）
    const blurCanvas = document.createElement('canvas');
    blurCanvas.width = canvasWidth;
    blurCanvas.height = blurSourceHeight;
    const blurCtx = blurCanvas.getContext('2d');
    
    try {
        blurCtx.filter = 'blur(25px)'; // 模糊半径，值越大磨砂感越强
        blurCtx.drawImage(blurSourceCanvas, 0, 0);
        blurCtx.filter = 'none'; // 重置filter
    } catch (e) {
        // 如果浏览器不支持filter，直接使用原图
        blurCtx.drawImage(blurSourceCanvas, 0, 0);
    }
    
    // 步骤3: 将模糊后的背景绘制到字幕区域
    // 拉伸模糊背景以覆盖整个字幕区域（包括扩展部分）
    const finalBlurHeight = blurExtend + subtitleAreaHeight;
    ctx.drawImage(
        blurCanvas,
        0, 0, canvasWidth, blurSourceHeight,
        0, imgHeight - blurExtend, canvasWidth, finalBlurHeight
    );
    
    // 步骤4: 叠加半透明的渐变纯色层（形成磨砂玻璃效果）
    // 磨砂玻璃效果 = 模糊的背景 + 半透明色彩叠加
    const glassOpacity = opacity * 0.4; // 调整透明度，让背景更通透
    const gradient = ctx.createLinearGradient(0, imgHeight, 0, canvasHeight);
    gradient.addColorStop(0, hexToRgba(bg, glassOpacity * 0.9));
    gradient.addColorStop(0.5, hexToRgba(bg, glassOpacity));
    gradient.addColorStop(1, hexToRgba(bg, glassOpacity * 1.1));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, imgHeight, canvasWidth, subtitleAreaHeight);

    // 设置字体
    ctx.font = `bold ${size}px Arial, "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 绘制每一行字幕
    lines.forEach((line, index) => {
        const x = canvasWidth / 2;
        // 计算每行文字的Y坐标：原图高度 + (行索引 × 行高) + 行高的一半（垂直居中）
        const y = imgHeight + (index * height) + (height / 2);

        // 绘制文字描边（轮廓）
        ctx.strokeStyle = oColor;
        ctx.lineWidth = Math.max(2, size * 0.1); // 描边宽度根据字体大小调整
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.strokeText(line.trim(), x, y);

        // 绘制文字填充
        ctx.fillStyle = fColor;
        ctx.fillText(line.trim(), x, y);
    });

    // 保存生成的Canvas
    generatedCanvas = canvas;

    // 显示预览
    const img = new Image();
    img.src = canvas.toDataURL('image/png');
    img.onload = () => {
        previewArea.innerHTML = '';
        previewArea.appendChild(img);
        saveBtn.disabled = false;
    };
}

// 保存图片
saveBtn.addEventListener('click', () => {
    if (!generatedCanvas) {
        alert('请先生成字幕图片！');
        return;
    }

    // 生成文件名
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const originalFileName = fileName.textContent.replace(/\.[^/.]+$/, '') || 'subtitle';
    const filename = `${originalFileName}_${timestamp}.png`;

    // 下载图片
    generatedCanvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 'image/png');
});

// 工具函数：将十六进制颜色转换为RGBA
function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// 参数验证和提示
function validateAndUpdate() {
    const height = parseInt(subtitleHeight.value) || 40;
    const size = parseInt(fontSize.value) || 20;

    // 如果字体大小接近字幕高度，给出提示
    if (size > height * 0.9) {
        fontSize.style.borderColor = '#f44336';
    } else {
        fontSize.style.borderColor = '#ddd';
    }
}

subtitleHeight.addEventListener('input', validateAndUpdate);
fontSize.addEventListener('input', validateAndUpdate);

// 允许通过Enter键在文本框中换行（默认行为）
// 同时支持Ctrl+Enter生成
subtitleText.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        generateSubtitle();
    }
});

