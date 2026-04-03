<template>
  <view 
    class="safe-area" 
    :style="{ 
      height: height + 'px',
      backgroundColor: bgColor
    }"
  >
    <slot></slot>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import platform from '@/utils/platform'

const props = defineProps({
  bgColor: {
    type: String,
    default: 'transparent'
  },
  extraHeight: {
    type: Number,
    default: 0
  }
})

const height = computed(() => platform.getSafeAreaBottom() + props.extraHeight)
</script>

<style scoped>
.safe-area {
  width: 100%;
}
</style>
