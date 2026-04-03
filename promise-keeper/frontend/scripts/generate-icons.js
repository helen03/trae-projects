const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const ICON_SIZES = [
  { name: 'icon-48', width: 48, height: 48, folder: 'android/mipmap-mdpi', filename: 'ic_launcher.png' },
  { name: 'icon-72', width: 72, height: 72, folder: 'android/mipmap-hdpi', filename: 'ic_launcher.png' },
  { name: 'icon-96', width: 96, height: 96, folder: 'android/mipmap-xhdpi', filename: 'ic_launcher.png' },
  { name: 'icon-144', width: 144, height: 144, folder: 'android/mipmap-xxhdpi', filename: 'ic_launcher.png' },
  { name: 'icon-192', width: 192, height: 192, folder: 'android/mipmap-xxxhdpi', filename: 'ic_launcher.png' },
  { name: 'icon-512', width: 512, height: 512, folder: 'android', filename: 'ic_launcher_play_store.png' },
  { name: 'icon-1024', width: 1024, height: 1024, folder: 'ios/AppIcon.appiconset', filename: 'AppIcon-1024.png' },
  { name: 'icon-180', width: 180, height: 180, folder: 'ios/AppIcon.appiconset', filename: 'AppIcon-180.png' },
  { name: 'icon-120', width: 120, height: 120, folder: 'ios/AppIcon.appiconset', filename: 'AppIcon-120.png' },
  { name: 'icon-167', width: 167, height: 167, folder: 'ios/AppIcon.appiconset', filename: 'AppIcon-167.png' },
  { name: 'icon-152', width: 152, height: 152, folder: 'ios/AppIcon.appiconset', filename: 'AppIcon-152.png' },
  { name: 'icon-58', width: 58, height: 58, folder: 'ios/AppIcon.appiconset', filename: 'AppIcon-58.png' },
  { name: 'miniprogram-icon', width: 512, height: 512, folder: 'miniprogram', filename: 'icon.png' }
];

const SPLASH_SIZES = [
  { name: 'splash-android', width: 1080, height: 1920, folder: 'android', filename: 'splash-portrait.png' },
  { name: 'splash-android-landscape', width: 1920, height: 1080, folder: 'android', filename: 'splash-landscape.png' },
  { name: 'splash-iphone14-pro-max', width: 1284, height: 2778, folder: 'ios', filename: 'splash-iphone14-pro-max.png' },
  { name: 'splash-iphone14-pro', width: 1179, height: 2556, folder: 'ios', filename: 'splash-iphone14-pro.png' },
  { name: 'splash-iphone14', width: 1170, height: 2532, folder: 'ios', filename: 'splash-iphone14.png' },
  { name: 'splash-iphone-se', width: 750, height: 1334, folder: 'ios', filename: 'splash-iphone-se.png' },
  { name: 'splash-ipad-pro-12', width: 2048, height: 2732, folder: 'ios', filename: 'splash-ipad-pro-12.png' },
  { name: 'splash-ipad-pro-11', width: 1668, height: 2388, folder: 'ios', filename: 'splash-ipad-pro-11.png' }
];

const STATIC_DIR = path.join(__dirname, '../static');
const OUTPUT_DIR = path.join(__dirname, '../assets');

async function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function convertSvgToPng(svgPath, outputPath, width, height) {
  const svgBuffer = fs.readFileSync(svgPath);
  
  await sharp(svgBuffer)
    .resize(width, height)
    .png()
    .toFile(outputPath);
}

async function generateIcons() {
  console.log('🎨 开始生成图标...\n');
  
  const iconSvgPath = path.join(STATIC_DIR, 'icon.svg');
  
  if (!fs.existsSync(iconSvgPath)) {
    console.error('❌ 找不到 icon.svg 文件');
    return;
  }
  
  for (const size of ICON_SIZES) {
    const outputDir = path.join(OUTPUT_DIR, size.folder);
    ensureDir(outputDir);
    
    const outputPath = path.join(outputDir, size.filename);
    
    await convertSvgToPng(iconSvgPath, outputPath, size.width, size.height);
    
    console.log(`✅ 生成: ${size.folder}/${size.filename} (${size.width}×${size.height})`);
  }
  
  console.log('\n🎉 图标生成完成！');
}

async function generateSplashScreens() {
  console.log('\n🎨 开始生成启动图...\n');
  
  const splashSvgPath = path.join(STATIC_DIR, 'splash.svg');
  
  if (!fs.existsSync(splashSvgPath)) {
    console.error('❌ 找不到 splash.svg 文件');
    return;
  }
  
  for (const size of SPLASH_SIZES) {
    const outputDir = path.join(OUTPUT_DIR, size.folder);
    ensureDir(outputDir);
    
    const outputPath = path.join(outputDir, size.filename);
    
    await convertSvgToPng(splashSvgPath, outputPath, size.width, size.height);
    
    console.log(`✅ 生成: ${size.folder}/${size.filename} (${size.width}×${size.height})`);
  }
  
  console.log('\n🎉 启动图生成完成！');
}

async function generateContentsJson() {
  const contents = {
    images: [
      { size: '1024x1024', idiom: 'universal', filename: 'AppIcon-1024.png', platform: 'ios' },
      { size: '180x180', idiom: 'iphone', filename: 'AppIcon-180.png' },
      { size: '120x120', idiom: 'iphone', filename: 'AppIcon-120.png' },
      { size: '167x167', idiom: 'ipad', filename: 'AppIcon-167.png' },
      { size: '152x152', idiom: 'ipad', filename: 'AppIcon-152.png' },
      { size: '58x58', idiom: 'iphone', filename: 'AppIcon-58.png', role: 'settings' }
    ],
    info: {
      version: 1,
      author: 'xcode'
    }
  };
  
  const contentsPath = path.join(OUTPUT_DIR, 'ios/AppIcon.appiconset/Contents.json');
  fs.writeFileSync(contentsPath, JSON.stringify(contents, null, 2));
  console.log('✅ 生成: ios/AppIcon.appiconset/Contents.json');
}

async function main() {
  console.log('═══════════════════════════════════════════');
  console.log('     自律挑战 - 图标和启动图生成工具');
  console.log('═══════════════════════════════════════════\n');
  
  try {
    ensureDir(OUTPUT_DIR);
    
    await generateIcons();
    await generateSplashScreens();
    await generateContentsJson();
    
    console.log('\n═══════════════════════════════════════════');
    console.log('     所有资源生成完成！');
    console.log('═══════════════════════════════════════════');
    console.log(`\n📁 输出目录: ${OUTPUT_DIR}`);
    
  } catch (error) {
    console.error('❌ 生成失败:', error.message);
    process.exit(1);
  }
}

main();
