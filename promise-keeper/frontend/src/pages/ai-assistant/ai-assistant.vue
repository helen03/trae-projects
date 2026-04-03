<template>
  <view class="ai-container">
    <view class="chat-header">
      <text class="header-title">AI助手</text>
      <text class="header-subtitle">你的自律伙伴</text>
    </view>

    <scroll-view 
      class="chat-messages" 
      scroll-y 
      :scroll-top="scrollTop"
      @scrolltoupper="loadMoreMessages"
    >
      <view class="message-list">
        <view 
          class="message-item" 
          :class="msg.role"
          v-for="(msg, index) in messages" 
          :key="index"
        >
          <view class="avatar">
            <text v-if="msg.role === 'assistant'">🤖</text>
            <text v-else>👤</text>
          </view>
          <view class="message-content">
            <text class="message-text">{{ msg.content }}</text>
            <text class="message-time">{{ formatTime(msg.timestamp) }}</text>
          </view>
        </view>
        
        <view class="typing-indicator" v-if="isTyping">
          <text class="typing-dot"></text>
          <text class="typing-dot"></text>
          <text class="typing-dot"></text>
        </view>
      </view>
    </scroll-view>

    <view class="quick-actions">
      <view 
        class="quick-btn" 
        v-for="action in quickActions" 
        :key="action.id"
        @click="sendQuickMessage(action.message)"
      >
        <text class="quick-icon">{{ action.icon }}</text>
        <text class="quick-text">{{ action.text }}</text>
      </view>
    </view>

    <view class="input-area">
      <input 
        class="message-input"
        v-model="inputMessage"
        placeholder="输入消息..."
        :adjust-position="true"
        @confirm="sendMessage"
      />
      <button class="send-btn" @click="sendMessage" :disabled="!inputMessage.trim()">
        发送
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { request } from '@/utils/api'

const messages = ref([
  {
    role: 'assistant',
    content: '你好！我是你的自律助手 🤖\n\n我可以帮你：\n• 制定合理的目标\n• 分析你的进步\n• 提供坚持的建议\n• 给你鼓励和动力\n\n有什么我可以帮助你的吗？',
    timestamp: new Date().toISOString()
  }
])

const inputMessage = ref('')
const isTyping = ref(false)
const scrollTop = ref(0)

const quickActions = [
  { id: 1, icon: '🎯', text: '目标建议', message: '请根据我的情况推荐一些目标' },
  { id: 2, icon: '📊', text: '进度分析', message: '分析一下我的目标完成情况' },
  { id: 3, icon: '💪', text: '鼓励我', message: '给我一些鼓励' },
  { id: 4, icon: '💡', text: '坚持技巧', message: '有什么坚持目标的好方法吗？' }
]

const sendMessage = async () => {
  const message = inputMessage.value.trim()
  if (!message) return

  messages.value.push({
    role: 'user',
    content: message,
    timestamp: new Date().toISOString()
  })

  inputMessage.value = ''
  scrollToBottom()

  isTyping.value = true

  try {
    const context = messages.value.slice(-10).map(m => ({
      role: m.role,
      content: m.content
    }))

    const res = await request({
      url: '/api/ai/chat',
      method: 'POST',
      data: { message, context }
    })

    if (res.success) {
      messages.value.push({
        role: 'assistant',
        content: res.data.response,
        timestamp: res.data.timestamp
      })
    } else {
      messages.value.push({
        role: 'assistant',
        content: '抱歉，我暂时无法回答，请稍后再试。',
        timestamp: new Date().toISOString()
      })
    }
  } catch (error) {
    messages.value.push({
      role: 'assistant',
      content: '网络似乎有点问题，请检查网络后重试。',
      timestamp: new Date().toISOString()
    })
  } finally {
    isTyping.value = false
    scrollToBottom()
  }
}

const sendQuickMessage = (message) => {
  inputMessage.value = message
  sendMessage()
}

const scrollToBottom = () => {
  nextTick(() => {
    scrollTop.value = 999999
  })
}

const formatTime = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

const loadMoreMessages = () => {
  // 可以实现加载历史消息
}
</script>

<style scoped>
.ai-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f5f5;
}

.chat-header {
  background: linear-gradient(135deg, #4CAF50 0%, #81C784 100%);
  padding: 40rpx 30rpx;
  text-align: center;
}

.header-title {
  display: block;
  font-size: 36rpx;
  font-weight: bold;
  color: white;
  margin-bottom: 8rpx;
}

.header-subtitle {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.8);
}

.chat-messages {
  flex: 1;
  padding: 20rpx;
}

.message-list {
  padding-bottom: 20rpx;
}

.message-item {
  display: flex;
  margin-bottom: 30rpx;
}

.message-item.user {
  flex-direction: row-reverse;
}

.avatar {
  width: 70rpx;
  height: 70rpx;
  border-radius: 50%;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  flex-shrink: 0;
}

.message-content {
  max-width: 70%;
  margin: 0 20rpx;
}

.message-item.assistant .message-content {
  background: white;
  border-radius: 20rpx 20rpx 20rpx 4rpx;
  padding: 20rpx 24rpx;
}

.message-item.user .message-content {
  background: #4CAF50;
  border-radius: 20rpx 20rpx 4rpx 20rpx;
  padding: 20rpx 24rpx;
}

.message-text {
  font-size: 28rpx;
  line-height: 1.6;
  color: #333;
  word-break: break-all;
}

.message-item.user .message-text {
  color: white;
}

.message-time {
  display: block;
  font-size: 20rpx;
  color: #999;
  margin-top: 8rpx;
  text-align: right;
}

.typing-indicator {
  display: flex;
  justify-content: center;
  padding: 20rpx;
}

.typing-dot {
  width: 16rpx;
  height: 16rpx;
  background: #4CAF50;
  border-radius: 50%;
  margin: 0 8rpx;
  animation: typing 1.4s infinite ease-in-out;
}

.typing-dot:nth-child(1) { animation-delay: 0s; }
.typing-dot:nth-child(2) { animation-delay: 0.2s; }
.typing-dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes typing {
  0%, 60%, 100% { transform: translateY(0); }
  30% { transform: translateY(-10rpx); }
}

.quick-actions {
  display: flex;
  padding: 20rpx;
  gap: 16rpx;
  overflow-x: auto;
  white-space: nowrap;
}

.quick-btn {
  display: flex;
  align-items: center;
  background: white;
  border-radius: 40rpx;
  padding: 16rpx 24rpx;
  flex-shrink: 0;
}

.quick-icon {
  font-size: 28rpx;
  margin-right: 8rpx;
}

.quick-text {
  font-size: 24rpx;
  color: #333;
}

.input-area {
  display: flex;
  align-items: center;
  padding: 20rpx;
  background: white;
  border-top: 1rpx solid #f0f0f0;
}

.message-input {
  flex: 1;
  height: 72rpx;
  background: #f5f5f5;
  border-radius: 36rpx;
  padding: 0 30rpx;
  font-size: 28rpx;
}

.send-btn {
  margin-left: 20rpx;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 36rpx;
  padding: 0 30rpx;
  height: 72rpx;
  line-height: 72rpx;
  font-size: 28rpx;
}

.send-btn[disabled] {
  background: #ccc;
}
</style>
