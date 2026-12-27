<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Empty as VanEmpty,
  Loading as VanLoading,
  showNotify,
  showConfirmDialog,
} from 'vant'
import {
  getEngagement,
  setFavorite,
  removeHistory,
  clearHistory,
  type EngagementPage,
  type EngagementItem,
} from '@/api/engagement'
import { formatMoney } from '@/types/product'
import { formatCommerceTime } from '@/utils/commerce-time'
import { getRequestErrorMessage } from '@/utils/request'
const route = useRoute(),
  router = useRouter()
const kind = computed(() => (route.path === '/history' ? 'history' : 'favorites'))
const title = computed(() => (kind.value === 'history' ? '最近浏览' : '我的收藏'))
const data = ref<EngagementPage>(),
  page = ref(1),
  loading = ref(false),
  busy = ref(false),
  errorMessage = ref('')
let generation = 0,
  disposed = false
async function load() {
  const current = ++generation
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getEngagement(kind.value, page.value)
    if (current === generation && !disposed) {
      data.value = result
    }
  } catch (error) {
    if (current === generation && !disposed) {
      errorMessage.value = getRequestErrorMessage(error)
      showNotify({ type: 'danger', message: errorMessage.value })
    }
  } finally {
    if (current === generation && !disposed) {
      loading.value = false
    }
  }
}
async function remove(item: EngagementItem) {
  if (busy.value) {
    return
  }
  const currentKind = kind.value
  busy.value = true
  try {
    if (currentKind === 'history') {
      await removeHistory(item.productId)
    } else {
      await setFavorite(item.productId, false)
    }
    if (!disposed && currentKind === kind.value) {
      if (data.value?.records.length === 1 && page.value > 1) {
        page.value--
      }
      await load()
    }
  } catch (error) {
    if (!disposed) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  } finally {
    busy.value = false
  }
}
async function clear() {
  if (busy.value || !data.value?.total) {
    return
  }
  busy.value = true
  try {
    await showConfirmDialog({
      title: '清空浏览记录',
      message: '仅清空当前账号的浏览记录，收藏和订单不受影响',
    })
    if (disposed || kind.value !== 'history') {
      return
    }
    await clearHistory()
    page.value = 1
    await load()
  } catch (error) {
    if (error instanceof Error && !disposed) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  } finally {
    busy.value = false
  }
}
function changePage(delta: number) {
  if (loading.value || busy.value) {
    return
  }
  page.value += delta
  void load()
}
watch(
  kind,
  () => {
    generation++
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
  <main class="commerce-page">
    <VanNavBar
      :title="title"
      left-text="个人中心"
      left-arrow
      @click-left="router.push('/profile')"
      :right-text="kind === 'history' ? '清空' : ''"
      @click-right="clear"
    />
    <section class="commerce-intro">
      <small>YOUR LITTLE COLLECTION</small>
      <h1>{{ kind === 'history' ? '留下，逛过的足迹。' : '喜欢的，慢慢收集。' }}</h1>
      <p>
        {{
          kind === 'history' ? '保留最近100件浏览过的好物' : '收藏的商品会持续更新当前价格与状态'
        }}
      </p>
    </section>
    <p v-if="errorMessage" class="commerce-error">
      {{ errorMessage }} <button @click="load">重试</button>
    </p>
    <div v-if="loading" class="commerce-empty"><VanLoading /></div>
    <VanEmpty
      v-else-if="!data?.records.length"
      :description="kind === 'history' ? '还没有浏览记录' : '还没有收藏的商品'"
    />
    <article v-for="item in data?.records ?? []" :key="item.productId" class="commerce-card">
      <div class="commerce-item">
        <button
          class="engagement-product"
          :disabled="!item.valid"
          @click="router.push(`/products/${item.productId}`)"
        >
          <img v-if="item.coverUrl" :src="item.coverUrl" :alt="item.name" class="commerce-image" />
          <div v-else class="commerce-image" />
          <div>
            <h2>{{ item.name }}</h2>
            <p v-if="item.valid" class="commerce-price">¥ {{ formatMoney(item.price) }} 起</p>
            <p v-else class="commerce-invalid">{{ item.invalidReason || '商品暂不可购买' }}</p>
            <small class="commerce-muted">{{
              formatCommerceTime(item.visitedTime || item.updateTime)
            }}</small>
          </div>
        </button>
      </div>
      <div class="engagement-remove">
        <VanButton size="small" round plain :disabled="busy" @click="remove(item)">{{
          kind === 'history' ? '删除记录' : '取消收藏'
        }}</VanButton>
      </div>
    </article>
    <div v-if="(data?.total ?? 0) > 10" class="commerce-toolbar">
      <VanButton size="small" round plain :disabled="loading || page <= 1" @click="changePage(-1)"
        >上一页</VanButton
      ><span>{{ page }} / {{ Math.ceil((data?.total ?? 0) / 10) }}</span
      ><VanButton
        size="small"
        round
        plain
        :disabled="loading || page * 10 >= (data?.total ?? 0)"
        @click="changePage(1)"
        >下一页</VanButton
      >
    </div>
  </main>
</template>
<style scoped>
.engagement-product {
  display: flex;
  gap: 16px;
  width: 100%;
  border: 0;
  background: none;
  text-align: left;
  color: inherit;
  padding: 0;
}
.engagement-product:disabled {
  opacity: 0.65;
}
.engagement-product h2 {
  font-size: 15px;
  line-height: 1.5;
}
.engagement-remove {
  text-align: right;
  margin-top: 12px;
}
</style>
