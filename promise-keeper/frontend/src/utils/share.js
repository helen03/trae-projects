import platform from './platform'

class ShareManager {
  constructor() {
    this.defaultShareInfo = {
      title: '自律挑战 - 让坚持成为一种习惯',
      path: '/pages/index/index',
      imageUrl: '/static/share-image.png'
    }
  }

  setDefaultShareInfo(info) {
    this.defaultShareInfo = { ...this.defaultShareInfo, ...info }
  }

  getShareInfo(customInfo = {}) {
    return { ...this.defaultShareInfo, ...customInfo }
  }

  shareToTimeline(info = {}) {
    // #ifdef MP-WEIXIN
    return {
      title: info.title || this.defaultShareInfo.title,
      query: info.query || '',
      imageUrl: info.imageUrl || this.defaultShareInfo.imageUrl
    }
    // #endif
    
    // #ifndef MP-WEIXIN
    return null
    // #endif
  }

  shareToFriend(info = {}) {
    const shareInfo = this.getShareInfo(info)
    
    // #ifdef MP-WEIXIN
    return {
      title: shareInfo.title,
      path: shareInfo.path,
      imageUrl: shareInfo.imageUrl
    }
    // #endif
    
    // #ifdef MP-ALIPAY
    return {
      title: shareInfo.title,
      desc: shareInfo.desc || '一起来挑战吧！',
      path: shareInfo.path,
      imageUrl: shareInfo.imageUrl,
      bgImgUrl: shareInfo.imageUrl
    }
    // #endif
    
    // #ifdef MP-BAIDU
    return {
      title: shareInfo.title,
      content: shareInfo.desc || '一起来挑战吧！',
      path: shareInfo.path,
      imageUrl: shareInfo.imageUrl
    }
    // #endif
    
    // #ifdef MP-TOUTIAO
    return {
      title: shareInfo.title,
      path: shareInfo.path,
      imageUrl: shareInfo.imageUrl
    }
    // #endif
    
    return shareInfo
  }

  async shareAppMessage(info = {}) {
    const shareInfo = this.getShareInfo(info)
    
    // #ifdef H5
    return this.shareH5(shareInfo)
    // #endif
    
    // #ifdef APP-PLUS
    return this.shareApp(shareInfo)
    // #endif
    
    return shareInfo
  }

  async shareH5(info) {
    if (navigator.share) {
      try {
        await navigator.share({
          title: info.title,
          text: info.desc || info.title,
          url: info.path || window.location.href
        })
        return true
      } catch (err) {
        console.log('Share cancelled or failed:', err)
        return false
      }
    } else {
      this.copyShareLink(info)
      return true
    }
  }

  async shareApp(info) {
    return new Promise((resolve) => {
      uni.share({
        provider: 'weixin',
        scene: 'WXSceneSession',
        type: 0,
        title: info.title,
        summary: info.desc || info.title,
        href: info.path,
        imageUrl: info.imageUrl,
        success: () => {
          uni.showToast({ title: '分享成功', icon: 'success' })
          resolve(true)
        },
        fail: (err) => {
          console.error('Share failed:', err)
          uni.showToast({ title: '分享失败', icon: 'none' })
          resolve(false)
        }
      })
    })
  }

  copyShareLink(info) {
    const link = info.path || window.location.href
    uni.setClipboardData({
      data: link,
      success: () => {
        uni.showToast({ title: '链接已复制', icon: 'success' })
      }
    })
  }

  shareGoal(goal) {
    return this.shareToFriend({
      title: `我在自律挑战中设立了目标：${goal.title}`,
      path: `/pages/goal-detail/goal-detail?id=${goal.id}`,
      desc: `目标：${goal.title}，坚持${goal.target_days}天`
    })
  }

  shareCheckin(checkin, goal) {
    return this.shareToFriend({
      title: `我完成了「${goal.title}」的第${checkin.day_number}天打卡！`,
      path: `/pages/goal-detail/goal-detail?id=${goal.id}`,
      desc: `坚持就是胜利！`
    })
  }

  shareAchievement(achievement) {
    return this.shareToFriend({
      title: `我获得了「${achievement.name}」成就！`,
      path: '/pages/index/index',
      desc: achievement.description
    })
  }

  sharePost(post) {
    return this.shareToFriend({
      title: post.title || '来自自律挑战社区的分享',
      path: `/pages/post-detail/post-detail?id=${post.id}`,
      desc: post.content?.substring(0, 50) || ''
    })
  }
}

export const shareManager = new ShareManager()

export function setupShareMenu() {
  // #ifdef MP-WEIXIN
  wx.showShareMenu({
    withShareTicket: true,
    menus: ['shareAppMessage', 'shareTimeline']
  })
  // #endif
  
  // #ifdef MP-ALIPAY
  my.showSharePanel()
  // #endif
}

export function useShare(shareInfo = {}) {
  onShareAppMessage(() => {
    return shareManager.shareToFriend(shareInfo)
  })
  
  // #ifdef MP-WEIXIN
  onShareTimeline(() => {
    return shareManager.shareToTimeline(shareInfo)
  })
  // #endif
}
