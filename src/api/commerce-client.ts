import { request } from '@/utils/request'
import { parseApiResponse } from '@/utils/api-response'

/**
 * 校验通用响应对象
 */
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * GET 接口按调用方协议校验 data
 */
export async function getData<T>(
  path: string,
  validate: (value: unknown) => value is T,
): Promise<T> {
  const result = await request.get<unknown>(path)
  return parseApiResponse(result.data, validate, result.status).data
}

/**
 * 写接口复用统一 CSRF、业务异常及响应校验
 */
export async function postData<T>(
  path: string,
  input: unknown,
  validate: (value: unknown) => value is T,
): Promise<T> {
  const result = await request.post<unknown>(path, input)
  return parseApiResponse(result.data, validate, result.status).data
}

export function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9]\d{0,18}$/.test(value)
}

export function isEmpty(value: unknown): value is null {
  return value === null
}
