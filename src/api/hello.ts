import { request } from '@/utils/request'
import { parseApiResponse } from '@/utils/api-response'
import type { ApiResponse } from '@/types/api'

/**
 * 定义 Hello 接口的业务数据
 */
export interface HelloResponse {
  message: string
}

/**
 * 校验 Hello 业务数据中的问候信息
 */
function isHelloResponse(data: unknown): data is HelloResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    'message' in data &&
    typeof data.message === 'string' &&
    data.message.trim().length > 0
  )
}

/**
 * 请求后端 Hello 接口并解析统一响应
 */
export async function getHello(): Promise<ApiResponse<HelloResponse>> {
  const response = await request.get<unknown>('/v1/store/hello')
  return parseApiResponse(response.data, isHelloResponse, response.status)
}
