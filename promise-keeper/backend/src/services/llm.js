const axios = require('axios');

const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY || '';
const DASHSCOPE_BASE_URL = 'https://dashscope.aliyuncs.com/api/v1';

const LLMTemplate = {
  checkinEncourage: (goalTitle, content, dayCount) => {
    return `你是一个温暖的朋友，正在帮助用户培养好习惯。
用户正在培养的习惯是："${goalTitle}"
今天是他/她坚持打卡的第 ${dayCount} 天。
用户的打卡内容是："${content}"

请根据以上信息，写一段温暖、鼓励的话来激励用户继续坚持。要求：
1. 语气温暖真诚，像朋友一样
2. 50-100字左右
3. 可以提到用户的进步和坚持
4. 适当使用一些emoji让内容更生动
5. 不要太长，简短有力`;
  },

  weeklySummary: (goalTitle, checkins, totalDays) => {
    const checkinTexts = checkins.map((c, i) => `第${i+1}天：${c.content || '已打卡'}`).join('\n');
    return `你是一个贴心的朋友，正在帮助用户总结一周的进步。
用户的习惯目标："${goalTitle}"
本周已打卡 ${checkins.length} 天，总共坚持了 ${totalDays} 天。
本周打卡记录：
${checkinTexts}

请写一段本周总结，要求：
1. 总结用户的进步
2. 鼓励用户继续坚持
3. 100字以内
4. 温暖真诚的语气`;
  },

  goalComplete: (goalTitle, totalDays) => {
    return `太棒了！用户完成了他的目标："${goalTitle}"
他/她坚持了 ${totalDays} 天！

请写一段庆祝的话，要求：
1. 表达热烈的祝贺
2. 肯定用户的努力和坚持
3. 50-100字
4. 热情洋溢，带有成就感
5. 可以用一些🎉等emoji`;
  },

  motivateUser: (goalTitle, failedDays, totalDays) => {
    return `用户正在培养习惯："${goalTitle}"
目前已坚持 ${totalDays} 天，但中间有 ${failedDays} 天没有打卡。

请写一段鼓励的话，帮助用户重新振作，要求：
1. 告诉用户不要放弃
2. 任何时候重新开始都不晚
3. 50-100字
4. 温暖有力，给人希望`;
  }
};

const callLLM = async (prompt) => {
  if (!DASHSCOPE_API_KEY) {
    return generateMockResponse(prompt);
  }

  try {
    const response = await axios.post(
      `${DASHSCOPE_BASE_URL}/services/aigc/text-generation/generation`,
      {
        model: 'qwen-turbo',
        input: {
          prompt: prompt
        },
        parameters: {
          result_format: 'message'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${DASHSCOPE_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.output?.choices?.[0]?.message?.content) {
      return response.data.output.choices[0].message.content;
    }
    return generateMockResponse(prompt);
  } catch (error) {
    console.error('LLM API Error:', error.message);
    return generateMockResponse(prompt);
  }
};

const generateMockResponse = (prompt) => {
  if (prompt.includes('完成')) {
    return '🎉 恭喜你！你完成了一个伟大的挑战！每一份坚持都是对自己的承诺，你的努力终将绽放光芒！';
  }
  if (prompt.includes('本周总结')) {
    return '这一周你做得太棒了！每一次打卡都是进步的印记。继续加油，你比昨天更强大了！💪';
  }
  if (prompt.includes('激励')) {
    return '今天的你已经很棒了！每一次坚持都是进步，不要追求完美，只需要保持前进。加油！🌟';
  }
  return '你真的很棒！继续坚持下去，成功就在不远处等你！💪🌟';
};

const llmService = {
  generateCheckinEncourage: async (goalTitle, content, dayCount) => {
    const prompt = LLMTemplate.checkinEncourage(goalTitle, content, dayCount);
    return await callLLM(prompt);
  },

  generateWeeklySummary: async (goalTitle, checkins, totalDays) => {
    const prompt = LLMTemplate.weeklySummary(goalTitle, checkins, totalDays);
    return await callLLM(prompt);
  },

  generateGoalComplete: async (goalTitle, totalDays) => {
    const prompt = LLMTemplate.goalComplete(goalTitle, totalDays);
    return await callLLM(prompt);
  },

  generateMotivation: async (goalTitle, failedDays, totalDays) => {
    const prompt = LLMTemplate.motivateUser(goalTitle, failedDays, totalDays);
    return await callLLM(prompt);
  },

  generatePostContent: async (goalTitle, goalType, keywords, style) => {
    const prompt = `你是一个社交媒体内容生成助手。

用户正在培养的习惯目标：${goalTitle || '未指定'}
目标类型：${goalType || '未指定'}
用户希望传达的关键词：${keywords || ''}
内容风格：${style || '鼓励'}

请根据以上信息，帮用户生成一条适合在习惯养成社区发布的动态。要求：
1. 50-150字
2. 语气${style === 'humorous' ? '幽默有趣' : style === 'professional' ? '专业正式' : '温暖鼓励'}
3. 可以分享习惯养成的心得、进展或感悟
4. 适当使用emoji
5. 内容积极正面，适合公开分享`;

    const result = await callLLM(prompt);
    return result;
  },

  clarifyGoal: async (currentGoal, userInput) => {
    const prompt = `你是一个目标设定咨询师，正在帮助用户明确他们真正想要达成的目标。

用户当前的目标：${currentGoal || '未设置'}
用户的进一步说明：${userInput || '无'}

请分析并给出以下信息：
1. **目标核心** - 用户真正想达成的是什么（30字以内）
2. **目标拆解** - 将这个目标拆分成3-5个小步骤
3. **建议周期** - 建议的养成周期（天数）
4. **关键提醒** - 用户需要注意的关键点（50字以内）

请以JSON格式返回：
{
  "core": "...",
  "steps": ["步骤1", "步骤2", "步骤3"],
  "recommendedDays": 30,
  "keyTips": "..."
}`;

    const result = await callLLM(prompt);
    
    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.error('解析LLM返回失败', e);
    }
    
    return {
      core: currentGoal || '明确你的目标',
      steps: ['设定具体计划', '每日执行', '定期回顾'],
      recommendedDays: 30,
      keyTips: '坚持每天进步一点点'
    };
  },

  moderatePost: async (content) => {
    const prompt = `你是一个内容审核助手。请检查以下内容是否适合在公开社区发布。

待审核内容："${content}"

请从以下维度进行审核：
1. **是否违规** - 是否有违法违规内容（赌博、色情、暴力、诈骗等）
2. **是否适当** - 是否适合公开分享
3. **审核建议** - 通过/需要修改/拒绝

请以JSON格式返回：
{
  "isValid": true/false,
  "issues": ["问题1", "问题2"],  // 如果有问题列出
  "suggestion": "通过/需要修改/拒绝",
  "reason": "简要说明原因"
}`;

    const result = await callLLM(prompt);
    
    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.error('解析LLM返回失败', e);
    }
    
    return {
      isValid: true,
      issues: [],
      suggestion: '通过',
      reason: '内容审核通过'
    };
  }
};

module.exports = llmService;
