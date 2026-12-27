<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Tabs as VanTabs,
  Tab as VanTab,
  Loading as VanLoading,
  showNotify,
} from 'vant'
import { getOrders, getOrderOptions } from '@/api/order'
import type { Order, EnumOption } from '@/types/commerce'
import { formatMoney } from '@/types/product'
import { formatCommerceTime } from '@/utils/commerce-time'
import { getRequestErrorMessage } from '@/utils/request'

const router = useRouter()
const orders = ref<Order[]>([])
const options = ref<EnumOption[]>([])
const status = ref('')
const page = ref(1)
const total = ref(0)
const loading = ref(false)
const errorMessage = ref('')
function changePage(delta: number) {
  if (loading.value) {
    return
  }
  page.value += delta
  void load()
}
let generation = 0
async function load(reset = false) {
  if (reset) {
    page.value = 1
  }
  const current = ++generation
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getOrders(page.value, status.value)
    if (current === generation) {
      orders.value = result.records
      total.value = result.total
    }
  } catch (error) {
    if (current === generation) {
      errorMessage.value = getRequestErrorMessage(error)
      showNotify({ type: 'danger', message: errorMessage.value })
    }
  } finally {
    if (current === generation) {
      loading.value = false
    }
  }
}
async function init() {
  try {
    options.value = await getOrderOptions()
  } catch (error) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  }
  await load(true)
}
onMounted(init)
</script>

<template>
  <main class="commerce-page">
    <VanNavBar
      title="我的订单"
      left-text="我的"
      left-arrow
      @click-left="router.push('/profile')"
      right-text="首页"
      @click-right="router.push('/')"
    />
    <section class="commerce-intro">
      <small>YOUR SHIWU MOMENTS</small>
      <h1>每一份期待，都有回应。</h1>
      <p>查看订单进度，等待喜欢的好物到来</p>
    </section>
    <VanTabs
      v-model:active="status"
      class="commerce-sticky-tabs"
      color="#3b6145"
      @change="load(true)"
      ><VanTab title="全部" name="" /><VanTab
        v-for="option in options"
        :key="option.code"
        :title="option.desc"
        :name="option.code"
    /></VanTabs>
    <p v-if="errorMessage" class="commerce-error" role="alert">
      {{ errorMessage }} <button class="commerce-link" @click="load()">重试</button>
    </p>
    <div v-if="loading" class="commerce-empty"><VanLoading /></div>
    <section v-else-if="!orders.length && !errorMessage" class="commerce-empty">
      <h2>这里还没有订单</h2>
      <p>发现一件好物，为日常添一点喜欢</p>
      <VanButton round type="primary" @click="router.push('/products')">去逛逛</VanButton>
    </section>
    <section v-for="order in orders" v-else :key="order.id" class="commerce-card">
      <button class="commerce-list-button" @click="router.push(`/orders/${order.id}`)">
        <div class="commerce-row">
          <span class="commerce-order-number">{{ order.orderNo }}</span><strong
            class="commerce-status"
            >{{
              order.refundStatus === 'REFUNDED'
                ? '已退款'
                : order.refundStatus === 'PENDING'
                  ? '退款审核中'
                  : order.statusDesc
            }}</strong
          >
        </div>
        <div v-for="item in order.items" :key="item.skuId" class="commerce-item">
          <img :src="item.coverUrl" :alt="item.name" class="commerce-image" />
          <div class="commerce-item-content">
            <h3>{{ item.name }}</h3>
            <p>{{ item.skuName || '默认规格' }} × {{ item.quantity }}</p>
            <strong>¥ {{ formatMoney(item.amount) }}</strong>
          </div>
        </div>
        <div class="commerce-row">
          <small class="commerce-muted">{{ formatCommerceTime(order.createTime) }}</small><span
            >实付/应付
            <strong class="commerce-price">¥ {{ formatMoney(order.payAmount) }}</strong></span
          >
        </div>
        <p class="commerce-muted" style="text-align: right">查看订单详情 ↗</p>
      </button>
    </section>
    <div v-if="total > 10" class="commerce-toolbar">
      <VanButton plain round size="small" :disabled="loading || page <= 1" @click="changePage(-1)"
        >上一页</VanButton
      ><span class="commerce-muted">{{ page }} / {{ Math.ceil(total / 10) }}</span
      ><VanButton
        plain
        round
        size="small"
        :disabled="loading || page * 10 >= total"
        @click="changePage(1)"
        >下一页</VanButton
      >
    </div>
  </main>
</template>
