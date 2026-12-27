<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Button as VanButton, showNotify } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { getProductState, setFavorite, recordVisit } from '@/api/engagement'
import { getRequestErrorMessage } from '@/utils/request'
const props = defineProps<{ productId: string }>()
const auth = useAuthStore(),
  route = useRoute(),
  router = useRouter()
const favorited = ref(false),
  busy = ref(false),
  ready = ref(false)
let generation = 0,
  disposed = false
async function load() {
  const current = ++generation
  favorited.value = false
  ready.value = false
  if (!auth.authenticated) {
    return
  }
  const id = props.productId
  try {
    const state = await getProductState(id)
    if (current === generation && !disposed) {
      favorited.value = state.favorited
      ready.value = true
    }
  } catch (error) {
    if (current === generation && !disposed) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  }
  if (disposed || current !== generation || !auth.authenticated) {
    return
  }
  try {
    await recordVisit(id)
  } catch {
    if (current === generation && !disposed) {
      showNotify({ type: 'warning', message: '浏览记录暂未保存，可以继续浏览商品' })
    }
  }
}
async function toggle() {
  if (busy.value) {
    return
  }
  if (!auth.authenticated) {
    await router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  if (!ready.value) {
    await load()
    return
  }
  const id = props.productId,
    owner = auth.user?.id,
    current = generation
  busy.value = true
  const desired = !favorited.value
  try {
    await setFavorite(id, desired)
    if (!disposed && current === generation && auth.user?.id === owner) {
      favorited.value = desired
    }
  } catch (error) {
    if (!disposed && current === generation) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  } finally {
    busy.value = false
  }
}
watch(() => [props.productId, auth.user?.id], load, { immediate: true })
onBeforeUnmount(() => {
  disposed = true
  generation++
})
</script>
<template>
  <div class="engagement-actions">
    <VanButton
      size="small"
      round
      plain
      :loading="busy"
      :icon="favorited ? 'star' : 'star-o'"
      @click="toggle"
      >{{
        favorited ? '已收藏' : auth.authenticated && !ready ? '重试收藏状态' : '收藏商品'
      }}</VanButton><router-link to="/favorites">我的收藏 ↗</router-link>
  </div>
</template>
<style scoped>
.engagement-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
}
.engagement-actions > a {
  color: #7b8c7d;
  font-size: 12px;
}
</style>
