import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getMember, loginMember, logoutMember, type LoginInput, type Member } from '@/api/auth'
import { ApiError } from '@/utils/api-response'
import { getRequestErrorMessage, session } from '@/utils/request'

/**
 * 管理当前 H5 的身份恢复、登录和退出
 */
export const useAuthStore = defineStore('member-auth', () => {
  const user = ref<Member | null>(null)
  const ready = ref(false)
  const restoreError = ref('')
  const authenticated = computed(() => user.value !== null)
  let pending: Promise<void> | null = null
  let revision = 0

  /**
   * 清理当前端内存状态并通知受保护页面
   */
  function clear() {
    revision += 1
    user.value = null
    ready.value = true
    restoreError.value = ''
    session.clearSession()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('shiwu:session-expired'))
    }
  }

  session.setUnauthorizedHandler(clear)

  /**
   * 合并刷新页面时的并发身份恢复请求
   */
  function restore(): Promise<void> {
    if (ready.value) {
      return Promise.resolve()
    }
    if (pending) {
      return pending
    }
    const startedRevision = revision
    pending = (async () => {
      try {
        await session.ensureCsrf()
        const member = await getMember()
        if (startedRevision === revision) {
          user.value = member
        }
      } catch (error: unknown) {
        if (!(error instanceof ApiError && error.code === 10002)) {
          restoreError.value = getRequestErrorMessage(error)
        }
      } finally {
        ready.value = true
        pending = null
      }
    })()
    return pending
  }

  /**
   * 登录后更新 CSRF 并以服务端身份初始化状态
   */
  async function login(input: LoginInput) {
    revision += 1
    await loginMember(input)
    user.value = null
    restoreError.value = ''
    await session.refreshCsrf()
    user.value = await getMember()
    ready.value = true
    restoreError.value = ''
  }

  /**
   * 后端确认注销成功后再清理当前端身份
   */
  async function logout() {
    await logoutMember()
    clear()
  }

  /**
   * 只更新当前账号且不回退到较旧的会员资料
   */
  function applyProfile(member: Member, ownerId: string): boolean {
    if (
      !user.value ||
      user.value.id !== ownerId ||
      member.id !== ownerId ||
      member.profileVersion < user.value.profileVersion
    ) {
      return false
    }
    user.value = member
    return true
  }

  /**
   * 刷新最新资料，退出或切换账号后丢弃旧请求结果
   */
  async function refreshProfile() {
    const ownerId = user.value?.id
    const startedRevision = revision
    if (!ownerId) {
      return
    }
    const member = await getMember()
    if (startedRevision === revision) {
      applyProfile(member, ownerId)
    }
  }

  return {
    user,
    ready,
    restoreError,
    authenticated,
    restore,
    login,
    logout,
    applyProfile,
    refreshProfile,
    clearSession: clear,
  }
})
