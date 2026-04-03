/**
 * 生成 URL 友好的 slug
 */
export function slugify(text: string): string {
  return text
    .toString()
    .normalize('NFD') // 将 Unicode 字符分解为组合字符序列
    .replace(/[\u0300-\u036f]/g, '') // 移除重音符号
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // 移除非单词字符
    .replace(/[\s_-]+/g, '-') // 将空格和下划线替换为连字符
    .replace(/^-+|-+$/g, ''); // 移除开头和结尾的连字符
}

/**
 * 生成随机 slug
 */
export function generateRandomSlug(length = 8): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
