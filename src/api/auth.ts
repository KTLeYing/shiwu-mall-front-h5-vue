import { request } from '@/utils/request'
import { parseApiResponse } from '@/utils/api-response'

/**
 * 定义当前会员资料
 */
export interface Member {
  id: string
  username: string
  nickname: string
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
function isMember(value: unknown): value is Member {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'username' in value &&
    typeof value.username === 'string' &&
    'nickname' in value &&
    typeof value.nickname === 'string'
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
export async function registerMember(input: LoginInput & { nickname: string }) {
  await request.post('/auth/register', {
    ...input,
    username: input.username.trim().toLowerCase(),
    nickname: input.nickname.trim(),
  })
}

/**
 * 注销当前 H5 会话
 */
export async function logoutMember() {
  await request.post('/auth/logout')
}
