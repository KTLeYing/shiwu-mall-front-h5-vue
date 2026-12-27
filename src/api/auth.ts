import { request } from '@/utils/request'
import { parseApiResponse } from '@/utils/api-response'
import type { ContactInput } from './contact'

/**
 * 定义当前会员资料
 */
export interface Member {
  id: string
  username: string
  nickname: string
  memberNo: string
  avatarUrl: string
  profileVersion: number
}

/**
 * 定义会员登录请求
 */
export interface LoginInput {
  username: string
  password: string
}

/**
 * 校验会员响应，账号 ID 始终使用字符串
 */
export function isMember(value: unknown): value is Member {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'username' in value &&
    typeof value.username === 'string' &&
    'nickname' in value &&
    typeof value.nickname === 'string' &&
    'memberNo' in value &&
    typeof value.memberNo === 'string' &&
    /^SW[0-9A-F]{16}$/.test(value.memberNo) &&
    'avatarUrl' in value &&
    typeof value.avatarUrl === 'string' &&
    (value.avatarUrl === '' ||
      /^\/api\/h5\/member\/profile\/avatar\?v=\d+$/.test(value.avatarUrl)) &&
    'profileVersion' in value &&
    Number.isSafeInteger(value.profileVersion) &&
    Number(value.profileVersion) >= 0
  )
}

/**
 * 获取当前端会话中的会员
 */
export async function getMember(): Promise<Member> {
  const response = await request.get<unknown>('/auth/me')
  return parseApiResponse(response.data, isMember, response.status).data
}

/**
 * 登录会员，凭证由浏览器的 HttpOnly Cookie 管理
 */
export async function loginMember(input: LoginInput) {
  await request.post('/auth/login', { ...input, username: input.username.trim().toLowerCase() })
}

/**
 * 注册会员，完成后由用户登录
 */
export async function registerMember(input: LoginInput & { nickname: string } & ContactInput) {
  await request.post('/auth/register', {
    ...input,
    username: input.username.trim().toLowerCase(),
    nickname: input.nickname.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
  })
}

/**
 * 注销当前 H5 会话
 */
export async function logoutMember() {
  await request.post('/auth/logout')
}
