import { beforeEach, afterEach, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { isMember } from '@/api/auth'
import { saveProfile } from '@/api/profile'
import { useAuthStore } from '@/stores/auth'
import { request, session } from '@/utils/request'
import { avatarFileError, MAX_AVATAR_BYTES } from '@/utils/member-profile'
const profile = {
  id: '9007199254740993',
  username: 'member_demo',
  nickname: '日常拾物',
  memberNo: 'SW0123456789ABCDEF',
  avatarUrl: '',
  profileVersion: 0,
}
const originalAdapter = request.defaults.adapter
beforeEach(() => {
  setActivePinia(createPinia())
  session.clearCsrf()
})
afterEach(() => {
  request.defaults.adapter = originalAdapter
})

it('展示编号独立于数据库ID，头像只能指向当前会员的受保护接口', () => {
  expect(isMember(profile)).toBe(true)
  expect(isMember({ ...profile, memberNo: profile.id })).toBe(false)
  expect(isMember({ ...profile, avatarUrl: 'javascript:alert(1)' })).toBe(false)
  expect(
    isMember({ ...profile, avatarUrl: '/api/h5/member/profile/avatar?v=1', profileVersion: 1 }),
  ).toBe(true)
  expect(isMember({ ...profile, profileVersion: 1.5 })).toBe(false)
})
it('头像选择前提示空文件、超限和不支持格式', () => {
  expect(avatarFileError({ size: 123, type: 'image/png' })).toBe('')
  expect(avatarFileError({ size: MAX_AVATAR_BYTES, type: 'image/jpeg' })).toBe('')
  expect(avatarFileError({ size: MAX_AVATAR_BYTES + 1, type: 'image/png' })).toContain('2MB')
  expect(avatarFileError({ size: 0, type: 'image/png' })).toContain('2MB')
  expect(avatarFileError({ size: 123, type: 'image/svg+xml' })).toContain('JPG或PNG')
})
it('迟到的旧资料不能覆盖更新的版本或切换后的账号', () => {
  const auth = useAuthStore()
  auth.user = { ...profile, profileVersion: 3 }
  expect(auth.applyProfile({ ...profile, profileVersion: 2 }, profile.id)).toBe(false)
  expect(auth.user.profileVersion).toBe(3)
  expect(auth.applyProfile({ ...profile, id: 'other', profileVersion: 4 }, profile.id)).toBe(false)
  expect(auth.applyProfile({ ...profile, nickname: '新昵称', profileVersion: 4 }, profile.id)).toBe(
    true,
  )
  auth.user = null
  expect(auth.applyProfile({ ...profile, profileVersion: 5 }, profile.id)).toBe(false)
  expect(auth.user).toBeNull()
})
it('昵称与文件使用同一multipart保存请求，携带版本及CSRF且不指定会员归属', async () => {
  let payload: FormData | undefined
  request.defaults.adapter = async (config) => {
    if (config.url === '/member/profile/save') {
      payload = config.data as FormData
      expect(config.headers.get('X-CSRF-TOKEN')).toBe('profile-csrf')
    }
    return {
      data: {
        code: 0,
        message: '成功',
        requestId: 'profile-test',
        data:
          config.url === '/auth/csrf'
            ? { token: 'profile-csrf', headerName: 'X-CSRF-TOKEN' }
            : { ...profile, nickname: '新昵称', profileVersion: 1 },
      },
      status: 200,
      statusText: '',
      headers: {},
      config,
    }
  }
  await saveProfile({
    nickname: ' 新昵称 ',
    profileVersion: 0,
    file: new File(['image'], 'avatar.png', { type: 'image/png' }),
    removeAvatar: false,
  })
  expect(payload?.get('nickname')).toBe('新昵称')
  expect(payload?.get('profileVersion')).toBe('0')
  expect(payload?.get('removeAvatar')).toBe('false')
  expect(payload?.has('file')).toBe(true)
  expect(payload?.has('memberId')).toBe(false)
  expect(payload?.has('memberNo')).toBe(false)
  expect(payload?.has('contact.email')).toBe(false)
})

it('统一资料通过一次multipart请求携带联系字段及独立版本', async () => {
  let payload: FormData | undefined
  let saveRequests = 0
  request.defaults.adapter = async (config) => {
    if (config.url !== '/auth/csrf') {
      expect(config.url).toBe('/member/profile/save')
      expect(config.headers.get('X-CSRF-TOKEN')).toBe('profile-csrf')
      payload = config.data as FormData
      saveRequests++
    }
    return {
      data: {
        code: 0,
        message: '成功',
        requestId: 'profile-test',
        data:
          config.url === '/auth/csrf'
            ? { token: 'profile-csrf', headerName: 'X-CSRF-TOKEN' }
            : { ...profile, profileVersion: 3 },
      },
      status: 200,
      statusText: '',
      headers: {},
      config,
    }
  }
  await saveProfile({
    nickname: '新昵称',
    profileVersion: 2,
    removeAvatar: true,
    contact: {
      email: ' MEMBER@example.test ',
      phone: ' 13800138000 ',
      gender: 'UNDISCLOSED',
      birthday: '2000-01-02',
      emailNotificationEnabled: false,
      contactVersion: 4,
    },
  })
  expect(saveRequests).toBe(1)
  expect(payload?.get('profileVersion')).toBe('2')
  expect(payload?.get('contact.contactVersion')).toBe('4')
  expect(payload?.get('contact.email')).toBe('member@example.test')
  expect(payload?.get('contact.phone')).toBe('13800138000')
  expect(payload?.get('contact.gender')).toBe('UNDISCLOSED')
  expect(payload?.get('contact.birthday')).toBe('2000-01-02')
  expect(payload?.get('contact.emailNotificationEnabled')).toBe('false')
  expect(payload?.has('memberId')).toBe(false)
})
