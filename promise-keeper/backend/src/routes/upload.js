const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { 
  upload, 
  compressImage, 
  saveImage, 
  generateFilename, 
  getImageUrl 
} = require('../utils/imageProcessor');
const { logger } = require('../utils/logger');

router.post('/avatar', authMiddleware, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: '请选择图片文件'
      });
    }

    const userId = req.user.id;
    const filename = generateFilename(req.file.originalname, userId);
    
    const compressed = await compressImage(req.file.buffer, {
      maxWidth: 500,
      maxHeight: 500,
      quality: 85,
      format: 'jpeg'
    });
    
    await saveImage(compressed.buffer, filename, 'avatars');
    
    const avatarUrl = getImageUrl(filename, 'avatars');
    
    const db = require('../models');
    await db.User.update(
      { avatar: avatarUrl },
      { where: { id: userId } }
    );
    
    logger.info('Avatar uploaded', { userId, avatarUrl });
    
    res.json({
      success: true,
      message: '头像上传成功',
      data: { avatar: avatarUrl }
    });
  } catch (error) {
    logger.error('Avatar upload failed', { error: error.message });
    res.status(500).json({
      success: false,
      message: '上传失败，请重试'
    });
  }
});

router.post('/checkin', authMiddleware, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: '请选择打卡图片'
      });
    }

    const userId = req.user.id;
    const filename = generateFilename(req.file.originalname, userId);
    
    const compressed = await compressImage(req.file.buffer, {
      maxWidth: 1280,
      maxHeight: 720,
      quality: 80,
      format: 'jpeg'
    });
    
    await saveImage(compressed.buffer, filename, 'checkins');
    
    const photoUrl = getImageUrl(filename, 'checkins');
    
    logger.info('Checkin photo uploaded', { userId, photoUrl });
    
    res.json({
      success: true,
      message: '打卡图片上传成功',
      data: { photo: photoUrl }
    });
  } catch (error) {
    logger.error('Checkin photo upload failed', { error: error.message });
    res.status(500).json({
      success: false,
      message: '上传失败，请重试'
    });
  }
});

router.post('/post', authMiddleware, upload.array('images', 9), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请选择图片文件'
      });
    }

    const userId = req.user.id;
    const imageUrls = [];
    
    for (const file of req.files) {
      const filename = generateFilename(file.originalname, userId);
      
      const compressed = await compressImage(file.buffer, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 80,
        format: 'jpeg'
      });
      
      await saveImage(compressed.buffer, filename, 'posts');
      
      imageUrls.push(getImageUrl(filename, 'posts'));
    }
    
    logger.info('Post images uploaded', { userId, count: imageUrls.length });
    
    res.json({
      success: true,
      message: '图片上传成功',
      data: { images: imageUrls }
    });
  } catch (error) {
    logger.error('Post images upload failed', { error: error.message });
    res.status(500).json({
      success: false,
      message: '上传失败，请重试'
    });
  }
});

router.post('/goal', authMiddleware, upload.single('cover'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: '请选择封面图片'
      });
    }

    const userId = req.user.id;
    const filename = generateFilename(req.file.originalname, userId);
    
    const compressed = await compressImage(req.file.buffer, {
      maxWidth: 800,
      maxHeight: 400,
      quality: 85,
      format: 'jpeg'
    });
    
    await saveImage(compressed.buffer, filename, 'goals');
    
    const coverUrl = getImageUrl(filename, 'goals');
    
    logger.info('Goal cover uploaded', { userId, coverUrl });
    
    res.json({
      success: true,
      message: '封面上传成功',
      data: { cover: coverUrl }
    });
  } catch (error) {
    logger.error('Goal cover upload failed', { error: error.message });
    res.status(500).json({
      success: false,
      message: '上传失败，请重试'
    });
  }
});

module.exports = router;
