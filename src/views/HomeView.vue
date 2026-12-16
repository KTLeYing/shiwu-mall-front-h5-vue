<script setup lang="ts">
import { ref } from 'vue'
import { Button as VanButton, NavBar as VanNavBar } from 'vant'
import { getHello, type HelloResponse } from '@/api/hello'
import { useCounterStore } from '@/stores/counter'
import { getRequestErrorMessage } from '@/utils/request'
import type { ApiResponse } from '@/types/api'

const counter = useCounterStore()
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
    <VanNavBar title="拾物商城" />
    <section class="welcome">
      <h1>欢迎来到拾物商城</h1>
      <p>Vue 3 + TypeScript + Vite + Vant</p>
      <p>基础工程已就绪，点击按钮体验 Pinia 状态更新。</p>
      <VanButton type="primary" block @click="counter.increment">
        点击次数：{{ counter.count }}
      </VanButton>
    </section>
    <section class="api-test" aria-labelledby="api-test-title">
      <h2 id="api-test-title">第一次接口联调</h2>
      <p>请求：<code>GET /api/v1/store/hello</code></p>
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
