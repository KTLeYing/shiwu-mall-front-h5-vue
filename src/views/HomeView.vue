<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Button as VanButton, NavBar as VanNavBar } from 'vant'
import { getHello, type HelloResponse } from '@/api/hello'
import { useAuthStore } from '@/stores/auth'
import { getRequestErrorMessage } from '@/utils/request'
import type { ApiResponse } from '@/types/api'

const auth = useAuthStore()
const loading = ref(false)
const helloResponse = ref<ApiResponse<HelloResponse> | null>(null)
const errorMessage = ref('')

/**
 * 发起联调请求，并维护加载、成功和失败状态
 */
async function handleTestRequest() {
  if (loading.value) {
    return
  }

  loading.value = true
  helloResponse.value = null
  errorMessage.value = ''

  try {
    helloResponse.value = await getHello()
  } catch (error: unknown) {
    errorMessage.value = getRequestErrorMessage(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="home">
    <VanNavBar title="拾物商城"
      ><template #right
        ><RouterLink to="/profile">{{
          auth.authenticated ? '我的账号' : '登录'
        }}</RouterLink></template
      ></VanNavBar
    >
    <section class="welcome">
      <span class="eyebrow">SHIWU · 与好物相遇</span>
      <h1>把日常，过成喜欢的样子</h1>
      <p v-if="auth.user">{{ auth.user.nickname }}，欢迎回来</p>
      <p v-else>创建你的拾物账号，开启生活好物之旅</p>
      <RouterLink to="/profile"
        ><VanButton round type="primary" block>{{
          auth.authenticated ? '进入个人中心' : '登录 / 注册'
        }}</VanButton></RouterLink
      >
    </section>
    <section class="api-test" aria-labelledby="api-test-title">
      <h2 id="api-test-title">第一次接口联调</h2>
      <p>请求：<code>GET /api/h5/test/hello</code></p>
      <p>点击按钮请求后端，返回结果会显示在下方。</p>
      <VanButton
        type="primary"
        block
        :loading="loading"
        :disabled="loading"
        loading-text="请求中…"
        @click="handleTestRequest"
      >
        测试后端接口
      </VanButton>
      <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
      <div role="status" aria-live="polite">
        <template v-if="helloResponse">
          <p class="success">接口调用成功</p>
          <pre>{{ JSON.stringify(helloResponse, null, 2) }}</pre>
        </template>
        <p v-else-if="!loading && !errorMessage">尚未发起请求，请先启动后端，再点击按钮测试。</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home {
  max-width: 480px;
  min-height: 100dvh;
  margin: 0 auto;
  background: #fff;
}

.welcome,
.api-test {
  padding: 24px 20px;
}

.api-test {
  border-top: 1px solid #ebedf0;
}

h1 {
  font-size: 22px;
}

h2 {
  margin-top: 0;
  font-size: 18px;
}

p {
  color: #646566;
  line-height: 1.6;
}

code,
pre {
  overflow-wrap: anywhere;
}

pre {
  padding: 12px;
  border-radius: 6px;
  background: #f7f8fa;
  white-space: pre-wrap;
}

.error {
  color: #c62828;
}

.success {
  color: #167239;
}
</style>
