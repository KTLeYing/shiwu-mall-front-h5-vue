import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { AxiosError } from 'axios'
import { request, session } from '@/utils/request'
import { useAuthStore } from '@/stores/auth'

beforeEach(() => {
  setActivePinia(createPinia())
  session.clearCsrf()
})

describe('会员身份状态', () => {
  it('切换账号成功但后续恢复失败时不能保留原账号身份', async () => {
    let loginSucceeded = false
    request.defaults.adapter = async (config) => {
      if (config.url === '/auth/login') {
        loginSucceeded = true
        return {
          data: { code: 0, message: '成功', data: null, requestId: 'switch-test' },
          status: 200,
          statusText: '',
          headers: {},
          config,
        }
      }
      if (config.url === '/auth/csrf' && loginSucceeded) {
        throw new AxiosError('network', 'ERR_NETWORK', config)
      }
      return {
        data: {
          code: 0,
          message: '成功',
          data:
            config.url === '/auth/csrf'
              ? { token: 'csrf', headerName: 'X-CSRF-TOKEN' }
              : {
                  id: 'old-member',
                  username: 'member_old',
                  nickname: '原账号',
                  memberNo: 'SW0123456789ABCDEF',
                  avatarUrl: '',
                  profileVersion: 0,
                },
          requestId: 'switch-test',
        },
        status: 200,
        statusText: '',
        headers: {},
        config,
      }
    }
    const auth = useAuthStore()
    await auth.restore()
    expect(auth.user?.id).toBe('old-member')
    await expect(
      auth.login({ username: 'member_new', password: 'PasswordNew123' }),
    ).rejects.toThrow()
    expect(auth.user).toBeNull()
  })

  it('并发恢复身份只请求一次当前用户', async () => {
    const urls: string[] = []
    request.defaults.adapter = async (config) => {
      urls.push(config.url ?? '')
      return {
        data: {
          code: 0,
          message: '成功',
          data:
            config.url === '/auth/csrf'
              ? { token: 'csrf', headerName: 'X-CSRF-TOKEN' }
              : {
                  id: '9007199254740993',
                  username: 'member_demo',
                  nickname: '会员',
                  memberNo: 'SW0123456789ABCDEF',
                  avatarUrl: '',
                  profileVersion: 0,
                },
          requestId: 'member-test',
        },
        status: 200,
        statusText: '',
        headers: {},
        config,
      }
    }
    const auth = useAuthStore()
    await Promise.all([auth.restore(), auth.restore()])
    expect(urls).toEqual(['/auth/csrf', '/auth/me'])
    expect(auth.user?.id).toBe('9007199254740993')
    expect(auth.ready).toBe(true)
  })

  it('退出发生网络错误时保留身份并提示失败', async () => {
    request.defaults.adapter = async (config) => {
      return {
        data: {
          code: 0,
          message: '成功',
          data:
            config.url === '/auth/csrf'
              ? { token: 'csrf', headerName: 'X-CSRF-TOKEN' }
              : {
                  id: '1',
                  username: 'member_demo',
                  nickname: '会员',
                  memberNo: 'SW0123456789ABCDEF',
                  avatarUrl: '',
                  profileVersion: 0,
                },
          requestId: 'member-test',
        },
        status: 200,
        statusText: '',
        headers: {},
        config,
      }
    }
    const auth = useAuthStore()
    await auth.restore()
    request.defaults.adapter = async (config) => {
      if (config.url === '/auth/csrf') {
        return {
          data: {
            code: 0,
            message: '成功',
            data: { token: 'csrf', headerName: 'X-CSRF-TOKEN' },
            requestId: 'member-test',
          },
          status: 200,
          statusText: '',
          headers: {},
          config,
        }
      }
      throw new AxiosError('network', 'ERR_NETWORK', config)
    }
    await expect(auth.logout()).rejects.toThrow()
    expect(auth.user?.id).toBe('1')
  })
})
