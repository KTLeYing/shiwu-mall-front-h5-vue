<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NavBar as VanNavBar, Icon as VanIcon, Loading as VanLoading, showNotify } from 'vant'
import {
  getHotSearches,
  getSearchHistory,
  recordSearch,
  removeSearch,
  clearSearchHistory,
  getSearchSuggestions,
  type SearchKeyword,
  type SearchSuggestion,
} from '@/api/search'
import {
  normalizeSearchKeyword,
  validSearchKeyword,
  readGuestSearches,
  writeGuestSearches,
  createSuggestionSearch,
} from '@/utils/search-history'
import { useAuthStore } from '@/stores/auth'
import { getRequestErrorMessage } from '@/utils/request'
const auth = useAuthStore(),
  router = useRouter()
const route = useRoute()
const keyword = ref(typeof route.query.keyword === 'string' ? route.query.keyword : ''),
  hot = ref<SearchKeyword[]>([]),
  history = ref<SearchKeyword[]>([]),
  suggestions = ref<SearchSuggestion[]>([])
const loading = ref(false),
  suggesting = ref(false),
  busy = ref(false),
  errorMessage = ref(''),
  suggestionError = ref('')
let alive = true,
  generation = 0,
  composing = false
const suggestionSearch = createSuggestionSearch(getSearchSuggestions, (state) => {
  suggestions.value = state.items
  suggesting.value = state.loading
  suggestionError.value = state.error ? getRequestErrorMessage(state.error) : ''
})
watch(
  keyword,
  (value) => {
    if (!composing) {
      suggestionSearch.update(value)
    }
  },
  { immediate: true },
)
function startComposition() {
  composing = true
  suggestionSearch.update('')
}
function endComposition() {
  composing = false
  suggestionSearch.update(keyword.value)
}
function suggestionKeyword(name: string) {
  return Array.from(normalizeSearchKeyword(name)).slice(0, 64).join('')
}
function guestHistory() {
  return readGuestSearches().map((value) => ({ id: `guest:${value}`, keyword: value }))
}
async function load() {
  const current = ++generation,
    owner = auth.user?.id
  history.value = owner ? [] : guestHistory()
  hot.value = []
  errorMessage.value = ''
  loading.value = true
  const [hotResult, recentResult] = await Promise.allSettled([
    getHotSearches(),
    owner ? getSearchHistory() : Promise.resolve(guestHistory()),
  ])
  if (!alive || current !== generation || owner !== auth.user?.id) {
    return
  }
  if (hotResult.status === 'fulfilled') {
    hot.value = hotResult.value
  } else {
    errorMessage.value = getRequestErrorMessage(hotResult.reason)
  }
  if (recentResult.status === 'fulfilled') {
    history.value = owner ? recentResult.value : guestHistory()
  } else {
    errorMessage.value = getRequestErrorMessage(recentResult.reason)
  }
  loading.value = false
}
async function search(value = keyword.value) {
  const normalized = normalizeSearchKeyword(value),
    owner = auth.user?.id
  if (busy.value) {
    return
  }
  if (!validSearchKeyword(normalized)) {
    showNotify({ type: 'danger', message: '请输入1—64个字符的搜索词' })
    return
  }
  busy.value = true
  try {
    if (owner) {
      await recordSearch(normalized)
    } else {
      writeGuestSearches([normalized, ...readGuestSearches()])
    }
  } catch {
    if (alive) {
      showNotify({ type: 'warning', message: '搜索记录未保存，仍可查看搜索结果' })
    }
  } finally {
    busy.value = false
  }
  if (alive) {
    await router.push({ path: '/products', query: { keyword: normalized } })
  }
}
async function remove(item?: SearchKeyword) {
  if (busy.value) {
    return
  }
  const owner = auth.user?.id
  busy.value = true
  try {
    if (owner) {
      if (item) {
        await removeSearch(item.id)
      } else {
        await clearSearchHistory()
      }
    } else {
      writeGuestSearches(item ? readGuestSearches().filter((value) => value !== item.keyword) : [])
    }
    if (alive && owner === auth.user?.id) {
      await load()
    }
  } catch (error) {
    if (alive) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  } finally {
    busy.value = false
  }
}
watch(() => auth.user?.id, load, { immediate: true })
onBeforeUnmount(() => {
  alive = false
  generation++
  suggestionSearch.dispose()
})
</script>
<template>
  <main class="mobile-page search-page">
    <VanNavBar title="发现好物" left-text="首页" left-arrow @click-left="router.push('/')" />
    <section class="search-intro">
      <span class="eyebrow">FIND A LITTLE JOY</span>
      <h1>喜欢的，就在日常里。</h1>
    </section>
    <form class="search-box" role="search" @submit.prevent="search()">
      <VanIcon name="search" /><input
        v-model="keyword"
        aria-label="搜索商品"
        placeholder="搜索一件喜欢的好物"
        type="search"
        maxlength="128"
        autocomplete="off"
        @compositionstart="startComposition"
        @compositionend="endComposition"
      />
      <button type="submit" :disabled="busy">搜索</button>
    </form>
    <section v-if="keyword.trim()" class="search-section">
      <h2>搜索建议</h2>
      <VanLoading v-if="suggesting" size="18" />
      <p v-else-if="suggestionError" class="search-error" role="alert">
        {{ suggestionError }} <button @click="suggestionSearch.update(keyword)">重试</button>
      </p>
      <ul v-else-if="suggestions.length" class="suggestions">
        <li v-for="item in suggestions" :key="item.productId">
          <button :disabled="busy" @click="search(suggestionKeyword(item.name))">
            <VanIcon name="search" /> {{ item.name }} <span>↗</span>
          </button>
        </li>
      </ul>
      <p v-else class="search-muted">
        {{ validSearchKeyword(keyword) ? '暂无匹配建议，点击搜索查看结果' : '搜索词最多64个字符' }}
      </p>
    </section>
    <template v-else>
      <div v-if="loading" class="search-section"><VanLoading size="20" /></div>
      <p v-if="errorMessage" class="search-error" role="alert">
        {{ errorMessage }} <button :disabled="busy" @click="load">重新加载</button>
      </p>
      <section class="search-section">
        <header>
          <h2>最近搜索</h2>
          <button v-if="history.length" :disabled="busy" @click="remove()">清空</button>
        </header>
        <div v-if="history.length" class="keyword-list">
          <span v-for="item in history" :key="item.id" class="keyword"
            ><button :disabled="busy" @click="search(item.keyword)">{{ item.keyword }}</button
            ><button
              :aria-label="`移除搜索词${item.keyword}`"
              :disabled="busy"
              @click="remove(item)"
            >
              ×
            </button></span
          >
        </div>
        <p v-else class="search-muted">还没有搜索记录，试着搜一件心仪的好物</p>
      </section>
      <section class="search-section">
        <header>
          <h2>热门搜索</h2>
          <span class="eyebrow">TRENDING NOW</span>
        </header>
        <div class="hot-list">
          <button
            v-for="(item, index) in hot"
            :key="item.id"
            :disabled="busy"
            @click="search(item.keyword)"
          >
            <span>{{ String(index + 1).padStart(2, '0') }}</span>{{ item.keyword }}<small>↗</small>
          </button>
        </div>
        <p v-if="!hot.length && !loading" class="search-muted">更多好物，等你发现</p>
      </section>
    </template>
  </main>
</template>
<style scoped>
.search-intro {
  padding: 28px 24px 12px;
}
.search-intro h1 {
  font:
    24px SimSun,
    serif;
  margin: 18px 0;
}
.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 20px;
  padding: 12px 16px;
  border: 1px solid #dce5dc;
  border-radius: 28px;
  background: #fff;
}
.search-box input {
  min-width: 0;
  flex: 1;
  width: 100%;
  border: 0;
  outline: 0;
  background: transparent;
}
.search-page button {
  border: 0;
  background: transparent;
  color: #496e53;
  cursor: pointer;
}
.search-page button:disabled {
  opacity: 0.5;
  cursor: wait;
}
.search-section {
  padding: 20px 24px;
}
.search-section header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.search-section h2 {
  font-size: 16px;
  font-weight: 500;
  margin: 8px 0 18px;
}
.keyword-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.keyword {
  display: inline-flex;
  max-width: 100%;
  border-radius: 22px;
  background: #edf1e9;
  padding: 8px;
}
.keyword button:first-child {
  overflow-wrap: anywhere;
  text-align: left;
}
.search-muted {
  color: #8a9587;
  font-size: 13px;
  line-height: 1.8;
}
.suggestions {
  list-style: none;
  padding: 0;
}
.suggestions button {
  width: 100%;
  text-align: left;
  padding: 15px 0;
  border-bottom: 1px solid #edf1e9;
  overflow-wrap: anywhere;
}
.suggestions span,
.hot-list small {
  margin-left: auto;
}
.hot-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 20px;
}
.hot-list button {
  display: flex;
  gap: 12px;
  text-align: left;
  padding: 10px 0;
  overflow-wrap: anywhere;
  min-width: 0;
}
.hot-list button > span {
  color: #9caa91;
}
.search-error {
  padding: 12px 24px;
  color: #b23f43;
  font-size: 13px;
}
</style>
