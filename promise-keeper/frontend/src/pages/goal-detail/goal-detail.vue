<template>
  <view class="detail-container">
    <view class="detail-card" v-if="goal">
      <view class="detail-header">
        <text class="goal-type">{{ getTypeName(goal.type) }}</text>
        <text :class="['goal-status', 'status-' + goal.status]">
          {{ getStatusName(goal.status) }}
        </text>
      </view>
      
      <text class="goal-title">{{ goal.title }}</text>
      <text class="goal-desc" v-if="goal.description">{{ goal.description }}</text>
      
      <view class="goal-progress">
        <view class="progress-header">
          <text>进度</text>
          <text>{{ goal.completedDays }} / {{ goal.periodDays }} 天</text>
        </view>
        <view class="progress-bar">
          <view 
            class="progress-fill" 
            :style="{ width: (goal.completedDays / goal.periodDays * 100) + '%' }"
          ></view>
        </view>
        <text class="progress-hint" v-if="goal.status === 'active'">
          还需要打卡 {{ goal.periodDays - goal.completedDays }} 天
        </text>
      </view>
      
      <view class="goal-stats">
        <view class="stat-item">
          <text class="stat-label">目标总量</text>
          <text class="stat-value">{{ goal.totalCount }}</text>
        </view>
        <view class="stat-item">
          <text class="stat-label">已完成</text>
          <text class="stat-value">{{ goal.completedCount }}</text>
        </view>
        <view class="stat-item">
          <text class="stat-label">周期</text>
          <text class="stat-value">{{ goal.periodDays }}天</text>
        </view>
      </view>
      
      <view class="goal-dates">
        <view class="date-item">
          <text class="date-label">开始日期</text>
          <text class="date-value">{{ goal.startDate }}</text>
        </view>
        <view class="date-item">
          <text class="date-label">结束日期</text>
          <text class="date-value">{{ goal.endDate }}</text>
        </view>
      </view>
      
      <view class="goal-money">
        <view class="money-row">
          <text>挑战金</text>
          <text class="money-value">¥{{ goal.challengeAmount }}</text>
        </view>
        <view class="money-row">
          <text>服务费</text>
          <text>¥{{ goal.serviceFee }}</text>
        </view>
        <view class="money-row">
          <text>保证金</text>
          <text class="deposit">¥{{ goal.deposit }}</text>
        </view>
      </view>
      
      <view class="goal-actions" v-if="goal.status === 'active'">
        <button class="btn-primary" @click="goCheckin">
          立即打卡
        </button>
      </view>
    </view>
    
    <view class="empty" v-if="!goal">
      <text>加载中...</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { goalsAPI } from '@/utils/api'

const goalId = ref('')
const goal = ref(null)

const getTypeName = (type) => {
  const types = {
    reading: '阅读',
    fitness: '健身',
    study: '学习',
    sleep: '早睡',
    other: '其他'
  }
  return types[type] || '其他'
}

const getStatusName = (status) => {
  const statusMap = {
    pending: '待支付',
    active: '进行中',
    completed: '已完成',
    failed: '已失败',
    cancelled: '已取消'
  }
  return statusMap[status] || status
}

const loadGoalDetail = async () => {
  try {
    const res = await goalsAPI.detail(goalId.value)
    goal.value = res.data
  } catch (e) {
    console.error(e)
  }
}

const goCheckin = () => {
  uni.navigateTo({ url: `/pages/checkin/checkin?goalId=${goalId.value}` })
}

onMounted(() => {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  const options = currentPage.options
  
  if (options.id) {
    goalId.value = options.id
    loadGoalDetail()
  }
})
</script>

<style scoped>
.detail-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 30rpx;
}

.detail-card {
  background: white;
  border-radius: 16rpx;
  padding: 40rpx 30rpx;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.goal-type {
  font-size: 24rpx;
  color: #4CAF50;
  background: #e8f5e9;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
}

.goal-status {
  font-size: 28rpx;
}

.status-pending { color: #ff9800; }
.status-active { color: #2196F3; }
.status-completed { color: #4CAF50; }
.status-failed { color: #f44336; }

.goal-title {
  font-size: 40rpx;
  font-weight: bold;
  display: block;
  margin-bottom: 16rpx;
}

.goal-desc {
  font-size: 28rpx;
  color: #666;
  display: block;
  margin-bottom: 30rpx;
}

.goal-progress {
  background: #f9f9f9;
  border-radius: 12rpx;
  padding: 24rpx;
  margin-bottom: 30rpx;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16rpx;
  font-size: 28rpx;
}

.progress-bar {
  height: 16rpx;
  background: #e0e0e0;
  border-radius: 8rpx;
  overflow: hidden;
  margin-bottom: 12rpx;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #81C784);
  border-radius: 8rpx;
}

.progress-hint {
  font-size: 24rpx;
  color: #999;
}

.goal-stats {
  display: flex;
  justify-content: space-between;
  padding: 30rpx 0;
  border-top: 1rpx solid #eee;
  border-bottom: 1rpx solid #eee;
  margin-bottom: 30rpx;
}

.stat-item {
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-bottom: 8rpx;
}

.stat-value {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.goal-dates {
  display: flex;
  justify-content: space-between;
  margin-bottom: 30rpx;
}

.date-item {
  flex: 1;
}

.date-label {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-bottom: 8rpx;
}

.date-value {
  font-size: 28rpx;
  color: #333;
}

.goal-money {
  background: #f9f9f9;
  border-radius: 12rpx;
  padding: 24rpx;
  margin-bottom: 30rpx;
}

.money-row {
  display: flex;
  justify-content: space-between;
  padding: 12rpx 0;
  font-size: 28rpx;
  color: #666;
}

.money-value {
  font-weight: bold;
  color: #333;
}

.deposit {
  color: #4CAF50;
}

.goal-actions button {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  font-size: 32rpx;
}
</style>
