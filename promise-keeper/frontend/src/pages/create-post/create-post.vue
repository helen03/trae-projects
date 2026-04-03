<template>
  <div class="create-post-page">
    <div class="form-container">
      <div class="form-item">
        <textarea 
          class="content-input" 
          v-model="content" 
          placeholder="分享你的习惯养成心得..."
          maxlength="1000"
        ></textarea>
        <div class="word-count">{{ content.length }}/1000</div>
      </div>
      
      <div class="form-item">
        <div class="label">关联目标（可选）</div>
        <picker 
          :range="goals" 
          range-key="title" 
          @change="onGoalChange"
          :value="selectedGoalIndex"
        >
          <div class="picker-display">
            {{ selectedGoal ? selectedGoal.title : '不关联目标' }}
          </div>
        </picker>
      </div>
      
      <div class="form-item">
        <div class="label">可见性</div>
        <radio-group @change="onVisibilityChange">
          <label class="radio-item">
            <radio value="public" :checked="visibility === 'public'" /> 公开
          </label>
          <label class="radio-item">
            <radio value="following" :checked="visibility === 'following'" /> 仅关注
          </label>
          <label class="radio-item">
            <radio value="private" :checked="visibility === 'private'" /> 私密
          </label>
        </radio-group>
      </div>
    </div>
    
    <div class="llm-section" v-if="content.length > 0">
      <div class="llm-header">
        <span class="llm-icon">✨</span>
        <span>AI 助手</span>
      </div>
      
      <div class="llm-actions">
        <div class="llm-action-btn" @click="improveContent">
          <span class="btn-icon">📝</span>
          <span class="btn-text">优化文案</span>
        </div>
        <div class="llm-action-btn" @click="changeStyle('encouraging')">
          <span class="btn-icon">💪</span>
          <span class="btn-text">鼓励风格</span>
        </div>
        <div class="llm-action-btn" @click="changeStyle('humorous')">
          <span class="btn-icon">😄</span>
          <span class="btn-text">幽默风格</span>
        </div>
      </div>
      
      <div class="llm-result" v-if="llmResult">
        <div class="result-label">AI 建议：</div>
        <div class="result-content">{{ llmResult }}</div>
        <div class="result-actions">
          <button class="apply-btn" @click="applySuggestion">使用此文案</button>
          <button class="cancel-btn" @click="llmResult = ''">取消</button>
        </div>
      </div>
      
      <div class="loading-overlay" v-if="isLoading">
        <div class="loading-spinner"></div>
        <div class="loading-text">AI 思考中...</div>
      </div>
    </div>
    
    <div class="moderation-warning" v-if="moderationResult && !moderationResult.isValid">
      <div class="warning-icon">⚠️</div>
      <div class="warning-text">内容审核未通过</div>
      <div class="warning-reason">{{ moderationResult.reason }}</div>
    </div>
    
    <div class="submit-section">
      <button 
        class="submit-btn" 
        @click="submitPost" 
        :disabled="!content.trim() || isLoading"
      >
        发布动态
      </button>
    </div>
  </div>
</template>

<script>
import { postsAPI, goalsAPI, llmAPI } from '../../utils/api.js'

export default {
  data() {
    return {
      content: '',
      selectedGoalIndex: -1,
      selectedGoal: null,
      visibility: 'public',
      goals: [],
      llmResult: '',
      isLoading: false,
      moderationResult: null
    }
  },
  onLoad() {
    this.loadGoals()
  },
  methods: {
    async loadGoals() {
      try {
        const res = await goalsAPI.list()
        this.goals = res.data || []
      } catch (e) {
        console.error('加载目标失败', e)
      }
    },
    onGoalChange(e) {
      const index = e.detail.value
      this.selectedGoalIndex = index
      this.selectedGoal = index >= 0 ? this.goals[index] : null
    },
    onVisibilityChange(e) {
      this.visibility = e.detail.value
    },
    async improveContent() {
      if (!this.content.trim()) return
      
      this.isLoading = true
      try {
        const res = await llmAPI.generatePostContent({
          goalId: this.selectedGoal?.id,
          keywords: this.content,
          style: 'encouraging'
        })
        this.llmResult = res.data.message
      } catch (e) {
        uni.showToast({
          title: '生成失败，请重试',
          icon: 'none'
        })
      } finally {
        this.isLoading = false
      }
    },
    async changeStyle(style) {
      if (!this.content.trim()) return
      
      this.isLoading = true
      try {
        const res = await llmAPI.generatePostContent({
          goalId: this.selectedGoal?.id,
          keywords: this.content,
          style
        })
        this.llmResult = res.data.message
      } catch (e) {
        uni.showToast({
          title: '生成失败，请重试',
          icon: 'none'
        })
      } finally {
        this.isLoading = false
      }
    },
    applySuggestion() {
      this.content = this.llmResult
      this.llmResult = ''
    },
    async submitPost() {
      if (!this.content.trim()) {
        uni.showToast({
          title: '请输入内容',
          icon: 'none'
        })
        return
      }
      
      this.isLoading = true
      try {
        const res = await postsAPI.create({
          content: this.content,
          goalId: this.selectedGoal?.id,
          visibility: this.visibility
        })
        
        uni.showToast({
          title: '发布成功',
          icon: 'success'
        })
        
        setTimeout(() => {
          uni.navigateBack()
        }, 1500)
      } catch (e) {
        if (e.code === 2) {
          this.moderationResult = e.data?.moderation
          uni.showToast({
            title: '内容审核未通过',
            icon: 'none'
          })
        } else {
          uni.showToast({
            title: e.message || '发布失败',
            icon: 'none'
          })
        }
      } finally {
        this.isLoading = false
      }
    }
  }
}
</script>

<style>
.create-post-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 120rpx;
}

.form-container {
  background: #fff;
  padding: 30rpx;
}

.form-item {
  margin-bottom: 30rpx;
}

.content-input {
  width: 100%;
  height: 300rpx;
  padding: 20rpx;
  border: 1rpx solid #eee;
  border-radius: 12rpx;
  font-size: 28rpx;
  resize: none;
}

.word-count {
  text-align: right;
  font-size: 24rpx;
  color: #999;
  margin-top: 10rpx;
}

.label {
  font-size: 28rpx;
  color: #333;
  margin-bottom: 16rpx;
  font-weight: bold;
}

.picker-display {
  padding: 20rpx;
  border: 1rpx solid #eee;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
}

.radio-item {
  display: inline-block;
  margin-right: 40rpx;
  font-size: 28rpx;
}

.llm-section {
  background: #fff;
  margin-top: 20rpx;
  padding: 30rpx;
  position: relative;
}

.llm-header {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
  font-size: 28rpx;
  color: #4CAF50;
  font-weight: bold;
}

.llm-icon {
  font-size: 36rpx;
  margin-right: 12rpx;
}

.llm-actions {
  display: flex;
  gap: 20rpx;
}

.llm-action-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx;
  background: #f8f8f8;
  border-radius: 12rpx;
}

.btn-icon {
  font-size: 48rpx;
  margin-bottom: 12rpx;
}

.btn-text {
  font-size: 24rpx;
  color: #666;
}

.llm-result {
  margin-top: 30rpx;
  padding: 24rpx;
  background: #f0f9f0;
  border-radius: 12rpx;
}

.result-label {
  font-size: 26rpx;
  color: #4CAF50;
  margin-bottom: 16rpx;
  font-weight: bold;
}

.result-content {
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  margin-bottom: 20rpx;
}

.result-actions {
  display: flex;
  gap: 20rpx;
}

.apply-btn {
  flex: 1;
  background: #4CAF50;
  color: #fff;
  font-size: 26rpx;
  padding: 16rpx 0;
  border-radius: 8rpx;
}

.cancel-btn {
  flex: 1;
  background: #fff;
  color: #666;
  font-size: 26rpx;
  padding: 16rpx 0;
  border-radius: 8rpx;
  border: 1rpx solid #ddd;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255,255,255,0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.loading-spinner {
  width: 60rpx;
  height: 60rpx;
  border: 4rpx solid #f3f3f3;
  border-top: 4rpx solid #4CAF50;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  margin-top: 20rpx;
  font-size: 26rpx;
  color: #666;
}

.moderation-warning {
  margin: 30rpx;
  padding: 24rpx;
  background: #fff3f3;
  border-radius: 12rpx;
  border: 1rpx solid #ffcdd2;
}

.warning-icon {
  font-size: 48rpx;
  margin-bottom: 12rpx;
}

.warning-text {
  font-size: 28rpx;
  color: #f44336;
  font-weight: bold;
  margin-bottom: 8rpx;
}

.warning-reason {
  font-size: 26rpx;
  color: #666;
}

.submit-section {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 30rpx;
  background: #fff;
  border-top: 1rpx solid #eee;
}

.submit-btn {
  width: 100%;
  background: #4CAF50;
  color: #fff;
  font-size: 32rpx;
  padding: 24rpx 0;
  border-radius: 12rpx;
}

.submit-btn[disabled] {
  background: #ccc;
}
</style>