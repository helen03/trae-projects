const express = require('express');
const router = express.Router();
const axios = require('axios');
const jwt = require('jsonwebtoken');
const { User, DeviceToken } = require('../models');
const { logger } = require('../utils/logger');
const { pushNotificationService } = require('../utils/pushNotification');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

router.post('/wechat', async (req, res) => {
  try {
    const { code, userInfo, inviteCode } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: '缺少code参数' });
    }

    const wxAppId = process.env.WECHAT_APP_ID;
    const wxAppSecret = process.env.WECHAT_APP_SECRET;

    const tokenRes = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
      params: {
        appid: wxAppId,
        secret: wxAppSecret,
        js_code: code,
        grant_type: 'authorization_code'
      }
    });

    if (tokenRes.data.errcode) {
      logger.error('WeChat auth failed', { error: tokenRes.data });
      return res.status(400).json({ 
        success: false, 
        message: tokenRes.data.errmsg || '微信登录失败' 
      });
    }

    const { openid, session_key, unionid } = tokenRes.data;

    let user = await User.findOne({ 
      where: { wechat_openid: openid } 
    });

    if (!user) {
      user = await User.create({
        wechat_openid: openid,
        wechat_unionid: unionid,
        nickname: userInfo?.nickName || `用户${Date.now().toString().slice(-6)}`,
        avatar: userInfo?.avatarUrl,
        gender: userInfo?.gender || 0,
        login_type: 'wechat',
        last_login: new Date()
      });
      logger.info('New WeChat user created', { userId: user.id });
    } else {
      await user.update({
        last_login: new Date(),
        ...(userInfo?.nickName && { nickname: userInfo.nickName }),
        ...(userInfo?.avatarUrl && { avatar: userInfo.avatarUrl })
      });
    }

    const token = jwt.sign(
      { userId: user.id, openid },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          phone: user.phone,
          isNewUser: !user.phone
        }
      }
    });
  } catch (error) {
    logger.error('WeChat login failed', { error: error.message });
    res.status(500).json({ success: false, message: '登录失败' });
  }
});

router.post('/wechat-app', async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: '缺少code参数' });
    }

    const wxOpenAppId = process.env.WECHAT_OPEN_APP_ID;
    const wxOpenAppSecret = process.env.WECHAT_OPEN_APP_SECRET;

    const tokenRes = await axios.get('https://api.weixin.qq.com/sns/oauth2/access_token', {
      params: {
        appid: wxOpenAppId,
        secret: wxOpenAppSecret,
        code,
        grant_type: 'authorization_code'
      }
    });

    if (tokenRes.data.errcode) {
      logger.error('WeChat app auth failed', { error: tokenRes.data });
      return res.status(400).json({ 
        success: false, 
        message: tokenRes.data.errmsg || '微信登录失败' 
      });
    }

    const { access_token, openid, unionid } = tokenRes.data;

    const userRes = await axios.get('https://api.weixin.qq.com/sns/userinfo', {
      params: {
        access_token,
        openid
      }
    });

    const wxUserInfo = userRes.data;

    let user = await User.findOne({ 
      where: { wechat_unionid: unionid } 
    });

    if (!user) {
      user = await User.create({
        wechat_openid: openid,
        wechat_unionid: unionid,
        nickname: wxUserInfo.nickname || `用户${Date.now().toString().slice(-6)}`,
        avatar: wxUserInfo.headimgurl,
        gender: wxUserInfo.sex || 0,
        login_type: 'wechat_app',
        last_login: new Date()
      });
      logger.info('New WeChat app user created', { userId: user.id });
    } else {
      await user.update({
        last_login: new Date(),
        nickname: wxUserInfo.nickname || user.nickname,
        avatar: wxUserInfo.headimgurl || user.avatar
      });
    }

    const token = jwt.sign(
      { userId: user.id, openid },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          phone: user.phone,
          isNewUser: !user.phone
        }
      }
    });
  } catch (error) {
    logger.error('WeChat app login failed', { error: error.message });
    res.status(500).json({ success: false, message: '登录失败' });
  }
});

router.post('/alipay', async (req, res) => {
  try {
    const { code, userInfo } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: '缺少code参数' });
    }

    const alipayAppId = process.env.ALIPAY_APP_ID;
    const alipayPrivateKey = process.env.ALIPAY_PRIVATE_KEY;

    const AlipaySdk = require('alipay-sdk').default;
    const alipaySdk = new AlipaySdk({
      appId: alipayAppId,
      privateKey: alipayPrivateKey,
      alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY
    });

    const result = await alipaySdk.exec('alipay.system.oauth.token', {
      grantType: 'authorization_code',
      code
    });

    if (!result.userId) {
      logger.error('Alipay auth failed', { result });
      return res.status(400).json({ 
        success: false, 
        message: '支付宝登录失败' 
      });
    }

    const alipayUserId = result.userId;

    let user = await User.findOne({ 
      where: { alipay_user_id: alipayUserId } 
    });

    if (!user) {
      user = await User.create({
        alipay_user_id: alipayUserId,
        nickname: userInfo?.nickName || `用户${Date.now().toString().slice(-6)}`,
        avatar: userInfo?.avatar,
        login_type: 'alipay',
        last_login: new Date()
      });
      logger.info('New Alipay user created', { userId: user.id });
    } else {
      await user.update({
        last_login: new Date(),
        ...(userInfo?.nickName && { nickname: userInfo.nickName }),
        ...(userInfo?.avatar && { avatar: userInfo.avatar })
      });
    }

    const token = jwt.sign(
      { userId: user.id, alipayUserId },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          phone: user.phone,
          isNewUser: !user.phone
        }
      }
    });
  } catch (error) {
    logger.error('Alipay login failed', { error: error.message });
    res.status(500).json({ success: false, message: '登录失败' });
  }
});

router.post('/apple', async (req, res) => {
  try {
    const { identityToken, user: appleUser } = req.body;

    if (!identityToken) {
      return res.status(400).json({ success: false, message: '缺少identityToken' });
    }

    const jwt = require('jsonwebtoken');
    const jwksClient = require('jwks-rsa');

    const client = jwksClient({
      jwksUri: 'https://appleid.apple.com/auth/keys'
    });

    const decoded = jwt.decode(identityToken, { complete: true });
    const kid = decoded.header.kid;

    const key = await client.getSigningKey(kid);
    const signingKey = key.getPublicKey();

    const payload = jwt.verify(identityToken, signingKey);

    const appleUserId = payload.sub;

    let user = await User.findOne({ 
      where: { apple_user_id: appleUserId } 
    });

    if (!user) {
      user = await User.create({
        apple_user_id: appleUserId,
        nickname: appleUser?.name?.firstName 
          ? `${appleUser.name.firstName}${appleUser.name.lastName || ''}` 
          : `用户${Date.now().toString().slice(-6)}`,
        email: payload.email,
        login_type: 'apple',
        last_login: new Date()
      });
      logger.info('New Apple user created', { userId: user.id });
    } else {
      await user.update({
        last_login: new Date()
      });
    }

    const token = jwt.sign(
      { userId: user.id, appleUserId },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          phone: user.phone,
          email: user.email,
          isNewUser: !user.phone
        }
      }
    });
  } catch (error) {
    logger.error('Apple login failed', { error: error.message });
    res.status(500).json({ success: false, message: '登录失败' });
  }
});

router.post('/bind-phone', async (req, res) => {
  try {
    const userId = req.user?.id;
    const { phone, code } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: '未登录' });
    }

    if (!phone || !code) {
      return res.status(400).json({ success: false, message: '参数不完整' });
    }

    const existingUser = await User.findOne({ 
      where: { phone, id: { [require('sequelize').Op.ne]: userId } } 
    });

    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: '该手机号已被其他账号绑定' 
      });
    }

    await User.update({ phone }, { where: { id: userId } });

    logger.info('Phone bound', { userId, phone: phone.slice(-4) });

    res.json({ success: true, message: '绑定成功' });
  } catch (error) {
    logger.error('Bind phone failed', { error: error.message });
    res.status(500).json({ success: false, message: '绑定失败' });
  }
});

router.post('/device-token', async (req, res) => {
  try {
    const userId = req.user?.id;
    const { deviceToken, platform, deviceId, deviceName } = req.body;

    if (!userId || !deviceToken || !platform) {
      return res.status(400).json({ success: false, message: '参数不完整' });
    }

    await pushNotificationService.registerDevice(userId, deviceToken, platform, {
      deviceId,
      deviceName
    });

    res.json({ success: true, message: '设备注册成功' });
  } catch (error) {
    logger.error('Register device token failed', { error: error.message });
    res.status(500).json({ success: false, message: '注册失败' });
  }
});

router.delete('/device-token', async (req, res) => {
  try {
    const userId = req.user?.id;
    const { deviceToken } = req.body;

    if (!userId || !deviceToken) {
      return res.status(400).json({ success: false, message: '参数不完整' });
    }

    await pushNotificationService.unregisterDevice(userId, deviceToken);

    res.json({ success: true, message: '设备注销成功' });
  } catch (error) {
    logger.error('Unregister device token failed', { error: error.message });
    res.status(500).json({ success: false, message: '注销失败' });
  }
});

module.exports = router;
