<template>
  <div class="community-page">
    <div class="feed-tabs">
      <div 
        class="tab-item" 
        :class="{ active: currentTab === 'all' }"
        @click="switchTab('all')"
      >全部</div>
      <div 
        class="tab-item" 
        :class="{ active: currentTab === 'following' }"
        @click="switchTab('following')"
      >关注</div>
      <div 
        class="tab-item" 
        :class="{ active: currentTab === 'my' }"
        @click="switchTab('my')"
      >我的</div>
    </div>

    <scroll-view 
      class="feed-list" 
      scroll-y 
      @scrolltolower="loadMore"
      v-if="posts.length > 0"
    >
      <div class="post-card" v-for="post in posts" :key="post.id">
        <div class="post-header">
          <img 
            class="avatar" 
            :src="post.user.avatar || '/static/default-avatar.png'" 
            @error="(e) => e.target.src = '/static/default-avatar.png'"
          />
          <div class="user-info">
            <div class="nickname">{{ post.user.nickname }}</div>
            <div class="post-time">{{ formatTime(post.createdAt) }}</div>
          </div>
        </div>
        
        <div class="post-content">{{ post.content }}</div>
        
        <div class="post-goal" v-if="post.goal">
          <span class="goal-tag">#{{ post.goal.title }}</span>
          <span class="goal-progress">{{ post.goal.progress }}</span>
        </div>
        
        <div class="post-images" v-if="post.images && post.images.length > 0">
          <img 
            v-for="(img, idx) in post.images" 
            :key="idx" 
            :src="img" 
            class="post-image"
            mode="aspectFill"
          />
        </div>
        
        <div class="post-actions">
          <div class="action-item" @click="toggleLike(post)">
            <span class="icon" :class="{ liked: post.isLiked }">
              {{ post.isLiked ? '❤️' : '🤍' }}
            </span>
            <span>{{ post.likeCount || 0 }}</span>
          </div>
          <div class="action-item" @click="showComments(post)">
            <span class="icon">💬</span>
            <span>{{ post.commentCount || 0 }}</span>
          </div>
          <div class="action-item" @click="sharePost(post)">
            <span class="icon">🔗</span>
            <span>分享</span>
          </div>
        </div>
      </div>
      
      <div class="load-more" v-if="hasMore">
        <text>加载中...</text>
      </div>
      <div class="no-more" v-else-if="posts.length > 0">
        <text>没有更多了</text>
      </div>
    </scroll-view>
    
    <div class="empty-state" v-else>
      <div class="empty-icon">📝</div>
      <div class="empty-text">还没有任何动态</div>
      <div class="empty-hint">快去发布第一条动态吧</div>
    </div>

    <div class="fab" @click="goToCreatePost">
      <span>+</span>
    </div>
  </div>
</template>

<script>
import { postsAPI, likesAPI } from '../../utils/api.js'

export default {
  data() {
    return {
      currentTab: 'all',
      posts: [],
      page: 1,
      limit: 20,
      hasMore: true,
      loading: false
    }
  },
  onShow() {
    this.loadPosts()
  },
  methods: {
    async loadPosts(loadMore = false) {
      if (this.loading) return
      this.loading = true
      
      try {
        const res = await postsAPI.feed({
          type: this.currentTab,
          page: loadMore ? this.page : 1,
          limit: this.limit
        })
        
        if (loadMore) {
          this.posts = [...this.posts, ...res.data.list]
          this.page++
        } else {
          this.posts = res.data.list
          this.page = 2
        }
        
        this.hasMore = res.data.list.length >= this.limit
      } catch (e) {
        console.error('加载动态失败', e)
      } finally {
        this.loading = false
      }
    },
    switchTab(tab) {
      this.currentTab = tab
      this.loadPosts()
    },
    loadMore() {
      if (this.hasMore && !this.loading) {
        this.loadPosts(true)
      }
    },
    async toggleLike(post) {
      try {
        await likesAPI.like({
          targetType: 'post',
          targetId: post.id
        })
        post.isLiked = !post.isLiked
        post.likeCount += post.isLiked ? 1 : -1
      } catch (e) {
        console.error('点赞失败', e)
      }
    },
    showComments(post) {
      uni.navigateTo({
        url: `/pages/post-detail/post-detail?id=${post.id}`
      })
    },
    sharePost(post) {
      uni.showToast({
        title: '分享功能开发中',
        icon: 'none'
      })
    },
    goToCreatePost() {
      uni.navigateTo({
        url: '/pages/create-post/create-post'
      })
    },
    formatTime(timeStr) {
      const date = new Date(timeStr)
      const now = new Date()
      const diff = now - date
      
      if (diff < 60000) return '刚刚'
      if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
      if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
      if (diff < 604800000) return Math.floor(diff / 86400000) + '天前'
      
      return `${date.getMonth() + 1}-${date.getDate()}`
    }
  }
}
</script>

<style>
.community-page {
  min-height: 100vh;
  background: #f5f5f5;
}

.feed-tabs {
  display: flex;
  background: #fff;
  padding: 20rpx;
  border-bottom: 1rpx solid #eee;
  position: sticky;
  top: 0;
  z-index: 10;
}

.tab-item {
  flex: 1;
  text-align: center;
  padding: 16rpx 0;
  font-size: 28rpx;
  color: #666;
  position: relative;
}

.tab-item.active {
  color: #4CAF50;
  font-weight: bold;
}

.tab-item.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 40rpx;
  height: 4rpx;
  background: #4CAF50;
  border-radius: 2rpx;
}

.feed-list {
  padding: 20rpx;
}

.post-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.post-header {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}

.avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  margin-right: 16rpx;
}

.user-info {
  flex: 1;
}

.nickname {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
}

.post-time {
  font-size: 24rpx;
  color: #999;
  margin-top: 4rpx;
}

.post-content {
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  margin-bottom: 16rpx;
}

.post-goal {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}

.goal-tag {
  background: #e8f5e9;
  color: #4CAF50;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  font-size: 24rpx;
  margin-right: 12rpx;
}

.goal-progress {
  font-size: 24rpx;
  color: #666;
}

.post-images {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.post-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 12rpx;
}

.post-actions {
  display: flex;
  justify-content: space-around;
  padding-top: 16rpx;
  border-top: 1rpx solid #f0f0f0;
}

.action-item {
  display: flex;
  align-items: center;
  color: #666;
  font-size: 26rpx;
}

.action-item .icon {
  font-size: 32rpx;
  margin-right: 8rpx;
}

.action-item .icon.liked {
  animation: likeScale 0.3s ease;
}

@keyframes likeScale {
  0% { transform: scale(1); }
  50% { transform: scale(1.3); }
  100% { transform: scale(1); }
}

.load-more, .no-more {
  text-align: center;
  padding: 30rpx;
  color: #999;
  font-size: 24rpx;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 200rpx 0;
}

.empty-icon {
  font-size: 120rpx;
  margin-bottom: 30rpx;
}

.empty-text {
  font-size: 32rpx;
  color: #333;
  margin-bottom: 16rpx;
}

.empty-hint {
  font-size: 26rpx;
  color: #999;
}

.fab {
  position: fixed;
  right: 40rpx;
  bottom: 120rpx;
  width: 100rpx;
  height: 100rpx;
  background: #4CAF50;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 20rpx rgba(76, 175, 80, 0.4);
}

.fab span {
  font-size: 60rpx;
  color: #fff;
  line-height: 1;
}
</style>