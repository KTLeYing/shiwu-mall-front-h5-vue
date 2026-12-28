<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Image as VanImage,
  Loading as VanLoading,
  Button as VanButton,
} from 'vant'
import { getTopicDetail, type TopicDetail } from '@/api/topic'
import { formatMoney } from '@/types/product'
import { getRequestErrorMessage } from '@/utils/request'
const route = useRoute(),
  router = useRouter()
const topic = ref<TopicDetail>(),
  loading = ref(true),
  errorMessage = ref('')
let alive = true,
  generation = 0
async function load() {
  const current = ++generation,
    id = typeof route.params.id === 'string' ? route.params.id : ''
  topic.value = undefined
  errorMessage.value = ''
  loading.value = true
  try {
    if (!/^[1-9]\d{0,18}$/.test(id)) {
      throw new Error('专题暂未开放或已结束')
    }
    const result = await getTopicDetail(id)
    if (alive && current === generation) {
      topic.value = result
    }
  } catch (error) {
    if (alive && current === generation) {
      errorMessage.value = getRequestErrorMessage(error)
    }
  } finally {
    if (alive && current === generation) {
      loading.value = false
    }
  }
}
watch(() => route.params.id, load, { immediate: true })
onBeforeUnmount(() => {
  alive = false
  generation++
})
</script>
<template>
  <main class="mobile-page topic-page">
    <VanNavBar
      :title="topic?.title || '好物专题'"
      left-text="首页"
      left-arrow
      @click-left="router.push('/')"
    />
    <div v-if="loading" class="topic-empty"><VanLoading /></div>
    <section v-else-if="errorMessage" class="topic-empty" role="alert">
      <h1>这组好物，暂时还未相遇</h1>
      <p>{{ errorMessage }}</p>
      <VanButton plain round type="primary" @click="load">重新加载</VanButton
      ><RouterLink to="/products">逛逛全部好物 ↗</RouterLink>
    </section>
    <template v-else-if="topic">
      <div class="topic-hero">
        <VanImage :src="topic.imageUrl" :alt="topic.title" fit="cover" width="100%" height="100%"
          ><template #error>专题图片暂缺</template></VanImage
        >
      </div>
      <section class="topic-intro">
        <span class="eyebrow">THE SHIWU EDIT</span>
        <h1>{{ topic.title }}</h1>
        <p>{{ topic.description }}</p>
        <small>{{ topic.products.length }} 件精选好物 · 与日常相处</small>
      </section>
      <div v-if="topic.products.length" class="topic-grid">
        <RouterLink
          v-for="product in topic.products"
          :key="product.id"
          :to="`/products/${product.id}`"
          class="topic-product"
          ><div class="topic-product-image">
            <VanImage
              :src="product.coverUrl"
              :alt="product.name"
              width="100%"
              height="100%"
              fit="cover"
              ><template #error>图片暂缺</template></VanImage
            >
          </div>
          <small>{{ product.categoryName }}</small>
          <h2>{{ product.name }}</h2>
          <p>{{ product.subtitle }}</p>
          <strong>¥ {{ formatMoney(product.price) }}</strong
          ><span v-if="product.stock === 0" class="sold-out">暂时售罄</span></RouterLink
        >
      </div>
      <section v-else class="topic-empty">
        <p>好物正在整理中，稍后再来看看吧</p>
        <RouterLink to="/products">逛逛全部好物 ↗</RouterLink>
      </section>
      <footer class="topic-footer">慢慢选择，长久喜欢 · SHIWU</footer>
    </template>
  </main>
</template>
<style scoped>
.topic-hero {
  height: 280px;
  background: #e9eee4;
}
.topic-intro {
  padding: 34px 24px;
}
.topic-intro h1 {
  font-family: SimSun, serif;
  font-size: 28px;
  font-weight: 500;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.topic-intro p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: #6c7c67;
  line-height: 1.9;
  font-size: 14px;
}
.topic-intro small {
  font-size: 11px;
  color: #8b9685;
}
.topic-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px 16px;
  padding: 0 20px 30px;
}
.topic-product {
  min-width: 0;
  color: #344a32;
  text-decoration: none;
}
.topic-product-image {
  aspect-ratio: 1;
  background: #eff2e9;
  border-radius: 10px;
  overflow: hidden;
}
.topic-product h2 {
  font-size: 15px;
  font-weight: 500;
  line-height: 1.6;
  margin: 8px 0;
  overflow-wrap: anywhere;
}
.topic-product p {
  font-size: 12px;
  color: #8c9788;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.topic-product > small {
  display: block;
  margin-top: 14px;
  font-size: 11px;
  color: #8c9788;
}
.topic-product strong {
  font-size: 16px;
  font-weight: 500;
}
.sold-out {
  display: block;
  font-size: 11px;
  color: #9a8972;
  margin-top: 5px;
}
.topic-empty {
  padding: 60px 24px;
  text-align: center;
  color: #73816e;
}
.topic-empty h1 {
  font:
    22px SimSun,
    serif;
  line-height: 1.8;
}
.topic-empty p {
  font-size: 14px;
  line-height: 1.8;
}
.topic-empty a {
  display: block;
  margin-top: 24px;
  color: #496e53;
}
.topic-footer {
  padding: 24px;
  text-align: center;
  font-size: 12px;
  color: #99a38e;
}
</style>
