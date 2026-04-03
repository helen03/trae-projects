export default {
  isWechat: false,
  isAlipay: false,
  isBaidu: false,
  isToutiao: false,
  isQQ: false,
  isH5: false,
  isApp: false,
  
  init() {
    // #ifdef MP-WEIXIN
    this.isWechat = true
    // #endif
    
    // #ifdef MP-ALIPAY
    this.isAlipay = true
    // #endif
    
    // #ifdef MP-BAIDU
    this.isBaidu = true
    // #endif
    
    // #ifdef MP-TOUTIAO
    this.isToutiao = true
    // #endif
    
    // #ifdef MP-QQ
    this.isQQ = true
    // #endif
    
    // #ifdef H5
    this.isH5 = true
    // #endif
    
    // #ifdef APP-PLUS
    this.isApp = true
    // #endif
  },
  
  isMiniProgram() {
    return this.isWechat || this.isAlipay || this.isBaidu || this.isToutiao || this.isQQ
  },
  
  getPlatformName() {
    if (this.isWechat) return 'wechat'
    if (this.isAlipay) return 'alipay'
    if (this.isBaidu) return 'baidu'
    if (this.isToutiao) return 'toutiao'
    if (this.isQQ) return 'qq'
    if (this.isApp) return 'app'
    return 'h5'
  },
  
  getStatusBarHeight() {
    const systemInfo = uni.getSystemInfoSync()
    return systemInfo.statusBarHeight || 20
  },
  
  getNavigationBarHeight() {
    if (this.isMiniProgram() || this.isApp) {
      // #ifdef MP-WEIXIN
      const menuInfo = uni.getMenuButtonBoundingClientRect()
      return (menuInfo.top - this.getStatusBarHeight()) * 2 + menuInfo.height
      // #endif
      return 44
    }
    return 44
  },
  
  getSafeAreaBottom() {
    const systemInfo = uni.getSystemInfoSync()
    return systemInfo.safeAreaInsets?.bottom || 0
  },
  
  isIOS() {
    const systemInfo = uni.getSystemInfoSync()
    return systemInfo.platform === 'ios'
  },
  
  isAndroid() {
    const systemInfo = uni.getSystemInfoSync()
    return systemInfo.platform === 'android'
  },
  
  getVersion() {
    return uni.getSystemInfoSync().appVersion || '1.0.0'
  },
  
  getSDKVersion() {
    return uni.getSystemInfoSync().SDKVersion || '1.0.0'
  }
}

platform.init()
