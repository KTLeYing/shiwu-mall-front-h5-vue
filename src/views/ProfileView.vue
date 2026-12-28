<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import {
  Button as VanButton,
  Cell as VanCell,
  CellGroup as VanCellGroup,
  NavBar as VanNavBar,
  showNotify,
} from 'vant'
import { useAuthStore } from '@/stores/auth'
import { getRequestErrorMessage } from '@/utils/request'
import MemberAvatar from '@/components/MemberAvatar.vue'
import { getUnreadCount } from '@/api/notification'

const auth = useAuthStore()
const router = useRouter()
const busy = ref(false)
const errorMessage = ref('')
const unreadCount = ref(0)
let disposed = false
onBeforeUnmount(() => {
  disposed = true
})
onMounted(async () => {
  const owner = auth.user?.id
  try {
    await auth.refreshProfile()
    const count = await getUnreadCount()
    if (!disposed && auth.user?.id === owner) {
      unreadCount.value = count
    }
  } catch (error) {
    if (!disposed && auth.user?.id === owner) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  }
})

/**
 * 退出当前 H5 会话并返回首页
 */
async function logout() {
  if (busy.value) {
    return
  }
  busy.value = true
  errorMessage.value = ''
  try {
    await auth.logout()
    await router.replace('/')
  } catch (error: unknown) {
    errorMessage.value = getRequestErrorMessage(error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="mobile-page">
    <VanNavBar title="个人中心" left-text="首页" left-arrow @click-left="router.push('/')" />
    <section class="member-card">
      <button
        class="member-avatar-link"
        aria-label="编辑头像与资料"
        @click="router.push('/profile/edit')"
      >
        <MemberAvatar
          :key="auth.user?.id"
          :src="auth.user?.avatarUrl"
          :nickname="auth.user?.nickname"
        />
      </button>
      <span class="eyebrow">SHIWU MEMBER</span>
      <h1>{{ auth.user?.nickname }}</h1>
      <p>很高兴与你再次相遇</p>
    </section>
    <VanCellGroup inset>
      <VanCell title="用户名" :value="auth.user?.username" />
      <VanCell title="会员编号" :value="auth.user?.memberNo" />
      <VanCell title="编辑个人资料" icon="edit" is-link to="/profile/edit" />
      <VanCell title="账号安全" icon="shield-o" is-link to="/profile/security" />
      <VanCell
        title="消息中心"
        icon="envelop-o"
        :value="unreadCount ? `${unreadCount} 条未读` : '发货与退款通知'"
        is-link
        to="/notifications"
      />
      <VanCell title="账号状态" value="已登录" />
      <VanCell title="我的购物车" icon="shopping-cart-o" is-link to="/cart" />
      <VanCell title="我的订单" icon="orders-o" is-link to="/orders" />
      <VanCell title="我的收藏" icon="star-o" is-link to="/favorites" />
      <VanCell title="我的评价" icon="comment-o" is-link to="/reviews" />
      <VanCell title="最近浏览" icon="clock-o" is-link to="/history" />
      <VanCell title="我的优惠券" icon="coupon-o" is-link to="/coupons" />
      <VanCell title="收货地址" icon="location-o" is-link to="/addresses" />
    </VanCellGroup>
    <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
    <div class="form-actions">
      <VanButton round block plain type="primary" :loading="busy" :disabled="busy" @click="logout"
        >退出登录</VanButton
      >
    </div>
  </main>
</template>
<style scoped>
.member-avatar-link {
  display: block;
  border: 0;
  background: transparent;
  padding: 0;
  margin: 0 auto 20px;
  cursor: pointer;
}
.member-card h1 {
  overflow-wrap: anywhere;
}
</style>
