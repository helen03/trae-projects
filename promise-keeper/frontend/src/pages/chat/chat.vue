<template>
  <view class="chat-container">
    <view class="chat-list">
      <view 
        class="chat-item" 
        v-for="room in rooms" 
        :key="room.id"
        @click="goChatRoom(room)"
      >
        <image 
          class="avatar" 
          :src="room.avatar || '/static/default-avatar.png'" 
          mode="aspectFill"
        />
        <view class="chat-info">
          <view class="chat-header">
            <text class="chat-name">{{ room.name }}</text>
            <text class="chat-time">{{ formatTime(room.lastMessageTime) }}</text>
          </view>
          <view class="chat-content">
            <text class="last-message">{{ room.lastMessage || '暂无消息' }}</text>
            <view class="unread-badge" v-if="room.unreadCount > 0">
              {{ room.unreadCount > 99 ? '99+' : room.unreadCount }}
            </view>
          </view>
        </view>
      </view>

      <view class="empty" v-if="rooms.length === 0">
        <text class="empty-text">暂无聊天记录</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { request } from '@/utils/api'

const rooms = ref([])

const loadRooms = async () => {
  try {
    const res = await request({ url: '/api/chat/rooms', method: 'GET' })
    if (res.success) {
      rooms.value = res.data
    }
  } catch (error) {
    console.error('Load rooms failed:', error)
  }
}

const goChatRoom = (room) => {
  uni.navigateTo({
    url: `/pages/chat-room/chat-room?id=${room.id}&name=${room.name}`
  })
}

const formatTime = (time) => {
  if (!time) return ''
  const date = new Date(time)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  if (diff < 604800000) return Math.floor(diff / 86400000) + '天前'
  
  return date.toLocaleDateString()
}

onMounted(() => {
  loadRooms()
})
</script>

<style scoped>
.chat-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.chat-list {
  padding: 20rpx;
}

.chat-item {
  display: flex;
  align-items: center;
  padding: 24rpx;
  background: white;
  border-radius: 16rpx;
  margin-bottom: 16rpx;
}

.avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  margin-right: 24rpx;
}

.chat-info {
  flex: 1;
  min-width: 0;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.chat-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.chat-time {
  font-size: 24rpx;
  color: #999;
}

.chat-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.last-message {
  flex: 1;
  font-size: 28rpx;
  color: #666;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.unread-badge {
  background: #f44336;
  color: white;
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 20rpx;
  margin-left: 16rpx;
}

.empty {
  text-align: center;
  padding: 100rpx 0;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
}
</style>
