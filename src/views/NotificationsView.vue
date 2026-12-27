<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Loading as VanLoading,
  Tag as VanTag,
  Tabs as VanTabs,
  Tab as VanTab,
  Empty as VanEmpty,
  showNotify,
} from 'vant'
import {
  getNotices,
  getUnreadCount,
  readNotice,
  readAllNotices,
  type MemberNotice,
} from '@/api/notification'
import { getRequestErrorMessage } from '@/utils/request'
import { formatCommerceTime } from '@/utils/commerce-time'
const router = useRouter()
const rows = ref<MemberNotice[]>([])
const tab = ref(0)
const page = ref(1)
const total = ref(0)
const unread = ref(0)
const loading = ref(false)
const busy = ref(false)
const errorMessage = ref('')
const retryPage = ref(1)
const hasLoaded = ref(false)
let disposed = false,
  generation = 0
async function load(targetPage = page.value) {
  const current = ++generation
  retryPage.value = targetPage
  errorMessage.value = ''
  loading.value = true
  try {
    const [result, count] = await Promise.all([
      getNotices(targetPage, tab.value === 1),
      getUnreadCount(),
    ])
    if (!disposed && current === generation) {
      const lastPage = Math.max(1, Math.ceil(result.total / 10))
      if (targetPage > lastPage) {
        await load(lastPage)
        return
      }
      rows.value = result.records
      page.value = targetPage
      total.value = result.total
      unread.value = count
      hasLoaded.value = true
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
function search() {
  void load(1)
}
async function open(item: MemberNotice, navigate: boolean) {
  if (busy.value) {
    return
  }
  busy.value = true
  try {
    if (!item.read) {
      await readNotice(item.id)
    }
    if (disposed) {
      return
    }
    if (navigate && /^[1-9][0-9]{0,18}$/.test(item.orderId)) {
      await router.push('/orders/' + item.orderId)
    } else {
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
async function markAll() {
  if (busy.value || !unread.value) {
    return
  }
  busy.value = true
  try {
    await readAllNotices()
    if (!disposed) {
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
function turn(direction: number) {
  void load(page.value + direction)
}
onMounted(load)
onBeforeUnmount(() => {
  disposed = true
  generation++
})
</script>
<template>
  <main class="mobile-page">
    <VanNavBar
      title="消息中心"
      left-arrow
      left-text="个人中心"
      @click-left="router.push('/profile')"
    />
    <section class="notice-heading">
      <div>
        <span class="eyebrow">YOUR UPDATES</span>
        <h1>每一步，都有回音</h1>
        <p>{{ hasLoaded ? `${unread} 条未读消息` : '发货与退款处理动态' }}</p>
      </div>
      <VanButton
        size="small"
        round
        :disabled="!unread || busy || loading || !!errorMessage"
        @click="markAll"
        >全部已读</VanButton
      >
    </section>
    <VanTabs v-model:active="tab" @change="search"
      ><VanTab title="全部消息" /><VanTab title="未读消息"
    /></VanTabs>
    <div v-if="loading" class="form-actions"><VanLoading /></div>
    <div v-else-if="errorMessage" class="form-actions" role="alert">
      <p class="form-error">{{ errorMessage }}</p>
      <VanButton round block @click="load(retryPage)">重新加载消息</VanButton>
    </div>
    <VanEmpty v-else-if="!rows.length" description="暂无消息" />
    <section v-else class="notice-list">
      <article v-for="item in rows" :key="item.id" class="commerce-card">
        <div class="notice-row">
          <VanTag :type="item.read ? 'default' : 'primary'">{{
            item.read ? '已读' : '未读'
          }}</VanTag><small>{{ item.typeDesc }} · {{ formatCommerceTime(item.createTime) }}</small>
        </div>
        <h2>{{ item.title }}</h2>
        <p class="notice-content">{{ item.content }}</p>
        <div class="notice-row">
          <VanButton
            v-if="!item.read"
            size="small"
            plain
            round
            :disabled="busy"
            @click="open(item, false)"
            >标为已读</VanButton
          ><VanButton
            v-if="item.orderId"
            size="small"
            round
            type="primary"
            :disabled="busy"
            @click="open(item, true)"
            >查看订单</VanButton
          >
        </div>
      </article>
    </section>
    <div v-if="!errorMessage && !loading" class="notice-pages">
      <VanButton size="small" :disabled="page === 1 || loading || busy" @click="turn(-1)"
        >上一页</VanButton
      ><span>第 {{ page }} 页 · 共 {{ total }} 条</span
      ><VanButton size="small" :disabled="page * 10 >= total || loading || busy" @click="turn(1)"
        >下一页</VanButton
      >
    </div>
  </main>
</template>
<style scoped>
.notice-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 25px 18px;
  gap: 12px;
}
.notice-heading h1 {
  font-size: 24px;
  line-height: 1.4;
}
.notice-heading p {
  color: var(--van-gray-6);
}
.notice-list {
  padding: 16px;
}
.notice-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.notice-row small {
  color: var(--van-gray-6);
}
.notice-content {
  white-space: pre-wrap;
  line-height: 1.8;
}
.notice-pages {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  padding: 20px 8px;
  font-size: 13px;
}
</style>
