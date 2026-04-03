const express = require('express');
const router = express.Router();
const axios = require('axios');
const authMiddleware = require('../middleware/auth');
const { Goal, Checkin, User } = require('../models');
const { logger } = require('../utils/logger');

const AI_CONFIG = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    baseUrl: 'https://api.openai.com/v1',
    model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo'
  },
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseUrl: 'https://api.deepseek.com/v1',
    model: process.env.DEEPSEEK_MODEL || 'deepseek-chat'
  },
  qwen: {
    apiKey: process.env.QWEN_API_KEY,
    baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
    model: process.env.QWEN_MODEL || 'qwen-turbo'
  }
};

const SYSTEM_PROMPT = `你是一个自律助手，帮助用户建立和保持良好的习惯。你的职责是：
1. 鼓励用户坚持目标
2. 提供实用的建议和技巧
3. 分析用户的行为模式
4. 给出个性化的改进建议
5. 保持积极正面的态度

回答要求：
- 简洁明了，不超过200字
- 语气亲切友好
- 提供具体可行的建议
- 适当使用表情符号增加亲和力`;

async function callAI(provider, messages) {
  const config = AI_CONFIG[provider];
  
  if (!config.apiKey) {
    throw new Error(`${provider} API key not configured`);
  }

  try {
    let response;
    
    if (provider === 'qwen') {
      response = await axios.post(
        `${config.baseUrl}/services/aigc/text-generation/generation`,
        {
          model: config.model,
          input: {
            messages: messages
          },
          parameters: {
            result_format: 'message'
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${config.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return response.data.output.choices[0].message.content;
    } else {
      response = await axios.post(
        `${config.baseUrl}/chat/completions`,
        {
          model: config.model,
          messages: messages,
          max_tokens: 500,
          temperature: 0.7
        },
        {
          headers: {
            'Authorization': `Bearer ${config.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return response.data.choices[0].message.content;
    }
  } catch (error) {
    logger.error('AI API call failed', { provider, error: error.message });
    throw error;
  }
}

router.post('/chat', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { message, context = [] } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: '消息不能为空' });
    }

    const user = await User.findByPk(userId, {
      attributes: ['id', 'nickname']
    });

    const goals = await Goal.findAll({
      where: { user_id: userId },
      limit: 5,
      order: [['created_at', 'DESC']]
    });

    const recentCheckins = await Checkin.findAll({
      where: { user_id: userId },
      limit: 10,
      order: [['created_at', 'DESC']]
    });

    const userContext = buildUserContext(user, goals, recentCheckins);

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'system', content: `用户信息：${userContext}` },
      ...context.map(c => ({ role: c.role, content: c.content })),
      { role: 'user', content: message }
    ];

    let aiResponse;
    const providers = ['deepseek', 'openai', 'qwen'];
    
    for (const provider of providers) {
      try {
        if (AI_CONFIG[provider].apiKey) {
          aiResponse = await callAI(provider, messages);
          break;
        }
      } catch (error) {
        continue;
      }
    }

    if (!aiResponse) {
      aiResponse = getFallbackResponse(message, goals);
    }

    logger.info('AI chat completed', { userId });

    res.json({
      success: true,
      data: {
        response: aiResponse,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('AI chat failed', { error: error.message });
    res.status(500).json({ success: false, message: 'AI服务暂时不可用' });
  }
});

router.post('/suggest-goals', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { interests, availableTime, difficulty } = req.body;

    const prompt = `根据用户的以下信息，推荐3个适合的目标：
- 兴趣爱好：${interests || '未提供'}
- 每天可用时间：${availableTime || '未提供'}
- 期望难度：${difficulty || '中等'}

请以JSON格式返回，格式如下：
[
  {"title": "目标名称", "description": "目标描述", "targetDays": 天数, "dailyTask": "每日任务"}
]`;

    const messages = [
      { role: 'system', content: '你是一个目标规划助手，帮助用户制定合适的自律目标。' },
      { role: 'user', content: prompt }
    ];

    let suggestions;
    
    for (const provider of ['deepseek', 'openai', 'qwen']) {
      try {
        if (AI_CONFIG[provider].apiKey) {
          const response = await callAI(provider, messages);
          suggestions = JSON.parse(response.match(/\[[\s\S]*\]/)[0]);
          break;
        }
      } catch (error) {
        continue;
      }
    }

    if (!suggestions) {
      suggestions = getDefaultSuggestions();
    }

    res.json({ success: true, data: suggestions });
  } catch (error) {
    logger.error('Suggest goals failed', { error: error.message });
    res.json({ success: true, data: getDefaultSuggestions() });
  }
});

router.post('/analyze-progress', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { goalId } = req.body;

    const goal = await Goal.findOne({
      where: { id: goalId, user_id: userId },
      include: [{
        model: Checkin,
        limit: 30,
        order: [['created_at', 'DESC']]
      }]
    });

    if (!goal) {
      return res.status(404).json({ success: false, message: '目标不存在' });
    }

    const analysis = analyzeGoalProgress(goal);

    res.json({ success: true, data: analysis });
  } catch (error) {
    logger.error('Analyze progress failed', { error: error.message });
    res.status(500).json({ success: false, message: '分析失败' });
  }
});

router.post('/motivation', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const goals = await Goal.findAll({
      where: { user_id: userId, status: 'active' },
      limit: 3
    });

    if (goals.length === 0) {
      return res.json({
        success: true,
        data: { message: '还没有进行中的目标，快去创建一个吧！🎯' }
      });
    }

    const prompt = `用户有${goals.length}个进行中的目标：
${goals.map(g => `- ${g.title}（进度：${g.completed_days}/${g.target_days}天）`).join('\n')}

请给用户一句鼓励的话，不超过50字。`;

    const messages = [
      { role: 'system', content: '你是一个励志助手，给用户正能量。' },
      { role: 'user', content: prompt }
    ];

    let motivation;
    
    for (const provider of ['deepseek', 'openai', 'qwen']) {
      try {
        if (AI_CONFIG[provider].apiKey) {
          motivation = await callAI(provider, messages);
          break;
        }
      } catch (error) {
        continue;
      }
    }

    if (!motivation) {
      motivation = getRandomMotivation();
    }

    res.json({ success: true, data: { message: motivation } });
  } catch (error) {
    logger.error('Get motivation failed', { error: error.message });
    res.json({ success: true, data: { message: getRandomMotivation() } });
  }
});

function buildUserContext(user, goals, checkins) {
  const activeGoals = goals.filter(g => g.status === 'active').length;
  const completedGoals = goals.filter(g => g.status === 'completed').length;
  const totalCheckins = checkins.length;
  const successCheckins = checkins.filter(c => c.status === 'success').length;
  
  return `用户${user?.nickname || '用户'}有${activeGoals}个进行中的目标，已完成${completedGoals}个目标。总共打卡${totalCheckins}次，成功${successCheckins}次。`;
}

function getFallbackResponse(message, goals) {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('坚持') || lowerMessage.includes('放弃')) {
    return '坚持就是胜利！💪 每一次的坚持都是对自己的投资。试着把大目标分解成小步骤，一步一步来，你会发现自己比想象中更强大！';
  }
  
  if (lowerMessage.includes('目标') || lowerMessage.includes('计划')) {
    if (goals.length > 0) {
      return `你目前有${goals.length}个目标，这很好！🎯 建议专注于最重要的1-2个目标，避免分散精力。记得每天给自己设定小目标，完成后给自己小奖励！`;
    }
    return '设定目标时，建议遵循SMART原则：具体、可衡量、可实现、相关、有时限。🎯 从小目标开始，逐步挑战更大的目标！';
  }
  
  if (lowerMessage.includes('打卡') || lowerMessage.includes('习惯')) {
    return '养成习惯需要21天，坚持21天就会成为自然！✅ 建议选择固定的时间打卡，比如每天早上或睡前，这样更容易形成习惯。';
  }
  
  return '我是你的自律助手，随时为你提供帮助！💪 有任何关于目标设定、习惯养成的问题都可以问我哦~';
}

function getDefaultSuggestions() {
  return [
    {
      title: '每日阅读30分钟',
      description: '每天阅读30分钟，培养阅读习惯',
      targetDays: 30,
      dailyTask: '阅读30分钟并记录心得'
    },
    {
      title: '每日运动打卡',
      description: '每天运动30分钟，保持健康',
      targetDays: 21,
      dailyTask: '完成30分钟运动并拍照打卡'
    },
    {
      title: '早起挑战',
      description: '每天早上6点起床',
      targetDays: 14,
      dailyTask: '6点前起床并打卡'
    }
  ];
}

function analyzeGoalProgress(goal) {
  const checkins = goal.Checkins || [];
  const totalDays = goal.target_days;
  const completedDays = checkins.length;
  const successDays = checkins.filter(c => c.status === 'success').length;
  const progress = Math.round((completedDays / totalDays) * 100);
  const successRate = completedDays > 0 ? Math.round((successDays / completedDays) * 100) : 0;
  
  let status = 'good';
  let suggestion = '';
  
  if (successRate >= 80) {
    status = 'excellent';
    suggestion = '表现非常棒！继续保持这个势头，你一定能完成目标！🏆';
  } else if (successRate >= 60) {
    status = 'good';
    suggestion = '做得不错！可以尝试找出打卡失败的原因，针对性改进。💪';
  } else {
    status = 'needs_improvement';
    suggestion = '需要加油了！建议重新审视目标是否合理，或者寻求朋友监督。🤝';
  }
  
  return {
    progress,
    successRate,
    completedDays,
    totalDays,
    status,
    suggestion,
    trend: calculateTrend(checkins)
  };
}

function calculateTrend(checkins) {
  if (checkins.length < 7) return 'insufficient_data';
  
  const recent7 = checkins.slice(0, 7);
  const previous7 = checkins.slice(7, 14);
  
  const recentRate = recent7.filter(c => c.status === 'success').length / recent7.length;
  const previousRate = previous7.length > 0 
    ? previous7.filter(c => c.status === 'success').length / previous7.length 
    : recentRate;
  
  if (recentRate > previousRate + 0.1) return 'improving';
  if (recentRate < previousRate - 0.1) return 'declining';
  return 'stable';
}

function getRandomMotivation() {
  const motivations = [
    '每一次的坚持都是对自己的投资，加油！💪',
    '成功不是终点，失败也不是终结，重要的是继续前进的勇气！🌟',
    '你比想象中更强大，相信自己！🔥',
    '今天的努力是明天的骄傲！✨',
    '不积跬步无以至千里，继续加油！🚀'
  ];
  
  return motivations[Math.floor(Math.random() * motivations.length)];
}

module.exports = router;
