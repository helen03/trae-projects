<template>
  <view class="profile-container">
    <view class="profile-header">
      <view class="avatar-section" @click="handleAvatarClick">
        <image 
          class="avatar" 
          :src="userInfo?.avatar || '/static/default-avatar.png'" 
          mode="aspectFill"
        />
        <view class="user-info">
          <text class="nickname">{{ userInfo?.nickname || '未登录' }}</text>
          <text class="user-id" v-if="userInfo?.id">ID: {{ userInfo.id }}</text>
        </view>
      </view>
    </view>

    <view class="stats-card">
      <view class="stat-item" @click="goPage('/pages/achievements/achievements')">
        <text class="stat-value">{{ stats.achievements }}</text>
        <text class="stat-label">成就</text>
      </view>
      <view class="stat-item" @click="goPage('/pages/checkins/history')">
        <text class="stat-value">{{ stats.checkins }}</text>
        <text class="stat-label">打卡</text>
      </view>
      <view class="stat-item">
        <text class="stat-value">{{ stats.days }}</text>
        <text class="stat-label">连续天数</text>
      </view>
      <view class="stat-item">
        <text class="stat-value">{{ stats.successRate }}%</text>
        <text class="stat-label">成功率</text>
      </view>
    </view>

    <view class="menu-section">
      <view class="menu-group">
        <view class="menu-item" @click="goPage('/pages/goals/my-goals')">
          <text class="menu-icon">🎯</text>
          <text class="menu-text">我的目标</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @click="goPage('/pages/wallet/wallet')">
          <text class="menu-icon">💰</text>
          <text class="menu-text">我的钱包</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @click="goPage('/pages/achievements/achievements')">
          <text class="menu-icon">🏆</text>
          <text class="menu-text">成就徽章</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <view class="menu-group">
        <view class="menu-item" @click="goPage('/pages/friends/friends')">
          <text class="menu-icon">👥</text>
          <text class="menu-text">我的好友</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @click="goPage('/pages/settings/settings')">
          <text class="menu-icon">⚙️</text>
          <text class="menu-text">设置</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @click="goPage('/pages/help/help')">
          <text class="menu-icon">❓</text>
          <text class="menu-text">帮助与反馈</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @click="goPage('/pages/about/about')">
          <text class="menu-icon">ℹ️</text>
          <text class="menu-text">关于我们</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>
    </view>

    <view class="logout-section" v-if="isLoggedIn">
      <button class="btn-logout" @click="handleLogout">退出登录</button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)
const isLoggedIn = computed(() => userStore.isLoggedIn)

const stats = ref({
  achievements: 0,
  checkins: 0,
  days: 0,
  successRate: 0
})

const goPage = (url) => {
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

const handleAvatarClick = () => {
  if (!isLoggedIn.value) {
    uni.reLaunch({ url: '/pages/login/login' })
  }
}

const handleLogout = () => {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        userStore.logout()
        uni.reLaunch({ url: '/pages/login/login' })
      }
    }
  })
}
</script>

<style scoped>
.profile-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 120rpx;
}

.profile-header {
  background: linear-gradient(180deg, #4CAF50 0%, #81C784 100%);
  padding: 60rpx 30rpx 40rpx;
}

.avatar-section {
  display: flex;
  align-items: center;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: white;
  border: 4rpx solid rgba(255,255,255,0.5);
}

.user-info {
  margin-left: 24rpx;
}

.nickname {
  display: block;
  font-size: 36rpx;
  color: white;
  font-weight: bold;
}

.user-id {
  font-size: 24rpx;
  color: rgba(255,255,255,0.8);
}

.stats-card {
  display: flex;
  background: white;
  border-radius: 16rpx;
  margin: -30rpx 30rpx 30rpx;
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

.menu-section {
  padding: 0 30rpx;
}

.menu-group {
  background: white;
  border-radius: 16rpx;
  margin-bottom: 20rpx;
  overflow: hidden;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-icon {
  font-size: 40rpx;
  margin-right: 20rpx;
}

.menu-text {
  flex: 1;
  font-size: 30rpx;
  color: #333;
}

.menu-arrow {
  font-size: 32rpx;
  color: #ccc;
}

.logout-section {
  padding: 40rpx 30rpx;
}

.btn-logout {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  background: white;
  color: #ff4d4f;
  border-radius: 16rpx;
  font-size: 30rpx;
  text-align: center;
  border: none;
}
</style>
