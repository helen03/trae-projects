import { Request, Response } from 'express';
import { sessionService } from '../services';
import { sendSuccess, DeviceUtils } from '../utils';

/**
 * 会话控制器
 */
export class SessionController {
  /**
   * 获取当前会话信息
   */
  async getCurrentSession(req: Request, res: Response): Promise<void> {
    const { sessionId } = req.context!;

    const session = await sessionService.getSession(sessionId);

    sendSuccess(res, { session });
  }

  /**
   * 获取用户的所有会话
   */
  async getUserSessions(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;

    const sessions = await sessionService.getUserSessions(userId);

    sendSuccess(res, { sessions });
  }

  /**
   * 获取活跃会话
   */
  async getActiveSessions(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;

    const sessions = await sessionService.getActiveSessions(userId);

    sendSuccess(res, { sessions });
  }

  /**
   * 结束指定会话
   */
  async endSession(req: Request, res: Response): Promise<void> {
    const { userId } = req.context!;
    const { sessionId } = req.params;

    // 验证会话是否属于当前用户
    const session = await sessionService.getSession(sessionId);
    if (!session || session.userId !== userId) {
      throw new Error('会话不存在');
    }

    await sessionService.endSession(sessionId, 'USER_TERMINATED');

    sendSuccess(res, { message: '会话已结束' });
  }

  /**
   * 结束所有其他会话
   */
  async endOtherSessions(req: Request, res: Response): Promise<void> {
    const { userId, sessionId } = req.context!;

    await sessionService.endOtherSessions(userId, sessionId);

    sendSuccess(res, { message: '其他会话已结束' });
  }
}

export const sessionController = new SessionController();
export default sessionController;
