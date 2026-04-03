<template>
  <view class="pay-container">
    <view class="pay-card">
      <text class="pay-title">确认支付</text>
      
      <view class="pay-amount">
        <text class="amount-label">支付金额</text>
        <text class="amount-value">¥{{ amount }}</text>
      </view>
      
      <view class="pay-detail">
        <view class="detail-row">
          <text>服务费</text>
          <text>¥{{ serviceFee }}</text>
        </view>
        <view class="detail-row">
          <text>保证金</text>
          <text>¥{{ deposit }}</text>
        </view>
        <view class="detail-row">
          <text>预计返还</text>
          <text class="refund">¥{{ deposit }}</text>
        </view>
      </view>
      
      <view class="pay-notice">
        <text class="notice-title">退款说明</text>
        <text class="notice-content">
          挑战完成后，保证金将全额返还。若未在规定周期内完成目标，保证金将捐赠给公益机构，平台不收取任何费用。
        </text>
      </view>
      
      <button class="btn-primary pay-btn" @click="handlePay">
        立即支付 ¥{{ amount }}
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { goalsAPI } from '@/utils/api'

const goalId = ref('')
const amount = ref(0)

const serviceFee = computed(() => {
  return Math.max(5, Math.round(amount.value * 0.1))
})

const deposit = computed(() => {
  return amount.value - serviceFee.value
})

onMounted(() => {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  const options = currentPage?.options || {}
  
  if (options.goalId) {
    goalId.value = options.goalId
  }
  if (options.amount) {
    amount.value = Number(options.amount)
  }
})

const handlePay = async () => {
  if (!goalId.value) return
  
  try {
    uni.showLoading({ title: '支付中...' })
    await goalsAPI.pay(goalId.value)
    uni.hideLoading()
    
    uni.showToast({ title: '支付成功', icon: 'success' })
    
    setTimeout(() => {
      uni.switchTab({ url: '/pages/index/index' })
    }, 1500)
  } catch (e) {
    uni.hideLoading()
    console.error(e)
  }
}
</script>

<style scoped>
.pay-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 30rpx;
}

.pay-card {
  background: white;
  border-radius: 16rpx;
  padding: 40rpx 30rpx;
}

.pay-title {
  font-size: 36rpx;
  font-weight: bold;
  text-align: center;
  display: block;
  margin-bottom: 40rpx;
}

.pay-amount {
  text-align: center;
  padding: 40rpx 0;
  border-bottom: 1rpx solid #eee;
}

.amount-label {
  display: block;
  font-size: 28rpx;
  color: #999;
  margin-bottom: 16rpx;
}

.amount-value {
  font-size: 72rpx;
  font-weight: bold;
  color: #333;
}

.pay-detail {
  padding: 30rpx 0;
  border-bottom: 1rpx solid #eee;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 12rpx 0;
  font-size: 28rpx;
  color: #666;
}

.detail-row .refund {
  color: #4CAF50;
}

.pay-notice {
  background: #fff8e1;
  border-radius: 12rpx;
  padding: 24rpx;
  margin: 30rpx 0;
}

.notice-title {
  display: block;
  font-size: 28rpx;
  font-weight: bold;
  color: #ff9800;
  margin-bottom: 12rpx;
}

.notice-content {
  font-size: 24rpx;
  color: #666;
  line-height: 1.6;
}

.pay-btn {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  font-size: 32rpx;
  margin-top: 40rpx;
}
</style>
