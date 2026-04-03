export const validators = {
  required: (value, message = '此项为必填') => {
    if (value === undefined || value === null || value === '') {
      return message;
    }
    return null;
  },

  phone: (value, message = '请输入正确的手机号') => {
    if (!value) return null;
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(value)) {
      return message;
    }
    return null;
  },

  email: (value, message = '请输入正确的邮箱地址') => {
    if (!value) return null;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return message;
    }
    return null;
  },

  minLength: (min) => (value, message) => {
    if (!value) return null;
    const msg = message || `长度不能少于${min}个字符`;
    if (value.length < min) {
      return msg;
    }
    return null;
  },

  maxLength: (max) => (value, message) => {
    if (!value) return null;
    const msg = message || `长度不能超过${max}个字符`;
    if (value.length > max) {
      return msg;
    }
    return null;
  },

  range: (min, max) => (value, message) => {
    if (!value) return null;
    const num = Number(value);
    const msg = message || `数值应在${min}到${max}之间`;
    if (isNaN(num) || num < min || num > max) {
      return msg;
    }
    return null;
  },

  positiveNumber: (value, message = '请输入正数') => {
    if (!value) return null;
    const num = Number(value);
    if (isNaN(num) || num <= 0) {
      return message;
    }
    return null;
  },

  integer: (value, message = '请输入整数') => {
    if (!value) return null;
    const num = Number(value);
    if (!Number.isInteger(num)) {
      return message;
    }
    return null;
  },

  date: (value, message = '请输入正确的日期') => {
    if (!value) return null;
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return message;
    }
    return null;
  },

  futureDate: (value, message = '日期必须是未来时间') => {
    if (!value) return null;
    const date = new Date(value);
    const now = new Date();
    if (date <= now) {
      return message;
    }
    return null;
  },

  pattern: (regex, message = '格式不正确') => (value) => {
    if (!value) return null;
    if (!regex.test(value)) {
      return message;
    }
    return null;
  },

  sameAs: (otherValue, message = '两次输入不一致') => (value) => {
    if (!value) return null;
    if (value !== otherValue) {
      return message;
    }
    return null;
  }
};

export class FormValidator {
  constructor(rules) {
    this.rules = rules;
    this.errors = {};
  }

  validate(field, value) {
    const fieldRules = this.rules[field];
    if (!fieldRules) return true;

    for (const rule of fieldRules) {
      const error = rule(value);
      if (error) {
        this.errors[field] = error;
        return false;
      }
    }

    delete this.errors[field];
    return true;
  }

  validateAll(data) {
    let isValid = true;
    this.errors = {};

    for (const field in this.rules) {
      const value = data[field];
      const fieldRules = this.rules[field];

      for (const rule of fieldRules) {
        const error = rule(value);
        if (error) {
          this.errors[field] = error;
          isValid = false;
          break;
        }
      }
    }

    return isValid;
  }

  getErrors() {
    return this.errors;
  }

  getError(field) {
    return this.errors[field] || null;
  }

  hasErrors() {
    return Object.keys(this.errors).length > 0;
  }

  clearErrors() {
    this.errors = {};
  }
}

export const goalFormRules = {
  title: [
    validators.required('请输入目标标题'),
    validators.minLength(2)('标题至少2个字符'),
    validators.maxLength(50)('标题最多50个字符')
  ],
  description: [
    validators.maxLength(500)('描述最多500个字符')
  ],
  target_days: [
    validators.required('请输入目标天数'),
    validators.integer('请输入整数'),
    validators.range(1, 365)('天数应在1-365之间')
  ],
  deposit_amount: [
    validators.required('请输入押金金额'),
    validators.positiveNumber('金额必须大于0'),
    validators.range(1, 10000)('金额应在1-10000元之间')
  ]
};

export const profileFormRules = {
  nickname: [
    validators.required('请输入昵称'),
    validators.minLength(2)('昵称至少2个字符'),
    validators.maxLength(20)('昵称最多20个字符')
  ],
  phone: [
    validators.phone('请输入正确的手机号')
  ],
  email: [
    validators.email('请输入正确的邮箱')
  ]
};

export const postFormRules = {
  title: [
    validators.required('请输入标题'),
    validators.maxLength(100)('标题最多100个字符')
  ],
  content: [
    validators.required('请输入内容'),
    validators.maxLength(5000)('内容最多5000个字符')
  ]
};

export const checkinFormRules = {
  content: [
    validators.maxLength(500)('打卡内容最多500个字符')
  ]
};
