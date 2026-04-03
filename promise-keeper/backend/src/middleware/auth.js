const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'promise-keeper-secret-key-2024';

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, phone: user.phone },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

const verifyToken = (token) => {
  return jwt.verify(token, JWT_SECRET);
};

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        code: 401,
        message: '未授权，请先登录'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      code: 401,
      message: 'Token无效或已过期'
    });
  }
};

module.exports = {
  generateToken,
  verifyToken,
  authMiddleware,
  JWT_SECRET
};
