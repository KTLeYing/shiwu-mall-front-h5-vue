import { afterEach, expect, it } from 'vitest'
import { request, session } from '@/utils/request'
import {
  getSecuritySummary,
  sendPasswordReset,
  resetPassword,
  sendEmailVerification,
  verifyEmail,
  changePassword,
} from '@/api/security'
const originalAdapter = request.defaults.adapter
afterEach(() => {
  request.defaults.adapter = originalAdapter
  session.clearCsrf()
})
it('安全操作沿用CSRF，不向重置接口发送会员ID，规范化账号邮箱但保留密码原值', async () => {
  const calls: { url: string; body: Record<string, unknown> }[] = []
  request.defaults.adapter = async (config) => {
    if (config.url !== '/auth/csrf') {
      expect(config.headers.get('X-CSRF-TOKEN')).toBe('security-test')
      calls.push({ url: config.url!, body: JSON.parse(config.data) })
    }
    return {
      data: {
        code: 0,
        message: '成功',
        requestId: 'security-test',
        data:
          config.url === '/auth/csrf'
            ? { token: 'security-test', headerName: 'X-CSRF-TOKEN' }
            : null,
      },
      status: 200,
      statusText: '',
      headers: {},
      config,
    }
  }
  await sendPasswordReset(' Member_Test ', ' MEMBER@example.test ')
  await resetPassword(' Member_Test ', ' MEMBER@example.test ', ' 01234567 ', ' Password123 ')
  await sendEmailVerification(' current password ', 3)
  await verifyEmail(' 01234567 ', 3)
  await changePassword(' current password ', ' Password123 ')
  expect(calls.map((call) => call.url)).toEqual([
    '/member/security/password/reset/send',
    '/member/security/password/reset',
    '/member/security/email/send',
    '/member/security/email/verify',
    '/member/security/password/change',
  ])
  expect(calls[1]?.body).toEqual({
    username: 'member_test',
    email: 'member@example.test',
    code: '01234567',
    newPassword: ' Password123 ',
  })
  expect(calls[2]?.body).toEqual({ currentPassword: ' current password ', contactVersion: 3 })
  expect(calls[3]?.body).toEqual({ code: '01234567', contactVersion: 3 })
})
it('不接受缺失状态或非法版本的安全资料响应', async () => {
  request.defaults.adapter = async (config) => ({
    data: {
      code: 0,
      message: '成功',
      requestId: 'security-test',
      data: { maskedEmail: 'm***@example.test', emailVerified: true, contactVersion: -1 },
    },
    status: 200,
    statusText: '',
    headers: {},
    config,
  })
  await expect(getSecuritySummary()).rejects.toThrow()
})
