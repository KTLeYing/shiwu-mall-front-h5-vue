<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Empty as VanEmpty,
  Loading as VanLoading,
  showNotify,
} from 'vant'
import { getMyReviews, type ReviewPage, type MyReview } from '@/api/review'
import ReviewCard from '@/components/ReviewCard.vue'
import { getRequestErrorMessage } from '@/utils/request'
const router = useRouter(),
  data = ref<ReviewPage<MyReview>>(),
  page = ref(1),
  loading = ref(false),
  errorMessage = ref('')
let disposed = false,
  generation = 0
async function load() {
  const current = ++generation
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getMyReviews(page.value)
    if (!disposed && current === generation) {
      data.value = result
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
function changePage(delta: number) {
  if (loading.value) {
    return
  }
  page.value += delta
  void load()
}
onMounted(load)
onBeforeUnmount(() => {
  disposed = true
  generation++
})
</script>
<template>
  <main class="commerce-page">
    <VanNavBar
      title="我的评价"
      left-text="个人中心"
      left-arrow
      @click-left="router.push('/profile')"
    />
    <section class="commerce-intro">
      <small>YOUR EXPERIENCE MATTERS</small>
      <h1>记下，真实的感受。</h1>
      <p>每一次认真分享，都是下一次选择的参考</p>
    </section>
    <p v-if="errorMessage" class="commerce-error">
      {{ errorMessage }} <button @click="load">重试</button>
    </p>
    <div v-if="loading" class="commerce-empty"><VanLoading /></div>
    <VanEmpty
      v-else-if="!data?.records.length"
      description="还没有评价，完成订单后分享使用感受吧"
    />
    <section v-for="review in data?.records ?? []" :key="review.id" class="commerce-card">
      <div class="commerce-row">
        <router-link :to="`/products/${review.productId}`">{{ review.productName }} ↗</router-link
        ><small class="commerce-muted">{{ review.statusDesc }}</small>
      </div>
      <p v-if="review.status === 'HIDDEN'" class="commerce-muted">
        这条评价暂未公开展示，仍保留在你的记录中
      </p>
      <ReviewCard :review="review" /><router-link
        :to="`/orders/${review.orderId}`"
        class="commerce-link"
        >查看订单 ↗</router-link
      >
    </section>
    <div v-if="(data?.total ?? 0) > 10" class="commerce-toolbar">
      <VanButton size="small" plain round :disabled="loading || page <= 1" @click="changePage(-1)"
        >上一页</VanButton
      ><span>{{ page }} / {{ Math.ceil((data?.total ?? 0) / 10) }}</span
      ><VanButton
        size="small"
        plain
        round
        :disabled="loading || page * 10 >= (data?.total ?? 0)"
        @click="changePage(1)"
        >下一页</VanButton
      >
    </div>
  </main>
</template>
