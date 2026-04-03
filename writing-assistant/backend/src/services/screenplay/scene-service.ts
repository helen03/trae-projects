/**
 * 场景管理服务
 * Scene Management Service
 * 
 * 提供场景的CRUD、筛选排序、统计分析等功能
 */

import {
  Scene,
  SceneCard,
  SceneFilter,
  SceneSortOptions,
  SceneStatistics,
  CreateSceneRequest,
  UpdateSceneRequest,
  ShootingStatus,
  SceneLocation,
  SceneTime,
  ElementType,
  ScreenplayElement,
} from './types';

// 模拟数据存储（实际项目中应使用数据库）
class SceneStore {
  private scenes: Map<string, Scene> = new Map();
  private screenplayScenes: Map<string, string[]> = new Map(); // screenplayId -> sceneIds

  async create(scene: Scene): Promise<Scene> {
    this.scenes.set(scene.id, scene);
    
    const screenplaySceneIds = this.screenplayScenes.get(scene.screenplayId) || [];
    screenplaySceneIds.push(scene.id);
    this.screenplayScenes.set(scene.screenplayId, screenplaySceneIds);
    
    return scene;
  }

  async findById(id: string): Promise<Scene | null> {
    return this.scenes.get(id) || null;
  }

  async findByScreenplayId(screenplayId: string): Promise<Scene[]> {
    const sceneIds = this.screenplayScenes.get(screenplayId) || [];
    return sceneIds
      .map(id => this.scenes.get(id))
      .filter((scene): scene is Scene => scene !== undefined)
      .sort((a, b) => a.sceneNumber - b.sceneNumber);
  }

  async update(id: string, updates: Partial<Scene>): Promise<Scene | null> {
    const scene = this.scenes.get(id);
    if (!scene) return null;

    const updatedScene = { ...scene, ...updates, updatedAt: new Date() };
    this.scenes.set(id, updatedScene);
    return updatedScene;
  }

  async delete(id: string): Promise<boolean> {
    const scene = this.scenes.get(id);
    if (!scene) return false;

    this.scenes.delete(id);
    
    const screenplaySceneIds = this.screenplayScenes.get(scene.screenplayId) || [];
    const index = screenplaySceneIds.indexOf(id);
    if (index > -1) {
      screenplaySceneIds.splice(index, 1);
      this.screenplayScenes.set(scene.screenplayId, screenplaySceneIds);
    }

    return true;
  }

  async reorderScenes(screenplayId: string, sceneIds: string[]): Promise<void> {
    this.screenplayScenes.set(screenplayId, sceneIds);
    
    // 更新场景编号
    sceneIds.forEach((id, index) => {
      const scene = this.scenes.get(id);
      if (scene) {
        scene.sceneNumber = index + 1;
        scene.updatedAt = new Date();
      }
    });
  }
}

const sceneStore = new SceneStore();

export class SceneService {
  /**
   * 创建新场景
   */
  async createScene(
    screenplayId: string,
    request: CreateSceneRequest
  ): Promise<Scene> {
    const existingScenes = await sceneStore.findByScreenplayId(screenplayId);
    const newSceneNumber = existingScenes.length + 1;

    const now = new Date();
    const scene: Scene = {
      id: this.generateId(),
      screenplayId,
      sceneNumber: newSceneNumber,
      location: request.location,
      setting: request.setting,
      time: request.time,
      title: request.title,
      description: request.description,
      elements: [],
      shootingStatus: ShootingStatus.NOT_STARTED,
      estimatedDuration: request.estimatedDuration || 0,
      tags: request.tags || [],
      createdAt: now,
      updatedAt: now,
    };

    return sceneStore.create(scene);
  }

  /**
   * 获取场景详情
   */
  async getScene(sceneId: string): Promise<Scene | null> {
    return sceneStore.findById(sceneId);
  }

  /**
   * 获取剧本的所有场景
   */
  async getScenesByScreenplay(screenplayId: string): Promise<Scene[]> {
    return sceneStore.findByScreenplayId(screenplayId);
  }

  /**
   * 更新场景
   */
  async updateScene(
    sceneId: string,
    request: UpdateSceneRequest
  ): Promise<Scene | null> {
    const updates: Partial<Scene> = {};

    if (request.location !== undefined) updates.location = request.location;
    if (request.setting !== undefined) updates.setting = request.setting;
    if (request.time !== undefined) updates.time = request.time;
    if (request.title !== undefined) updates.title = request.title;
    if (request.description !== undefined) updates.description = request.description;
    if (request.shootingStatus !== undefined) updates.shootingStatus = request.shootingStatus;
    if (request.estimatedDuration !== undefined) updates.estimatedDuration = request.estimatedDuration;
    if (request.actualDuration !== undefined) updates.actualDuration = request.actualDuration;
    if (request.shootDate !== undefined) updates.shootDate = request.shootDate;
    if (request.notes !== undefined) updates.notes = request.notes;
    if (request.tags !== undefined) updates.tags = request.tags;

    return sceneStore.update(sceneId, updates);
  }

  /**
   * 删除场景
   */
  async deleteScene(sceneId: string): Promise<boolean> {
    const scene = await sceneStore.findById(sceneId);
    if (!scene) return false;

    const result = await sceneStore.delete(sceneId);
    
    if (result) {
      // 重新编号剩余场景
      const remainingScenes = await sceneStore.findByScreenplayId(scene.screenplayId);
      const sceneIds = remainingScenes.map(s => s.id);
      await sceneStore.reorderScenes(scene.screenplayId, sceneIds);
    }

    return result;
  }

  /**
   * 获取场景卡片列表（用于场景管理界面）
   */
  async getSceneCards(
    screenplayId: string,
    filter?: SceneFilter,
    sort?: SceneSortOptions
  ): Promise<SceneCard[]> {
    let scenes = await sceneStore.findByScreenplayId(screenplayId);

    // 应用筛选
    if (filter) {
      scenes = this.applyFilter(scenes, filter);
    }

    // 应用排序
    if (sort) {
      scenes = this.applySort(scenes, sort);
    }

    // 转换为场景卡片
    return scenes.map(scene => this.toSceneCard(scene));
  }

  /**
   * 应用筛选条件
   */
  private applyFilter(scenes: Scene[], filter: SceneFilter): Scene[] {
    return scenes.filter(scene => {
      // 拍摄状态筛选
      if (filter.shootingStatus?.length && 
          !filter.shootingStatus.includes(scene.shootingStatus)) {
        return false;
      }

      // 场景位置筛选
      if (filter.locations?.length && 
          !filter.locations.includes(scene.location)) {
        return false;
      }

      // 时间筛选
      if (filter.times?.length && 
          !filter.times.includes(scene.time)) {
        return false;
      }

      // 角色筛选
      if (filter.characters?.length) {
        const sceneCharacters = this.extractCharactersFromScene(scene);
        const hasCharacter = filter.characters.some(char => 
          sceneCharacters.includes(char)
        );
        if (!hasCharacter) return false;
      }

      // 标签筛选
      if (filter.tags?.length) {
        const hasTag = filter.tags.some(tag => 
          scene.tags.includes(tag)
        );
        if (!hasTag) return false;
      }

      // 日期范围筛选
      if (filter.dateRange && scene.shootDate) {
        if (
          scene.shootDate < filter.dateRange.start ||
          scene.shootDate > filter.dateRange.end
        ) {
          return false;
        }
      }

      // 搜索查询
      if (filter.searchQuery) {
        const query = filter.searchQuery.toLowerCase();
        const searchableText = [
          scene.title,
          scene.setting,
          scene.description,
          ...scene.tags,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!searchableText.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }

  /**
   * 应用排序
   */
  private applySort(scenes: Scene[], sort: SceneSortOptions): Scene[] {
    const sorted = [...scenes];
    
    sorted.sort((a, b) => {
      let comparison = 0;

      switch (sort.field) {
        case 'sceneNumber':
          comparison = a.sceneNumber - b.sceneNumber;
          break;
        case 'shootDate':
          comparison = (a.shootDate?.getTime() || 0) - (b.shootDate?.getTime() || 0);
          break;
        case 'estimatedDuration':
          comparison = (a.estimatedDuration || 0) - (b.estimatedDuration || 0);
          break;
        case 'updatedAt':
          comparison = a.updatedAt.getTime() - b.updatedAt.getTime();
          break;
      }

      return sort.order === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }

  /**
   * 转换为场景卡片
   */
  private toSceneCard(scene: Scene): SceneCard {
    const characters = this.extractCharactersFromScene(scene);
    const dialogueCount = scene.elements.filter(
      e => e.type === ElementType.DIALOGUE
    ).length;

    return {
      id: scene.id,
      sceneNumber: scene.sceneNumber,
      title: scene.title || `${scene.location} ${scene.setting}`,
      setting: scene.setting,
      time: scene.time,
      location: scene.location,
      shootingStatus: scene.shootingStatus,
      elementCount: scene.elements.length,
      dialogueCount,
      estimatedDuration: scene.estimatedDuration || 0,
      characters,
      tags: scene.tags,
      shootDate: scene.shootDate,
    };
  }

  /**
   * 从场景中提取角色列表
   */
  private extractCharactersFromScene(scene: Scene): string[] {
    const characters = new Set<string>();
    
    for (const element of scene.elements) {
      if (element.type === ElementType.CHARACTER) {
        // 移除括号说明
        const characterName = element.content.replace(/\s*\([^)]+\)/, '').trim();
        characters.add(characterName);
      }
    }

    return Array.from(characters);
  }

  /**
   * 获取场景统计信息
   */
  async getSceneStatistics(screenplayId: string): Promise<SceneStatistics> {
    const scenes = await sceneStore.findByScreenplayId(screenplayId);

    const statusCounts: Record<ShootingStatus, number> = {
      [ShootingStatus.NOT_STARTED]: 0,
      [ShootingStatus.IN_PROGRESS]: 0,
      [ShootingStatus.COMPLETED]: 0,
      [ShootingStatus.CUT]: 0,
      [ShootingStatus.RESHOOT]: 0,
    };

    const locationCounts: Record<SceneLocation, number> = {
      [SceneLocation.INT]: 0,
      [SceneLocation.EXT]: 0,
      [SceneLocation.INT_EXT]: 0,
      [SceneLocation.EXT_INT]: 0,
    };

    const timeCounts: Record<SceneTime, number> = {
      [SceneTime.DAY]: 0,
      [SceneTime.NIGHT]: 0,
      [SceneTime.DAWN]: 0,
      [SceneTime.DUSK]: 0,
      [SceneTime.LATER]: 0,
      [SceneTime.CONTINUOUS]: 0,
      [SceneTime.MOMENTS_LATER]: 0,
      [SceneTime.THE_NEXT_DAY]: 0,
    };

    let totalDuration = 0;

    for (const scene of scenes) {
      statusCounts[scene.shootingStatus]++;
      locationCounts[scene.location]++;
      timeCounts[scene.time]++;
      totalDuration += scene.estimatedDuration || 0;
    }

    return {
      totalScenes: scenes.length,
      totalDuration,
      averageDuration: scenes.length > 0 ? totalDuration / scenes.length : 0,
      statusCounts,
      locationCounts,
      timeCounts,
    };
  }

  /**
   * 重新排序场景
   */
  async reorderScenes(
    screenplayId: string,
    sceneIds: string[]
  ): Promise<void> {
    await sceneStore.reorderScenes(screenplayId, sceneIds);
  }

  /**
   * 批量更新场景拍摄状态
   */
  async batchUpdateStatus(
    sceneIds: string[],
    status: ShootingStatus
  ): Promise<void> {
    for (const sceneId of sceneIds) {
      await sceneStore.update(sceneId, { shootingStatus: status });
    }
  }

  /**
   * 批量添加标签
   */
  async batchAddTags(
    sceneIds: string[],
    tags: string[]
  ): Promise<void> {
    for (const sceneId of sceneIds) {
      const scene = await sceneStore.findById(sceneId);
      if (scene) {
        const newTags = [...new Set([...scene.tags, ...tags])];
        await sceneStore.update(sceneId, { tags: newTags });
      }
    }
  }

  /**
   * 批量移除标签
   */
  async batchRemoveTags(
    sceneIds: string[],
    tags: string[]
  ): Promise<void> {
    for (const sceneId of sceneIds) {
      const scene = await sceneStore.findById(sceneId);
      if (scene) {
        const newTags = scene.tags.filter(tag => !tags.includes(tag));
        await sceneStore.update(sceneId, { tags: newTags });
      }
    }
  }

  /**
   * 添加场景元素
   */
  async addElement(
    sceneId: string,
    element: Omit<ScreenplayElement, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ScreenplayElement | null> {
    const scene = await sceneStore.findById(sceneId);
    if (!scene) return null;

    const now = new Date();
    const newElement: ScreenplayElement = {
      ...element,
      id: this.generateId(),
      sceneId,
      createdAt: now,
      updatedAt: now,
    };

    scene.elements.push(newElement);
    scene.elements.sort((a, b) => a.position - b.position);
    
    await sceneStore.update(sceneId, { elements: scene.elements });
    
    return newElement;
  }

  /**
   * 更新场景元素
   */
  async updateElement(
    sceneId: string,
    elementId: string,
    updates: Partial<Omit<ScreenplayElement, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<ScreenplayElement | null> {
    const scene = await sceneStore.findById(sceneId);
    if (!scene) return null;

    const elementIndex = scene.elements.findIndex(e => e.id === elementId);
    if (elementIndex === -1) return null;

    const now = new Date();
    scene.elements[elementIndex] = {
      ...scene.elements[elementIndex],
      ...updates,
      updatedAt: now,
    };

    await sceneStore.update(sceneId, { elements: scene.elements });
    
    return scene.elements[elementIndex];
  }

  /**
   * 删除场景元素
   */
  async deleteElement(
    sceneId: string,
    elementId: string
  ): Promise<boolean> {
    const scene = await sceneStore.findById(sceneId);
    if (!scene) return false;

    const initialLength = scene.elements.length;
    scene.elements = scene.elements.filter(e => e.id !== elementId);

    if (scene.elements.length === initialLength) return false;

    await sceneStore.update(sceneId, { elements: scene.elements });
    return true;
  }

  /**
   * 重新排序场景元素
   */
  async reorderElements(
    sceneId: string,
    elementIds: string[]
  ): Promise<void> {
    const scene = await sceneStore.findById(sceneId);
    if (!scene) return;

    // 创建ID到元素的映射
    const elementMap = new Map(scene.elements.map(e => [e.id, e]));
    
    // 按新顺序重建元素数组
    const reorderedElements = elementIds
      .map(id => elementMap.get(id))
      .filter((e): e is ScreenplayElement => e !== undefined);

    // 更新位置
    reorderedElements.forEach((element, index) => {
      element.position = index;
    });

    await sceneStore.update(sceneId, { elements: reorderedElements });
  }

  /**
   * 获取所有标签
   */
  async getAllTags(screenplayId: string): Promise<string[]> {
    const scenes = await sceneStore.findByScreenplayId(screenplayId);
    const allTags = new Set<string>();
    
    for (const scene of scenes) {
      scene.tags.forEach(tag => allTags.add(tag));
    }

    return Array.from(allTags).sort();
  }

  /**
   * 获取所有拍摄地点
   */
  async getAllSettings(screenplayId: string): Promise<string[]> {
    const scenes = await sceneStore.findByScreenplayId(screenplayId);
    const settings = new Set(scenes.map(s => s.setting));
    return Array.from(settings).sort();
  }

  /**
   * 搜索场景
   */
  async searchScenes(
    screenplayId: string,
    query: string
  ): Promise<SceneCard[]> {
    const filter: SceneFilter = { searchQuery: query };
    return this.getSceneCards(screenplayId, filter);
  }

  /**
   * 复制场景
   */
  async duplicateScene(
    sceneId: string,
    targetScreenplayId?: string
  ): Promise<Scene | null> {
    const scene = await sceneStore.findById(sceneId);
    if (!scene) return null;

    const now = new Date();
    const screenplayId = targetScreenplayId || scene.screenplayId;
    
    // 获取目标剧本的场景数量
    const existingScenes = await sceneStore.findByScreenplayId(screenplayId);
    
    const duplicatedScene: Scene = {
      ...scene,
      id: this.generateId(),
      screenplayId,
      sceneNumber: existingScenes.length + 1,
      title: scene.title ? `${scene.title} (副本)` : undefined,
      shootingStatus: ShootingStatus.NOT_STARTED,
      shootDate: undefined,
      actualDuration: undefined,
      elements: scene.elements.map(e => ({
        ...e,
        id: this.generateId(),
        sceneId: '', // 将在创建后更新
        createdAt: now,
        updatedAt: now,
      })),
      createdAt: now,
      updatedAt: now,
    };

    // 更新元素的场景ID
    duplicatedScene.elements.forEach(e => {
      e.sceneId = duplicatedScene.id;
    });

    return sceneStore.create(duplicatedScene);
  }

  /**
   * 合并场景
   */
  async mergeScenes(
    sourceSceneId: string,
    targetSceneId: string
  ): Promise<Scene | null> {
    const sourceScene = await sceneStore.findById(sourceSceneId);
    const targetScene = await sceneStore.findById(targetSceneId);

    if (!sourceScene || !targetScene) return null;
    if (sourceScene.screenplayId !== targetScene.screenplayId) {
      throw new Error('Cannot merge scenes from different screenplays');
    }

    // 合并元素
    const mergedElements = [
      ...targetScene.elements,
      ...sourceScene.elements.map(e => ({
        ...e,
        id: this.generateId(),
        sceneId: targetSceneId,
        position: targetScene.elements.length + e.position,
      })),
    ];

    // 更新目标场景
    const updates: Partial<Scene> = {
      elements: mergedElements,
      estimatedDuration: (targetScene.estimatedDuration || 0) + 
                        (sourceScene.estimatedDuration || 0),
      tags: [...new Set([...targetScene.tags, ...sourceScene.tags])],
      updatedAt: new Date(),
    };

    await sceneStore.update(targetSceneId, updates);

    // 删除源场景
    await this.deleteScene(sourceSceneId);

    return sceneStore.findById(targetSceneId);
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return `scene_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// 导出单例
export const sceneService = new SceneService();
