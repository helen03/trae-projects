<template>
  <view class="error-page">
    <view class="error-content">
      <view class="error-icon">{{ iconMap[type] }}</view>
      <text class="error-title">{{ title }}</text>
      <text class="error-message">{{ message }}</text>
      
      <view class="error-actions">
        <button class="btn-retry" @click="handleRetry" v-if="showRetry">
          重新加载
        </button>
        <button class="btn-back" @click="handleBack" v-if="showBack">
          返回上一页
        </button>
        <button class="btn-home" @click="handleHome" v-if="showHome">
          返回首页
        </button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  type: {
    type: String,
    default: 'error'
  },
  title: {
    type: String,
    default: ''
  },
  message: {
    type: String,
    default: ''
  },
  showRetry: {
    type: Boolean,
    default: true
  },
  showBack: {
    type: Boolean,
    default: true
  },
  showHome: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['retry'])

const iconMap = {
  error: '❌',
  network: '📡',
  empty: '📭',
  notFound: '🔍',
  forbidden: '🔒',
  maintenance: '🔧'
}

const defaultTitles = {
  error: '出错了',
  network: '网络异常',
  empty: '暂无数据',
  notFound: '页面不存在',
  forbidden: '没有权限',
  maintenance: '系统维护中'
}

const title = computed(() => props.title || defaultTitles[props.type] || '出错了')

const handleRetry = () => {
  emit('retry')
}

const handleBack = () => {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
  } else {
    uni.reLaunch({ url: '/pages/index/index' })
  }
}

const handleHome = () => {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<style scoped>
.error-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
  padding: 40rpx;
}

.error-content {
  text-align: center;
  padding: 60rpx;
  background: white;
  border-radius: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
  max-width: 600rpx;
  width: 100%;
}

.error-icon {
  font-size: 120rpx;
  margin-bottom: 30rpx;
}

.error-title {
  display: block;
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}

.error-message {
  display: block;
  font-size: 28rpx;
  color: #666;
  line-height: 1.6;
  margin-bottom: 40rpx;
}

.error-actions {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.btn-retry {
  background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
  color: white;
  border: none;
  border-radius: 50rpx;
  padding: 24rpx 40rpx;
  font-size: 32rpx;
  font-weight: bold;
}

.btn-back {
  background: white;
  color: #4CAF50;
  border: 2rpx solid #4CAF50;
  border-radius: 50rpx;
  padding: 22rpx 40rpx;
  font-size: 32rpx;
}

.btn-home {
  background: #f5f5f5;
  color: #666;
  border: none;
  border-radius: 50rpx;
  padding: 24rpx 40rpx;
  font-size: 32rpx;
}
</style>
