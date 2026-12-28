<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import {
  NavBar as VanNavBar,
  Form as VanForm,
  Field as VanField,
  Button as VanButton,
  Cell as VanCell,
  Loading as VanLoading,
  showNotify,
  showSuccessToast,
} from 'vant'
import {
  getSecuritySummary,
  sendEmailVerification,
  verifyEmail,
  changePassword,
  type SecuritySummary,
} from '@/api/security'
import { useAuthStore } from '@/stores/auth'
import { getRequestErrorMessage } from '@/utils/request'
import { validPassword } from '@/utils/form-validation'
import { useCodeCountdown } from '@/composables/useCodeCountdown'

const router = useRouter(),
  auth = useAuthStore()
const summary = ref<SecuritySummary>(),
  loading = ref(true),
  busy = ref(false)
const verificationPassword = ref(''),
  code = ref(''),
  currentPassword = ref(''),
  newPassword = ref(''),
  confirmation = ref('')
const errorMessage = ref('')
const { seconds, start } = useCodeCountdown()
let alive = true,
  owner = '',
  generation = 0
function failure(error: unknown) {
  if (alive) {
    errorMessage.value = getRequestErrorMessage(error)
    showNotify({ type: 'danger', message: errorMessage.value })
  }
}
async function load() {
  const current = ++generation,
    account = auth.user?.id
  loading.value = true
  summary.value = undefined
  errorMessage.value = ''
  try {
    const result = await getSecuritySummary()
    if (alive && current === generation && account && auth.user?.id === account) {
      owner = account
      summary.value = result
    }
  } catch (error) {
    failure(error)
  } finally {
    if (alive && current === generation) {
      loading.value = false
    }
  }
}
async function perform(action: () => Promise<unknown>) {
  if (busy.value || !summary.value || owner !== auth.user?.id) {
    return
  }
  busy.value = true
  errorMessage.value = ''
  try {
    await action()
  } catch (error) {
    failure(error)
  } finally {
    busy.value = false
  }
}
function send() {
  if (seconds.value || !verificationPassword.value) {
    showNotify({ type: 'danger', message: '请填写当前密码，稍后再试' })
    return
  }
  void perform(async () => {
    await sendEmailVerification(verificationPassword.value, summary.value!.contactVersion)
    if (alive) {
      verificationPassword.value = ''
      code.value = ''
      start()
      showSuccessToast('验证码已发送，请查看邮箱')
    }
  })
}
function verify() {
  void perform(async () => {
    await verifyEmail(code.value, summary.value!.contactVersion)
    if (alive) {
      code.value = ''
      verificationPassword.value = ''
      showSuccessToast('邮箱验证成功')
      await load()
    }
  })
}
function change() {
  void perform(async () => {
    await changePassword(currentPassword.value, newPassword.value)
    currentPassword.value = ''
    newPassword.value = ''
    confirmation.value = ''
    if (alive) {
      busy.value = false
      auth.clearSession()
      showSuccessToast('密码已修改，请重新登录')
      await router.replace('/login')
    }
  })
}
onMounted(load)
onBeforeUnmount(() => {
  alive = false
  generation++
})
onBeforeRouteLeave(() => {
  if (busy.value) {
    showNotify({ type: 'warning', message: '正在处理，请稍候' })
    return false
  }
})
</script>
<template>
  <main class="mobile-page">
    <VanNavBar title="账号安全" left-text="返回" left-arrow @click-left="router.push('/profile')" />
    <section class="auth-intro">
      <span class="eyebrow">ACCOUNT SECURITY</span>
      <h1>安心，留在日常里。</h1>
      <p>验证邮箱后，可通过邮箱找回密码</p>
    </section>
    <div v-if="loading" class="form-actions"><VanLoading /></div>
    <p v-if="errorMessage" class="form-error" role="alert">
      {{ errorMessage }} <button type="button" :disabled="busy" @click="load">重新加载</button>
    </p>
    <template v-if="summary && !loading">
      <VanCell title="当前邮箱" :value="summary.maskedEmail || '尚未填写'" />
      <VanCell title="验证状态" :value="summary.emailVerified ? '已验证' : '未验证'" />
      <VanCell title="修改联系邮箱" is-link to="/profile/edit" />
      <p class="security-note">
        修改邮箱后需要重新验证；验证邮件属于账号安全邮件，不受通知开关影响
      </p>
      <VanForm v-if="!summary.emailVerified && summary.maskedEmail" @submit="verify">
        <VanField
          v-model="verificationPassword"
          required
          label="当前密码"
          type="password"
          autocomplete="current-password"
          :disabled="busy"
          placeholder="发送前验证当前密码"
        />
        <VanField
          v-model="code"
          required
          name="code"
          label="验证码"
          inputmode="numeric"
          maxlength="8"
          autocomplete="one-time-code"
          :disabled="busy"
          :rules="[{ pattern: /^\d{8}$/, message: '请输入8位邮箱验证码' }]"
        >
          <template #button
            ><VanButton
              size="small"
              native-type="button"
              plain
              type="primary"
              :disabled="busy || !!seconds"
              @click="send"
              >{{ seconds ? `${seconds}秒后重发` : '发送验证码' }}</VanButton
            ></template
          >
        </VanField>
        <div class="form-actions">
          <p class="security-note">验证码为8位数字，5分钟内有效，请勿转告他人</p>
          <VanButton
            round
            block
            type="primary"
            native-type="submit"
            :loading="busy"
            :disabled="busy"
            >验证邮箱</VanButton
          >
        </div>
      </VanForm>
      <h2 class="security-title">修改登录密码</h2>
      <VanForm @submit="change">
        <VanField
          v-model="currentPassword"
          required
          label="当前密码"
          name="currentPassword"
          type="password"
          autocomplete="current-password"
          :disabled="busy"
          :rules="[{ required: true, message: '请输入当前密码' }]"
        />
        <VanField
          v-model="newPassword"
          required
          label="新密码"
          name="newPassword"
          type="password"
          autocomplete="new-password"
          :disabled="busy"
          placeholder="6—64个字符"
          :rules="[{ validator: validPassword, message: '密码需6—64个字符，UTF-8不超过72字节' }]"
        />
        <VanField
          v-model="confirmation"
          required
          label="确认密码"
          name="confirmation"
          type="password"
          autocomplete="new-password"
          :disabled="busy"
          :rules="[
            {
              validator: (value: string) => !!value && value === newPassword,
              message: '两次密码输入不一致',
            },
          ]"
        />
        <p class="security-note">修改成功后，所有设备上的旧登录会话都会失效</p>
        <div class="form-actions">
          <VanButton
            round
            block
            type="primary"
            native-type="submit"
            :loading="busy"
            :disabled="busy"
            >修改密码</VanButton
          >
        </div>
      </VanForm>
    </template>
  </main>
</template>
<style scoped>
.security-title {
  font-size: 17px;
  font-weight: 500;
  padding: 12px 24px;
}
.security-note {
  color: #7e8d7b;
  font-size: 12px;
  line-height: 1.8;
  padding: 8px 24px;
}
</style>
