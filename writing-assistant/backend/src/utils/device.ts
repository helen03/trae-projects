import { DeviceInfo } from '../types';

/**
 * 设备信息解析工具
 */
export class DeviceUtils {
  /**
   * 解析用户代理字符串
   * @param userAgent 用户代理字符串
   * @returns 设备信息
   */
  static parseUserAgent(userAgent: string): DeviceInfo {
    const info: DeviceInfo = {
      deviceType: 'UNKNOWN',
      deviceName: undefined,
      deviceModel: undefined,
      os: undefined,
      osVersion: undefined,
      browser: undefined,
      browserVersion: undefined,
    };

    if (!userAgent) {
      return info;
    }

    const ua = userAgent.toLowerCase();

    // 解析操作系统
    if (ua.includes('windows')) {
      info.os = 'Windows';
      const match = ua.match(/windows nt ([\d.]+)/);
      info.osVersion = match ? match[1] : undefined;
      info.deviceType = 'DESKTOP_WINDOWS';
    } else if (ua.includes('macintosh') || ua.includes('mac os')) {
      info.os = 'macOS';
      const match = ua.match(/mac os x ([\d_]+)/);
      info.osVersion = match ? match[1].replace(/_/g, '.') : undefined;
      info.deviceType = 'DESKTOP_MAC';
    } else if (ua.includes('linux')) {
      info.os = 'Linux';
      info.deviceType = 'DESKTOP_LINUX';
      if (ua.includes('android')) {
        info.os = 'Android';
        const match = ua.match(/android ([\d.]+)/);
        info.osVersion = match ? match[1] : undefined;
        info.deviceType = 'MOBILE_ANDROID';
      }
    } else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) {
      info.os = 'iOS';
      const match = ua.match(/os ([\d_]+)/);
      info.osVersion = match ? match[1].replace(/_/g, '.') : undefined;
      if (ua.includes('ipad')) {
        info.deviceType = 'TABLET';
        info.deviceName = 'iPad';
      } else {
        info.deviceType = 'MOBILE_IOS';
        info.deviceName = 'iPhone';
      }
    }

    // 解析浏览器
    if (ua.includes('chrome') && !ua.includes('edg') && !ua.includes('opr')) {
      info.browser = 'Chrome';
      const match = ua.match(/chrome\/([\d.]+)/);
      info.browserVersion = match ? match[1] : undefined;
    } else if (ua.includes('safari') && !ua.includes('chrome')) {
      info.browser = 'Safari';
      const match = ua.match(/version\/([\d.]+)/);
      info.browserVersion = match ? match[1] : undefined;
    } else if (ua.includes('firefox')) {
      info.browser = 'Firefox';
      const match = ua.match(/firefox\/([\d.]+)/);
      info.browserVersion = match ? match[1] : undefined;
    } else if (ua.includes('edg')) {
      info.browser = 'Edge';
      const match = ua.match(/edg\/([\d.]+)/);
      info.browserVersion = match ? match[1] : undefined;
    } else if (ua.includes('opr') || ua.includes('opera')) {
      info.browser = 'Opera';
      const match = ua.match(/(?:opr|opera)\/([\d.]+)/);
      info.browserVersion = match ? match[1] : undefined;
    }

    // 检测设备型号（移动端）
    if (info.deviceType === 'MOBILE_ANDROID') {
      const match = ua.match(/;\s*([^;)]+)\s*build\/android/i);
      if (match) {
        info.deviceModel = match[1].trim();
      }
    }

    return info;
  }

  /**
   * 生成设备名称
   * @param info 设备信息
   * @returns 设备名称
   */
  static generateDeviceName(info: DeviceInfo): string {
    const parts: string[] = [];

    if (info.deviceName) {
      parts.push(info.deviceName);
    } else if (info.os) {
      parts.push(info.os);
    }

    if (info.browser) {
      parts.push(info.browser);
    }

    if (parts.length === 0) {
      return '未知设备';
    }

    return parts.join(' - ');
  }

  /**
   * 检测是否为移动设备
   * @param userAgent 用户代理字符串
   * @returns 是否为移动设备
   */
  static isMobile(userAgent: string): boolean {
    if (!userAgent) return false;
    const mobilePattern = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    return mobilePattern.test(userAgent.toLowerCase());
  }

  /**
   * 检测是否为桌面设备
   * @param userAgent 用户代理字符串
   * @returns 是否为桌面设备
   */
  static isDesktop(userAgent: string): boolean {
    return !this.isMobile(userAgent);
  }

  /**
   * 获取设备类型标签
   * @param deviceType 设备类型
   * @returns 中文标签
   */
  static getDeviceTypeLabel(deviceType: string): string {
    const labels: Record<string, string> = {
      'WEB': '网页端',
      'MOBILE_IOS': 'iOS设备',
      'MOBILE_ANDROID': 'Android设备',
      'DESKTOP_MAC': 'Mac电脑',
      'DESKTOP_WINDOWS': 'Windows电脑',
      'DESKTOP_LINUX': 'Linux电脑',
      'TABLET': '平板设备',
      'UNKNOWN': '未知设备',
    };
    return labels[deviceType] || '未知设备';
  }
}

export default DeviceUtils;
