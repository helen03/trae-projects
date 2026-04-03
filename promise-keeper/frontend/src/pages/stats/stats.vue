<template>
  <view class="stats-container">
    <CustomNav title="数据统计" />
    
    <view class="stats-content" :style="{ paddingTop: navHeight + 20 + 'px' }">
      <view class="overview-section">
        <view class="section-title">概览</view>
        <view class="overview-cards">
          <view class="overview-card">
            <text class="card-value">{{ overview.goals?.total || 0 }}</text>
            <text class="card-label">总目标</text>
          </view>
          <view class="overview-card">
            <text class="card-value">{{ overview.goals?.active || 0 }}</text>
            <text class="card-label">进行中</text>
          </view>
          <view class="overview-card">
            <text class="card-value">{{ overview.goals?.completed || 0 }}</text>
            <text class="card-label">已完成</text>
          </view>
          <view class="overview-card">
            <text class="card-value">{{ overview.checkins?.total || 0 }}</text>
            <text class="card-label">总打卡</text>
          </view>
        </view>
      </view>

      <view class="finance-section">
        <view class="section-title">财务统计</view>
        <view class="finance-cards">
          <view class="finance-card">
            <text class="finance-label">总押金</text>
            <text class="finance-value">¥{{ (overview.finance?.totalDeposit || 0).toFixed(2) }}</text>
          </view>
          <view class="finance-card">
            <text class="finance-label">已退还</text>
            <text class="finance-value success">¥{{ (overview.finance?.totalRefund || 0).toFixed(2) }}</text>
          </view>
          <view class="finance-card">
            <text class="finance-label">已扣除</text>
            <text class="finance-value danger">¥{{ (overview.finance?.totalForfeit || 0).toFixed(2) }}</text>
          </view>
        </view>
      </view>

      <view class="leaderboard-section">
        <view class="section-header">
          <text class="section-title">排行榜</text>
          <view class="tabs">
            <text 
              class="tab" 
              :class="{ active: leaderboardType === 'checkins' }"
              @click="changeLeaderboard('checkins')"
            >打卡榜</text>
            <text 
              class="tab" 
              :class="{ active: leaderboardType === 'goals' }"
              @click="changeLeaderboard('goals')"
            >目标榜</text>
            <text 
              class="tab" 
              :class="{ active: leaderboardType === 'streak' }"
              @click="changeLeaderboard('streak')"
            >连续榜</text>
          </view>
        </view>
        
        <view class="leaderboard-list">
          <view 
            class="leaderboard-item" 
            v-for="(item, index) in leaderboard" 
            :key="item.user?.id"
          >
            <view class="rank" :class="getRankClass(index)">
              {{ index + 1 }}
            </view>
            <image 
              class="user-avatar" 
              :src="item.user?.avatar || '/static/default-avatar.png'" 
              mode="aspectFill"
            />
            <text class="user-name">{{ item.user?.nickname || '未知用户' }}</text>
            <text class="user-count">{{ item.count }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { request } from '@/utils/api'
import CustomNav from '@/components/CustomNav.vue'
import platform from '@/utils/platform'

const navHeight = computed(() => platform.getStatusBarHeight() + platform.getNavigationBarHeight())

const overview = ref({})
const leaderboard = ref([])
const leaderboardType = ref('checkins')

const loadOverview = async () => {
  try {
    const res = await request({ url: '/api/stats/overview', method: 'GET' })
    if (res.success) {
      overview.value = res.data
    }
  } catch (error) {
    console.error('Load overview failed:', error)
  }
}

const loadLeaderboard = async (type) => {
  try {
    const res = await request({ 
      url: `/api/stats/leaderboard?type=${type}&limit=10`, 
      method: 'GET' 
    })
    if (res.success) {
      leaderboard.value = res.data
    }
  } catch (error) {
    console.error('Load leaderboard failed:', error)
  }
}

const changeLeaderboard = (type) => {
  leaderboardType.value = type
  loadLeaderboard(type)
}

const getRankClass = (index) => {
  if (index === 0) return 'gold'
  if (index === 1) return 'silver'
  if (index === 2) return 'bronze'
  return ''
}

onMounted(() => {
  loadOverview()
  loadLeaderboard('checkins')
})
</script>

<style scoped>
.stats-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.stats-content {
  padding: 20rpx 30rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}

.overview-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.overview-card {
  flex: 1;
  min-width: 45%;
  background: white;
  border-radius: 16rpx;
  padding: 30rpx;
  text-align: center;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.card-value {
  display: block;
  font-size: 48rpx;
  font-weight: bold;
  color: #4CAF50;
  margin-bottom: 10rpx;
}

.card-label {
  font-size: 26rpx;
  color: #666;
}

.finance-section {
  margin-top: 40rpx;
}

.finance-cards {
  background: white;
  border-radius: 16rpx;
  padding: 20rpx;
}

.finance-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.finance-card:last-child {
  border-bottom: none;
}

.finance-label {
  font-size: 28rpx;
  color: #666;
}

.finance-value {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.finance-value.success {
  color: #4CAF50;
}

.finance-value.danger {
  color: #f44336;
}

.leaderboard-section {
  margin-top: 40rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.tabs {
  display: flex;
  gap: 20rpx;
}

.tab {
  font-size: 26rpx;
  color: #999;
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
}

.tab.active {
  background: #4CAF50;
  color: white;
}

.leaderboard-list {
  background: white;
  border-radius: 16rpx;
  padding: 20rpx;
}

.leaderboard-item {
  display: flex;
  align-items: center;
  padding: 20rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.leaderboard-item:last-child {
  border-bottom: none;
}

.rank {
  width: 50rpx;
  height: 50rpx;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  font-weight: bold;
  color: #666;
  margin-right: 20rpx;
}

.rank.gold {
  background: #FFD700;
  color: white;
}

.rank.silver {
  background: #C0C0C0;
  color: white;
}

.rank.bronze {
  background: #CD7F32;
  color: white;
}

.user-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  margin-right: 20rpx;
}

.user-name {
  flex: 1;
  font-size: 28rpx;
  color: #333;
}

.user-count {
  font-size: 32rpx;
  font-weight: bold;
  color: #4CAF50;
}
</style>
