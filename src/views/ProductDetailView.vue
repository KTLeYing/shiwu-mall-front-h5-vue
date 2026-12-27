<script setup lang="ts">
import { ref, watch, computed, onBeforeUnmount } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  Icon as VanIcon,
  Image as VanImage,
  Swipe as VanSwipe,
  SwipeItem as VanSwipeItem,
  Skeleton as VanSkeleton,
  showImagePreview,
  showFailToast,
  Stepper as VanStepper,
  Button as VanButton,
  showNotify,
  showSuccessToast,
} from 'vant'
import { addCart } from '@/api/cart'
import { useAuthStore } from '@/stores/auth'
import { getProduct } from '@/api/product'
import { formatMoney, type Product, type ProductSku } from '@/types/product'
import ProductSkuSelector from '@/components/ProductSkuSelector.vue'
import ProductEngagementBar from '@/components/ProductEngagementBar.vue'
import ProductReviews from '@/components/ProductReviews.vue'
import { getRequestErrorMessage } from '@/utils/request'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const quantity = ref(1)
const adding = ref(false)
const product = ref<Product | null>(null)
const sku = ref<ProductSku | null>(null)
const currentPrice = computed(() => sku.value?.price ?? product.value?.price ?? 0)
const currentStock = computed(() => sku.value?.stock ?? 0)
function changeSku(value: ProductSku | null) {
  sku.value = value
  quantity.value = 1
}
const loading = ref(false)
const errorMessage = ref('')
let generation = 0
async function load() {
  const current = ++generation
  loading.value = true
  errorMessage.value = ''
  product.value = null
  sku.value = null
  quantity.value = 1
  try {
    const result = await getProduct(String(route.params.id))
    if (current === generation) {
      product.value = result
    }
  } catch (error: unknown) {
    if (current === generation) {
      errorMessage.value = getRequestErrorMessage(error)
      showFailToast(errorMessage.value)
    }
  } finally {
    if (current === generation) {
      loading.value = false
    }
  }
}
function preview(index: number) {
  if (product.value) {
    showImagePreview({
      images: product.value.images.map((image) => image.url),
      startPosition: index,
      closeable: true,
    })
  }
}

async function addToCart() {
  if (!product.value || !sku.value || sku.value.stock < quantity.value || adding.value) {
    return
  }
  if (!auth.authenticated) {
    await router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  adding.value = true
  try {
    await addCart(sku.value.id, quantity.value)
    showSuccessToast('已加入购物车')
  } catch (error) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  } finally {
    adding.value = false
  }
}

function buyNow() {
  if (product.value && sku.value && sku.value.stock >= quantity.value) {
    void router.push({
      path: '/checkout',
      query: { skuId: sku.value.id, productId: product.value.id, quantity: quantity.value },
    })
  }
}
watch(() => route.params.id, load, { immediate: true })
onBeforeUnmount(() => {
  generation++
})
</script>

<template>
  <main class="detail-page">
    <header class="detail-header">
      <button
        @click="router.options.history.state.back ? router.back() : router.push('/products')"
        aria-label="返回商品列表"
      >
        <VanIcon name="arrow-left" /></button
      ><RouterLink to="/">拾物 <small>SHIWU</small></RouterLink
      ><RouterLink to="/profile" aria-label="个人中心"><VanIcon name="user-o" /></RouterLink>
    </header>
    <VanSkeleton v-if="loading" title :row="10" style="padding: 30px" />
    <div v-else-if="errorMessage" class="detail-error">
      <VanIcon name="warning-o" size="40" />
      <h1>这件好物暂时无法查看</h1>
      <p>{{ errorMessage }}</p>
      <button @click="load">重新加载</button><RouterLink to="/products">看看其他商品 ↗</RouterLink>
    </div>
    <template v-else-if="product"
      ><div class="detail-layout">
        <section class="detail-gallery" aria-label="商品图片">
          <VanSwipe :autoplay="0" indicator-color="#31543b"
            ><VanSwipeItem v-for="(image, index) in product.images" :key="image.id"
              ><button
                class="detail-picture"
                :aria-label="`放大查看第 ${index + 1} 张图片`"
                @click="preview(index)"
              >
                <VanImage
                  :src="image.url"
                  :alt="`${product.name} 第 ${index + 1} 张`"
                  width="100%"
                  height="100%"
                  fit="contain"
                  ><template #error>图片加载失败</template></VanImage
                >
              </button></VanSwipeItem
            ></VanSwipe
          ><span class="gallery-note">{{ product.images.length }} 张图片 · 左右滑动，点击放大</span>
        </section>
        <section class="detail-overview">
          <RouterLink
            :to="{ path: '/products', query: { categoryId: product.categoryId } }"
            class="detail-category"
            >{{ product.categoryName }} ↗</RouterLink
          >
          <h1>{{ product.name }}</h1>
          <ProductEngagementBar :product-id="product.id" />
          <p class="detail-subtitle">{{ product.subtitle }}</p>
          <strong class="detail-price"><small>¥</small> {{ formatMoney(currentPrice) }}</strong>
          <ProductSkuSelector :product="product" :disabled="adding" @change="changeSku" />
          <div class="detail-facts">
            <span
              >规格 <strong>{{ sku?.name ?? '请选择规格' }}</strong></span
            ><span
              >库存
              <strong>{{
                !sku ? '请先选择规格' : currentStock > 0 ? `${currentStock} 件` : '暂时售罄'
              }}</strong></span
            >
          </div>
          <div class="commerce-row" style="margin-top: 24px">
            <span>购买数量</span
            ><VanStepper
              v-model="quantity"
              :min="1"
              :max="Math.max(1, Math.min(99, currentStock))"
              :disabled="!currentStock || adding"
              aria-label="购买数量"
            />
          </div>
          <div class="commerce-actions">
            <VanButton
              round
              plain
              type="primary"
              :disabled="!currentStock || adding"
              :loading="adding"
              @click="addToCart"
              >加入购物车</VanButton
            ><VanButton round type="primary" :disabled="!currentStock || adding" @click="buyNow"
              >立即购买</VanButton
            >
          </div>
          <RouterLink to="/cart" class="commerce-link" style="display: block; text-align: right"
            >查看购物车 ↗</RouterLink
          >
          <div class="detail-service">
            <VanIcon name="flower-o" />
            <p>认真选择，慢慢喜欢。<br /><small>让恰好的设计，陪伴你的日常。</small></p>
          </div>
        </section>
      </div>
      <section class="detail-description">
        <span>THE DETAILS</span>
        <h2>关于这件好物</h2>
        <p>{{ product.description }}</p>
      </section>
      <ProductReviews :product-id="product.id" />
      <div class="detail-bottom">
        <RouterLink to="/products">继续发现日常好物 <span>↗</span></RouterLink>
      </div>
    </template>
  </main>
</template>

<style scoped>
.detail-page {
  max-width: 1000px;
  min-height: 100dvh;
  margin: auto;
  color: #2c4b36;
  background: #fafaf6;
}
.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 72px;
  border-bottom: 1px solid #e5e9dc;
}
.detail-header > a:nth-child(2) {
  font-family: SimSun, serif;
  font-size: 23px;
  letter-spacing: 5px;
}
.detail-header small {
  font-family: Georgia, serif;
  font-size: 9px;
  letter-spacing: 2px;
}
.detail-header button {
  background: none;
  border: 0;
  color: inherit;
  font-size: 20px;
  cursor: pointer;
}
.detail-layout {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 38px;
  padding: 30px 24px;
}
.detail-gallery {
  min-width: 0;
}
.detail-picture {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  background: #f0f2e9;
  cursor: zoom-in;
  border-radius: 12px;
  overflow: hidden;
}
.gallery-note {
  display: block;
  text-align: center;
  margin-top: 14px;
  color: #a0ac92;
  font-size: 10px;
  letter-spacing: 1px;
}
.detail-overview {
  padding: 20px 0;
}
.detail-category {
  font-size: 11px;
  color: #9aa48c;
}
.detail-overview h1 {
  font-family: SimSun, serif;
  font-weight: 500;
  font-size: 30px;
  line-height: 1.55;
  margin: 17px 0 14px;
}
.detail-subtitle {
  font-size: 13px;
  line-height: 1.9;
  color: #99a18e;
}
.detail-price {
  display: block;
  font-family: Georgia, serif;
  font-size: 37px;
  font-weight: 400;
  margin: 28px 0;
}
.detail-price small {
  font-size: 18px;
}
.detail-facts {
  border-top: 1px solid #e4e8db;
  border-bottom: 1px solid #e4e8db;
  padding: 20px 0;
  display: grid;
  gap: 16px;
  font-size: 12px;
}
.detail-facts span {
  display: flex;
  gap: 28px;
  color: #99a28c;
}
.detail-facts strong {
  font-weight: 400;
  color: #52684a;
}
.detail-service {
  display: flex;
  align-items: center;
  gap: 14px;
  color: #7d9670;
  margin-top: 23px;
}
.detail-service .van-icon {
  font-size: 25px;
}
.detail-service p {
  font-size: 12px;
  line-height: 1.9;
}
.detail-service small {
  color: #a0ae94;
  font-size: 10px;
}
.detail-description {
  padding: 30px 30px 50px;
  border-top: 1px solid #e4e8da;
}
.detail-description > span {
  font-size: 9px;
  letter-spacing: 2px;
  color: #99ab8a;
}
.detail-description h2 {
  font-family: SimSun, serif;
  font-size: 24px;
  font-weight: 500;
  margin: 16px 0 25px;
}
.detail-description > p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 14px;
  line-height: 2.1;
  color: #7c8a71;
}
.detail-bottom {
  padding: 0 25px 35px;
}
.detail-bottom a {
  display: flex;
  justify-content: space-between;
  padding: 18px 24px;
  border: 1px solid #dce4d2;
  border-radius: 8px;
  font-size: 13px;
}
.detail-error {
  display: grid;
  justify-items: center;
  gap: 15px;
  padding: 90px 20px;
  color: #93a383;
  text-align: center;
}
.detail-error h1 {
  font-size: 20px;
  font-weight: 400;
}
.detail-error p {
  font-size: 13px;
}
.detail-error button {
  border: 0;
  background: #35583f;
  color: white;
  border-radius: 5px;
  padding: 12px 25px;
  cursor: pointer;
}
.detail-error a {
  font-size: 12px;
}
@media (max-width: 650px) {
  .detail-layout {
    grid-template-columns: 1fr;
    gap: 6px;
    padding: 18px;
  }
  .detail-overview {
    padding: 20px 8px;
  }
  .detail-overview h1 {
    font-size: 27px;
  }
  .detail-header {
    height: 60px;
    padding: 0 18px;
  }
  .detail-description {
    padding: 28px 25px 40px;
  }
}
</style>
