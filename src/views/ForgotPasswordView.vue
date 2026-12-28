<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import {
  NavBar as VanNavBar,
  Form as VanForm,
  Field as VanField,
  Button as VanButton,
  showNotify,
  showSuccessToast,
} from 'vant'
import { sendPasswordReset, resetPassword } from '@/api/security'
import { validEmail } from '@/utils/member-contact'
import { validPassword, validUsername } from '@/utils/form-validation'
import { getRequestErrorMessage, session } from '@/utils/request'
import { useCodeCountdown } from '@/composables/useCodeCountdown'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
const router = useRouter(),
  username = ref(''),
  email = ref(''),
  code = ref(''),
  password = ref(''),
  confirmation = ref(''),
  busy = ref(false)
const { seconds, start } = useCodeCountdown()
let alive = true
onBeforeUnmount(() => {
  alive = false
})
onBeforeRouteLeave(() => {
  if (busy.value) {
    showNotify({ type: 'warning', message: '正在处理，请稍候' })
    return false
  }
})
function failure(error: unknown) {
  if (alive) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  }
}
async function send() {
  if (busy.value || seconds.value) {
    return
  }
  if (!validUsername(username.value) || !validEmail(email.value)) {
    showNotify({ type: 'danger', message: '请先填写有效的用户名和已验证邮箱' })
    return
  }
  busy.value = true
  try {
    await sendPasswordReset(username.value, email.value)
    if (alive) {
      start()
      showNotify({ type: 'primary', message: '如账号与已验证邮箱匹配，将收到验证码，请查看邮箱' })
    }
  } catch (error) {
    failure(error)
  } finally {
    busy.value = false
  }
}
async function submit() {
  if (busy.value) {
    return
  }
  busy.value = true
  try {
    await resetPassword(username.value, email.value, code.value, password.value)
    password.value = ''
    confirmation.value = ''
    code.value = ''
    if (alive) {
      busy.value = false
      if (auth.user?.username === username.value.trim().toLowerCase()) {
        auth.clearSession()
      }
      session.clearCsrf()
      showSuccessToast('密码已重置，请使用新密码登录')
      await router.replace('/login')
    }
  } catch (error) {
    failure(error)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <main class="mobile-page">
    <VanNavBar title="找回密码" left-text="登录" left-arrow @click-left="router.push('/login')" />
    <section class="auth-intro">
      <span class="eyebrow">WELCOME BACK</span>
      <h1>找回熟悉的日常</h1>
      <p>使用账号已验证绑定的邮箱重置密码</p>
    </section>
    <VanForm @submit="submit">
      <VanField
        v-model="username"
        required
        label="用户名"
        name="username"
        autocomplete="username"
        maxlength="32"
        :disabled="busy"
        :rules="[{ validator: validUsername, message: '请输入有效的用户名' }]"
      />
      <VanField
        v-model="email"
        required
        label="已验证邮箱"
        name="email"
        type="email"
        autocomplete="email"
        maxlength="256"
        :disabled="busy"
        placeholder="QQ、163、Gmail 等邮箱"
        :rules="[{ validator: validEmail, message: '请输入有效的邮箱' }]"
      />
      <VanField
        v-model="code"
        required
        label="验证码"
        name="code"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength="8"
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
      <VanField
        v-model="password"
        required
        label="新密码"
        name="newPassword"
        type="password"
        autocomplete="new-password"
        :disabled="busy"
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
            validator: (value: string) => !!value && value === password,
            message: '两次密码输入不一致',
          },
        ]"
      />
      <div class="form-actions">
        <VanButton round block type="primary" native-type="submit" :loading="busy" :disabled="busy"
          >重置密码</VanButton
        >
      </div>
    </VanForm>
  </main>
</template>
