<template>
  <view class="login-container">
    <view class="logo-section">
      <text class="app-title">自律挑战</text>
      <text class="app-slogan">用承诺的力量，成就更好的自己</text>
    </view>
    
    <view class="form-section">
      <view class="input-group">
        <input 
          class="input-field" 
          type="number" 
          v-model="phone" 
          placeholder="请输入手机号"
          maxlength="11"
        />
      </view>
      
      <view class="input-group">
        <view class="code-input-wrap">
          <input 
            class="input-field" 
            type="number" 
            v-model="code" 
            placeholder="请输入验证码"
            maxlength="6"
          />
          <button 
            class="code-btn" 
            :disabled="counting" 
            @click="sendCode"
          >
            {{ counting ? `${countdown}s` : '获取验证码' }}
          </button>
        </view>
      </view>
      
      <button 
        class="btn-primary login-btn" 
        :class="{ 'btn-disabled': !canLogin }"
        @click="handleLogin"
      >
        登录
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { authAPI } from '@/utils/api'
import { useUserStore } from '@/store/user'

const phone = ref('')
const code = ref('')
const counting = ref(false)
const countdown = ref(60)

const userStore = useUserStore()

const canLogin = computed(() => {
  return phone.value.length === 11 && code.value.length === 6
})

const sendCode = async () => {
  if (counting.value) return
  
  if (!phone.value || phone.value.length !== 11) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }
  
  try {
    await authAPI.sendCode(phone.value)
    uni.showToast({ title: '验证码已发送', icon: 'success' })
    
    counting.value = true
    const timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer)
        counting.value = false
        countdown.value = 60
      }
    }, 1000)
  } catch (e) {
    console.error(e)
  }
}

const handleLogin = async () => {
  if (!canLogin.value) return
  
  try {
    const res = await authAPI.login(phone.value, code.value)
    userStore.setToken(res.data.token)
    userStore.setUserInfo(res.data.user)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      uni.switchTab({ url: '/pages/index/index' })
    }, 1000)
  } catch (e) {
    console.error(e)
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #4CAF50 0%, #81C784 100%);
  padding: 120rpx 60rpx 60rpx;
}

.logo-section {
  text-align: center;
  margin-bottom: 100rpx;
}

.app-title {
  display: block;
  font-size: 56rpx;
  font-weight: bold;
  color: white;
  margin-bottom: 20rpx;
}

.app-slogan {
  font-size: 28rpx;
  color: rgba(255,255,255,0.8);
}

.form-section {
  background: white;
  border-radius: 24rpx;
  padding: 60rpx 40rpx;
}

.input-group {
  margin-bottom: 40rpx;
}

.code-input-wrap {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.code-input-wrap .input-field {
  flex: 1;
}

.code-btn {
  width: 240rpx;
  height: 80rpx;
  line-height: 80rpx;
  background: #4CAF50;
  color: white;
  font-size: 26rpx;
  border-radius: 10rpx;
  padding: 0;
}

.code-btn[disabled] {
  background: #ccc;
}

.login-btn {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  font-size: 32rpx;
  margin-top: 40rpx;
}
</style>
