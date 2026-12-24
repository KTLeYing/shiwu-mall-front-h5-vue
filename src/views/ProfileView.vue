<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Button as VanButton,
  Cell as VanCell,
  CellGroup as VanCellGroup,
  NavBar as VanNavBar,
} from 'vant'
import { useAuthStore } from '@/stores/auth'
import { getRequestErrorMessage } from '@/utils/request'

const auth = useAuthStore()
const router = useRouter()
const busy = ref(false)
const errorMessage = ref('')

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
      <div class="member-avatar">{{ auth.user?.nickname.slice(0, 1) }}</div>
      <span class="eyebrow">SHIWU MEMBER</span>
      <h1>{{ auth.user?.nickname }}</h1>
      <p>很高兴与你再次相遇</p>
    </section>
    <VanCellGroup inset>
      <VanCell title="用户名" :value="auth.user?.username" />
      <VanCell title="会员编号" :value="auth.user?.id" />
      <VanCell title="账号状态" value="已登录" />
      <VanCell title="我的购物车" icon="shopping-cart-o" is-link to="/cart" />
      <VanCell title="我的订单" icon="orders-o" is-link to="/orders" />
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
