import { ref } from 'vue';

const ERROR_MESSAGES = {
  NETWORK_ERROR: '网络连接失败，请检查网络',
  SERVER_ERROR: '服务器错误，请稍后重试',
  UNAUTHORIZED: '登录已过期，请重新登录',
  FORBIDDEN: '没有权限访问',
  NOT_FOUND: '请求的资源不存在',
  VALIDATION_ERROR: '输入信息有误',
  RATE_LIMIT: '请求过于频繁，请稍后重试',
  UNKNOWN: '未知错误，请重试'
};

const HTTP_ERROR_MAP = {
  400: ERROR_MESSAGES.VALIDATION_ERROR,
  401: ERROR_MESSAGES.UNAUTHORIZED,
  403: ERROR_MESSAGES.FORBIDDEN,
  404: ERROR_MESSAGES.NOT_FOUND,
  429: ERROR_MESSAGES.RATE_LIMIT,
  500: ERROR_MESSAGES.SERVER_ERROR,
  502: ERROR_MESSAGES.SERVER_ERROR,
  503: ERROR_MESSAGES.SERVER_ERROR
};

export class ErrorHandler {
  constructor() {
    this.errorQueue = [];
    this.isShowing = false;
  }

  parseError(error) {
    if (!error) {
      return { message: ERROR_MESSAGES.UNKNOWN, code: 'UNKNOWN' };
    }

    if (error.response) {
      const { status, data } = error.response;
      const message = data?.message || HTTP_ERROR_MAP[status] || ERROR_MESSAGES.SERVER_ERROR;
      return { message, code: status };
    }

    if (error.request) {
      return { message: ERROR_MESSAGES.NETWORK_ERROR, code: 'NETWORK' };
    }

    if (error.message) {
      return { message: error.message, code: 'MESSAGE' };
    }

    return { message: ERROR_MESSAGES.UNKNOWN, code: 'UNKNOWN' };
  }

  handle(error, options = {}) {
    const { silent = false, duration = 2000 } = options;
    const parsed = this.parseError(error);

    if (!silent) {
      this.showToast(parsed.message, duration);
    }

    if (parsed.code === 401) {
      this.handleUnauthorized();
    }

    return parsed;
  }

  showToast(message, duration = 2000) {
    uni.showToast({
      title: message,
      icon: 'none',
      duration
    });
  }

  handleUnauthorized() {
    const userStore = require('@/store/user').useUserStore();
    userStore.logout();
    
    setTimeout(() => {
      uni.reLaunch({ url: '/pages/login/login' });
    }, 1500);
  }

  showConfirm(message, options = {}) {
    return new Promise((resolve) => {
      uni.showModal({
        title: options.title || '提示',
        content: message,
        showCancel: options.showCancel !== false,
        confirmText: options.confirmText || '确定',
        cancelText: options.cancelText || '取消',
        success: (res) => {
          resolve(res.confirm);
        }
      });
    });
  }

  showErrorPage(error) {
    const parsed = this.parseError(error);
    return {
      show: true,
      message: parsed.message,
      code: parsed.code,
      onRetry: () => {
        this.errorQueue = [];
      }
    };
  }
}

export const errorHandler = new ErrorHandler();

export function useErrorBoundary() {
  const error = ref(null);
  const hasError = ref(false);

  const captureError = (err) => {
    error.value = errorHandler.parseError(err);
    hasError.value = true;
  };

  const clearError = () => {
    error.value = null;
    hasError.value = false;
  };

  const retry = (fn) => {
    clearError();
    if (fn) {
      try {
        fn();
      } catch (err) {
        captureError(err);
      }
    }
  };

  return {
    error,
    hasError,
    captureError,
    clearError,
    retry
  };
}

export function withErrorHandling(fn, options = {}) {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (error) {
      errorHandler.handle(error, options);
      throw error;
    }
  };
}

export function globalErrorHandler(app) {
  app.config.errorHandler = (err, vm, info) => {
    console.error('Vue Error:', err, info);
    errorHandler.handle(err);
  };

  app.config.warnHandler = (msg, vm, trace) => {
    console.warn('Vue Warning:', msg, trace);
  };
}

export const safeExecute = async (fn, fallback = null) => {
  try {
    return await fn();
  } catch (error) {
    console.error('Safe execute error:', error);
    return fallback;
  }
};

export const safeSync = (fn, fallback = null) => {
  try {
    return fn();
  } catch (error) {
    console.error('Safe sync error:', error);
    return fallback;
  }
};
