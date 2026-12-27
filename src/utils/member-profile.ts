export const MAX_AVATAR_BYTES = 2 * 1024 * 1024

/**
 * 上传前给出大小与格式提示，真实内容仍由服务端校验
 */
export function avatarFileError(file: Pick<File, 'size' | 'type'>): string {
  if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
    return '请选择不超过2MB的头像图片'
  }
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    return '头像仅支持JPG或PNG图片'
  }
  return ''
}
