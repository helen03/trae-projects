class PermissionManager {
  constructor() {
    this.permissions = {}
  }

  async checkAuth(scope) {
    return new Promise((resolve) => {
      // #ifdef MP-WEIXIN
      wx.getSetting({
        success: (res) => {
          if (res.authSetting[scope] === true) {
            resolve(true)
          } else if (res.authSetting[scope] === false) {
            resolve(false)
          } else {
            resolve(null)
          }
        },
        fail: () => resolve(null)
      })
      // #endif
      
      // #ifndef MP-WEIXIN
      resolve(null)
      // #endif
    })
  }

  async requestAuth(scope, title = '需要授权') {
    const hasAuth = await this.checkAuth(scope)
    
    if (hasAuth === true) {
      return true
    }
    
    if (hasAuth === false) {
      return this.openSetting(title)
    }
    
    return new Promise((resolve) => {
      // #ifdef MP-WEIXIN
      wx.authorize({
        scope,
        success: () => resolve(true),
        fail: () => resolve(false)
      })
      // #endif
      
      // #ifndef MP-WEIXIN
      resolve(true)
      // #endif
    })
  }

  async openSetting(title) {
    return new Promise((resolve) => {
      uni.showModal({
        title: '提示',
        content: title,
        confirmText: '去设置',
        success: (res) => {
          if (res.confirm) {
            // #ifdef MP-WEIXIN
            wx.openSetting({
              success: (settingRes) => {
                resolve(settingRes.authSetting[this.scope] === true)
              },
              fail: () => resolve(false)
            })
            // #endif
            
            // #ifndef MP-WEIXIN
            resolve(true)
            // #endif
          } else {
            resolve(false)
          }
        }
      })
    })
  }

  async chooseImage(options = {}) {
    const { count = 1, sizeType = ['compressed'], sourceType = ['album', 'camera'] } = options
    
    // #ifdef MP-WEIXIN
    const hasAuth = await this.requestAuth('scope.writePhotosAlbum', '需要相册权限才能选择图片')
    if (!hasAuth) {
      throw new Error('没有相册权限')
    }
    // #endif
    
    return new Promise((resolve, reject) => {
      uni.chooseImage({
        count,
        sizeType,
        sourceType,
        success: (res) => resolve(res.tempFilePaths),
        fail: (err) => reject(err)
      })
    })
  }

  async chooseVideo(options = {}) {
    const { sourceType = ['album', 'camera'], maxDuration = 60 } = options
    
    return new Promise((resolve, reject) => {
      uni.chooseVideo({
        sourceType,
        maxDuration,
        success: (res) => resolve(res),
        fail: (err) => reject(err)
      })
    })
  }

  async getLocation(options = {}) {
    const { type = 'gcj02' } = options
    
    // #ifdef MP-WEIXIN
    const hasAuth = await this.requestAuth('scope.userLocation', '需要位置权限才能获取位置')
    if (!hasAuth) {
      throw new Error('没有位置权限')
    }
    // #endif
    
    return new Promise((resolve, reject) => {
      uni.getLocation({
        type,
        success: (res) => resolve(res),
        fail: (err) => reject(err)
      })
    })
  }

  async saveImageToPhotosAlbum(filePath) {
    // #ifdef MP-WEIXIN
    const hasAuth = await this.requestAuth('scope.writePhotosAlbum', '需要相册权限才能保存图片')
    if (!hasAuth) {
      throw new Error('没有相册权限')
    }
    // #endif
    
    return new Promise((resolve, reject) => {
      uni.saveImageToPhotosAlbum({
        filePath,
        success: () => resolve(true),
        fail: (err) => reject(err)
      })
    })
  }

  async makePhoneCall(phoneNumber) {
    return new Promise((resolve, reject) => {
      uni.makePhoneCall({
        phoneNumber,
        success: () => resolve(true),
        fail: (err) => reject(err)
      })
    })
  }

  async scanCode(options = {}) {
    const { scanType = ['qrCode', 'barCode'] } = options
    
    // #ifdef MP-WEIXIN
    const hasAuth = await this.requestAuth('scope.camera', '需要相机权限才能扫码')
    if (!hasAuth) {
      throw new Error('没有相机权限')
    }
    // #endif
    
    return new Promise((resolve, reject) => {
      uni.scanCode({
        scanType,
        success: (res) => resolve(res),
        fail: (err) => reject(err)
      })
    })
  }

  async getClipboardData() {
    return new Promise((resolve, reject) => {
      uni.getClipboardData({
        success: (res) => resolve(res.data),
        fail: (err) => reject(err)
      })
    })
  }

  async setClipboardData(data) {
    return new Promise((resolve, reject) => {
      uni.setClipboardData({
        data,
        success: () => resolve(true),
        fail: (err) => reject(err)
      })
    })
  }
}

export const permission = new PermissionManager()
