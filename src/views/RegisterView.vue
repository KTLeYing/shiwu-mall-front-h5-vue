<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  Button as VanButton,
  Field as VanField,
  Form as VanForm,
  NavBar as VanNavBar,
  showSuccessToast,
} from 'vant'
import { registerMember } from '@/api/auth'
import { getRequestErrorMessage, session } from '@/utils/request'
import { validPassword, validUsername } from '@/utils/form-validation'
import MemberContactFields from '@/components/MemberContactFields.vue'
import { emptyContact, getGenderOptions, type GenderOption } from '@/api/contact'

const router = useRouter()
const route = useRoute()
const form = reactive({ username: '', nickname: '', password: '', confirmation: '' })
const busy = ref(false)
const contact = ref(emptyContact())
const genders = ref<GenderOption[]>([])
async function loadGenders() {
  try {
    genders.value = await getGenderOptions()
  } catch (error) {
    errorMessage.value = getRequestErrorMessage(error)
  }
}
onMounted(loadGenders)
const errorMessage = ref('')

/**
 * 校验二次密码输入
 */
function samePassword(value: string) {
  return value === form.password
}

/**
 * 完成注册后进入当前站点的登录页
 */
async function submit() {
  if (busy.value) {
    return
  }
  busy.value = true
  errorMessage.value = ''
  try {
    await registerMember({
      username: form.username,
      nickname: form.nickname,
      password: form.password,
      ...contact.value,
    })
    form.password = ''
    form.confirmation = ''
    session.clearCsrf()
    showSuccessToast('注册成功，请登录')
    await router.replace({ name: 'login', query: { redirect: route.query.redirect } })
  } catch (error: unknown) {
    errorMessage.value = getRequestErrorMessage(error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="mobile-page">
    <VanNavBar
      title="注册账号"
      left-text="登录"
      left-arrow
      @click-left="router.push({ name: 'login', query: route.query })"
    />
    <section class="auth-intro">
      <span class="eyebrow">SHIWU · 你的生活好物</span>
      <h1>初次见面</h1>
      <p>创建账号，留住日常的小美好</p>
    </section>
    <VanForm class="auth-form" @submit="submit">
      <VanField
        v-model="form.username"
        required
        label="用户名"
        name="username"
        placeholder="4—32 位字母、数字或 . _ -"
        autocomplete="username"
        :maxlength="32"
        :rules="[{ validator: validUsername, message: '用户名格式不正确' }]"
      />
      <VanField
        v-model="form.nickname"
        required
        label="昵称"
        name="nickname"
        placeholder="怎么称呼你"
        autocomplete="nickname"
        :maxlength="32"
        :rules="[{ validator: (value: string) => value.trim().length > 0, message: '请输入昵称' }]"
      />
      <MemberContactFields v-model="contact" :genders="genders" :disabled="busy" />
      <VanButton v-if="!genders.length" block plain size="small" @click="loadGenders"
        >重新加载资料选项</VanButton
      >
      <VanField
        v-model="form.password"
        required
        label="密码"
        name="password"
        type="password"
        placeholder="6—64 个字符"
        autocomplete="new-password"
        :rules="[{ validator: validPassword, message: '密码需 6—64 个字符，UTF-8 不超过 72 字节' }]"
      />
      <VanField
        v-model="form.confirmation"
        required
        label="确认密码"
        name="confirmation"
        type="password"
        placeholder="再次输入密码"
        autocomplete="new-password"
        :rules="[{ validator: samePassword, message: '两次密码输入不一致' }]"
      />
      <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
      <div class="form-actions">
        <VanButton round block type="primary" native-type="submit" :loading="busy" :disabled="busy"
          >创建账号</VanButton
        >
      </div>
    </VanForm>
    <p class="auth-footnote">
      已有账号？<RouterLink :to="{ name: 'login', query: route.query }">去登录</RouterLink>
    </p>
  </main>
</template>
