<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  Icon as VanIcon,
  Swipe as VanSwipe,
  SwipeItem as VanSwipeItem,
  Image as VanImage,
  Skeleton as VanSkeleton,
  showFailToast,
} from 'vant'
import { heroSlides, storyImage } from '@/data/home'
import { getCategories, getBanners, getProducts } from '@/api/product'
import { formatMoney, type Category, type Product, type Banner } from '@/types/product'
import { getRequestErrorMessage } from '@/utils/request'
import { useAuthStore } from '@/stores/auth'
import { getTopics, type TopicSummary } from '@/api/topic'

const auth = useAuthStore()
const router = useRouter()
const searchQuery = ref('')
const categories = ref<Category[]>([])
const products = ref<Product[]>([])
const banners = ref<Banner[]>([])
const topics = ref<TopicSummary[]>([])
const topicError = ref('')
let topicsGeneration = 0,
  alive = true
async function loadTopics() {
  const current = ++topicsGeneration
  topicError.value = ''
  try {
    const data = await getTopics()
    if (alive && current === topicsGeneration) {
      topics.value = data
    }
  } catch (error) {
    if (alive && current === topicsGeneration) {
      topicError.value = getRequestErrorMessage(error)
    }
  }
}
const loading = ref(true)
const errorMessage = ref('')
const activeSlide = ref(0)
const carouselPaused = ref(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const [categoryData, bannerData, productData] = await Promise.all([
      getCategories(),
      getBanners(),
      getProducts({ recommended: true, pageSize: 8 }),
    ])
    categories.value = categoryData
    banners.value = bannerData
    products.value = productData.records
  } catch (error: unknown) {
    errorMessage.value = getRequestErrorMessage(error)
    showFailToast(errorMessage.value)
  } finally {
    loading.value = false
  }
}
function browse(categoryId = '') {
  void router.push({ path: '/products', query: categoryId ? { categoryId } : {} })
}
function search() {
  void router.push({
    path: '/search',
    query: searchQuery.value.trim() ? { keyword: searchQuery.value.trim() } : {},
  })
}
function openBanner(banner: Banner) {
  if (banner.productId && banner.productId !== '0') {
    void router.push(`/products/${banner.productId}`)
  }
}
onMounted(() => {
  void load()
  void loadTopics()
})
onBeforeUnmount(() => {
  alive = false
  topicsGeneration++
})
</script>

<template>
  <main id="store-top" class="storefront">
    <header class="store-header">
      <RouterLink class="brand" to="/" aria-label="拾物商城首页"
        ><span class="brand-symbol">拾</span
        ><span class="brand-name">拾物<span>SHIWU</span></span></RouterLink
      ><span class="brand-motto">拾起日常的美好</span
      ><RouterLink class="account-link" to="/profile"
        ><VanIcon name="user-o" size="22" /><span>{{
          auth.authenticated ? auth.user?.nickname : '登录 / 注册'
        }}</span></RouterLink
      >
    </header>
    <form class="store-search" role="search" @submit.prevent="search">
      <VanIcon name="search" size="20" /><input
        v-model="searchQuery"
        type="search"
        maxlength="128"
        placeholder="搜索一件，让生活更好的小物"
        aria-label="搜索商品"
        @focus="router.push('/search')"
      /><button type="submit">搜索 ↗</button>
    </form>
    <nav class="store-tabs" aria-label="商品分类">
      <button class="selected" @click="browse()">为你精选</button
      ><button
        v-for="category in categories.filter((item) => item.parentId === '0')"
        :key="category.id"
        @click="browse(category.id)"
      >
        {{ category.name }}
      </button>
    </nav>
    <section class="hero-section" aria-label="拾物精选轮播">
      <VanSwipe
        :autoplay="carouselPaused ? 0 : 5000"
        :show-indicators="false"
        @change="activeSlide = $event"
      >
        <template v-if="banners.length"
          ><VanSwipeItem v-for="banner in banners" :key="banner.id"
            ><button
              class="configured-banner"
              :aria-label="banner.title"
              @click="openBanner(banner)"
            >
              <VanImage :src="banner.imageUrl" fit="cover" width="100%" height="100%"
                ><template #error>图片暂时无法显示</template></VanImage
              ><span class="banner-caption"
                >{{ banner.title }}
                <small v-if="banner.productId && banner.productId !== '0'">探索好物 ↗</small></span
              >
            </button></VanSwipeItem
          ></template
        >
        <template v-else
          ><VanSwipeItem v-for="(slide, index) in heroSlides" :key="slide.id"
            ><article class="hero-slide" :style="{ backgroundColor: slide.color }">
              <div class="hero-copy">
                <span class="section-eyebrow">{{ slide.eyebrow }}</span>
                <h1 v-if="index === 0">
                  <span v-for="line in slide.title" :key="line">{{ line }}</span>
                </h1>
                <h2 v-else>
                  <span v-for="line in slide.title" :key="line">{{ line }}</span>
                </h2>
                <p>{{ slide.description }}</p>
                <button class="text-cta" @click="browse()">发现日常好物 ↗</button>
              </div>
              <img class="hero-art" :src="slide.image" :alt="slide.label" /><span
                class="hero-edition"
                >SHIWU EDIT / 0{{ index + 1 }}</span
              >
            </article></VanSwipeItem
          ></template
        >
      </VanSwipe>
      <div class="hero-controls">
        <span class="slide-number"
          >{{ activeSlide + 1 }} <span>/ {{ banners.length || heroSlides.length }}</span></span
        ><button
          :aria-label="carouselPaused ? '继续轮播' : '暂停轮播'"
          @click="carouselPaused = !carouselPaused"
        >
          {{ carouselPaused ? '播放 ▷' : '暂停 Ⅱ' }}
        </button>
      </div>
    </section>
    <div class="store-values">
      <span><i />自然的质感</span><span><i />恰好的设计</span><span><i />用心的日常</span>
    </div>
    <section v-if="categories.length" class="live-categories" aria-label="好物分类">
      <button
        v-for="category in categories.filter((item) => item.parentId === '0')"
        :key="category.id"
        @click="browse(category.id)"
      >
        <span>{{ category.name.slice(0, 1) }}</span><strong>{{ category.name }}</strong
        ><small>探索日常 ↗</small>
      </button>
    </section>
    <section v-if="topics.length || topicError" class="products-section" aria-label="好物专题">
      <div class="section-heading">
        <div>
          <span class="section-eyebrow">THE SHIWU EDIT</span>
          <h2>一期一会的好物<span>专题精选</span></h2>
        </div>
      </div>
      <p v-if="topicError" class="topic-error" role="alert">
        {{ topicError }} <button class="quiet-link" @click="loadTopics">重试</button>
      </p>
      <div v-else class="home-topic-grid">
        <RouterLink
          v-for="topic in topics"
          :key="topic.id"
          :to="`/topics/${topic.id}`"
          class="home-topic-card"
          ><div class="home-topic-cover">
            <VanImage
              :src="topic.imageUrl"
              :alt="topic.title"
              fit="cover"
              width="100%"
              height="100%"
              ><template #error>专题图片暂缺</template></VanImage
            >
          </div>
          <h3>{{ topic.title }} <span>↗</span></h3>
          <p>{{ topic.description }}</p></RouterLink
        >
      </div>
    </section>
    <section id="selected-products" class="products-section">
      <div class="section-heading">
        <div>
          <span class="section-eyebrow">CURATED FOR YOUR EVERYDAY</span>
          <h2>值得拾起的好物<span>精选日常</span></h2>
        </div>
        <button class="quiet-link" @click="browse()">全部商品 ↗</button>
      </div>
      <VanSkeleton v-if="loading" title :row="5" />
      <div v-else-if="errorMessage" class="no-products" role="alert">
        <VanIcon name="warning-o" size="32" />
        <h3>好物暂时没有加载出来</h3>
        <p>{{ errorMessage }}</p>
        <button class="text-cta" @click="load">重新加载 ↗</button>
      </div>
      <div v-else-if="products.length" class="product-grid">
        <button
          v-for="product in products"
          :key="product.id"
          class="product-card"
          @click="router.push(`/products/${product.id}`)"
        >
          <span class="product-image"
            ><VanImage
              :src="product.coverUrl"
              :alt="product.name"
              fit="cover"
              width="100%"
              height="100%"
              ><template #error>图片暂缺</template></VanImage
            ><span class="product-tag">精选好物</span><span class="product-arrow">↗</span></span
          ><span class="product-info"
            ><strong>{{ product.name }}</strong
            ><span class="product-description">{{ product.subtitle }}</span
            ><span class="product-price"
              ><small>¥</small>{{ formatMoney(product.price)
              }}<span>{{ product.stock > 0 ? '日常好价' : '暂时售罄' }}</span></span
            ></span
          >
        </button>
      </div>
      <div v-else class="no-products">
        <VanIcon name="bag-o" size="36" />
        <h3>好物正在上新</h3>
        <p>逛逛全部商品，寻找你喜欢的日常</p>
        <button class="text-cta" @click="browse()">浏览全部商品 ↗</button>
      </div>
    </section>
    <section class="story-section">
      <div class="story-copy">
        <span class="section-eyebrow">A NOTE FROM SHIWU</span>
        <h2>日子不必很满，<br />喜欢的东西刚刚好。</h2>
        <p>
          我们相信，好的生活藏在日常里。<br />一束光、一杯茶、一件用得顺手的小物，<br />都值得被认真选择，慢慢喜欢。
        </p>
        <button class="text-cta" @click="browse()">寻找你的日常灵感 ↗</button>
      </div>
      <img :src="storyImage" alt="温暖舒适的居家角落" loading="lazy" />
    </section>
    <footer class="store-footer">
      <span>拾物 SHIWU</span>
      <p>与好物相遇，与日常相处。</p>
      <small>简单一点，喜欢久一点。</small>
    </footer>
    <nav class="bottom-navigation" aria-label="商城主导航">
      <button class="active" @click="router.push('/')">
        <VanIcon name="home-o" /><span>首页</span></button
      ><button @click="browse()"><VanIcon name="apps-o" /><span>全部商品</span></button
      ><button @click="router.push('/cart')">
        <VanIcon name="shopping-cart-o" /><span>购物车</span></button
      ><button @click="router.push('/profile')"><VanIcon name="user-o" /><span>我的</span></button>
    </nav>
  </main>
</template>
<style scoped>
.home-topic-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}
.home-topic-card {
  min-width: 0;
  color: #334b33;
  text-decoration: none;
}
.home-topic-cover {
  aspect-ratio: 1.6;
  border-radius: 12px;
  overflow: hidden;
  background: #edf1e7;
}
.home-topic-card h3 {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font:
    22px SimSun,
    serif;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.home-topic-card p {
  color: #7b8875;
  font-size: 13px;
  line-height: 1.8;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.topic-error {
  color: #b23f43;
  font-size: 13px;
}
@media (max-width: 760px) {
  .home-topic-grid {
    grid-template-columns: 1fr;
  }
}
.storefront {
  --store-ink: #263e32;
  --store-line: #e9e9df;
  max-width: 1160px;
  min-height: 100dvh;
  margin: 0 auto;
  padding: 0 32px 88px;
  background: #fafaf6;
  color: var(--store-ink);
}
.storefront button {
  font: inherit;
  cursor: pointer;
  border: 0;
  color: inherit;
}
.storefront button:focus-visible,
.storefront a:focus-visible,
.storefront input:focus-visible {
  outline: 2px solid #507762;
  outline-offset: 4px;
}
.store-header {
  display: flex;
  align-items: center;
  gap: 28px;
  height: 98px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--store-ink);
}
.brand-symbol {
  display: grid;
  place-items: center;
  width: 41px;
  height: 45px;
  border: 1px solid #385442;
  border-radius: 2px;
}
.brand-symbol svg {
  width: 28px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.brand-name {
  font-family: 'Noto Serif SC', SimSun, serif;
  font-size: 27px;
  font-weight: 700;
  letter-spacing: 5px;
}
.brand-name > span {
  display: block;
  margin-top: 3px;
  font-family: Georgia, serif;
  font-size: 9px;
  letter-spacing: 4px;
}
.brand-motto {
  padding-left: 25px;
  border-left: 1px solid #d8dbd1;
  color: #8b8f82;
  font-size: 12px;
  letter-spacing: 3px;
}
.account-link {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  color: #465a4a;
  font-size: 12px;
  max-width: 160px;
}
.account-link > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.store-search {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 5px 6px 5px 17px;
  border: 1px solid #e6e8df;
  border-radius: 8px;
  background: #fff;
  height: 46px;
}
.store-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: #344637;
  font: inherit;
  font-size: 13px;
}
.store-search input::placeholder {
  color: #a1a497;
}
.store-search button {
  height: 34px;
  padding: 0 19px;
  background: #315440;
  color: #fff;
  border-radius: 5px;
  font-size: 12px;
  letter-spacing: 2px;
}
.store-tabs {
  display: flex;
  gap: 32px;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 22px 0 18px;
}
.store-tabs button {
  position: relative;
  flex-shrink: 0;
  padding: 0 0 10px;
  background: transparent;
  font-size: 13px;
  color: #85887d;
}
.store-tabs button.selected {
  font-weight: 600;
  color: #2e4d38;
}
.store-tabs button.selected::after {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 15px;
  height: 2px;
  transform: translateX(-50%);
  background: #34573d;
  content: '';
}
.hero-section {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
}
.hero-slide {
  position: relative;
  height: 382px;
  overflow: hidden;
}
.hero-copy {
  position: relative;
  z-index: 2;
  width: 57%;
  padding: 45px 0 0 48px;
}
.section-eyebrow {
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 2.2px;
  color: #8b927f;
}
.hero-copy h1,
.hero-copy h2 {
  margin: 22px 0 16px;
  font-family: 'Noto Serif SC', SimSun, serif;
  font-size: 48px;
  line-height: 1.35;
  font-weight: 500;
  letter-spacing: 5px;
}
.hero-copy h1 span,
.hero-copy h2 span {
  display: block;
}
.hero-copy p {
  margin: 0;
  color: #78806e;
  font-size: 12px;
  line-height: 1.9;
  white-space: pre-line;
}
.text-cta {
  display: inline-flex;
  align-items: center;
  gap: 22px;
  margin-top: 22px;
  padding: 0 0 7px !important;
  border-bottom: 1px solid #7e8c73 !important;
  background: transparent;
  font-size: 12px !important;
  letter-spacing: 1px;
}
.text-cta > span {
  font-size: 19px;
}
.hero-art {
  position: absolute;
  right: -2%;
  bottom: -20px;
  width: 62%;
  height: 110%;
  object-fit: contain;
}
.hero-edition {
  position: absolute;
  right: 24px;
  bottom: 25px;
  font-family: Georgia, serif;
  letter-spacing: 2px;
  font-size: 9px;
  color: #7a806c;
}
.hero-controls {
  position: absolute;
  left: 48px;
  right: 26px;
  bottom: 19px;
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 3;
}
.slide-number {
  font-family: Georgia, serif;
  font-size: 12px;
  color: #435640;
}
.slide-number > span {
  color: #929987;
  font-size: 10px;
}
.slide-progress {
  display: flex;
  gap: 5px;
}
.slide-progress i {
  width: 13px;
  height: 2px;
  background: #c5ccbb;
}
.slide-progress i.active {
  width: 27px;
  background: #586e50;
}
.hero-controls button {
  margin-left: 10px;
  padding: 3px 6px;
  background: transparent;
  font-size: 9px;
  color: #7c856e;
}
.store-values {
  display: flex;
  justify-content: center;
  gap: 48px;
  padding: 18px 0;
  border-bottom: 1px solid var(--store-line);
  font-size: 10px;
  letter-spacing: 1.4px;
  color: #8b9181;
}
.store-values span {
  display: flex;
  align-items: center;
  gap: 7px;
}
.store-values i {
  width: 4px;
  height: 4px;
  transform: rotate(45deg);
  background: #9aa88e;
}
.category-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 20px;
  padding: 29px 35px 33px;
  scroll-margin-top: 18px;
}
.category-grid button {
  display: grid;
  min-width: 0;
  justify-items: center;
  padding: 0;
  background: transparent;
  gap: 10px;
}
.category-image {
  width: 73px;
  height: 73px;
  overflow: hidden;
  border-radius: 50%;
  transition: transform 0.25s;
}
.category-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.category-grid button:hover .category-image {
  transform: translateY(-3px);
}
.category-grid strong {
  font-size: 12px;
  font-weight: 500;
}
.category-grid small {
  color: #9a9c91;
  font-size: 10px;
}
.category-active .category-image {
  outline: 2px solid #829774;
  outline-offset: 4px;
}
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 22px 0 20px;
}
.section-heading h2 {
  display: flex;
  align-items: center;
  gap: 15px;
  margin: 8px 0 0;
  font-family: 'Noto Serif SC', SimSun, serif;
  font-size: 25px;
  letter-spacing: 1px;
  font-weight: 600;
}
.section-heading h2 span {
  font-family: Georgia, serif;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 1px;
  color: #939887;
}
.quiet-link {
  background: transparent;
  font-size: 11px !important;
  color: #829079 !important;
}
.quiet-link > span {
  padding-left: 9px;
}
.discovery-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
.discovery-card {
  position: relative;
  overflow: hidden;
  height: 205px;
  padding: 27px 28px;
  text-align: left;
  border-radius: 8px;
}
.discovery-card > div {
  position: relative;
  z-index: 1;
}
.discovery-natural {
  background: #f0e9dd;
}
.discovery-green {
  background: #e7e9df;
}
.card-label {
  font-size: 10px;
  letter-spacing: 2px;
  color: #85856f;
}
.discovery-card h3 {
  margin: 13px 0 22px;
  font-family: 'Noto Serif SC', SimSun, serif;
  font-size: 25px;
  font-weight: 500;
  letter-spacing: 2px;
  line-height: 1.5;
}
.card-action {
  font-size: 10px;
  letter-spacing: 1px;
  color: #7e846e;
}
.card-action > span {
  padding-left: 12px;
}
.discovery-card img {
  position: absolute;
  right: -2%;
  bottom: -18%;
  width: 53%;
  height: 115%;
  object-fit: contain;
  mix-blend-mode: multiply;
  transition: transform 0.3s;
}
.discovery-card:hover img {
  transform: scale(1.04);
}
.products-section {
  padding-top: 15px;
  scroll-margin-top: 8px;
}
.product-count {
  font-size: 11px;
  color: #9b9d90;
  white-space: nowrap;
}
.product-filters {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  margin: 0 0 22px;
}
.product-filters button {
  padding: 8px 15px;
  border-radius: 3px;
  background: transparent;
  white-space: nowrap;
  font-size: 11px;
  color: #909581;
}
.product-filters button.active {
  background: #e7eddf;
  color: #3a5738;
}
.product-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px 18px;
}
.product-card {
  padding: 0;
  background: transparent;
  text-align: left;
  min-width: 0;
}
.product-image {
  position: relative;
  display: block;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 7px;
  background: #eeece4;
}
.product-image > img {
  display: block;
  width: 100%;
  height: 100%;
  transition: transform 0.4s;
}
.product-card:hover .product-image > img {
  transform: scale(1.04);
}
.product-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 7px;
  background: rgba(255, 255, 255, 0.68);
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 2px;
  font-size: 9px;
  letter-spacing: 0.6px;
  color: #77816b;
}
.product-arrow {
  position: absolute;
  bottom: 12px;
  right: 12px;
  display: grid;
  place-items: center;
  width: 25px;
  height: 25px;
  border-radius: 50%;
  background: #fff8;
  font-size: 18px;
  color: #829078;
}
.product-info {
  display: block;
  padding: 14px 2px 0;
}
.product-info > strong {
  display: block;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.product-description {
  display: block;
  margin-top: 7px;
  font-size: 10px;
  color: #999d90;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.product-price {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin-top: 11px;
  font-family: Georgia, serif;
  font-size: 21px;
  color: #446441;
}
.product-price > small {
  font-family: inherit;
  font-size: 11px;
}
.product-price > span {
  margin-left: 7px;
  color: #a1a293;
  font-family: inherit;
  font-size: 9px;
  letter-spacing: 1px;
}
.no-products {
  display: grid;
  justify-items: center;
  padding: 45px 10px;
  text-align: center;
  color: #8a947d;
}
.no-products h3 {
  margin-bottom: 0;
  font-weight: 500;
}
.no-products p {
  font-size: 13px;
}
.story-section {
  position: relative;
  display: flex;
  min-height: 300px;
  margin-top: 48px;
  background: #eeeee5;
  border-radius: 8px;
  overflow: hidden;
  scroll-margin-top: 18px;
}
.story-copy {
  z-index: 1;
  padding: 35px 35px;
  width: 62%;
}
.story-copy h2 {
  margin: 16px 0;
  font-family: 'Noto Serif SC', SimSun, serif;
  font-weight: 500;
  font-size: 25px;
  letter-spacing: 2px;
  line-height: 1.6;
}
.story-copy p {
  font-size: 11px;
  line-height: 2;
  color: #8b9180;
}
.story-copy .text-cta {
  margin-top: 12px;
  font-size: 10px !important;
}
.story-section > img {
  position: absolute;
  right: -3%;
  bottom: -35px;
  width: 52%;
  height: 110%;
  object-fit: contain;
}
.store-footer {
  padding: 40px 0 35px;
  text-align: center;
}
.store-footer > span {
  font-family: Georgia, SimSun, serif;
  font-size: 15px;
  letter-spacing: 4px;
  color: #607655;
}
.store-footer p {
  margin: 14px 0 6px;
  font-size: 11px;
  letter-spacing: 1px;
  color: #9b9f90;
}
.store-footer small {
  font-size: 9px;
  letter-spacing: 2px;
  color: #b2b5a7;
}
.bottom-navigation {
  position: fixed;
  bottom: 0;
  left: 50%;
  z-index: 20;
  display: flex;
  justify-content: space-around;
  width: min(1160px, 100%);
  padding: 11px 20px calc(12px + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  border-top: 1px solid #e7eadd;
  background: #fffffff2;
  backdrop-filter: blur(16px);
}
.bottom-navigation button {
  display: grid;
  justify-items: center;
  gap: 5px;
  min-width: 58px;
  padding: 0;
  background: none;
  color: #a1a697;
  font-size: 10px;
}
.bottom-navigation .van-icon {
  font-size: 22px;
}
.bottom-navigation button.active {
  color: #365a3f;
}
.product-preview {
  background: #fafaf6;
}
.product-preview article > img {
  width: 100%;
  max-height: 320px;
  object-fit: cover;
}
.preview-copy {
  padding: 26px 28px 36px;
}
.preview-copy h2 {
  font-family: SimSun, serif;
  color: #314932;
  font-size: 24px;
}
.preview-copy p {
  font-size: 13px;
  line-height: 1.9;
  color: #89917d;
}
.preview-price {
  display: block;
  margin: 20px 0;
  color: #3c603d;
  font-family: Georgia, serif;
  font-size: 25px;
  font-weight: 400;
}
.preview-copy button {
  width: 100%;
  padding: 13px 16px;
  background: #35563e;
  color: #fff;
  border-radius: 5px;
  font-size: 13px;
  letter-spacing: 2px;
}
.preview-copy button span {
  padding-left: 20px;
}
@media (min-width: 800px) {
  .store-search {
    max-width: 440px;
    margin: -70px 175px 25px auto;
  }
  .store-header {
    height: 105px;
  }
  .store-tabs {
    justify-content: center;
    padding-top: 17px;
    gap: 50px;
  }
}
@media (max-width: 600px) {
  .storefront {
    padding: 0 18px 76px;
  }
  .store-header {
    height: 80px;
    gap: 13px;
  }
  .brand-symbol {
    width: 34px;
    height: 38px;
  }
  .brand-name {
    font-size: 23px;
    letter-spacing: 4px;
  }
  .brand-name > span {
    font-size: 8px;
    letter-spacing: 3px;
  }
  .brand-motto {
    display: none;
  }
  .account-link {
    font-size: 10px;
    gap: 5px;
    max-width: 140px;
  }
  .store-search {
    height: 43px;
    padding-left: 12px;
    gap: 8px;
  }
  .store-search input {
    font-size: 11px;
  }
  .store-search button {
    padding: 0 13px;
    height: 31px;
    font-size: 11px;
  }
  .store-tabs {
    gap: 25px;
    padding: 19px 0 12px;
  }
  .store-tabs button {
    font-size: 12px;
  }
  .hero-slide {
    height: 305px;
  }
  .hero-copy {
    padding: 28px 0 0 23px;
    width: 68%;
  }
  .hero-copy > .section-eyebrow {
    font-size: 6px;
    letter-spacing: 1.2px;
  }
  .hero-copy h1,
  .hero-copy h2 {
    font-size: 34px;
    margin: 18px 0 13px;
    letter-spacing: 3px;
  }
  .hero-copy p {
    font-size: 9px;
    line-height: 1.9;
  }
  .hero-copy .text-cta {
    margin-top: 19px;
    font-size: 10px !important;
    gap: 13px;
  }
  .hero-art {
    right: -20%;
    bottom: -9px;
    width: 87%;
    height: 100%;
    opacity: 0.96;
  }
  .hero-edition {
    right: 12px;
    bottom: 20px;
    font-size: 6px;
    letter-spacing: 1px;
  }
  .hero-controls {
    left: 23px;
    bottom: 17px;
    right: 10px;
    gap: 9px;
  }
  .hero-controls button {
    font-size: 8px;
  }
  .store-values {
    gap: 22px;
    padding: 15px 0;
    font-size: 8px;
    letter-spacing: 0.7px;
  }
  .store-values span {
    gap: 5px;
  }
  .category-grid {
    gap: 9px;
    padding: 24px 0 20px;
  }
  .category-image {
    width: min(51px, 100%);
    height: auto;
    aspect-ratio: 1;
  }
  .category-grid button {
    gap: 8px;
  }
  .category-grid strong {
    font-size: 10px;
  }
  .category-grid small {
    display: none;
  }
  .section-heading {
    padding-top: 22px;
    padding-bottom: 17px;
  }
  .section-eyebrow {
    font-size: 7px;
    letter-spacing: 1.5px;
  }
  .section-heading h2 {
    font-size: 20px;
    gap: 11px;
    margin-top: 8px;
  }
  .section-heading h2 span {
    font-size: 9px;
  }
  .quiet-link {
    font-size: 9px !important;
  }
  .discovery-grid {
    gap: 10px;
  }
  .discovery-card {
    height: 165px;
    padding: 20px 14px;
  }
  .card-label {
    font-size: 7px;
    letter-spacing: 1px;
  }
  .discovery-card h3 {
    font-size: 20px;
    letter-spacing: 1px;
    margin: 12px 0 17px;
  }
  .card-action {
    font-size: 8px;
    letter-spacing: 0;
  }
  .card-action > span {
    padding-left: 3px;
  }
  .discovery-card img {
    right: -25%;
    width: 92%;
    height: 95%;
    bottom: -24%;
  }
  .products-section {
    padding-top: 10px;
  }
  .product-count {
    font-size: 9px;
  }
  .product-filters {
    gap: 3px;
    margin-bottom: 18px;
  }
  .product-filters button {
    padding: 7px 10px;
    font-size: 10px;
  }
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 23px 12px;
  }
  .product-tag {
    top: 9px;
    left: 9px;
    padding: 3px 5px;
    font-size: 7px;
  }
  .product-arrow {
    right: 9px;
    bottom: 9px;
    width: 22px;
    height: 22px;
    font-size: 16px;
  }
  .product-info {
    padding-top: 12px;
  }
  .product-info > strong {
    font-size: 12px;
  }
  .product-description {
    font-size: 9px;
    margin-top: 6px;
  }
  .product-price {
    font-size: 19px;
    margin-top: 9px;
  }
  .product-price > span {
    font-size: 8px;
  }
  .story-section {
    min-height: 280px;
    margin-top: 32px;
  }
  .story-copy {
    padding: 25px 20px;
    width: 83%;
  }
  .story-copy h2 {
    font-size: 20px;
    letter-spacing: 1px;
  }
  .story-copy p {
    font-size: 9px;
  }
  .story-section > img {
    right: -28%;
    bottom: -19%;
    width: 91%;
    height: 100%;
    opacity: 0.65;
  }
  .story-copy .text-cta {
    font-size: 9px !important;
    margin-top: 8px;
  }
  .bottom-navigation {
    padding-top: 10px;
    padding-bottom: calc(10px + env(safe-area-inset-bottom));
  }
  .store-footer {
    padding: 34px 0 22px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .storefront * {
    scroll-behavior: auto !important;
    transition: none !important;
  }
}
</style>

<style scoped>
.configured-banner {
  position: relative;
  display: block;
  padding: 0;
  width: 100%;
  height: 382px;
  text-align: left;
  background: #e7e9df;
}
.banner-caption {
  position: absolute;
  inset: auto 0 0;
  padding: 50px 32px 60px;
  color: white;
  background: linear-gradient(transparent, #14291d99);
  font-size: 28px;
  font-family: SimSun, serif;
}
.banner-caption small {
  display: block;
  font-family: inherit;
  font-size: 12px;
  margin-top: 12px;
}
.live-categories {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
  gap: 12px;
  margin: 24px 0;
}
.live-categories button {
  background: #f0f2e9;
  border-radius: 10px;
  padding: 19px 10px;
  display: grid;
  justify-items: center;
  gap: 10px;
}
.live-categories button > span {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  background: #e3e8d9;
  border-radius: 50%;
  font-family: SimSun, serif;
  font-size: 22px;
}
.live-categories strong {
  font-size: 12px;
  font-weight: 500;
}
.live-categories small {
  font-size: 9px;
  color: #929c88;
}
@media (max-width: 600px) {
  .configured-banner {
    height: 305px;
  }
  .banner-caption {
    padding: 35px 22px 55px;
    font-size: 23px;
  }
}
</style>
