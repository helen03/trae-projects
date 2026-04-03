<template>
  <view class="chart-container">
    <view class="chart-title" v-if="title">{{ title }}</view>
    <canvas 
      :canvas-id="canvasId" 
      :id="canvasId"
      class="chart-canvas"
      :style="{ width: width + 'px', height: height + 'px' }"
    ></canvas>
  </view>
</template>

<script setup>
import { onMounted, watch, nextTick } from 'vue'

const props = defineProps({
  canvasId: {
    type: String,
    default: () => `chart-${Date.now()}`
  },
  type: {
    type: String,
    default: 'line'
  },
  title: {
    type: String,
    default: ''
  },
  width: {
    type: Number,
    default: 350
  },
  height: {
    type: Number,
    default: 250
  },
  data: {
    type: Array,
    default: () => []
  },
  labels: {
    type: Array,
    default: () => []
  },
  colors: {
    type: Array,
    default: () => ['#4CAF50', '#2196F3', '#FF9800', '#E91E63']
  },
  showLegend: {
    type: Boolean,
    default: true
  }
})

const drawChart = () => {
  const ctx = uni.createCanvasContext(props.canvasId)
  
  if (!ctx || props.data.length === 0) return
  
  const padding = 40
  const chartWidth = props.width - padding * 2
  const chartHeight = props.height - padding * 2
  
  ctx.clearRect(0, 0, props.width, props.height)
  
  ctx.setStrokeStyle('#e0e0e0')
  ctx.setLineWidth(1)
  
  for (let i = 0; i <= 5; i++) {
    const y = padding + (chartHeight / 5) * i
    ctx.beginPath()
    ctx.moveTo(padding, y)
    ctx.lineTo(props.width - padding, y)
    ctx.stroke()
  }
  
  const maxValue = Math.max(...props.data.flat?.() || props.data)
  const minValue = Math.min(...props.data.flat?.() || props.data, 0)
  const valueRange = maxValue - minValue || 1
  
  if (props.type === 'line') {
    drawLineChart(ctx, padding, chartWidth, chartHeight, valueRange, minValue)
  } else if (props.type === 'bar') {
    drawBarChart(ctx, padding, chartWidth, chartHeight, valueRange, minValue)
  } else if (props.type === 'pie') {
    drawPieChart(ctx, padding, chartWidth, chartHeight)
  }
  
  ctx.draw()
}

const drawLineChart = (ctx, padding, chartWidth, chartHeight, valueRange, minValue) => {
  const data = props.data
  const labels = props.labels
  const stepX = chartWidth / (data.length - 1 || 1)
  
  ctx.beginPath()
  ctx.setStrokeStyle(props.colors[0])
  ctx.setLineWidth(2)
  
  data.forEach((value, index) => {
    const x = padding + stepX * index
    const y = padding + chartHeight - ((value - minValue) / valueRange) * chartHeight
    
    if (index === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  })
  
  ctx.stroke()
  
  ctx.setFillStyle(props.colors[0])
  data.forEach((value, index) => {
    const x = padding + stepX * index
    const y = padding + chartHeight - ((value - minValue) / valueRange) * chartHeight
    
    ctx.beginPath()
    ctx.arc(x, y, 4, 0, 2 * Math.PI)
    ctx.fill()
  })
  
  ctx.setFillStyle('#666')
  ctx.setFontSize(10)
  labels.forEach((label, index) => {
    const x = padding + stepX * index
    ctx.fillText(label, x - 10, props.height - 10)
  })
}

const drawBarChart = (ctx, padding, chartWidth, chartHeight, valueRange, minValue) => {
  const data = props.data
  const labels = props.labels
  const barWidth = (chartWidth / data.length) * 0.6
  const gap = (chartWidth / data.length) * 0.4
  
  data.forEach((value, index) => {
    const x = padding + (chartWidth / data.length) * index + gap / 2
    const barHeight = ((value - minValue) / valueRange) * chartHeight
    const y = padding + chartHeight - barHeight
    
    ctx.setFillStyle(props.colors[index % props.colors.length])
    ctx.fillRect(x, y, barWidth, barHeight)
  })
  
  ctx.setFillStyle('#666')
  ctx.setFontSize(10)
  labels.forEach((label, index) => {
    const x = padding + (chartWidth / data.length) * index + gap / 2
    ctx.fillText(label, x, props.height - 10)
  })
}

const drawPieChart = (ctx, padding, chartWidth, chartHeight) => {
  const data = props.data
  const labels = props.labels
  const total = data.reduce((sum, val) => sum + val, 0)
  
  const centerX = padding + chartWidth / 2
  const centerY = padding + chartHeight / 2
  const radius = Math.min(chartWidth, chartHeight) / 2 - 20
  
  let startAngle = -Math.PI / 2
  
  data.forEach((value, index) => {
    const sliceAngle = (value / total) * 2 * Math.PI
    
    ctx.beginPath()
    ctx.moveTo(centerX, centerY)
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle)
    ctx.closePath()
    
    ctx.setFillStyle(props.colors[index % props.colors.length])
    ctx.fill()
    
    startAngle += sliceAngle
  })
  
  ctx.setFillStyle('#666')
  ctx.setFontSize(10)
  labels.forEach((label, index) => {
    const x = props.width - 80
    const y = padding + 15 * index
    ctx.fillText(`${label}: ${data[index]}`, x, y)
  })
}

watch(() => props.data, () => {
  nextTick(() => {
    drawChart()
  })
}, { deep: true })

onMounted(() => {
  nextTick(() => {
    setTimeout(() => {
      drawChart()
    }, 100)
  })
})
</script>

<style scoped>
.chart-container {
  background: white;
  border-radius: 16rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
}

.chart-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}

.chart-canvas {
  width: 100%;
}
</style>
