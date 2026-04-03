<template>
  <view class="notifications-container">
    <view class="notifications-header">
      <text class="header-title">通知中心</text>
      <text class="clear-all" @click="clearAll" v-if="notifications.length > 0">全部已读</text>
    </view>

    <view class="notifications-list">
      <view 
        class="notification-item" 
        :class="{ unread: !item.is_read }"
        v-for="item in notifications" 
        :key="item.id"
        @click="handleNotification(item)"
      >
        <view class="notification-icon" :class="item.type">
          {{ getIcon(item.type) }}
        </view>
        <view class="notification-content">
          <view class="notification-header">
            <text class="notification-title">{{ item.title }}</text>
            <text class="notification-time">{{ formatTime(item.created_at) }}</text>
          </view>
          <text class="notification-text">{{ item.content }}</text>
        </view>
      </view>

      <view class="empty" v-if="notifications.length === 0">
        <text class="empty-icon">📭</text>
        <text class="empty-text">暂无通知</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { request } from '@/utils/api'

const notifications = ref([])

const loadNotifications = async () => {
  try {
    const res = await request({ url: '/api/notifications', method: 'GET' })
    if (res.success) {
      notifications.value = res.data.list
    }
  } catch (error) {
    console.error('Load notifications failed:', error)
  }
}

const handleNotification = async (item) => {
  if (!item.is_read) {
    await request({ 
      url: `/api/notifications/${item.id}/read`, 
      method: 'PUT' 
    })
    item.is_read = true
  }

  if (item.data?.goalId) {
    uni.navigateTo({
      url: `/pages/goal-detail/goal-detail?id=${item.data.goalId}`
    })
  } else if (item.data?.postId) {
    uni.navigateTo({
      url: `/pages/post-detail/post-detail?id=${item.data.postId}`
    })
  }
}

const clearAll = async () => {
  try {
    await request({ url: '/api/notifications/read-all', method: 'PUT' })
    notifications.value.forEach(n => n.is_read = true)
    uni.showToast({ title: '已全部已读', icon: 'success' })
  } catch (error) {
    console.error('Clear all failed:', error)
  }
}

const getIcon = (type) => {
  const icons = {
    system: '🔔',
    goal: '🎯',
    checkin: '✅',
    social: '👥',
    finance: '💰'
  }
  return icons[type] || '📢'
}

const formatTime = (time) => {
  if (!time) return ''
  const date = new Date(time)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  
  return date.toLocaleDateString()
}

onMounted(() => {
  loadNotifications()
})
</script>

<style scoped>
.notifications-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.notifications-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  background: white;
  border-bottom: 1rpx solid #f0f0f0;
}

.header-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.clear-all {
  font-size: 28rpx;
  color: #4CAF50;
}

.notifications-list {
  padding: 20rpx;
}

.notification-item {
  display: flex;
  padding: 24rpx;
  background: white;
  border-radius: 16rpx;
  margin-bottom: 16rpx;
}

.notification-item.unread {
  background: #f0f9f0;
}

.notification-icon {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  margin-right: 20rpx;
  background: #f5f5f5;
}

.notification-icon.system { background: #e3f2fd; }
.notification-icon.goal { background: #e8f5e9; }
.notification-icon.checkin { background: #fff3e0; }
.notification-icon.social { background: #fce4ec; }
.notification-icon.finance { background: #fff8e1; }

.notification-content {
  flex: 1;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10rpx;
}

.notification-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
}

.notification-time {
  font-size: 24rpx;
  color: #999;
}

.notification-text {
  font-size: 26rpx;
  color: #666;
  line-height: 1.5;
}

.empty {
  text-align: center;
  padding: 100rpx 0;
}

.empty-icon {
  font-size: 100rpx;
  display: block;
  margin-bottom: 20rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
}
</style>
