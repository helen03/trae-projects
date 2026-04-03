const BASE_URL = 'http://localhost:3000/api'

const cache = new Map()
const pendingRequests = new Map()
const CACHE_DURATION = 60000

const request = (url, options = {}) => {
  const token = uni.getStorageSync('token')
  const cacheKey = `${url}-${JSON.stringify(options.data || {})}`
  const method = options.method || 'GET'
  const useCache = method === 'GET' && options.cache !== false
  
  if (useCache) {
    const cached = cache.get(cacheKey)
    if (cached && Date.now() - cached.time < CACHE_DURATION) {
      return Promise.resolve(cached.data)
    }
    
    if (pendingRequests.has(cacheKey)) {
      return pendingRequests.get(cacheKey)
    }
  }
  
  const promise = new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + url,
      ...options,
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
        ...options.header
      },
      success: (res) => {
        if (res.data.code === 0) {
          if (useCache) {
            cache.set(cacheKey, { data: res.data, time: Date.now() })
          }
          resolve(res.data)
        } else if (res.data.code === 401) {
          uni.removeStorageSync('token')
          uni.removeStorageSync('userInfo')
          uni.reLaunch({ url: '/pages/login/login' })
          reject(res.data)
        } else {
          uni.showToast({
            title: res.data.message || '请求失败',
            icon: 'none'
          })
          reject(res.data)
        }
      },
      fail: (err) => {
        uni.showToast({
          title: '网络请求失败',
          icon: 'none'
        })
        reject(err)
      },
      complete: () => {
        if (useCache) {
          pendingRequests.delete(cacheKey)
        }
      }
    })
  })
  
  if (useCache) {
    pendingRequests.set(cacheKey, promise)
  }
  
  return promise
}

const clearCache = (pattern) => {
  if (pattern) {
    for (const key of cache.keys()) {
      if (key.includes(pattern)) {
        cache.delete(key)
      }
    }
  } else {
    cache.clear()
  }
}

export const authAPI = {
  sendCode: (phone) => request('/auth/send-code', { method: 'POST', data: { phone }, cache: false }),
  login: (phone, code) => request('/auth/login', { method: 'POST', data: { phone, code }, cache: false }),
  getProfile: () => request('/user/profile', { method: 'GET' }),
  updateProfile: (data) => {
    clearCache('/user')
    return request('/user/profile', { method: 'PUT', data })
  }
}

export const goalsAPI = {
  create: (data) => {
    clearCache('/goals')
    return request('/goals', { method: 'POST', data, cache: false })
  },
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return request(`/goals${query ? '?' + query : ''}`, { method: 'GET' })
  },
  detail: (id) => request(`/goals/${id}`, { method: 'GET' }),
  delete: (id) => {
    clearCache('/goals')
    return request(`/goals/${id}`, { method: 'DELETE', cache: false })
  },
  cancel: (id) => {
    clearCache('/goals')
    return request(`/goals/${id}/cancel`, { method: 'POST', cache: false })
  },
  pay: (id) => {
    clearCache('/goals')
    return request(`/goals/${id}/pay`, { method: 'POST', cache: false })
  }
}

export const checkinsAPI = {
  checkin: (data) => {
    clearCache('/checkins')
    return request('/checkins', { method: 'POST', data, cache: false })
  },
  today: (goalId) => request(`/checkins/today${goalId ? `?goalId=${goalId}` : ''}`, { method: 'GET' }),
  history: (params) => {
    const query = new URLSearchParams(params).toString()
    return request(`/checkins/history?${query}`, { method: 'GET' })
  }
}

export const achievementsAPI = {
  list: () => request('/achievements', { method: 'GET' })
}

export const postsAPI = {
  feed: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return request(`/posts/feed?${query}`, { method: 'GET' })
  },
  create: (data) => {
    clearCache('/posts')
    return request('/posts', { method: 'POST', data, cache: false })
  },
  delete: (id) => {
    clearCache('/posts')
    return request(`/posts/${id}`, { method: 'DELETE', cache: false })
  }
}

export const likesAPI = {
  like: (data) => request('/likes', { method: 'POST', data, cache: false })
}

export const commentsAPI = {
  list: (postId) => request(`/comments/post/${postId}`, { method: 'GET' }),
  create: (data) => request('/comments', { method: 'POST', data, cache: false }),
  delete: (id) => request(`/comments/${id}`, { method: 'DELETE', cache: false })
}

export const followsAPI = {
  follow: (followingId) => request('/follows/follow', { method: 'POST', data: { followingId }, cache: false }),
  unfollow: (followingId) => request('/follows/unfollow', { method: 'POST', data: { followingId }, cache: false }),
  followings: (userId) => request(`/follows/followings/${userId}`, { method: 'GET' }),
  followers: (userId) => request(`/follows/followers/${userId}`, { method: 'GET' }),
  check: (userId) => request(`/follows/check/${userId}`, { method: 'GET' })
}

export const topicsAPI = {
  list: () => request('/topics', { method: 'GET' }),
  detail: (id) => request(`/topics/${id}`, { method: 'GET' })
}

export const llmAPI = {
  generatePostContent: (data) => request('/llm/generate-post-content', { method: 'POST', data, cache: false }),
  clarifyGoal: (data) => request('/llm/clarify-goal', { method: 'POST', data, cache: false }),
  moderatePost: (content) => request('/llm/moderate-post', { method: 'POST', data: { content }, cache: false })
}

export { clearCache }
