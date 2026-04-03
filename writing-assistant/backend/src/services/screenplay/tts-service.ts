/**
 * TTS朗读服务
 * Text-to-Speech Service
 * 
 * 提供对白朗读功能，支持多种TTS引擎
 * 包括Web Speech API、Azure、Google等
 */

import {
  TTSOptions,
  TTSResult,
  TTSServiceConfig,
  VoiceSettings,
} from './types';

export class TTSService {
  private config: TTSServiceConfig;

  constructor(config: TTSServiceConfig = { provider: 'webSpeech' }) {
    this.config = config;
  }

  /**
   * 配置TTS服务
   */
  configure(config: TTSServiceConfig): void {
    this.config = config;
  }

  /**
   * 朗读文本
   */
  async speak(text: string, options?: TTSOptions): Promise<TTSResult> {
    const mergedOptions = { ...this.config.defaultOptions, ...options };

    switch (this.config.provider) {
      case 'webSpeech':
        return this.speakWithWebSpeech(text, mergedOptions);
      case 'azure':
        return this.speakWithAzure(text, mergedOptions);
      case 'google':
        return this.speakWithGoogle(text, mergedOptions);
      case 'elevenlabs':
        return this.speakWithElevenLabs(text, mergedOptions);
      default:
        return { error: 'Unsupported TTS provider' };
    }
  }

  /**
   * 批量朗读多个对白
   */
  async speakMultiple(
    items: Array<{ text: string; options?: TTSOptions }>
  ): Promise<TTSResult[]> {
    const results: TTSResult[] = [];

    for (const item of items) {
      try {
        const result = await this.speak(item.text, item.options);
        results.push(result);
      } catch (error) {
        results.push({
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }

  /**
   * 使用Web Speech API朗读
   * 注意：这是客户端API，在服务端需要特殊处理
   */
  private async speakWithWebSpeech(
    text: string,
    options: TTSOptions
  ): Promise<TTSResult> {
    // 在服务端，Web Speech API不可用
    // 返回配置信息供前端使用
    return {
      audioUrl: undefined,
      duration: this.estimateDuration(text, options.rate),
      error: undefined,
    };
  }

  /**
   * 使用Azure TTS
   */
  private async speakWithAzure(
    text: string,
    options: TTSOptions
  ): Promise<TTSResult> {
    if (!this.config.apiKey || !this.config.region) {
      return { error: 'Azure TTS requires apiKey and region' };
    }

    try {
      const ssml = this.generateSSML(text, options);
      
      const response = await fetch(
        `https://${this.config.region}.tts.speech.microsoft.com/cognitiveservices/v1`,
        {
          method: 'POST',
          headers: {
            'Ocp-Apim-Subscription-Key': this.config.apiKey,
            'Content-Type': 'application/ssml+xml',
            'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
            'User-Agent': 'ScreenplayTTS',
          },
          body: ssml,
        }
      );

      if (!response.ok) {
        throw new Error(`Azure TTS error: ${response.statusText}`);
      }

      const audioBuffer = await response.arrayBuffer();
      const audioUrl = this.bufferToDataUrl(audioBuffer, 'audio/mp3');

      return {
        audioUrl,
        duration: this.estimateDuration(text, options.rate),
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Azure TTS failed',
      };
    }
  }

  /**
   * 使用Google Cloud TTS
   */
  private async speakWithGoogle(
    text: string,
    options: TTSOptions
  ): Promise<TTSResult> {
    if (!this.config.apiKey) {
      return { error: 'Google TTS requires apiKey' };
    }

    try {
      const response = await fetch(
        `https://texttospeech.googleapis.com/v1/text:synthesize?key=${this.config.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            input: { text },
            voice: {
              languageCode: options.lang || 'zh-CN',
              name: options.voice,
            },
            audioConfig: {
              audioEncoding: 'MP3',
              speakingRate: options.rate || 1.0,
              pitch: options.pitch || 0,
              volumeGainDb: options.volume ? Math.log10(options.volume) * 20 : 0,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Google TTS error: ${response.statusText}`);
      }

      const data = await response.json();
      const audioUrl = `data:audio/mp3;base64,${data.audioContent}`;

      return {
        audioUrl,
        duration: this.estimateDuration(text, options.rate),
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Google TTS failed',
      };
    }
  }

  /**
   * 使用ElevenLabs TTS
   */
  private async speakWithElevenLabs(
    text: string,
    options: TTSOptions
  ): Promise<TTSResult> {
    if (!this.config.apiKey) {
      return { error: 'ElevenLabs TTS requires apiKey' };
    }

    const voiceId = options.voice || '21m00Tcm4TlvDq8ikWAM'; // Default voice

    try {
      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
        {
          method: 'POST',
          headers: {
            'Accept': 'audio/mpeg',
            'Content-Type': 'application/json',
            'xi-api-key': this.config.apiKey,
          },
          body: JSON.stringify({
            text,
            model_id: 'eleven_monolingual_v1',
            voice_settings: {
              stability: 0.5,
              similarity_boost: 0.5,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`ElevenLabs TTS error: ${response.statusText}`);
      }

      const audioBuffer = await response.arrayBuffer();
      const audioUrl = this.bufferToDataUrl(audioBuffer, 'audio/mpeg');

      return {
        audioUrl,
        duration: this.estimateDuration(text, options.rate),
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'ElevenLabs TTS failed',
      };
    }
  }

  /**
   * 生成SSML
   */
  private generateSSML(text: string, options: TTSOptions): string {
    const voice = options.voice || 'zh-CN-XiaoxiaoNeural';
    const rate = options.rate || 1.0;
    const pitch = options.pitch || 0;
    const volume = options.volume || 1.0;

    return `
      <speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${options.lang || 'zh-CN'}">
        <voice name="${voice}">
          <prosody rate="${rate}" pitch="${pitch}Hz" volume="${volume * 100}%">
            ${this.escapeXml(text)}
          </prosody>
        </voice>
      </speak>
    `;
  }

  /**
   * 转义XML特殊字符
   */
  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * 将Buffer转换为Data URL
   */
  private bufferToDataUrl(buffer: ArrayBuffer, mimeType: string): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    return `data:${mimeType};base64,${base64}`;
  }

  /**
   * 估算朗读时长
   */
  private estimateDuration(text: string, rate: number = 1.0): number {
    // 中文约150字/分钟，英文约130词/分钟
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;

    const chineseDuration = (chineseChars / 150) * 60;
    const englishDuration = (englishWords / 130) * 60;

    return Math.round((chineseDuration + englishDuration) / rate);
  }

  /**
   * 获取可用的语音列表
   */
  async getVoices(): Promise<Array<{ id: string; name: string; lang: string; gender?: string }>> {
    switch (this.config.provider) {
      case 'webSpeech':
        // 返回常见的Web Speech语音
        return [
          { id: 'zh-CN', name: '中文（中国）', lang: 'zh-CN' },
          { id: 'zh-TW', name: '中文（台湾）', lang: 'zh-TW' },
          { id: 'zh-HK', name: '中文（香港）', lang: 'zh-HK' },
          { id: 'en-US', name: 'English (US)', lang: 'en-US' },
          { id: 'en-GB', name: 'English (UK)', lang: 'en-GB' },
          { id: 'ja-JP', name: '日本語', lang: 'ja-JP' },
          { id: 'ko-KR', name: '한국어', lang: 'ko-KR' },
          { id: 'fr-FR', name: 'Français', lang: 'fr-FR' },
          { id: 'de-DE', name: 'Deutsch', lang: 'de-DE' },
          { id: 'es-ES', name: 'Español', lang: 'es-ES' },
        ];

      case 'azure':
        return this.getAzureVoices();

      case 'google':
        return this.getGoogleVoices();

      case 'elevenlabs':
        return this.getElevenLabsVoices();

      default:
        return [];
    }
  }

  /**
   * 获取Azure语音列表
   */
  private async getAzureVoices(): Promise<Array<{ id: string; name: string; lang: string; gender?: string }>> {
    if (!this.config.apiKey || !this.config.region) {
      return [];
    }

    try {
      const response = await fetch(
        `https://${this.config.region}.tts.speech.microsoft.com/cognitiveservices/voices/list`,
        {
          headers: {
            'Ocp-Apim-Subscription-Key': this.config.apiKey,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch Azure voices');
      }

      const voices = await response.json();
      return voices.map((v: any) => ({
        id: v.ShortName,
        name: v.LocalName || v.DisplayName,
        lang: v.Locale,
        gender: v.Gender,
      }));
    } catch (error) {
      console.error('Failed to get Azure voices:', error);
      return [];
    }
  }

  /**
   * 获取Google语音列表
   */
  private async getGoogleVoices(): Promise<Array<{ id: string; name: string; lang: string; gender?: string }>> {
    if (!this.config.apiKey) {
      return [];
    }

    try {
      const response = await fetch(
        `https://texttospeech.googleapis.com/v1/voices?key=${this.config.apiKey}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch Google voices');
      }

      const data = await response.json();
      return data.voices.map((v: any) => ({
        id: v.name,
        name: v.name,
        lang: v.languageCodes[0],
        gender: v.ssmlGender,
      }));
    } catch (error) {
      console.error('Failed to get Google voices:', error);
      return [];
    }
  }

  /**
   * 获取ElevenLabs语音列表
   */
  private async getElevenLabsVoices(): Promise<Array<{ id: string; name: string; lang: string; gender?: string }>> {
    if (!this.config.apiKey) {
      return [];
    }

    try {
      const response = await fetch(
        'https://api.elevenlabs.io/v1/voices',
        {
          headers: {
            'xi-api-key': this.config.apiKey,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch ElevenLabs voices');
      }

      const data = await response.json();
      return data.voices.map((v: any) => ({
        id: v.voice_id,
        name: v.name,
        lang: 'en', // ElevenLabs主要支持英语
        gender: v.labels?.gender,
      }));
    } catch (error) {
      console.error('Failed to get ElevenLabs voices:', error);
      return [];
    }
  }

  /**
   * 为角色生成默认语音设置
   */
  generateDefaultVoiceSettings(
    characterName: string,
    gender?: string,
    age?: number
  ): VoiceSettings {
    const settings: VoiceSettings = {
      pitch: 0,
      rate: 1.0,
      volume: 1.0,
      lang: 'zh-CN',
    };

    // 根据性别调整音调
    if (gender) {
      const lowerGender = gender.toLowerCase();
      if (lowerGender === 'male' || lowerGender === '男') {
        settings.pitch = -2;
      } else if (lowerGender === 'female' || lowerGender === '女') {
        settings.pitch = 2;
      }
    }

    // 根据年龄调整语速和音调
    if (age) {
      if (age < 18) {
        settings.pitch = (settings.pitch || 0) + 1;
        settings.rate = 1.1;
      } else if (age > 60) {
        settings.pitch = (settings.pitch || 0) - 1;
        settings.rate = 0.9;
      }
    }

    return settings;
  }

  /**
   * 将VoiceSettings转换为TTSOptions
   */
  voiceSettingsToOptions(settings: VoiceSettings): TTSOptions {
    return {
      voice: settings.voiceURI,
      rate: settings.rate,
      pitch: settings.pitch,
      volume: settings.volume,
      lang: settings.lang,
    };
  }

  /**
   * 预览语音效果
   * 返回一个简短的示例文本用于测试
   */
  getPreviewText(lang: string = 'zh-CN'): string {
    const previews: Record<string, string> = {
      'zh-CN': '这是一段测试语音，用于预览语音效果。',
      'zh-TW': '這是一段測試語音，用於預覽語音效果。',
      'en-US': 'This is a test voice for previewing speech effects.',
      'en-GB': 'This is a test voice for previewing speech effects.',
      'ja-JP': 'これは音声効果をプレビューするためのテスト音声です。',
      'ko-KR': '이것은 음성 효과를 미리 보기 위한 테스트 음성입니다.',
      'fr-FR': 'Ceci est une voix de test pour prévisualiser les effets vocaux.',
      'de-DE': 'Dies ist eine Teststimme zur Vorschau von Spracheffekten.',
      'es-ES': 'Esta es una voz de prueba para previsualizar efectos de voz.',
    };

    return previews[lang] || previews['zh-CN'];
  }
}

// 导出单例
export const ttsService = new TTSService();
