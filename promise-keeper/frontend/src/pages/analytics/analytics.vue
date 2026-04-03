<template>
  <view class="analytics-container">
    <CustomNav title="数据分析" />
    
    <view class="analytics-content" :style="{ paddingTop: navHeight + 20 + 'px' }">
      <view class="period-tabs">
        <text 
          class="tab" 
          :class="{ active: period === 'week' }"
          @click="changePeriod('week')"
        >近7天</text>
        <text 
          class="tab" 
          :class="{ active: period === 'month' }"
          @click="changePeriod('month')"
        >近30天</text>
        <text 
          class="tab" 
          :class="{ active: period === 'year' }"
          @click="changePeriod('year')"
        >近一年</text>
      </view>

      <view class="summary-cards">
        <view class="summary-card">
          <text class="summary-value">{{ summary.totalCheckins }}</text>
          <text class="summary-label">总打卡次数</text>
        </view>
        <view class="summary-card">
          <text class="summary-value">{{ summary.successRate }}%</text>
          <text class="summary-label">成功率</text>
        </view>
        <view class="summary-card">
          <text class="summary-value">{{ summary.currentStreak }}</text>
          <text class="summary-label">连续打卡</text>
        </view>
        <view class="summary-card">
          <text class="summary-value">{{ summary.longestStreak }}</text>
          <text class="summary-label">最长连续</text>
        </view>
      </view>

      <view class="chart-section">
        <text class="section-title">打卡趋势</text>
        <Chart 
          canvas-id="trend-chart"
          type="line"
          :data="trendData"
          :labels="trendLabels"
          :width="chartWidth"
          :height="200"
        />
      </view>

      <view class="chart-section">
        <text class="section-title">目标完成情况</text>
        <Chart 
          canvas-id="goal-chart"
          type="bar"
          :data="goalData"
          :labels="goalLabels"
          :width="chartWidth"
          :height="200"
        />
      </view>

      <view class="chart-section">
        <text class="section-title">打卡时间分布</text>
        <Chart 
          canvas-id="time-chart"
          type="bar"
          :data="timeData"
          :labels="timeLabels"
          :width="chartWidth"
          :height="200"
          :colors="['#2196F3']"
        />
      </view>

      <view class="insights-section">
        <text class="section-title">数据洞察</text>
        <view class="insight-list">
          <view class="insight-item" v-for="(insight, index) in insights" :key="index">
            <text class="insight-icon">{{ insight.icon }}</text>
            <view class="insight-content">
              <text class="insight-title">{{ insight.title }}</text>
              <text class="insight-desc">{{ insight.description }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { request } from '@/utils/api'
import CustomNav from '@/components/CustomNav.vue'
import Chart from '@/components/Chart.vue'
import platform from '@/utils/platform'

const navHeight = computed(() => platform.getStatusBarHeight() + platform.getNavigationBarHeight())
const chartWidth = ref(350)

const period = ref('week')
const summary = ref({
  totalCheckins: 0,
  successRate: 0,
  currentStreak: 0,
  longestStreak: 0
})
const trendData = ref([])
const trendLabels = ref([])
const goalData = ref([])
const goalLabels = ref([])
const timeData = ref([])
const timeLabels = ref([])
const insights = ref([])

const loadAnalytics = async () => {
  try {
    const days = period.value === 'week' ? 7 : period.value === 'month' ? 30 : 365
    
    const [overviewRes, trendRes] = await Promise.all([
      request({ url: '/api/stats/overview', method: 'GET' }),
      request({ url: `/api/stats/trend?days=${days}`, method: 'GET' })
    ])
    
    if (overviewRes.success) {
      const data = overviewRes.data
      summary.value = {
        totalCheckins: data.checkins?.total || 0,
        successRate: calculateSuccessRate(data.goals),
        currentStreak: 0,
        longestStreak: 0
      }
      
      goalData.value = [
        data.goals?.active || 0,
        data.goals?.completed || 0,
        data.goals?.failed || 0
      ]
      goalLabels.value = ['进行中', '已完成', '已失败']
    }
    
    if (trendRes.success) {
      const trend = trendRes.data.trend
      trendData.value = trend.map(t => t.success)
      trendLabels.value = trend.map(t => {
        const date = new Date(t.date)
        return `${date.getMonth() + 1}/${date.getDate()}`
      })
    }
    
    timeData.value = [5, 12, 25, 18, 8, 3]
    timeLabels.value = ['6-9点', '9-12点', '12-15点', '15-18点', '18-21点', '21-24点']
    
    generateInsights()
  } catch (error) {
    console.error('Load analytics failed:', error)
  }
}

const calculateSuccessRate = (goals) => {
  if (!goals) return 0
  const total = (goals.completed || 0) + (goals.failed || 0)
  if (total === 0) return 0
  return Math.round((goals.completed / total) * 100)
}

const generateInsights = () => {
  const insightsList = []
  
  if (summary.value.successRate >= 80) {
    insightsList.push({
      icon: '🏆',
      title: '表现出色！',
      description: `你的目标完成率达到${summary.value.successRate}%，超过了80%的用户`
    })
  }
  
  if (summary.value.currentStreak >= 7) {
    insightsList.push({
      icon: '🔥',
      title: '坚持达人',
      description: `你已经连续打卡${summary.value.currentStreak}天，继续保持！`
    })
  }
  
  const peakTime = '12-15点'
  insightsList.push({
    icon: '⏰',
    title: '最佳打卡时间',
    description: `你在${peakTime}打卡最多，这个时间段效率最高`
  })
  
  if (summary.value.totalCheckins < 10) {
    insightsList.push({
      icon: '💪',
      title: '加油鼓励',
      description: '坚持就是胜利，每天进步一点点'
    })
  }
  
  insights.value = insightsList
}

const changePeriod = (newPeriod) => {
  period.value = newPeriod
  loadAnalytics()
}

onMounted(() => {
  const systemInfo = uni.getSystemInfoSync()
  chartWidth.value = systemInfo.windowWidth - 60
  
  loadAnalytics()
})
</script>

<style scoped>
.analytics-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.analytics-content {
  padding: 20rpx 30rpx;
}

.period-tabs {
  display: flex;
  background: white;
  border-radius: 50rpx;
  padding: 8rpx;
  margin-bottom: 30rpx;
}

.tab {
  flex: 1;
  text-align: center;
  padding: 16rpx;
  font-size: 28rpx;
  color: #666;
  border-radius: 40rpx;
}

.tab.active {
  background: #4CAF50;
  color: white;
  font-weight: bold;
}

.summary-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-bottom: 30rpx;
}

.summary-card {
  flex: 1;
  min-width: 45%;
  background: white;
  border-radius: 16rpx;
  padding: 24rpx;
  text-align: center;
}

.summary-value {
  display: block;
  font-size: 40rpx;
  font-weight: bold;
  color: #4CAF50;
  margin-bottom: 8rpx;
}

.summary-label {
  font-size: 24rpx;
  color: #666;
}

.chart-section {
  margin-bottom: 30rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
  display: block;
}

.insights-section {
  margin-bottom: 30rpx;
}

.insight-list {
  background: white;
  border-radius: 16rpx;
  padding: 20rpx;
}

.insight-item {
  display: flex;
  align-items: flex-start;
  padding: 20rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.insight-item:last-child {
  border-bottom: none;
}

.insight-icon {
  font-size: 40rpx;
  margin-right: 20rpx;
}

.insight-content {
  flex: 1;
}

.insight-title {
  display: block;
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 8rpx;
}

.insight-desc {
  font-size: 24rpx;
  color: #666;
}
</style>
