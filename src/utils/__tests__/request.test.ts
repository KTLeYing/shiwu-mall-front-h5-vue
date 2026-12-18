import { afterEach, describe, expect, it } from 'vitest'
import { AxiosError, type AxiosAdapter } from 'axios'
import { getHello } from '@/api/hello'
import { getRequestErrorMessage, request } from '@/utils/request'

const originalAdapter = request.defaults.adapter
const success = {
  code: 0,
  message: '成功',
  data: { message: '你好，拾物商城后端！' },
  requestId: 'test-request-123',
}

function respond(data: unknown, status = 200) {
  const adapter: AxiosAdapter = async (config) => {
    const response = { data, status, statusText: '', headers: {}, config }
    if (status >= 400) {
      throw new AxiosError('HTTP error', 'ERR_BAD_RESPONSE', config, null, response)
    }
    return response
  }
  request.defaults.adapter = adapter
}

afterEach(() => {
  request.defaults.adapter = originalAdapter
})

describe('统一接口协议', () => {
  it('HTTP 错误即使误带成功响应，也不会显示成功提示', async () => {
    respond(success, 500)
    try {
      await getHello()
      expect.fail('请求应失败')
    } catch (error) {
      expect(getRequestErrorMessage(error)).toContain('服务暂不可用')
    }
  })
  it('返回包含业务数据和请求编号的成功响应', async () => {
    respond(success)
    await expect(getHello()).resolves.toEqual(success)
  })

  it('保留模块错误码、HTTP 状态和请求编号', async () => {
    respond(
      {
        code: 20001,
        message: '状态不允许此操作',
        data: null,
        requestId: 'error-123',
      },
      409,
    )
    await expect(getHello()).rejects.toMatchObject({
      name: 'ApiError',
      code: 20001,
      message: '状态不允许此操作',
      status: 409,
      requestId: 'error-123',
    })
  })

  it('校验错误提示保留字段说明并隐藏请求编号', async () => {
    respond(
      {
        code: 10000,
        message: '请求参数校验失败',
        requestId: 'validation-123',
        data: { errors: [{ field: 'name', message: '名称不能为空' }] },
      },
      400,
    )
    try {
      await getHello()
      expect.fail('请求应失败')
    } catch (error) {
      expect(getRequestErrorMessage(error)).toContain('名称不能为空')
      expect(getRequestErrorMessage(error)).not.toContain('validation-123')
      expect(getRequestErrorMessage(error)).not.toContain('请求编号')
      expect(error).toMatchObject({ requestId: 'validation-123' })
    }
  })

  it('HTTP 200 中的失败业务码也不会被当作成功', async () => {
    respond({
      code: 20000,
      message: '测试资源不存在',
      data: null,
      requestId: 'error-200',
    })
    await expect(getHello()).rejects.toMatchObject({ code: 20000 })
  })

  it('服务端异常保留 -1 错误码', async () => {
    respond(
      { code: -1, message: '系统异常，请稍后重试', data: null, requestId: 'server-error' },
      500,
    )
    await expect(getHello()).rejects.toMatchObject({ code: -1, status: 500 })
  })

  it.each(['0', 0.5, 2_147_483_648])('拒绝非 int 类型错误码：%s', async (code) => {
    respond({ ...success, code })
    await expect(getHello()).rejects.toThrow(/响应格式/)
  })

  it('拒绝错误的成功数据结构', async () => {
    respond({ ...success, data: { message: 123 } })
    await expect(getHello()).rejects.toThrow(/响应数据格式/)
  })

  it('拒绝 HTML 登录页或代理错误页', async () => {
    respond('<html>login</html>')
    await expect(getHello()).rejects.toThrow(/响应格式/)
  })

  it('代理返回非标准错误时仍提供 HTTP 错误提示', async () => {
    respond('Bad Gateway', 502)
    try {
      await getHello()
      expect.fail('请求应失败')
    } catch (error) {
      expect(getRequestErrorMessage(error)).toContain('服务暂不可用')
    }
  })

  it('保留网络异常和超时提示', () => {
    expect(getRequestErrorMessage(new AxiosError('network', 'ERR_NETWORK'))).toContain(
      '网络连接失败',
    )
    expect(getRequestErrorMessage(new AxiosError('timeout', 'ECONNABORTED'))).toContain('请求超时')
  })
})
