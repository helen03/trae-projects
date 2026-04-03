<template>
  <view class="goal-card" @click="$emit('click')">
    <view class="goal-header">
      <text class="goal-type">{{ typeText }}</text>
      <text :class="['goal-status', 'status-' + goal.status]">
        {{ statusText }}
      </text>
    </view>
    <text class="goal-title">{{ goal.title }}</text>
    <view class="goal-progress">
      <text class="progress-text">{{ goal.completedDays || 0 }}/{{ goal.periodDays }}天</text>
      <view class="progress-bar">
        <view 
          class="progress-fill" 
          :style="{ width: progressPercent + '%' }"
        ></view>
      </view>
    </view>
    <view class="goal-footer">
      <text class="goal-amount">挑战金: ¥{{ goal.challengeAmount }}</text>
      <text class="goal-daily" v-if="goal.dailyTask">{{ goal.dailyTask }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  goal: {
    type: Object,
    required: true
  }
})

defineEmits(['click'])

const TYPE_MAP = {
  reading: '阅读',
  fitness: '健身',
  study: '学习',
  sleep: '早睡',
  other: '其他'
}

const STATUS_MAP = {
  pending: '待支付',
  active: '进行中',
  completed: '已完成',
  failed: '已失败',
  cancelled: '已取消'
}

const typeText = computed(() => TYPE_MAP[props.goal.type] || '其他')
const statusText = computed(() => STATUS_MAP[props.goal.status] || props.goal.status)
const progressPercent = computed(() => {
  if (!props.goal.periodDays) return 0
  return Math.min(100, ((props.goal.completedDays || 0) / props.goal.periodDays) * 100)
})
</script>

<style scoped>
.goal-card {
  background: white;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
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

.status-active { color: #4CAF50; background: #e8f5e9; }
.status-completed { color: #2196F3; background: #e3f2fd; }
.status-failed { color: #f44336; background: #ffebee; }
.status-pending { color: #ff9800; background: #fff3e0; }
.status-cancelled { color: #999; background: #f5f5f5; }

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
  align-items: center;
}

.goal-amount {
  font-size: 24rpx;
  color: #ff9800;
}

.goal-daily {
  font-size: 22rpx;
  color: #999;
}
</style>
