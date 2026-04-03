import { Request, Response, NextFunction } from 'express';
import { body, validationResult, ValidationChain } from 'express-validator';
import { ErrorResponses } from '../utils';

/**
 * 验证结果处理中间件
 */
export function handleValidationErrors(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.type === 'field' ? error.path : 'unknown',
      message: error.msg,
      value: error.type === 'field' ? error.value : undefined,
    }));
    
    ErrorResponses.validationError(res, formattedErrors);
    return;
  }
  
  next();
}

/**
 * 登录验证规则
 */
export const loginValidation: ValidationChain[] = [
  body('method')
    .notEmpty()
    .withMessage('登录方式不能为空')
    .isIn(['email_password', 'phone_code', 'email_code'])
    .withMessage('无效的登录方式'),
  
  body('email')
    .if(body('method').equals('email_password') || body('method').equals('email_code'))
    .notEmpty()
    .withMessage('邮箱不能为空')
    .isEmail()
    .withMessage('邮箱格式不正确')
    .normalizeEmail(),
  
  body('phone')
    .if(body('method').equals('phone_code'))
    .notEmpty()
    .withMessage('手机号不能为空')
    .matches(/^1[3-9]\d{9}$/)
    .withMessage('手机号格式不正确'),
  
  body('password')
    .if(body('method').equals('email_password'))
    .notEmpty()
    .withMessage('密码不能为空')
    .isLength({ min: 6, max: 128 })
    .withMessage('密码长度必须在6-128个字符之间'),
  
  body('code')
    .if(body('method').equals('phone_code') || body('method').equals('email_code'))
    .notEmpty()
    .withMessage('验证码不能为空')
    .isLength({ min: 6, max: 6 })
    .withMessage('验证码必须是6位数字')
    .isNumeric()
    .withMessage('验证码必须是数字'),
];

/**
 * 注册验证规则
 */
export const registerValidation: ValidationChain[] = [
  body('email')
    .optional()
    .isEmail()
    .withMessage('邮箱格式不正确')
    .normalizeEmail(),
  
  body('phone')
    .optional()
    .matches(/^1[3-9]\d{9}$/)
    .withMessage('手机号格式不正确'),
  
  body()
    .custom((value) => {
      if (!value.email && !value.phone) {
        throw new Error('邮箱和手机号至少填写一个');
      }
      return true;
    }),
  
  body('password')
    .optional()
    .isLength({ min: 8, max: 128 })
    .withMessage('密码长度必须在8-128个字符之间')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('密码必须包含大小写字母和数字'),
  
  body('code')
    .notEmpty()
    .withMessage('验证码不能为空')
    .isLength({ min: 6, max: 6 })
    .withMessage('验证码必须是6位数字'),
  
  body('nickname')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('昵称长度必须在2-50个字符之间'),
];

/**
 * 发送验证码验证规则
 */
export const sendCodeValidation: ValidationChain[] = [
  body('identifier')
    .notEmpty()
    .withMessage('标识符不能为空'),
  
  body('type')
    .notEmpty()
    .withMessage('类型不能为空')
    .isIn(['email', 'phone'])
    .withMessage('类型必须是email或phone'),
  
  body('purpose')
    .notEmpty()
    .withMessage('用途不能为空')
    .isIn(['login', 'register', 'reset_password', 'change_email', 'change_phone', 'bind_email', 'bind_phone'])
    .withMessage('无效的用途'),
  
  body()
    .custom((value) => {
      if (value.type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value.identifier)) {
          throw new Error('邮箱格式不正确');
        }
      } else if (value.type === 'phone') {
        const phoneRegex = /^1[3-9]\d{9}$/;
        if (!phoneRegex.test(value.identifier)) {
          throw new Error('手机号格式不正确');
        }
      }
      return true;
    }),
];

/**
 * 验证验证码验证规则
 */
export const verifyCodeValidation: ValidationChain[] = [
  body('identifier')
    .notEmpty()
    .withMessage('标识符不能为空'),
  
  body('code')
    .notEmpty()
    .withMessage('验证码不能为空')
    .isLength({ min: 6, max: 6 })
    .withMessage('验证码必须是6位数字'),
  
  body('type')
    .notEmpty()
    .withMessage('类型不能为空')
    .isIn(['email', 'phone'])
    .withMessage('类型必须是email或phone'),
  
  body('purpose')
    .notEmpty()
    .withMessage('用途不能为空')
    .isIn(['login', 'register', 'reset_password', 'change_email', 'change_phone', 'bind_email', 'bind_phone'])
    .withMessage('无效的用途'),
];

/**
 * 刷新令牌验证规则
 */
export const refreshTokenValidation: ValidationChain[] = [
  body('refreshToken')
    .notEmpty()
    .withMessage('刷新令牌不能为空'),
];

/**
 * 修改密码验证规则
 */
export const changePasswordValidation: ValidationChain[] = [
  body('oldPassword')
    .notEmpty()
    .withMessage('当前密码不能为空'),
  
  body('newPassword')
    .notEmpty()
    .withMessage('新密码不能为空')
    .isLength({ min: 8, max: 128 })
    .withMessage('密码长度必须在8-128个字符之间')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('密码必须包含大小写字母和数字'),
  
  body('confirmPassword')
    .notEmpty()
    .withMessage('确认密码不能为空')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('两次输入的密码不一致');
      }
      return true;
    }),
];

/**
 * 重置密码验证规则
 */
export const resetPasswordValidation: ValidationChain[] = [
  body('identifier')
    .notEmpty()
    .withMessage('标识符不能为空'),
  
  body('code')
    .notEmpty()
    .withMessage('验证码不能为空')
    .isLength({ min: 6, max: 6 })
    .withMessage('验证码必须是6位数字'),
  
  body('newPassword')
    .notEmpty()
    .withMessage('新密码不能为空')
    .isLength({ min: 8, max: 128 })
    .withMessage('密码长度必须在8-128个字符之间')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('密码必须包含大小写字母和数字'),
  
  body('type')
    .notEmpty()
    .withMessage('类型不能为空')
    .isIn(['email', 'phone'])
    .withMessage('类型必须是email或phone'),
];

/**
 * 更新用户信息验证规则
 */
export const updateUserValidation: ValidationChain[] = [
  body('nickname')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('昵称长度必须在2-50个字符之间'),
  
  body('avatar')
    .optional()
    .isURL()
    .withMessage('头像必须是有效的URL'),
];

/**
 * 创建设备名称验证规则
 */
export const updateDeviceValidation: ValidationChain[] = [
  body('deviceName')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('设备名称长度必须在1-100个字符之间'),
  
  body('pushToken')
    .optional()
    .trim(),
];

export default {
  handleValidationErrors,
  loginValidation,
  registerValidation,
  sendCodeValidation,
  verifyCodeValidation,
  refreshTokenValidation,
  changePasswordValidation,
  resetPasswordValidation,
  updateUserValidation,
  updateDeviceValidation,
};
