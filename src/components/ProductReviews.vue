<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { Button as VanButton, Loading as VanLoading, Rate as VanRate } from 'vant'
import { getProductReviews, type ProductReviewPage } from '@/api/review'
import ReviewCard from './ReviewCard.vue'
import { getRequestErrorMessage } from '@/utils/request'
const props = defineProps<{ productId: string }>()
const data = ref<ProductReviewPage>(),
  page = ref(1),
  loading = ref(false),
  errorMessage = ref('')
let generation = 0,
  disposed = false
async function load() {
  const current = ++generation
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getProductReviews(props.productId, page.value)
    if (!disposed && current === generation) {
      data.value = result
    }
  } catch (error) {
    if (!disposed && current === generation) {
      errorMessage.value = getRequestErrorMessage(error)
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
watch(
  () => props.productId,
  () => {
    data.value = undefined
    page.value = 1
    void load()
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  disposed = true
  generation++
})
</script>
<template>
  <section class="product-reviews">
    <small>WORDS FROM EVERYDAY LIFE</small>
    <h2>用过的人，这样说</h2>
    <p v-if="errorMessage" class="commerce-error">
      {{ errorMessage }} <button @click="load">重试</button>
    </p>
    <VanLoading v-if="loading" /><template v-if="data"
      ><div class="review-summary">
        <strong>{{ data.reviewCount ? data.averageRating.toFixed(1) : '—' }}</strong>
        <div>
          <VanRate
            :model-value="data.averageRating"
            allow-half
            readonly
            :size="16"
            color="#a88a55"
          />
          <p>{{ data.reviewCount }} 条真实购买评价</p>
        </div>
      </div>
      <p v-if="!data.records.length" class="commerce-muted">还没有评价，期待第一份使用感受</p>
      <ReviewCard v-for="review in data.records" :key="review.id" :review="review" />
      <div v-if="data.total > 5" class="commerce-toolbar">
        <VanButton size="small" plain round :disabled="loading || page <= 1" @click="changePage(-1)"
          >上一页</VanButton
        ><span>{{ page }} / {{ Math.ceil(data.total / 5) }}</span
        ><VanButton
          size="small"
          plain
          round
          :disabled="loading || page * 5 >= data.total"
          @click="changePage(1)"
          >下一页</VanButton
        >
      </div></template
    >
  </section>
</template>
<style scoped>
.product-reviews {
  padding: 30px;
  border-top: 1px solid #e4e8da;
  min-width: 0;
}
.product-reviews > small {
  color: #99ab8a;
  font-size: 9px;
  letter-spacing: 2px;
}
.product-reviews h2 {
  font-family: SimSun, serif;
  font-size: 24px;
  font-weight: 500;
  margin: 16px 0 25px;
}
.review-summary {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 10px;
}
.review-summary > strong {
  font:
    40px Georgia,
    serif;
}
.review-summary p {
  font-size: 12px;
  color: #99a18e;
  margin: 6px 0;
}
</style>
