import { request } from '@/utils/request'

export interface HelloResponse {
  message: string
}

// TODO: The backend should expose GET /api/v1/store/hello and return { message: string }.
export async function getHello(): Promise<HelloResponse> {
  const { data } = await request.get<unknown>('/v1/store/hello')

  // TypeScript types cannot validate a real HTTP response at runtime.
  if (
    typeof data !== 'object' ||
    data === null ||
    !('message' in data) ||
    typeof data.message !== 'string' ||
    !data.message.trim()
  ) {
    throw new Error('接口响应格式不符合约定：应返回包含非空 message 字段的 JSON 对象。')
  }

  return { message: data.message }
}
