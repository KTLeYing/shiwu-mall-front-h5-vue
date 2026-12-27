import { request } from '@/utils/request'
import { parseApiResponse } from '@/utils/api-response'
import { isMember, type Member } from './auth'
import type { MemberContact } from './contact'

/**
 * 读取当前会话会员的最新资料
 */
export async function getProfile(): Promise<Member> {
  const result = await request.get<unknown>('/member/profile')
  return parseApiResponse(result.data, isMember, result.status).data
}

/**
 * 昵称、头像和联系资料一起保存，归属由服务端会话确定
 */
export async function saveProfile(input: {
  nickname: string
  profileVersion: number
  file?: File
  removeAvatar: boolean
  contact?: MemberContact
}): Promise<Member> {
  const form = new FormData()
  form.append('nickname', input.nickname.trim())
  form.append('profileVersion', String(input.profileVersion))
  form.append('removeAvatar', String(input.removeAvatar))
  if (input.file) {
    form.append('file', input.file)
  }
  if (input.contact) {
    form.append('contact.email', input.contact.email.trim().toLowerCase())
    form.append('contact.phone', input.contact.phone.trim())
    form.append('contact.gender', input.contact.gender)
    form.append('contact.birthday', input.contact.birthday)
    form.append('contact.emailNotificationEnabled', String(input.contact.emailNotificationEnabled))
    form.append('contact.contactVersion', String(input.contact.contactVersion))
  }
  const result = await request.post<unknown>('/member/profile/save', form)
  return parseApiResponse(result.data, isMember, result.status).data
}
