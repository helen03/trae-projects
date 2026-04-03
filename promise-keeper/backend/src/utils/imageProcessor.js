const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { logger } = require('./logger');

const UPLOAD_DIR = path.join(__dirname, '../../uploads');
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    return cb(new Error('不支持的文件类型'), false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE
  }
});

const compressImage = async (buffer, options = {}) => {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 80,
    format = 'jpeg'
  } = options;

  try {
    let image = sharp(buffer);
    
    const metadata = await image.metadata();
    
    if (metadata.width > maxWidth || metadata.height > maxHeight) {
      image = image.resize(maxWidth, maxHeight, {
        fit: 'inside',
        withoutEnlargement: true
      });
    }
    
    let outputBuffer;
    
    switch (format) {
      case 'jpeg':
      case 'jpg':
        outputBuffer = await image.jpeg({ quality }).toBuffer();
        break;
      case 'png':
        outputBuffer = await image.png({ compressionLevel: 8 }).toBuffer();
        break;
      case 'webp':
        outputBuffer = await image.webp({ quality }).toBuffer();
        break;
      default:
        outputBuffer = await image.jpeg({ quality }).toBuffer();
    }
    
    const compressionRatio = (
      (1 - outputBuffer.length / buffer.length) * 100
    ).toFixed(2);
    
    logger.info('Image compressed', {
      originalSize: `${(buffer.length / 1024).toFixed(2)}KB`,
      compressedSize: `${(outputBuffer.length / 1024).toFixed(2)}KB`,
      compressionRatio: `${compressionRatio}%`
    });
    
    return {
      buffer: outputBuffer,
      originalSize: buffer.length,
      compressedSize: outputBuffer.length,
      format
    };
  } catch (error) {
    logger.error('Image compression failed', { error: error.message });
    throw error;
  }
};

const saveImage = async (buffer, filename, subDir = '') => {
  const dir = subDir ? path.join(UPLOAD_DIR, subDir) : UPLOAD_DIR;
  
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  const filePath = path.join(dir, filename);
  await fs.promises.writeFile(filePath, buffer);
  
  logger.info('Image saved', { path: filePath });
  
  return filePath;
};

const deleteImage = async (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
      logger.info('Image deleted', { path: filePath });
    }
  } catch (error) {
    logger.error('Failed to delete image', { error: error.message });
  }
};

const generateFilename = (originalName, userId) => {
  const ext = path.extname(originalName);
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${userId}_${timestamp}_${random}${ext}`;
};

const getImageUrl = (filename, subDir = '') => {
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  const path = subDir ? `${subDir}/${filename}` : filename;
  return `${baseUrl}/uploads/${path}`;
};

module.exports = {
  upload,
  compressImage,
  saveImage,
  deleteImage,
  generateFilename,
  getImageUrl,
  UPLOAD_DIR,
  ALLOWED_TYPES,
  MAX_FILE_SIZE
};
