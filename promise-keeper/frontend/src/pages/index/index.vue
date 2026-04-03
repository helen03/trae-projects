<template>
  <view class="index-container">
    <view class="header">
      <view class="user-info">
        <view class="avatar-placeholder" @click="goLogin">
          <text class="avatar-text">{{ hasUser ? '👤' : '👈' }}</text>
        </view>
        <view class="user-detail">
          <text class="nickname" @click="goLogin">{{ hasUser ? userInfo?.nickname || '用户' : '点击登录' }}</text>
          <text class="points" v-if="hasUser">积分: {{ userInfo?.total_points || 0 }}</text>
        </view>
      </view>
    </view>

    <view class="stats-card">
      <view class="stat-item">
        <text class="stat-value">{{ stats.total }}</text>
        <text class="stat-label">总目标</text>
      </view>
      <view class="stat-item">
        <text class="stat-value">{{ stats.active }}</text>
        <text class="stat-label">进行中</text>
      </view>
      <view class="stat-item">
        <text class="stat-value">{{ stats.completed }}</text>
        <text class="stat-label">已完成</text>
      </view>
      <view class="stat-item">
        <text class="stat-value">{{ stats.failed }}</text>
        <text class="stat-label">已失败</text>
      </view>
    </view>

    <view class="action-section">
      <button class="btn-primary" @click="goCreateGoal">🎯 创建新目标</button>
    </view>

    <view class="goals-section">
      <view class="section-header">
        <text class="section-title">我的目标</text>
      </view>

      <view class="empty" v-if="goals.length === 0">
        <text class="empty-text">还没有目标，创建一个吧！</text>
        <button class="btn-primary mt-20" @click="goCreateGoal">创建目标</button>
      </view>

      <view class="goals-list" v-else>
        <view 
          v-for="goal in goals" 
          :key="goal.id" 
          class="goal-card"
          @click="goGoalDetail(goal.id)"
        >
          <view class="goal-header">
            <text class="goal-type">{{ getTypeName(goal.type) }}</text>
            <text :class="['goal-status', 'status-' + goal.status]">
              {{ getStatusName(goal.status) }}
            </text>
          </view>
          <text class="goal-title">{{ goal.title }}</text>
          <view class="goal-progress">
            <text class="progress-text">{{ goal.completedDays || 0 }}/{{ goal.periodDays }}天</text>
            <view class="progress-bar">
              <view 
                class="progress-fill" 
                :style="{ width: ((goal.completedDays || 0) / goal.periodDays * 100) + '%' }"
              ></view>
            </view>
          </view>
          <view class="goal-footer">
            <text class="goal-amount">挑战金: ¥{{ goal.challengeAmount }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)
const hasUser = computed(() => userStore.isLogin && userInfo.value)

const goals = ref([])

const stats = computed(() => {
  return {
    total: goals.value.length,
    active: goals.value.filter(g => g.status === 'active').length,
    completed: goals.value.filter(g => g.status === 'completed').length,
    failed: goals.value.filter(g => g.status === 'failed').length
  }
})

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

const goLogin = () => {
  uni.navigateTo({ url: '/pages/login/login' })
}

const goCreateGoal = () => {
  uni.navigateTo({ url: '/pages/create-goal/create-goal' })
}

const goGoalDetail = (id) => {
  uni.navigateTo({ url: `/pages/goal-detail/goal-detail?id=${id}` })
}

onMounted(() => {
  console.log('首页加载了')
})
</script>

<style scoped>
.index-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 40rpx;
}

.header {
  background: linear-gradient(180deg, #4CAF50 0%, #81C784 100%);
  padding: 60rpx 30rpx 100rpx;
}

.user-info {
  display: flex;
  align-items: center;
}

.avatar-placeholder {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: rgba(255,255,255,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-text {
  font-size: 40rpx;
}

.user-detail {
  margin-left: 20rpx;
}

.nickname {
  display: block;
  font-size: 36rpx;
  color: white;
  font-weight: bold;
}

.points {
  font-size: 24rpx;
  color: rgba(255,255,255,0.8);
}

.stats-card {
  display: flex;
  background: white;
  border-radius: 16rpx;
  margin: -40rpx 30rpx 30rpx;
  padding: 30rpx 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.08);
}

.stat-item {
  flex: 1;
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.stat-label {
  font-size: 24rpx;
  color: #999;
}

.action-section {
  padding: 30rpx;
}

.btn-primary {
  background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
  color: white;
  border: none;
  border-radius: 50rpx;
  padding: 24rpx 40rpx;
  font-size: 32rpx;
  text-align: center;
  font-weight: bold;
}

.goals-section {
  padding: 30rpx;
}

.section-header {
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.empty {
  text-align: center;
  padding: 80rpx 40rpx;
  background: white;
  border-radius: 16rpx;
}

.empty-text {
  color: #999;
  font-size: 28rpx;
}

.mt-20 {
  margin-top: 30rpx;
}

.goals-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.goal-card {
  background: white;
  border-radius: 16rpx;
  padding: 30rpx;
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.05);
}

.goal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.goal-type {
  font-size: 24rpx;
  color: #4CAF50;
  background: #e8f5e9;
  padding: 4rpx 16rpx;
  border-radius: 8rpx;
}

.goal-status {
  font-size: 24rpx;
  padding: 4rpx 16rpx;
  border-radius: 8rpx;
}

.status-active {
  color: #4CAF50;
  background: #e8f5e9;
}

.status-completed {
  color: #2196F3;
  background: #e3f2fd;
}

.status-failed {
  color: #f44336;
  background: #ffebee;
}

.status-pending {
  color: #ff9800;
  background: #fff3e0;
}

.goal-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 16rpx;
}

.goal-progress {
  margin-bottom: 16rpx;
}

.progress-text {
  font-size: 24rpx;
  color: #666;
  display: block;
  margin-bottom: 8rpx;
}

.progress-bar {
  height: 12rpx;
  background: #f0f0f0;
  border-radius: 6rpx;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50 0%, #81C784 100%);
  border-radius: 6rpx;
  transition: width 0.3s ease;
}

.goal-footer {
  display: flex;
  justify-content: space-between;
}

.goal-amount {
  font-size: 24rpx;
  color: #ff9800;
}
</style>
