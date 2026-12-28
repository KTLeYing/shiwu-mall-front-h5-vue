<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Button as VanButton, Field as VanField, Form as VanForm, NavBar as VanNavBar } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { resolveReturnPath } from '@/utils/auth-navigation'
import { getRequestErrorMessage } from '@/utils/request'
import { validUsername } from '@/utils/form-validation'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const form = reactive({ username: '', password: '' })
const busy = ref(false)
const errorMessage = ref('')

/**
 * 提交会员登录并返回已登记的站内页面
 */
async function submit() {
  if (busy.value) {
    return
  }
  busy.value = true
  errorMessage.value = ''
  try {
    await auth.login(form)
    form.password = ''
    await router.replace(resolveReturnPath(route.query.redirect, ['/', '/profile'], '/profile'))
  } catch (error: unknown) {
    errorMessage.value = getRequestErrorMessage(error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="mobile-page">
    <VanNavBar title="登录拾物" left-text="首页" left-arrow @click-left="router.push('/')" />
    <section class="auth-intro">
      <span class="eyebrow">SHIWU · 与日常相遇</span>
      <h1>欢迎回来</h1>
      <p>登录账号，开启你的拾物之旅</p>
    </section>
    <VanForm class="auth-form" @submit="submit">
      <VanField
        v-model="form.username"
        label="用户名"
        name="username"
        placeholder="请输入用户名"
        autocomplete="username"
        :maxlength="32"
        :rules="[{ validator: validUsername, message: '请输入 4—32 位字母、数字或 . _ -' }]"
      />
      <VanField
        v-model="form.password"
        type="password"
        label="密码"
        name="password"
        placeholder="请输入密码"
        autocomplete="current-password"
        :rules="[{ required: true, message: '请输入密码' }]"
      />
      <p v-if="errorMessage || auth.restoreError" class="form-error" role="alert">
        {{ errorMessage || auth.restoreError }}
      </p>
      <div class="form-actions">
        <VanButton round block type="primary" native-type="submit" :loading="busy" :disabled="busy"
          >登录</VanButton
        >
      </div>
    </VanForm>
    <p class="auth-footnote"><RouterLink to="/forgot-password">忘记密码？</RouterLink></p>
    <p class="auth-footnote">
      还没有账号？<RouterLink :to="{ name: 'register', query: { redirect: route.query.redirect } }"
        >立即注册</RouterLink
      >
    </p>
  </main>
</template>
