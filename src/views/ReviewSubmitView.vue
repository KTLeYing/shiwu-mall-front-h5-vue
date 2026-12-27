<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import {
  NavBar as VanNavBar,
  Form as VanForm,
  Field as VanField,
  Rate as VanRate,
  Button as VanButton,
  Empty as VanEmpty,
  Loading as VanLoading,
  showNotify,
  showSuccessToast,
} from 'vant'
import { getEligibleReviews, submitReview, type EligibleReviewItem } from '@/api/review'
import { getRequestErrorMessage } from '@/utils/request'
const route = useRoute(),
  router = useRouter(),
  rows = ref<EligibleReviewItem[]>([]),
  selected = ref(''),
  rating = ref(0),
  content = ref(''),
  loading = ref(false),
  busy = ref(false),
  errorMessage = ref('')
let disposed = false,
  generation = 0
async function load() {
  const current = ++generation
  loading.value = true
  errorMessage.value = ''
  rows.value = []
  selected.value = ''
  try {
    const result = await getEligibleReviews(String(route.params.orderId))
    if (!disposed && current === generation) {
      rows.value = result
      selected.value = result.find((item) => !item.reviewed)?.orderItemId ?? ''
      rating.value = 0
      content.value = ''
    }
  } catch (error) {
    if (!disposed && current === generation) {
      errorMessage.value = getRequestErrorMessage(error)
      showNotify({ type: 'danger', message: errorMessage.value })
    }
  } finally {
    if (!disposed && current === generation) {
      loading.value = false
    }
  }
}
function select(item: EligibleReviewItem) {
  if (busy.value || item.reviewed) {
    return
  }
  selected.value = item.orderItemId
  rating.value = 0
  content.value = ''
}
async function submit() {
  if (busy.value || loading.value || !selected.value) {
    return
  }
  busy.value = true
  const id = selected.value
  try {
    await submitReview(id, rating.value, content.value.trim())
    if (disposed) {
      return
    }
    showSuccessToast('评价已发布')
    await load()
  } catch (error) {
    if (!disposed) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  } finally {
    busy.value = false
  }
}
watch(() => route.params.orderId, load, { immediate: true })
onBeforeUnmount(() => {
  disposed = true
  generation++
})
onBeforeRouteLeave(() => {
  if (busy.value) {
    showNotify({ type: 'warning', message: '评价提交中，请稍候' })
    return false
  }
})
</script>
<template>
  <main class="commerce-page">
    <VanNavBar
      title="分享使用感受"
      left-text="订单"
      left-arrow
      @click-left="router.push(`/orders/${route.params.orderId}`)"
    />
    <section class="commerce-intro">
      <small>SHARE YOUR EVERYDAY</small>
      <h1>喜欢与建议，都值得被听见。</h1>
      <p>每件好物可评价一次，发布后暂不支持修改</p>
    </section>
    <p v-if="errorMessage" class="commerce-error">
      {{ errorMessage }} <button @click="load">重试</button>
    </p>
    <div v-if="loading" class="commerce-empty"><VanLoading /></div>
    <template v-else
      ><article v-for="item in rows" :key="item.orderItemId" class="commerce-card">
        <button
          class="review-product"
          :disabled="busy || item.reviewed"
          :class="{ selected: selected === item.orderItemId }"
          @click="select(item)"
        >
          <img :src="item.coverUrl" :alt="item.name" class="commerce-image" />
          <div>
            <h2>{{ item.name }}</h2>
            <p>{{ item.skuName }}</p>
            <strong>{{
              item.reviewed ? '已评价' : selected === item.orderItemId ? '正在评价' : '点击评价'
            }}</strong>
          </div>
        </button>
      </article>
      <VanForm v-if="selected" class="commerce-card" @submit="submit"
        ><VanField
          name="rating"
          label="满意度"
          required
          :rules="[{ validator: () => rating >= 1 && rating <= 5, message: '请选择1至5星评分' }]"
          ><template #input
            ><VanRate v-model="rating" :disabled="busy" color="#a88a55" /></template></VanField
        ><VanField
          v-model="content"
          name="content"
          label="使用感受"
          type="textarea"
          rows="5"
          maxlength="1000"
          show-word-limit
          required
          :disabled="busy"
          placeholder="分享材质、设计和实际使用的体验"
          :rules="[{ validator: () => content.trim().length > 0, message: '请填写评价内容' }]"
        />
        <p class="commerce-muted">请客观描述使用感受，避免填写手机号、地址等个人信息</p>
        <VanButton
          native-type="submit"
          round
          block
          type="primary"
          :loading="busy"
          :disabled="loading"
          >发布评价</VanButton
        ></VanForm
      ><VanEmpty v-else-if="rows.length" description="这份订单的商品都已评价，感谢分享"
        ><VanButton round plain to="/reviews">查看我的评价</VanButton></VanEmpty
      ></template
    >
  </main>
</template>
<style scoped>
.review-product {
  display: flex;
  gap: 16px;
  width: 100%;
  text-align: left;
  padding: 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: inherit;
}
.review-product.selected {
  border-color: #91a17e;
  background: #f5f6ed;
}
.review-product h2 {
  font-size: 15px;
}
.review-product p {
  font-size: 12px;
}
.review-product strong {
  font-size: 12px;
  color: #7b8c6d;
}
.review-product:disabled {
  opacity: 0.6;
}
</style>
