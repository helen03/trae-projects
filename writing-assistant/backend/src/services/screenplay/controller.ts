/**
 * 剧本场景工具控制器
 * Screenplay Scene Tool Controller
 * 
 * 处理所有剧本相关的API请求
 */

import { Request, Response } from 'express';
import {
  screenplayFormatService,
  ScreenplayFormatService,
} from './format-service';
import { sceneService, SceneService } from './scene-service';
import { dialogueService, DialogueService } from './dialogue-service';
import { ttsService, TTSService } from './tts-service';
import {
  CreateScreenplayRequest,
  UpdateScreenplayRequest,
  CreateSceneRequest,
  UpdateSceneRequest,
  CreateElementRequest,
  UpdateElementRequest,
  CreateCharacterRequest,
  UpdateCharacterRequest,
  FormatScreenplayRequest,
  AnalyzeDialogueRequest,
  SpeakDialogueRequest,
  Screenplay,
  Character,
  ShootingStatus,
  SceneFilter,
  SceneSortOptions,
  DEFAULT_SCREENPLAY_FORMAT,
} from './types';

// 模拟数据存储（实际项目中应使用数据库）
class ScreenplayStore {
  private screenplays: Map<string, Screenplay> = new Map();
  private characters: Map<string, Character> = new Map();

  async create(screenplay: Screenplay): Promise<Screenplay> {
    this.screenplays.set(screenplay.id, screenplay);
    return screenplay;
  }

  async findById(id: string): Promise<Screenplay | null> {
    return this.screenplays.get(id) || null;
  }

  async update(id: string, updates: Partial<Screenplay>): Promise<Screenplay | null> {
    const screenplay = this.screenplays.get(id);
    if (!screenplay) return null;

    const updated = { ...screenplay, ...updates, updatedAt: new Date() };
    this.screenplays.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.screenplays.delete(id);
  }

  async findAll(): Promise<Screenplay[]> {
    return Array.from(this.screenplays.values());
  }

  async createCharacter(character: Character): Promise<Character> {
    this.characters.set(character.id, character);
    return character;
  }

  async findCharacterById(id: string): Promise<Character | null> {
    return this.characters.get(id) || null;
  }

  async findCharactersByScreenplayId(screenplayId: string): Promise<Character[]> {
    return Array.from(this.characters.values()).filter(
      c => c.screenplayId === screenplayId
    );
  }

  async updateCharacter(id: string, updates: Partial<Character>): Promise<Character | null> {
    const character = this.characters.get(id);
    if (!character) return null;

    const updated = { ...character, ...updates, updatedAt: new Date() };
    this.characters.set(id, updated);
    return updated;
  }

  async deleteCharacter(id: string): Promise<boolean> {
    return this.characters.delete(id);
  }
}

const screenplayStore = new ScreenplayStore();

export class ScreenplayController {
  private formatService: ScreenplayFormatService;
  private sceneService: SceneService;
  private dialogueService: DialogueService;
  private ttsService: TTSService;

  constructor() {
    this.formatService = screenplayFormatService;
    this.sceneService = sceneService;
    this.dialogueService = dialogueService;
    this.ttsService = ttsService;
  }

  // ==================== 剧本管理 ====================

  /**
   * 创建剧本
   */
  async createScreenplay(req: Request, res: Response): Promise<void> {
    try {
      const body: CreateScreenplayRequest = req.body;

      const now = new Date();
      const screenplay: Screenplay = {
        id: this.generateId(),
        title: body.title,
        subtitle: body.subtitle,
        author: body.author,
        genre: body.genre,
        logline: body.logline,
        synopsis: body.synopsis,
        format: body.format || DEFAULT_SCREENPLAY_FORMAT,
        language: body.language || 'zh-CN',
        scenes: [],
        characters: [],
        createdAt: now,
        updatedAt: now,
      };

      const created = await screenplayStore.create(screenplay);
      res.status(201).json(created);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create screenplay' });
    }
  }

  /**
   * 获取剧本列表
   */
  async getScreenplays(req: Request, res: Response): Promise<void> {
    try {
      const screenplays = await screenplayStore.findAll();
      res.json(screenplays);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch screenplays' });
    }
  }

  /**
   * 获取剧本详情
   */
  async getScreenplay(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const screenplay = await screenplayStore.findById(id);

      if (!screenplay) {
        res.status(404).json({ error: 'Screenplay not found' });
        return;
      }

      res.json(screenplay);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch screenplay' });
    }
  }

  /**
   * 更新剧本
   */
  async updateScreenplay(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const body: UpdateScreenplayRequest = req.body;

      const updates: Partial<Screenplay> = {};
      if (body.title !== undefined) updates.title = body.title;
      if (body.subtitle !== undefined) updates.subtitle = body.subtitle;
      if (body.author !== undefined) updates.author = body.author;
      if (body.genre !== undefined) updates.genre = body.genre;
      if (body.logline !== undefined) updates.logline = body.logline;
      if (body.synopsis !== undefined) updates.synopsis = body.synopsis;
      if (body.format !== undefined) updates.format = body.format;

      const updated = await screenplayStore.update(id, updates);

      if (!updated) {
        res.status(404).json({ error: 'Screenplay not found' });
        return;
      }

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update screenplay' });
    }
  }

  /**
   * 删除剧本
   */
  async deleteScreenplay(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const deleted = await screenplayStore.delete(id);

      if (!deleted) {
        res.status(404).json({ error: 'Screenplay not found' });
        return;
      }

      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete screenplay' });
    }
  }

  // ==================== 场景管理 ====================

  /**
   * 创建场景
   */
  async createScene(req: Request, res: Response): Promise<void> {
    try {
      const { screenplayId } = req.params;
      const body: CreateSceneRequest = req.body;

      const screenplay = await screenplayStore.findById(screenplayId);
      if (!screenplay) {
        res.status(404).json({ error: 'Screenplay not found' });
        return;
      }

      const scene = await this.sceneService.createScene(screenplayId, body);
      res.status(201).json(scene);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create scene' });
    }
  }

  /**
   * 获取场景列表
   */
  async getScenes(req: Request, res: Response): Promise<void> {
    try {
      const { screenplayId } = req.params;
      const filter: SceneFilter = req.query.filter ? JSON.parse(req.query.filter as string) : undefined;
      const sort: SceneSortOptions = req.query.sort ? JSON.parse(req.query.sort as string) : undefined;

      const scenes = await this.sceneService.getSceneCards(screenplayId, filter, sort);
      res.json(scenes);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch scenes' });
    }
  }

  /**
   * 获取场景详情
   */
  async getScene(req: Request, res: Response): Promise<void> {
    try {
      const { sceneId } = req.params;
      const scene = await this.sceneService.getScene(sceneId);

      if (!scene) {
        res.status(404).json({ error: 'Scene not found' });
        return;
      }

      res.json(scene);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch scene' });
    }
  }

  /**
   * 更新场景
   */
  async updateScene(req: Request, res: Response): Promise<void> {
    try {
      const { sceneId } = req.params;
      const body: UpdateSceneRequest = req.body;

      const updated = await this.sceneService.updateScene(sceneId, body);

      if (!updated) {
        res.status(404).json({ error: 'Scene not found' });
        return;
      }

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update scene' });
    }
  }

  /**
   * 删除场景
   */
  async deleteScene(req: Request, res: Response): Promise<void> {
    try {
      const { sceneId } = req.params;
      const deleted = await this.sceneService.deleteScene(sceneId);

      if (!deleted) {
        res.status(404).json({ error: 'Scene not found' });
        return;
      }

      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete scene' });
    }
  }

  /**
   * 获取场景统计
   */
  async getSceneStatistics(req: Request, res: Response): Promise<void> {
    try {
      const { screenplayId } = req.params;
      const stats = await this.sceneService.getSceneStatistics(screenplayId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch scene statistics' });
    }
  }

  /**
   * 重新排序场景
   */
  async reorderScenes(req: Request, res: Response): Promise<void> {
    try {
      const { screenplayId } = req.params;
      const { sceneIds }: { sceneIds: string[] } = req.body;

      await this.sceneService.reorderScenes(screenplayId, sceneIds);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to reorder scenes' });
    }
  }

  /**
   * 批量更新场景状态
   */
  async batchUpdateSceneStatus(req: Request, res: Response): Promise<void> {
    try {
      const { sceneIds, status }: { sceneIds: string[]; status: ShootingStatus } = req.body;

      await this.sceneService.batchUpdateStatus(sceneIds, status);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to update scene status' });
    }
  }

  // ==================== 场景元素管理 ====================

  /**
   * 添加场景元素
   */
  async addElement(req: Request, res: Response): Promise<void> {
    try {
      const { sceneId } = req.params;
      const body: CreateElementRequest = req.body;

      const element = await this.sceneService.addElement(sceneId, {
        type: body.type,
        content: body.content,
        position: body.position,
        characterId: body.characterId,
        metadata: body.metadata,
      });

      if (!element) {
        res.status(404).json({ error: 'Scene not found' });
        return;
      }

      res.status(201).json(element);
    } catch (error) {
      res.status(500).json({ error: 'Failed to add element' });
    }
  }

  /**
   * 更新场景元素
   */
  async updateElement(req: Request, res: Response): Promise<void> {
    try {
      const { sceneId, elementId } = req.params;
      const body: UpdateElementRequest = req.body;

      const updated = await this.sceneService.updateElement(sceneId, elementId, body);

      if (!updated) {
        res.status(404).json({ error: 'Element not found' });
        return;
      }

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update element' });
    }
  }

  /**
   * 删除场景元素
   */
  async deleteElement(req: Request, res: Response): Promise<void> {
    try {
      const { sceneId, elementId } = req.params;
      const deleted = await this.sceneService.deleteElement(sceneId, elementId);

      if (!deleted) {
        res.status(404).json({ error: 'Element not found' });
        return;
      }

      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete element' });
    }
  }

  /**
   * 重新排序场景元素
   */
  async reorderElements(req: Request, res: Response): Promise<void> {
    try {
      const { sceneId } = req.params;
      const { elementIds }: { elementIds: string[] } = req.body;

      await this.sceneService.reorderElements(sceneId, elementIds);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to reorder elements' });
    }
  }

  // ==================== 角色管理 ====================

  /**
   * 创建角色
   */
  async createCharacter(req: Request, res: Response): Promise<void> {
    try {
      const { screenplayId } = req.params;
      const body: CreateCharacterRequest = req.body;

      const screenplay = await screenplayStore.findById(screenplayId);
      if (!screenplay) {
        res.status(404).json({ error: 'Screenplay not found' });
        return;
      }

      const now = new Date();
      const character: Character = {
        id: this.generateId(),
        screenplayId,
        name: body.name,
        aliases: body.aliases || [],
        description: body.description,
        age: body.age,
        gender: body.gender,
        voiceType: body.voiceType,
        color: body.color,
        isMain: body.isMain || false,
        appearanceCount: 0,
        totalDialogueWords: 0,
        createdAt: now,
        updatedAt: now,
      };

      const created = await screenplayStore.createCharacter(character);
      res.status(201).json(created);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create character' });
    }
  }

  /**
   * 获取角色列表
   */
  async getCharacters(req: Request, res: Response): Promise<void> {
    try {
      const { screenplayId } = req.params;
      const characters = await screenplayStore.findCharactersByScreenplayId(screenplayId);
      res.json(characters);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch characters' });
    }
  }

  /**
   * 获取角色详情
   */
  async getCharacter(req: Request, res: Response): Promise<void> {
    try {
      const { characterId } = req.params;
      const character = await screenplayStore.findCharacterById(characterId);

      if (!character) {
        res.status(404).json({ error: 'Character not found' });
        return;
      }

      res.json(character);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch character' });
    }
  }

  /**
   * 更新角色
   */
  async updateCharacter(req: Request, res: Response): Promise<void> {
    try {
      const { characterId } = req.params;
      const body: UpdateCharacterRequest = req.body;

      const updates: Partial<Character> = {};
      if (body.name !== undefined) updates.name = body.name;
      if (body.aliases !== undefined) updates.aliases = body.aliases;
      if (body.description !== undefined) updates.description = body.description;
      if (body.age !== undefined) updates.age = body.age;
      if (body.gender !== undefined) updates.gender = body.gender;
      if (body.voiceType !== undefined) updates.voiceType = body.voiceType;
      if (body.voiceSettings !== undefined) updates.voiceSettings = body.voiceSettings;
      if (body.color !== undefined) updates.color = body.color;
      if (body.isMain !== undefined) updates.isMain = body.isMain;

      const updated = await screenplayStore.updateCharacter(characterId, updates);

      if (!updated) {
        res.status(404).json({ error: 'Character not found' });
        return;
      }

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update character' });
    }
  }

  /**
   * 删除角色
   */
  async deleteCharacter(req: Request, res: Response): Promise<void> {
    try {
      const { characterId } = req.params;
      const deleted = await screenplayStore.deleteCharacter(characterId);

      if (!deleted) {
        res.status(404).json({ error: 'Character not found' });
        return;
      }

      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete character' });
    }
  }

  // ==================== 格式校正 ====================

  /**
   * 解析剧本文本
   */
  async parseScreenplay(req: Request, res: Response): Promise<void> {
    try {
      const { content } = req.body;

      if (!content) {
        res.status(400).json({ error: 'Content is required' });
        return;
      }

      const elements = this.formatService.parseScreenplay(content);
      res.json({ elements });
    } catch (error) {
      res.status(500).json({ error: 'Failed to parse screenplay' });
    }
  }

  /**
   * 验证剧本格式
   */
  async validateFormat(req: Request, res: Response): Promise<void> {
    try {
      const { elements } = req.body;

      if (!elements || !Array.isArray(elements)) {
        res.status(400).json({ error: 'Elements array is required' });
        return;
      }

      const result = this.formatService.validateFormat(elements);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to validate format' });
    }
  }

  /**
   * 自动校正剧本格式
   */
  async autoCorrect(req: Request, res: Response): Promise<void> {
    try {
      const { elements } = req.body;

      if (!elements || !Array.isArray(elements)) {
        res.status(400).json({ error: 'Elements array is required' });
        return;
      }

      const corrected = this.formatService.autoCorrect(elements);
      res.json({ elements: corrected });
    } catch (error) {
      res.status(500).json({ error: 'Failed to auto-correct' });
    }
  }

  /**
   * 转换为标准格式
   */
  async toStandardFormat(req: Request, res: Response): Promise<void> {
    try {
      const { elements } = req.body;

      if (!elements || !Array.isArray(elements)) {
        res.status(400).json({ error: 'Elements array is required' });
        return;
      }

      const formatted = this.formatService.toStandardFormat(elements);
      res.json({ content: formatted });
    } catch (error) {
      res.status(500).json({ error: 'Failed to format screenplay' });
    }
  }

  // ==================== 对白优化 ====================

  /**
   * 分析对白
   */
  async analyzeDialogue(req: Request, res: Response): Promise<void> {
    try {
      const { dialogueId, content, characterName, characterId }: AnalyzeDialogueRequest & { content: string; characterName: string } = req.body;

      if (!content || !characterName) {
        res.status(400).json({ error: 'Content and characterName are required' });
        return;
      }

      const analysis = this.dialogueService.analyzeDialogue(
        dialogueId,
        content,
        characterName,
        characterId
      );

      res.json(analysis);
    } catch (error) {
      res.status(500).json({ error: 'Failed to analyze dialogue' });
    }
  }

  /**
   * 批量分析对白
   */
  async analyzeDialogues(req: Request, res: Response): Promise<void> {
    try {
      const { dialogues } = req.body;

      if (!dialogues || !Array.isArray(dialogues)) {
        res.status(400).json({ error: 'Dialogues array is required' });
        return;
      }

      const analyses = this.dialogueService.analyzeDialogues(dialogues);
      res.json({ analyses });
    } catch (error) {
      res.status(500).json({ error: 'Failed to analyze dialogues' });
    }
  }

  /**
   * 获取角色对白统计
   */
  async getCharacterDialogueStats(req: Request, res: Response): Promise<void> {
    try {
      const { characterId } = req.params;
      const { screenplayId } = req.query;

      const character = await screenplayStore.findCharacterById(characterId);
      if (!character) {
        res.status(404).json({ error: 'Character not found' });
        return;
      }

      // 获取角色的所有对白元素
      const scenes = await this.sceneService.getScenesByScreenplay(
        (screenplayId as string) || character.screenplayId
      );
      
      const allElements = scenes.flatMap(s => s.elements);
      const characterElements = allElements.filter(
        e => e.characterId === characterId
      );

      const stats = this.dialogueService.getCharacterDialogueStats(
        characterId,
        character.name,
        characterElements
      );

      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get character dialogue stats' });
    }
  }

  /**
   * 生成对白改进建议
   */
  async generateDialogueImprovements(req: Request, res: Response): Promise<void> {
    try {
      const { analysis } = req.body;

      if (!analysis) {
        res.status(400).json({ error: 'Analysis is required' });
        return;
      }

      const suggestions = this.dialogueService.generateImprovements(analysis);
      res.json({ suggestions });
    } catch (error) {
      res.status(500).json({ error: 'Failed to generate improvements' });
    }
  }

  // ==================== TTS朗读 ====================

  /**
   * 朗读对白
   */
  async speakDialogue(req: Request, res: Response): Promise<void> {
    try {
      const { text, options }: { text: string; options?: TTSOptions } = req.body;

      if (!text) {
        res.status(400).json({ error: 'Text is required' });
        return;
      }

      const result = await this.ttsService.speak(text, options);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to speak dialogue' });
    }
  }

  /**
   * 批量朗读对白
   */
  async speakMultipleDialogues(req: Request, res: Response): Promise<void> {
    try {
      const { items }: { items: Array<{ text: string; options?: TTSOptions }> } = req.body;

      if (!items || !Array.isArray(items)) {
        res.status(400).json({ error: 'Items array is required' });
        return;
      }

      const results = await this.ttsService.speakMultiple(items);
      res.json({ results });
    } catch (error) {
      res.status(500).json({ error: 'Failed to speak dialogues' });
    }
  }

  /**
   * 获取可用的语音列表
   */
  async getVoices(req: Request, res: Response): Promise<void> {
    try {
      const voices = await this.ttsService.getVoices();
      res.json({ voices });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get voices' });
    }
  }

  /**
   * 配置TTS服务
   */
  async configureTTS(req: Request, res: Response): Promise<void> {
    try {
      const { provider, apiKey, region, defaultVoice, defaultOptions } = req.body;

      this.ttsService.configure({
        provider,
        apiKey,
        region,
        defaultVoice,
        defaultOptions,
      });

      res.json({ message: 'TTS configured successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to configure TTS' });
    }
  }

  /**
   * 为角色生成默认语音设置
   */
  async generateVoiceSettings(req: Request, res: Response): Promise<void> {
    try {
      const { characterName, gender, age } = req.body;

      const settings = this.ttsService.generateDefaultVoiceSettings(
        characterName,
        gender,
        age
      );

      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: 'Failed to generate voice settings' });
    }
  }

  /**
   * 获取TTS预览文本
   */
  async getTTSPreviewText(req: Request, res: Response): Promise<void> {
    try {
      const { lang } = req.query;
      const text = this.ttsService.getPreviewText((lang as string) || 'zh-CN');
      res.json({ text });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get preview text' });
    }
  }

  // ==================== 辅助方法 ====================

  private generateId(): string {
    return `sp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// 导出控制器实例
export const screenplayController = new ScreenplayController();
