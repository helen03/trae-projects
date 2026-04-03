<template>
  <view 
    class="custom-nav" 
    :style="{ 
      paddingTop: statusBarHeight + 'px',
      height: navHeight + 'px'
    }"
  >
    <view class="nav-content" :style="{ height: navBarHeight + 'px' }">
      <view class="nav-left" @click="handleBack" v-if="showBack">
        <text class="back-icon">‹</text>
      </view>
      
      <view class="nav-title">
        <text class="title-text">{{ title }}</text>
      </view>
      
      <view class="nav-right">
        <slot name="right"></slot>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import platform from '@/utils/platform'

const props = defineProps({
  title: {
    type: String,
    default: ''
  },
  showBack: {
    type: Boolean,
    default: true
  },
  fixed: {
    type: Boolean,
    default: true
  }
})

const statusBarHeight = computed(() => platform.getStatusBarHeight())
const navBarHeight = computed(() => platform.getNavigationBarHeight())
const navHeight = computed(() => statusBarHeight.value + navBarHeight.value)

const handleBack = () => {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
  } else {
    uni.reLaunch({ url: '/pages/index/index' })
  }
}
</script>

<style scoped>
.custom-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: linear-gradient(180deg, #4CAF50 0%, #81C784 100%);
  z-index: 999;
}

.nav-content {
  display: flex;
  align-items: center;
  padding: 0 30rpx;
}

.nav-left {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-icon {
  font-size: 48rpx;
  color: white;
  font-weight: 300;
}

.nav-title {
  flex: 1;
  text-align: center;
}

.title-text {
  font-size: 34rpx;
  font-weight: bold;
  color: white;
}

.nav-right {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
