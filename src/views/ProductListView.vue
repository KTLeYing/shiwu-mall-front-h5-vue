<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Icon as VanIcon, Image as VanImage, Skeleton as VanSkeleton, showFailToast } from 'vant'
import { getCategories, getProducts } from '@/api/product'
import { formatMoney, type Category, type Product } from '@/types/product'
import { getRequestErrorMessage } from '@/utils/request'

const route = useRoute()
const router = useRouter()
const categories = ref<Category[]>([])
const products = ref<Product[]>([])
const filters = reactive({ keyword: '', categoryId: '', sort: 'NEWEST', minYuan: '', maxYuan: '' })
const page = ref(1)
const total = ref(0)
const loading = ref(false)
const errorMessage = ref('')
let generation = 0

/**
 * 搜索条件写入地址栏，刷新及返回页面时保留筛选
 */
async function search() {
  const amounts = [filters.minYuan, filters.maxYuan]
  if (
    amounts.some(
      (value) =>
        value && (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(value) || Number(value) > 10000000),
    )
  ) {
    showFailToast('请输入最多两位小数的有效价格')
    return
  }
  if (filters.minYuan && filters.maxYuan && Number(filters.minYuan) > Number(filters.maxYuan)) {
    showFailToast('最高价格不能小于最低价格')
    return
  }
  await router.replace({
    path: '/products',
    query: {
      keyword: filters.keyword || undefined,
      categoryId: filters.categoryId || undefined,
      sort: filters.sort,
      minYuan: filters.minYuan || undefined,
      maxYuan: filters.maxYuan || undefined,
    },
  })
}
async function reset() {
  Object.assign(filters, { keyword: '', categoryId: '', sort: 'NEWEST', minYuan: '', maxYuan: '' })
  await router.replace('/products')
}

/**
 * 分页加载真实商品，条件变化后不追加旧响应
 */
async function load(more = false) {
  const current = ++generation
  const nextPage = more ? page.value + 1 : 1
  if (!more) {
    products.value = []
    page.value = 1
    total.value = 0
  }
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getProducts({
      keyword: filters.keyword,
      categoryId: filters.categoryId,
      sort: filters.sort,
      page: nextPage,
      pageSize: 12,
      minPrice: filters.minYuan ? Math.round(Number(filters.minYuan) * 100) : undefined,
      maxPrice: filters.maxYuan ? Math.round(Number(filters.maxYuan) * 100) : undefined,
    })
    if (current === generation) {
      products.value = more ? [...products.value, ...result.records] : result.records
      total.value = result.total
      page.value = nextPage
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
watch(
  () => route.query,
  (query) => {
    Object.assign(filters, {
      keyword: typeof query.keyword === 'string' ? query.keyword : '',
      categoryId: typeof query.categoryId === 'string' ? query.categoryId : '',
      sort: ['NEWEST', 'PRICE_ASC', 'PRICE_DESC'].includes(String(query.sort))
        ? String(query.sort)
        : 'NEWEST',
      minYuan: typeof query.minYuan === 'string' ? query.minYuan : '',
      maxYuan: typeof query.maxYuan === 'string' ? query.maxYuan : '',
    })
    void load()
  },
  { immediate: true },
)
onMounted(async () => {
  try {
    categories.value = await getCategories()
  } catch (error: unknown) {
    showFailToast(getRequestErrorMessage(error))
  }
})
</script>

<template>
  <main class="catalog-page">
    <header class="catalog-header">
      <RouterLink to="/" aria-label="返回首页"><VanIcon name="arrow-left" /> 拾物</RouterLink
      ><span>日常好物</span><RouterLink to="/profile"><VanIcon name="user-o" /></RouterLink>
    </header>
    <section class="catalog-intro">
      <span>FIND YOUR EVERYDAY FAVORITES</span>
      <h1>每一件，都有喜欢的理由。</h1>
      <p>在日常里，发现刚刚好的小美好。</p>
    </section>
    <RouterLink class="reset-link" to="/search" style="margin: 0 24px"
      >搜索建议 / 最近搜索</RouterLink
    >
    <form class="catalog-filters" @submit.prevent="search">
      <div class="search-field">
        <VanIcon name="search" /><input
          v-model="filters.keyword"
          placeholder="搜索商品名称"
          aria-label="商品名称"
          maxlength="128"
        /><button type="submit">搜索</button>
      </div>
      <div class="filter-row">
        <select v-model="filters.categoryId" aria-label="商品分类" @change="search">
          <option value="">全部分类</option>
          <option v-for="category in categories" :key="category.id" :value="category.id">
            {{ category.parentId === '0' ? '' : ' · ' }}{{ category.name }}
          </option>
        </select>
        <select v-model="filters.sort" aria-label="商品排序" @change="search">
          <option value="NEWEST">综合排序</option>
          <option value="PRICE_ASC">价格从低到高</option>
          <option value="PRICE_DESC">价格从高到低</option></select
        ><button type="button" class="reset-link" @click="reset">重置</button>
      </div>
      <div class="price-range">
        <span>价格区间</span
        ><input
          v-model="filters.minYuan"
          inputmode="decimal"
          placeholder="最低 ¥"
          aria-label="最低价格"
          maxlength="12"
        /><span>—</span
        ><input
          v-model="filters.maxYuan"
          inputmode="decimal"
          placeholder="最高 ¥"
          aria-label="最高价格"
          maxlength="12"
        /><button type="submit">确定</button>
      </div>
    </form>
    <div class="catalog-count">{{ total }} 件好物 <span>SHIWU COLLECTION</span></div>
    <VanSkeleton v-if="loading && !products.length" title :row="6" />
    <div v-if="products.length" class="catalog-grid">
      <RouterLink
        v-for="product in products"
        :key="product.id"
        :to="`/products/${product.id}`"
        class="catalog-card"
        ><div class="catalog-image">
          <VanImage
            :src="product.coverUrl"
            :alt="product.name"
            width="100%"
            height="100%"
            fit="cover"
            ><template #error>图片暂缺</template></VanImage
          ><span v-if="product.stock === 0" class="sold-out">暂时售罄</span>
        </div>
        <small>{{ product.categoryName }}</small>
        <h2>{{ product.name }}</h2>
        <p>{{ product.subtitle }}</p>
        <strong>¥ {{ formatMoney(product.price) }}</strong></RouterLink
      >
    </div>
    <div v-if="errorMessage" class="catalog-empty" role="alert">
      <VanIcon name="warning-o" size="32" />
      <p>{{ errorMessage }}</p>
      <button @click="load(products.length > 0)">重新加载</button>
    </div>
    <div v-else-if="!loading && !products.length" class="catalog-empty">
      <VanIcon name="bag-o" size="40" />
      <h2>还没有找到这件好物</h2>
      <p>换个关键词，或看看其他分类。</p>
      <button @click="reset">看看全部商品</button>
    </div>
    <div v-else-if="products.length" class="catalog-more">
      <button v-if="products.length < total" :disabled="loading" @click="load(true)">
        {{ loading ? '加载中…' : '加载更多好物 ↓' }}</button><span v-else>已经逛完全部好物了</span>
    </div>
    <footer class="catalog-foot">拾物 SHIWU · 与日常相处</footer>
  </main>
</template>

<style scoped>
.catalog-page {
  max-width: 1000px;
  min-height: 100dvh;
  margin: auto;
  padding: 0 24px 35px;
  background: #fafaf6;
  color: #2e4c38;
}
.catalog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 72px;
  border-bottom: 1px solid #e8ebdf;
  font-size: 14px;
}
.catalog-header > span {
  font-size: 12px;
  letter-spacing: 3px;
}
.catalog-intro {
  padding: 35px 0 24px;
}
.catalog-intro > span {
  font-size: 9px;
  letter-spacing: 2px;
  color: #8c9c83;
}
.catalog-intro h1 {
  font-family: SimSun, serif;
  font-size: 29px;
  font-weight: 500;
}
.catalog-intro p {
  color: #929c88;
  font-size: 12px;
}
.catalog-filters {
  padding: 16px;
  border: 1px solid #e5e9dd;
  background: #fff;
  border-radius: 12px;
}
.search-field {
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid #e8ebdf;
  padding-bottom: 12px;
}
.search-field input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: none;
  font: inherit;
  font-size: 13px;
}
.catalog-page button {
  border: 0;
  border-radius: 5px;
  padding: 8px 14px;
  color: white;
  background: #35583f;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
}
.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
}
.filter-row select {
  border: 0;
  border-radius: 5px;
  background: #f2f5ee;
  color: #4c6349;
  padding: 9px;
  max-width: 42%;
  font-size: 12px;
}
.filter-row .reset-link {
  margin-left: auto;
  background: none;
  color: #84937c;
}
.price-range {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  font-size: 11px;
  color: #8a977f;
}
.price-range input {
  width: 85px;
  min-width: 0;
  padding: 8px;
  border: 1px solid #e5e9dd;
  border-radius: 5px;
  font-size: 12px;
}
.price-range button {
  padding: 7px 10px;
  background: #edf2e6;
  color: #4c6846;
}
.catalog-count {
  display: flex;
  justify-content: space-between;
  padding: 24px 0 18px;
  font-size: 12px;
}
.catalog-count span {
  font-size: 8px;
  color: #a1ab97;
  letter-spacing: 2px;
}
.catalog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 28px 20px;
}
.catalog-card {
  min-width: 0;
}
.catalog-image {
  position: relative;
  aspect-ratio: 1;
  border-radius: 9px;
  overflow: hidden;
  background: #eef1e7;
}
.catalog-card > small {
  display: block;
  color: #939f88;
  margin-top: 14px;
  font-size: 10px;
}
.catalog-card h2 {
  font-size: 14px;
  font-weight: 500;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.catalog-card p {
  color: #9ba58f;
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.catalog-card > strong {
  font-family: Georgia, serif;
  font-size: 22px;
  font-weight: 400;
}
.sold-out {
  position: absolute;
  bottom: 10px;
  right: 10px;
  padding: 5px 9px;
  background: #ffffffdf;
  border-radius: 4px;
  font-size: 11px;
}
.catalog-empty {
  display: grid;
  justify-items: center;
  text-align: center;
  padding: 60px 10px;
  color: #899a7e;
}
.catalog-empty h2 {
  font-size: 18px;
  font-weight: 400;
}
.catalog-empty p {
  font-size: 13px;
}
.catalog-more {
  display: grid;
  place-items: center;
  padding: 38px;
  color: #9eaa91;
  font-size: 12px;
}
.catalog-more button {
  background: transparent;
  color: #496d43;
  border: 1px solid #dce4d1;
  padding: 12px 28px;
}
.catalog-foot {
  padding: 30px;
  text-align: center;
  font-size: 10px;
  letter-spacing: 3px;
  color: #b0b8a3;
}
@media (max-width: 600px) {
  .catalog-page {
    padding: 0 18px 20px;
  }
  .catalog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 25px 13px;
  }
  .catalog-intro h1 {
    font-size: 24px;
  }
  .price-range input {
    width: 70px;
  }
  .catalog-card h2 {
    font-size: 12px;
  }
}
</style>
