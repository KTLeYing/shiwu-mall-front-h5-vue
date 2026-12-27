<script setup lang="ts">
import { Rate as VanRate } from 'vant'
import type { ProductReview } from '@/api/review'
import { formatCommerceTime } from '@/utils/commerce-time'
defineProps<{ review: ProductReview }>()
</script>
<template>
  <article class="review-card">
    <div class="commerce-row">
      <strong>{{ review.nickname }}</strong
      ><small class="commerce-muted">{{ formatCommerceTime(review.createTime) }}</small>
    </div>
    <VanRate :model-value="review.rating" readonly :size="15" color="#a88a55" />
    <p class="commerce-muted">{{ review.skuName }}</p>
    <p class="review-content">{{ review.content }}</p>
    <div v-if="review.reply" class="review-reply">
      <strong>商家回复</strong>
      <p class="review-content">{{ review.reply }}</p>
      <small class="commerce-muted">{{ formatCommerceTime(review.replyTime) }}</small>
    </div>
    <slot />
  </article>
</template>
<style scoped>
.review-card {
  padding: 20px 0;
  border-bottom: 1px solid #e5e9dc;
  min-width: 0;
}
.review-card .van-rate {
  margin: 12px 0 4px;
}
.review-card strong {
  font-size: 13px;
}
.review-content {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.9;
  font-size: 14px;
}
.review-reply {
  background: #f0f2e9;
  padding: 14px 16px;
  border-radius: 8px;
  margin-top: 14px;
}
.review-reply p {
  margin: 8px 0;
}
</style>
