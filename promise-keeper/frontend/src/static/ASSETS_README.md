# 应用图标和启动图资源说明

## 资源文件说明

本目录包含应用的图标和启动图模板文件，均为SVG格式，可导出为各平台所需的PNG格式。

---

## 一、应用图标 (App Icon)

### 源文件
- `icon.svg` - 应用图标源文件

### 设计说明
- 主色调：#4CAF50（绿色，代表成长与活力）
- 设计元素：目标靶心 + 勾选符号
- 风格：简洁、现代、扁平化

### 各平台尺寸要求

#### Android
| 密度 | 尺寸 | 文件名 | 路径 |
|------|------|--------|------|
| mdpi | 48×48 | ic_launcher.png | mipmap-mdpi/ |
| hdpi | 72×72 | ic_launcher.png | mipmap-hdpi/ |
| xhdpi | 96×96 | ic_launcher.png | mipmap-xhdpi/ |
| xxhdpi | 144×144 | ic_launcher.png | mipmap-xxhdpi/ |
| xxxhdpi | 192×192 | ic_launcher.png | mipmap-xxxhdpi/ |
| Play Store | 512×512 | ic_launcher_play_store.png | - |

#### iOS
| 设备 | 尺寸 | 文件名 |
|------|------|--------|
| App Store | 1024×1024 | AppIcon-1024.png |
| iPhone 14 Pro | 180×180 | AppIcon-180.png |
| iPhone | 120×120 | AppIcon-120.png |
| iPad Pro | 167×167 | AppIcon-167.png |
| iPad | 152×152 | AppIcon-152.png |
| Settings | 58×58 | AppIcon-58.png |

#### 小程序
| 平台 | 尺寸 | 说明 |
|------|------|------|
| 微信小程序 | 最多 1024×1024 | 建议使用 512×512 |
| 支付宝小程序 | 最多 1024×1024 | 建议使用 512×512 |
| 百度小程序 | 最多 1024×1024 | 建议使用 512×512 |
| 抖音小程序 | 最多 1024×1024 | 建议使用 512×512 |

---

## 二、启动图 (Splash Screen)

### 源文件
- `splash.svg` - 启动图源文件

### 设计说明
- 背景色：渐变绿色 (#4CAF50 → #2E7D32)
- 中心元素：应用图标
- 品牌名称：自律挑战
- Slogan：用押金激励自己，让自律更有动力

### 各平台尺寸要求

#### Android
| 尺寸 | 说明 |
|------|------|
| 1080×1920 | 竖屏启动图 |
| 1920×1080 | 横屏启动图 |

#### iOS
| 设备 | 尺寸 |
|------|------|
| iPhone 14 Pro Max | 1284×2778 |
| iPhone 14 Pro | 1179×2556 |
| iPhone 14 | 1170×2532 |
| iPhone SE (3rd) | 750×1334 |
| iPad Pro 12.9" | 2048×2732 |
| iPad Pro 11" | 1668×2388 |
| iPad Pro 10.5" | 1668×2388 |

#### 小程序
小程序通常不需要启动图，使用默认加载界面即可。

---

## 三、导出方法

### 方法一：使用在线工具
1. 访问 [SVG to PNG Converter](https://svgtopng.com/)
2. 上传 SVG 文件
3. 设置目标尺寸
4. 下载 PNG 文件

### 方法二：使用 Figma/Sketch
1. 导入 SVG 文件
2. 调整画布尺寸
3. 导出为 PNG（选择 2x 或 3x 以获得高清版本）

### 方法三：使用命令行工具

#### 安装工具
```bash
# macOS
brew install librsvg

# Ubuntu/Debian
sudo apt-get install librsvg2-bin
```

#### 导出命令
```bash
# 导出 512×512 图标
rsvg-convert -w 512 -h 512 icon.svg -o icon-512.png

# 导出 1024×1024 图标
rsvg-convert -w 1024 -h 1024 icon.svg -o icon-1024.png

# 导出 1080×1920 启动图
rsvg-convert -w 1080 -h 1920 splash.svg -o splash-1080x1920.png
```

### 方法四：使用 Node.js 脚本

#### 安装依赖
```bash
npm install sharp
```

#### 转换脚本
```javascript
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sizes = [
  { name: 'icon-48', width: 48, height: 48 },
  { name: 'icon-72', width: 72, height: 72 },
  { name: 'icon-96', width: 96, height: 96 },
  { name: 'icon-144', width: 144, height: 144 },
  { name: 'icon-192', width: 192, height: 192 },
  { name: 'icon-512', width: 512, height: 512 },
  { name: 'icon-1024', width: 1024, height: 1024 }
];

async function convertSvgToPng() {
  const svgBuffer = fs.readFileSync(path.join(__dirname, 'icon.svg'));
  
  for (const size of sizes) {
    await sharp(svgBuffer)
      .resize(size.width, size.height)
      .png()
      .toFile(path.join(__dirname, `${size.name}.png`));
    console.log(`Created ${size.name}.png`);
  }
}

convertSvgToPng();
```

---

## 四、文件命名规范

### Android
```
mipmap-mdpi/ic_launcher.png
mipmap-hdpi/ic_launcher.png
mipmap-xhdpi/ic_launcher.png
mipmap-xxhdpi/ic_launcher.png
mipmap-xxxhdpi/ic_launcher.png
```

### iOS
```
AppIcon.appiconset/
  ├── AppIcon-1024.png
  ├── AppIcon-180.png
  ├── AppIcon-120.png
  ├── AppIcon-167.png
  ├── AppIcon-152.png
  └── Contents.json
```

### 小程序
```
miniprogram/
  └── assets/
      └── icon.png (512×512)
```

---

## 五、注意事项

1. **保持一致性**：所有尺寸的图标应保持视觉一致性
2. **避免细节丢失**：小尺寸图标应简化细节
3. **安全区域**：重要内容应保持在安全区域内
4. **测试效果**：在实际设备上测试显示效果
5. **透明背景**：图标通常需要透明背景（PNG格式）
6. **启动图背景**：启动图通常使用纯色或渐变背景

---

## 六、设计规范参考

- [Apple Human Interface Guidelines - App Icons](https://developer.apple.com/design/human-interface-guidelines/foundations/app-icons)
- [Google Material Design - Iconography](https://material.io/design/iconography)
- [微信小程序设计指南](https://developers.weixin.qq.com/miniprogram/design/)
- [支付宝小程序设计规范](https://opendocs.alipay.com/mini/design)

---

**提示**：建议使用专业设计工具（如 Figma、Sketch、Adobe XD）进行图标设计，然后导出各平台所需的尺寸。
