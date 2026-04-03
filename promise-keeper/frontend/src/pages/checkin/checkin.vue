<template>
  <view class="checkin-container">
    <view class="goal-info" v-if="goalDetail">
      <text class="goal-title">{{ goalDetail.title }}</text>
      <view class="goal-progress">
        <text>已打卡 {{ goalDetail.completedDays }} / {{ goalDetail.periodDays }} 天</text>
        <view class="progress-bar">
          <view 
            class="progress-fill" 
            :style="{ width: (goalDetail.completedDays / goalDetail.periodDays * 100) + '%' }"
          ></view>
        </view>
      </view>
    </view>

    <view class="checkin-form">
      <textarea 
        class="checkin-content" 
        v-model="content" 
        placeholder="今天完成了什么？记录一下你的进步..."
        maxlength="500"
      />
      
      <view class="image-upload">
        <view class="upload-btn" @click="chooseImage">
          <text class="upload-icon">+</text>
          <text>添加图片</text>
        </view>
        <view 
          class="image-preview" 
          v-for="(img, index) in imageUrls" 
          :key="index"
        >
          <image :src="img" mode="aspectFill" />
          <view class="delete-btn" @click="deleteImage(index)">×</view>
        </view>
      </view>
      
      <button 
        class="btn-primary checkin-btn" 
        :disabled="!canCheckin"
        @click="handleCheckin"
      >
        立即打卡
      </button>
    </view>

    <view class="checkin-history" v-if="recentCheckins.length > 0">
      <text class="section-title">最近打卡</text>
      <view 
        class="history-item" 
        v-for="item in recentCheckins" 
        :key="item.id"
      >
        <view class="history-date">{{ item.checkinDate }}</view>
        <view class="history-content">{{ item.content || '已打卡' }}</view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { goalsAPI, checkinsAPI } from '@/utils/api'

const goalId = ref('')
const goalDetail = ref(null)
const content = ref('')
const imageUrls = ref([])
const recentCheckins = ref([])

const canCheckin = computed(() => {
  return goalId.value
})

const chooseImage = () => {
  uni.chooseImage({
    count: 3 - imageUrls.value.length,
    success: (res) => {
      imageUrls.value = [...imageUrls.value, ...res.tempFilePaths]
    }
  })
}

const deleteImage = (index) => {
  imageUrls.value.splice(index, 1)
}

const loadGoalDetail = async () => {
  try {
    const res = await goalsAPI.detail(goalId.value)
    goalDetail.value = res.data
  } catch (e) {
    console.error(e)
  }
}

const loadRecentCheckins = async () => {
  try {
    const res = await checkinsAPI.history({ goalId: goalId.value, limit: 5 })
    recentCheckins.value = res.data.list
  } catch (e) {
    console.error(e)
  }
}

const handleCheckin = async () => {
  if (!canCheckin.value) return
  
  try {
    uni.showLoading({ title: '打卡中...' })
    await checkinsAPI.checkin({
      goalId: goalId.value,
      content: content.value,
      imageUrls: imageUrls.value,
      verifyMethod: 'photo'
    })
    uni.hideLoading()
    
    uni.showToast({ title: '打卡成功', icon: 'success' })
    
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (e) {
    uni.hideLoading()
    console.error(e)
  }
}

onMounted(() => {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  const options = currentPage?.options || {}
  
  if (options.goalId) {
    goalId.value = options.goalId
    loadGoalDetail()
    loadRecentCheckins()
  }
})
</script>

<style scoped>
.checkin-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 30rpx;
}

.goal-info {
  background: white;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 30rpx;
}

.goal-title {
  font-size: 32rpx;
  font-weight: bold;
  display: block;
  margin-bottom: 20rpx;
}

.goal-progress text {
  font-size: 26rpx;
  color: #666;
  display: block;
  margin-bottom: 16rpx;
}

.progress-bar {
  height: 12rpx;
  background: #e0e0e0;
  border-radius: 6rpx;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #4CAF50;
  border-radius: 6rpx;
}

.checkin-form {
  background: white;
  border-radius: 16rpx;
  padding: 30rpx;
}

.checkin-content {
  width: 100%;
  height: 200rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 12rpx;
  padding: 20rpx;
  font-size: 28rpx;
  margin-bottom: 30rpx;
}

.image-upload {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-bottom: 30rpx;
}

.upload-btn {
  width: 160rpx;
  height: 160rpx;
  border: 2rpx dashed #ddd;
  border-radius: 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 24rpx;
}

.upload-icon {
  font-size: 40rpx;
  margin-bottom: 8rpx;
}

.image-preview {
  position: relative;
  width: 160rpx;
  height: 160rpx;
}

.image-preview image {
  width: 100%;
  height: 100%;
  border-radius: 12rpx;
}

.delete-btn {
  position: absolute;
  top: -20rpx;
  right: -20rpx;
  width: 40rpx;
  height: 40rpx;
  background: #f44336;
  color: white;
  border-radius: 50%;
  text-align: center;
  line-height: 40rpx;
  font-size: 28rpx;
}

.checkin-btn {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  font-size: 32rpx;
}

.checkin-history {
  margin-top: 30rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  display: block;
  margin-bottom: 20rpx;
}

.history-item {
  background: white;
  border-radius: 12rpx;
  padding: 20rpx;
  margin-bottom: 16rpx;
}

.history-date {
  font-size: 24rpx;
  color: #999;
  margin-bottom: 10rpx;
}

.history-content {
  font-size: 28rpx;
  color: #333;
}
</style>
