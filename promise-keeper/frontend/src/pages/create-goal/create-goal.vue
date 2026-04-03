<template>
  <view class="create-container">
    <view class="form-section">
      <view class="form-title">创建你的目标</view>
      
      <view class="llm-helper" v-if="showLLMHelper">
        <view class="helper-header">
          <text class="helper-icon">✨</text>
          <text class="helper-title">AI 目标顾问</text>
        </view>
        <view class="helper-desc">告诉我们你想达成什么，AI帮你明确目标和拆解步骤</view>
        
        <view class="helper-input-wrap">
          <textarea 
            class="helper-input" 
            v-model="llmUserInput" 
            placeholder="例如：我想养成每天读书的习惯，但总是坚持不下来..."
            maxlength="200"
          ></textarea>
        </view>
        
        <button class="helper-btn" @click="clarifyWithLLM" :disabled="isLLMLoading">
          {{ isLLMLoading ? 'AI分析中...' : '帮我分析目标' }}
        </button>
        
        <view class="llm-result" v-if="llmResult">
          <view class="result-section">
            <view class="result-label">🎯 目标核心</view>
            <view class="result-content">{{ llmResult.core }}</view>
          </view>
          
          <view class="result-section">
            <view class="result-label">📝 建议步骤</view>
            <view class="result-steps">
              <view class="step-item" v-for="(step, idx) in llmResult.steps" :key="idx">
                {{ idx + 1 }}. {{ step }}
              </view>
            </view>
          </view>
          
          <view class="result-section">
            <view class="result-label">⏰ 建议周期</view>
            <view class="result-content">{{ llmResult.recommendedDays }} 天</view>
          </view>
          
          <view class="result-section">
            <view class="result-label">💡 关键提醒</view>
            <view class="result-content">{{ llmResult.keyTips }}</view>
          </view>
          
          <button class="apply-result-btn" @click="applyLLMResult">应用到表单</button>
        </view>
      </view>
      
      <view class="input-group">
        <text class="input-label">目标名称</text>
        <input 
          class="input-field" 
          v-model="formData.title" 
          placeholder="例如：读200本书"
          maxlength="50"
        />
        <text class="input-hint" v-if="!showLLMHelper">
          <text class="llm-link" @click="showLLMHelper = true">不确定如何设定？让AI帮你</text>
        </text>
      </view>
      
      <view class="input-group">
        <text class="input-label">目标类型</text>
        <view class="type-select">
          <view 
            v-for="item in goalTypes" 
            :key="item.value"
            :class="['type-item', formData.type === item.value ? 'active' : '']"
            @click="formData.type = item.value"
          >
            <text class="type-icon">{{ item.icon }}</text>
            <text class="type-name">{{ item.name }}</text>
          </view>
        </view>
      </view>
      
      <view class="input-group">
        <text class="input-label">目标描述（可选）</text>
        <textarea 
          class="input-textarea" 
          v-model="formData.description" 
          placeholder="详细描述一下你的目标..."
          maxlength="200"
        />
      </view>
      
      <view class="input-group">
        <text class="input-label">总目标数量</text>
        <input 
          class="input-field" 
          type="number" 
          v-model="formData.totalCount" 
          placeholder="例如：200"
        />
        <text class="input-hint">例如：读200本书</text>
      </view>
      
      <view class="input-group">
        <text class="input-label">周期天数</text>
        <input 
          class="input-field" 
          type="number" 
          v-model="formData.periodDays" 
          placeholder="例如：300"
        />
        <text class="input-hint">你需要在多少天内完成目标</text>
      </view>
      
      <view class="input-group">
        <text class="input-label">每日任务</text>
        <input 
          class="input-field" 
          v-model="formData.dailyTask" 
          placeholder="例如：每天阅读至少10页"
          maxlength="100"
        />
      </view>
      
      <view class="input-group">
        <text class="input-label">挑战金</text>
        <view class="amount-select">
          <view 
            v-for="amount in amountOptions" 
            :key="amount"
            :class="['amount-item', formData.challengeAmount === amount ? 'active' : '']"
            @click="formData.challengeAmount = amount"
          >
            ¥{{ amount }}
          </view>
        </view>
        <text class="input-hint">挑战金越高，动力越强！完成挑战后返还</text>
      </view>
      
      <view class="fee-preview" v-if="formData.challengeAmount">
        <view class="fee-row">
          <text>服务费（平台收取）</text>
          <text class="fee-amount">¥{{ serviceFee }}</text>
        </view>
        <view class="fee-row">
          <text>保证金（完成后退还）</text>
          <text class="fee-amount">¥{{ deposit }}</text>
        </view>
        <view class="fee-row total">
          <text>合计</text>
          <text class="fee-amount">¥{{ formData.challengeAmount }}</text>
        </view>
      </view>
      
      <button 
        class="btn-primary submit-btn" 
        :disabled="!canSubmit"
        @click="handleSubmit"
      >
        创建目标
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { goalsAPI, llmAPI } from '@/utils/api'

const goalTypes = [
  { value: 'reading', name: '阅读', icon: '📖' },
  { value: 'fitness', name: '健身', icon: '💪' },
  { value: 'study', name: '学习', icon: '📚' },
  { value: 'sleep', name: '早睡', icon: '🌙' },
  { value: 'other', name: '其他', icon: '🎯' }
]

const amountOptions = [10, 30, 50, 100, 200, 500]

const formData = ref({
  title: '',
  type: 'reading',
  description: '',
  totalCount: '',
  periodDays: '',
  dailyTask: '',
  challengeAmount: 50
})

const showLLMHelper = ref(false)
const llmUserInput = ref('')
const llmResult = ref(null)
const isLLMLoading = ref(false)

const serviceFee = computed(() => {
  return Math.max(5, Math.round(formData.value.challengeAmount * 0.1))
})

const deposit = computed(() => {
  return formData.value.challengeAmount - serviceFee.value
})

const canSubmit = computed(() => {
  return formData.value.title && 
    formData.value.type && 
    formData.value.totalCount && 
    formData.value.periodDays && 
    formData.value.dailyTask &&
    formData.value.challengeAmount
})

const clarifyWithLLM = async () => {
  if (!llmUserInput.value.trim()) {
    uni.showToast({ title: '请输入你的想法', icon: 'none' })
    return
  }
  
  isLLMLoading.value = true
  try {
    const res = await llmAPI.clarifyGoal({
      currentGoal: formData.value.title,
      userInput: llmUserInput.value
    })
    llmResult.value = res.data
  } catch (e) {
    uni.showToast({ title: 'AI分析失败，请重试', icon: 'none' })
    console.error(e)
  } finally {
    isLLMLoading.value = false
  }
}

const applyLLMResult = () => {
  if (llmResult.value) {
    if (llmResult.value.recommendedDays) {
      formData.value.periodDays = llmResult.value.recommendedDays
    }
    if (llmResult.value.steps && llmResult.value.steps.length > 0) {
      formData.value.dailyTask = llmResult.value.steps[0]
    }
    showLLMHelper.value = false
    uni.showToast({ title: '已应用到表单', icon: 'success' })
  }
}

const handleSubmit = async () => {
  if (!canSubmit.value) return
  
  try {
    uni.showLoading({ title: '创建中...' })
    const res = await goalsAPI.create(formData.value)
    uni.hideLoading()
    
    uni.showToast({ title: '创建成功', icon: 'success' })
    
    setTimeout(() => {
      uni.redirectTo({
        url: `/pages/pay/pay?goalId=${res.data.id}&amount=${res.data.challengeAmount}`
      })
    }, 1000)
  } catch (e) {
    uni.hideLoading()
    console.error(e)
  }
}
</script>

<style scoped>
.create-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 30rpx;
}

.form-section {
  background: white;
  border-radius: 16rpx;
  padding: 40rpx 30rpx;
}

.form-title {
  font-size: 40rpx;
  font-weight: bold;
  text-align: center;
  margin-bottom: 40rpx;
}

.llm-helper {
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%);
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 40rpx;
}

.helper-header {
  display: flex;
  align-items: center;
  margin-bottom: 12rpx;
}

.helper-icon {
  font-size: 40rpx;
  margin-right: 12rpx;
}

.helper-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #2e7d32;
}

.helper-desc {
  font-size: 26rpx;
  color: #558b2f;
  margin-bottom: 20rpx;
}

.helper-input-wrap {
  background: white;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
}

.helper-input {
  width: 100%;
  height: 160rpx;
  padding: 20rpx;
  font-size: 28rpx;
  border: none;
}

.helper-btn {
  width: 100%;
  background: #4CAF50;
  color: white;
  font-size: 28rpx;
  padding: 20rpx 0;
  border-radius: 12rpx;
  font-weight: bold;
}

.helper-btn[disabled] {
  background: #a5d6a7;
}

.llm-result {
  margin-top: 30rpx;
  background: white;
  border-radius: 12rpx;
  padding: 24rpx;
}

.result-section {
  margin-bottom: 24rpx;
}

.result-label {
  font-size: 26rpx;
  color: #4CAF50;
  font-weight: bold;
  margin-bottom: 8rpx;
}

.result-content {
  font-size: 28rpx;
  color: #333;
  line-height: 1.5;
}

.result-steps {
  padding-left: 20rpx;
}

.step-item {
  font-size: 26rpx;
  color: #333;
  line-height: 1.8;
  list-style: none;
}

.apply-result-btn {
  width: 100%;
  background: #4CAF50;
  color: white;
  font-size: 26rpx;
  padding: 16rpx 0;
  border-radius: 8rpx;
  margin-top: 20rpx;
}

.input-group {
  margin-bottom: 30rpx;
}

.input-label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.input-field {
  width: 100%;
  height: 80rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 10rpx;
  padding: 0 20rpx;
  font-size: 28rpx;
  background: #fafafa;
}

.input-textarea {
  width: 100%;
  height: 160rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 10rpx;
  padding: 20rpx;
  font-size: 28rpx;
  background: #fafafa;
}

.input-hint {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-top: 10rpx;
}

.llm-link {
  color: #4CAF50;
  cursor: pointer;
}

.type-select {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.type-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 30rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 12rpx;
  background: #fafafa;
}

.type-item.active {
  border-color: #4CAF50;
  background: #e8f5e9;
}

.type-icon {
  font-size: 48rpx;
  margin-bottom: 8rpx;
}

.type-name {
  font-size: 24rpx;
  color: #333;
}

.amount-select {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.amount-item {
  padding: 16rpx 32rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 8rpx;
  font-size: 28rpx;
  background: #fafafa;
}

.amount-item.active {
  border-color: #4CAF50;
  background: #4CAF50;
  color: white;
}

.fee-preview {
  background: #f5f5f5;
  border-radius: 12rpx;
  padding: 24rpx;
  margin: 30rpx 0;
}

.fee-row {
  display: flex;
  justify-content: space-between;
  font-size: 26rpx;
  color: #666;
  margin-bottom: 12rpx;
}

.fee-row.total {
  font-weight: bold;
  color: #333;
  border-top: 1rpx solid #e0e0e0;
  padding-top: 12rpx;
  margin-top: 12rpx;
}

.fee-amount {
  font-weight: bold;
}

.btn-primary {
  width: 100%;
  background: #4CAF50;
  color: white;
  font-size: 32rpx;
  padding: 24rpx 0;
  border-radius: 12rpx;
  border: none;
}

.submit-btn {
  margin-top: 40rpx;
}

.btn-primary[disabled] {
  background: #ccc;
}
</style>