/**
 * 公众号文章场景控制器
 * 处理模板、热点、草稿、排版、预览等相关请求
 */

import { Request, Response } from 'express';
import {
  templateService,
  hotTopicService,
  autoFormatService,
  previewService,
  draftService,
} from '../services/article';
import { success, error, paginated } from '../utils/response';

// ==================== 模板控制器 ====================

export const getTemplates = async (req: Request, res: Response) => {
  try {
    const { category, isSystem, search, page = '1', limit = '20' } = req.query;

    const result = await templateService.getTemplates(
      {
        category: category as any,
        isSystem: isSystem !== undefined ? isSystem === 'true' : undefined,
        search: search as string,
      },
      parseInt(page as string),
      parseInt(limit as string)
    );

    res.json(paginated(result.data, result.pagination, { categories: result.categories }));
  } catch (err) {
    console.error('获取模板列表失败:', err);
    res.status(500).json(error('获取模板列表失败'));
  }
};

export const getTemplateById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const template = await templateService.getTemplateById(id);

    if (!template) {
      return res.status(404).json(error('模板不存在'));
    }

    res.json(success(template));
  } catch (err) {
    console.error('获取模板失败:', err);
    res.status(500).json(error('获取模板失败'));
  }
};

export const createTemplate = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const template = await templateService.createTemplate(userId, req.body);
    res.status(201).json(success(template, '模板创建成功'));
  } catch (err) {
    console.error('创建模板失败:', err);
    res.status(500).json(error('创建模板失败'));
  }
};

export const updateTemplate = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const template = await templateService.updateTemplate(id, userId, req.body);

    if (!template) {
      return res.status(404).json(error('模板不存在或无权限'));
    }

    res.json(success(template, '模板更新成功'));
  } catch (err) {
    console.error('更新模板失败:', err);
    res.status(500).json(error('更新模板失败'));
  }
};

export const deleteTemplate = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const result = await templateService.deleteTemplate(id, userId);

    if (!result) {
      return res.status(404).json(error('模板不存在或无权限'));
    }

    res.json(success(null, '模板删除成功'));
  } catch (err) {
    console.error('删除模板失败:', err);
    res.status(500).json(error('删除模板失败'));
  }
};

export const getTemplateCategories = async (req: Request, res: Response) => {
  try {
    const categories = templateService.getCategories();
    res.json(success(categories));
  } catch (err) {
    console.error('获取模板分类失败:', err);
    res.status(500).json(error('获取模板分类失败'));
  }
};

export const getRecommendedTemplates = async (req: Request, res: Response) => {
  try {
    const { limit = '6' } = req.query;
    const templates = await templateService.getRecommendedTemplates(parseInt(limit as string));
    res.json(success(templates));
  } catch (err) {
    console.error('获取推荐模板失败:', err);
    res.status(500).json(error('获取推荐模板失败'));
  }
};

// ==================== 热点话题控制器 ====================

export const getHotTopics = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id || null;
    const { source, category, isFavorite, page = '1', limit = '20' } = req.query;

    const result = await hotTopicService.getHotTopics(
      userId,
      {
        source: source as string,
        category: category as string,
        isFavorite: isFavorite !== undefined ? isFavorite === 'true' : undefined,
      },
      parseInt(page as string),
      parseInt(limit as string)
    );

    res.json(
      paginated(result.data, result.pagination, {
        sources: result.sources,
        lastUpdated: result.lastUpdated,
      })
    );
  } catch (err) {
    console.error('获取热点话题失败:', err);
    res.status(500).json(error('获取热点话题失败'));
  }
};

export const fetchHotTopics = async (req: Request, res: Response) => {
  try {
    const { sources, limit } = req.body;

    const count = await hotTopicService.fetchAndSaveHotTopics({
      sources,
      limit: limit || 50,
    });

    res.json(success({ count }, `成功抓取 ${count} 条热点话题`));
  } catch (err) {
    console.error('抓取热点话题失败:', err);
    res.status(500).json(error('抓取热点话题失败'));
  }
};

export const toggleFavoriteHotTopic = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const result = await hotTopicService.toggleFavorite(id, userId);

    if (!result) {
      return res.status(404).json(error('热点话题不存在'));
    }

    res.json(success(null, '操作成功'));
  } catch (err) {
    console.error('收藏热点话题失败:', err);
    res.status(500).json(error('操作失败'));
  }
};

export const createDraftFromHotTopic = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const draftData = await hotTopicService.createDraftFromHotTopic(id, userId);

    if (!draftData) {
      return res.status(404).json(error('热点话题不存在'));
    }

    // 创建草稿
    const draft = await draftService.createDraft(userId, {
      title: draftData.title,
      content: draftData.content,
    });

    res.status(201).json(success(draft, '草稿创建成功'));
  } catch (err) {
    console.error('从热点创建草稿失败:', err);
    res.status(500).json(error('创建草稿失败'));
  }
};

export const searchHotTopics = async (req: Request, res: Response) => {
  try {
    const { q, limit = '10' } = req.query;

    if (!q) {
      return res.status(400).json(error('请提供搜索关键词'));
    }

    const topics = await hotTopicService.searchHotTopics(q as string, parseInt(limit as string));
    res.json(success(topics));
  } catch (err) {
    console.error('搜索热点话题失败:', err);
    res.status(500).json(error('搜索失败'));
  }
};

// ==================== 草稿控制器 ====================

export const getDrafts = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { status, templateId, search, page = '1', limit = '20' } = req.query;

    const result = await draftService.getDrafts(
      userId,
      {
        status: status as any,
        templateId: templateId as string,
        search: search as string,
      },
      parseInt(page as string),
      parseInt(limit as string)
    );

    res.json(paginated(result.data, result.pagination));
  } catch (err) {
    console.error('获取草稿列表失败:', err);
    res.status(500).json(error('获取草稿列表失败'));
  }
};

export const getDraftById = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const draft = await draftService.getDraftById(id, userId);

    if (!draft) {
      return res.status(404).json(error('草稿不存在'));
    }

    res.json(success(draft));
  } catch (err) {
    console.error('获取草稿失败:', err);
    res.status(500).json(error('获取草稿失败'));
  }
};

export const createDraft = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const draft = await draftService.createDraft(userId, req.body);
    res.status(201).json(success(draft, '草稿创建成功'));
  } catch (err) {
    console.error('创建草稿失败:', err);
    res.status(500).json(error('创建草稿失败'));
  }
};

export const updateDraft = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const draft = await draftService.updateDraft(id, userId, req.body);

    if (!draft) {
      return res.status(404).json(error('草稿不存在'));
    }

    res.json(success(draft, '草稿更新成功'));
  } catch (err) {
    console.error('更新草稿失败:', err);
    res.status(500).json(error('更新草稿失败'));
  }
};

export const deleteDraft = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const result = await draftService.deleteDraft(id, userId);

    if (!result) {
      return res.status(404).json(error('草稿不存在'));
    }

    res.json(success(null, '草稿删除成功'));
  } catch (err) {
    console.error('删除草稿失败:', err);
    res.status(500).json(error('删除草稿失败'));
  }
};

export const publishDraft = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const draft = await draftService.publishDraft(id, userId);

    if (!draft) {
      return res.status(404).json(error('草稿不存在'));
    }

    res.json(success(draft, '文章发布成功'));
  } catch (err) {
    console.error('发布文章失败:', err);
    res.status(500).json(error('发布文章失败'));
  }
};

export const duplicateDraft = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const draft = await draftService.duplicateDraft(id, userId);

    if (!draft) {
      return res.status(404).json(error('草稿不存在'));
    }

    res.status(201).json(success(draft, '草稿复制成功'));
  } catch (err) {
    console.error('复制草稿失败:', err);
    res.status(500).json(error('复制草稿失败'));
  }
};

export const applyTemplateToDraft = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { id } = req.params;
    const { templateId } = req.body;

    if (!templateId) {
      return res.status(400).json(error('请提供模板ID'));
    }

    const draft = await draftService.applyTemplate(id, templateId, userId);

    if (!draft) {
      return res.status(404).json(error('草稿或模板不存在'));
    }

    res.json(success(draft, '模板应用成功'));
  } catch (err) {
    console.error('应用模板失败:', err);
    res.status(500).json(error('应用模板失败'));
  }
};

export const getRecentDrafts = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json(error('未登录'));
    }

    const { limit = '5' } = req.query;
    const drafts = await draftService.getRecentDrafts(userId, parseInt(limit as string));

    res.json(success(drafts));
  } catch (err) {
    console.error('获取最近草稿失败:', err);
    res.status(500).json(error('获取最近草稿失败'));
  }
};

// ==================== 排版控制器 ====================

export const autoFormat = async (req: Request, res: Response) => {
  try {
    const { content, presetId, options } = req.body;

    if (!content) {
      return res.status(400).json(error('请提供文章内容'));
    }

    const result = autoFormatService.autoFormat(content, presetId, options);
    res.json(success(result));
  } catch (err) {
    console.error('自动排版失败:', err);
    res.status(500).json(error('自动排版失败'));
  }
};

export const analyzeContent = async (req: Request, res: Response) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json(error('请提供文章内容'));
    }

    const result = autoFormatService.analyzeContent(content);
    res.json(success(result));
  } catch (err) {
    console.error('分析内容失败:', err);
    res.status(500).json(error('分析内容失败'));
  }
};

export const getFormatPresets = async (req: Request, res: Response) => {
  try {
    const presets = autoFormatService.getPresets();
    res.json(success(presets));
  } catch (err) {
    console.error('获取排版预设失败:', err);
    res.status(500).json(error('获取排版预设失败'));
  }
};

// ==================== 预览控制器 ====================

export const generatePreview = async (req: Request, res: Response) => {
  try {
    const { title, content, author, styleConfig, device = 'mobile', wechatStyle = true, darkMode = false } = req.body;

    if (!title || !content) {
      return res.status(400).json(error('请提供标题和内容'));
    }

    const options = { device: device as any, wechatStyle, darkMode };

    let preview;
    if (wechatStyle) {
      preview = previewService.generateWechatPreview(title, content, author, styleConfig, options);
    } else {
      preview = previewService.generateStandardPreview(title, content, author, styleConfig);
    }

    res.json(success(preview));
  } catch (err) {
    console.error('生成预览失败:', err);
    res.status(500).json(error('生成预览失败'));
  }
};

export const generateSharePreview = async (req: Request, res: Response) => {
  try {
    const { title, summary, coverImage } = req.body;

    if (!title) {
      return res.status(400).json(error('请提供标题'));
    }

    const preview = previewService.generateSharePreview(title, summary, coverImage);
    res.json(success(preview));
  } catch (err) {
    console.error('生成分享预览失败:', err);
    res.status(500).json(error('生成分享预览失败'));
  }
};

export const getPreviewDevices = async (req: Request, res: Response) => {
  try {
    const devices = previewService.getDeviceSizes();
    res.json(success(devices));
  } catch (err) {
    console.error('获取预览设备失败:', err);
    res.status(500).json(error('获取预览设备失败'));
  }
};
