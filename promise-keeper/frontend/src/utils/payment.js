import { request } from './api'

class PaymentManager {
  constructor() {
    this.platform = null
  }

  async init() {
    const platform = await import('./platform')
    this.platform = platform.default
  }

  async pay(orderInfo) {
    await this.init()
    
    if (this.platform?.isWechat) {
      return this.wxPay(orderInfo)
    }
    
    if (this.platform?.isAlipay) {
      return this.alipayPay(orderInfo)
    }
    
    if (this.platform?.isApp) {
      return this.appPay(orderInfo)
    }
    
    if (this.platform?.isH5) {
      return this.h5Pay(orderInfo)
    }
    
    throw new Error('不支持的支付方式')
  }

  async wxPay(orderInfo) {
    return new Promise((resolve, reject) => {
      // #ifdef MP-WEIXIN
      wx.requestPayment({
        timeStamp: orderInfo.timeStamp,
        nonceStr: orderInfo.nonceStr,
        package: orderInfo.package,
        signType: orderInfo.signType || 'MD5',
        paySign: orderInfo.paySign,
        success: (res) => {
          uni.showToast({ title: '支付成功', icon: 'success' })
          resolve(res)
        },
        fail: (err) => {
          if (err.errMsg.includes('cancel')) {
            uni.showToast({ title: '已取消支付', icon: 'none' })
          } else {
            uni.showToast({ title: '支付失败', icon: 'none' })
          }
          reject(err)
        }
      })
      // #endif
      
      // #ifndef MP-WEIXIN
      reject(new Error('仅支持微信小程序'))
      // #endif
    })
  }

  async alipayPay(orderInfo) {
    return new Promise((resolve, reject) => {
      // #ifdef MP-ALIPAY
      my.tradePay({
        tradeNO: orderInfo.tradeNO,
        success: (res) => {
          if (res.resultCode === '9000') {
            uni.showToast({ title: '支付成功', icon: 'success' })
            resolve(res)
          } else if (res.resultCode === '6001') {
            uni.showToast({ title: '已取消支付', icon: 'none' })
            reject(new Error('取消支付'))
          } else {
            uni.showToast({ title: '支付失败', icon: 'none' })
            reject(new Error('支付失败'))
          }
        },
        fail: (err) => {
          uni.showToast({ title: '支付失败', icon: 'none' })
          reject(err)
        }
      })
      // #endif
      
      // #ifndef MP-ALIPAY
      reject(new Error('仅支持支付宝小程序'))
      // #endif
    })
  }

  async appPay(orderInfo) {
    return new Promise((resolve, reject) => {
      // #ifdef APP-PLUS
      uni.requestPayment({
        provider: 'wxpay',
        orderInfo: orderInfo,
        success: (res) => {
          uni.showToast({ title: '支付成功', icon: 'success' })
          resolve(res)
        },
        fail: (err) => {
          if (err.errMsg.includes('cancel')) {
            uni.showToast({ title: '已取消支付', icon: 'none' })
          } else {
            uni.showToast({ title: '支付失败', icon: 'none' })
          }
          reject(err)
        }
      })
      // #endif
      
      // #ifndef APP-PLUS
      reject(new Error('仅支持APP'))
      // #endif
    })
  }

  async h5Pay(orderInfo) {
    // #ifdef H5
    if (orderInfo.mweb_url) {
      window.location.href = orderInfo.mweb_url
      return true
    }
    
    if (orderInfo.redirect_url) {
      window.location.href = orderInfo.redirect_url
      return true
    }
    
    throw new Error('H5支付参数错误')
    // #endif
    
    // #ifndef H5
    throw new Error('仅支持H5')
    // #endif
  }

  async createGoalDeposit(goalId, amount) {
    try {
      const res = await request({
        url: '/api/transactions/create-payment',
        method: 'POST',
        data: {
          goal_id: goalId,
          amount,
          type: 'deposit'
        }
      })
      
      if (res.success) {
        return await this.pay(res.data.paymentInfo)
      }
      
      throw new Error(res.message || '创建支付失败')
    } catch (error) {
      console.error('Create deposit payment failed:', error)
      throw error
    }
  }

  async checkPaymentStatus(orderId) {
    try {
      const res = await request({
        url: `/api/transactions/status/${orderId}`,
        method: 'GET'
      })
      
      return res.data
    } catch (error) {
      console.error('Check payment status failed:', error)
      throw error
    }
  }

  formatAmount(amount) {
    return (amount / 100).toFixed(2)
  }
}

export const payment = new PaymentManager()

export function usePayment() {
  const pay = async (orderInfo) => {
    try {
      const result = await payment.pay(orderInfo)
      return { success: true, data: result }
    } catch (error) {
      return { success: false, error }
    }
  }
  
  const createDeposit = async (goalId, amount) => {
    try {
      const result = await payment.createGoalDeposit(goalId, amount)
      return { success: true, data: result }
    } catch (error) {
      return { success: false, error }
    }
  }
  
  return {
    pay,
    createDeposit,
    checkStatus: payment.checkPaymentStatus,
    formatAmount: payment.formatAmount
  }
}
