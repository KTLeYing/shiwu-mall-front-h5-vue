<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Loading as VanLoading,
  showNotify,
  showConfirmDialog,
  showSuccessToast,
  Popup as VanPopup,
} from 'vant'
import { getOrder, cancelOrder, rebuyOrder, type RebuyItem } from '@/api/order'
import { useAuthStore } from '@/stores/auth'
import RefundPanel from '@/components/RefundPanel.vue'
import {
  getPaymentConfig,
  getPaymentResult,
  mockPayment,
  receiveOrder,
  type Payment,
} from '@/api/payment'
import type { Order } from '@/types/commerce'
import { getRequestErrorMessage } from '@/utils/request'
import { formatMoney } from '@/types/product'
import { formatCommerceTime, utcMillis } from '@/utils/commerce-time'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const rebuyResults = ref<RebuyItem[]>([])
const rebuyVisible = ref(false)
let pendingRebuy: { ownerId: string; orderId: string; storageKey: string } | undefined

/**
 * 结果弹层实际打开后确认展示，才清除网络重试凭据
 */
function acknowledgeRebuy() {
  if (
    pendingRebuy &&
    rebuyVisible.value &&
    auth.user?.id === pendingRebuy.ownerId &&
    String(route.params.id) === pendingRebuy.orderId
  ) {
    sessionStorage.removeItem(pendingRebuy.storageKey)
    pendingRebuy = undefined
  }
}

/**
 * 整单复购按会员与订单保存重试凭据，成功展示后清理
 */
async function rebuy() {
  if (!order.value || busy.value || loading.value || !auth.user) {
    return
  }
  const ownerId = auth.user.id
  const orderId = order.value.id
  const storageKey = `shiwu:rebuy:${ownerId}:${orderId}`
  busy.value = true
  try {
    let requestKey = sessionStorage.getItem(storageKey)
    if (!requestKey || !/^[0-9a-f-]{36}$/.test(requestKey)) {
      requestKey = crypto.randomUUID()
      sessionStorage.setItem(storageKey, requestKey)
    }
    const result = await rebuyOrder(orderId, requestKey)
    if (!disposed && auth.user?.id === ownerId && String(route.params.id) === orderId) {
      rebuyResults.value = result
      pendingRebuy = { ownerId, orderId, storageKey }
      rebuyVisible.value = true
    }
  } catch (error) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  } finally {
    busy.value = false
  }
}
const order = ref<Order | null>(null)
const loading = ref(false)
const busy = ref(false)
const errorMessage = ref('')
const mockEnabled = ref(false)
const payment = ref<Payment | null>(null)
const now = ref(Date.now())
const remaining = computed(() => {
  const expires = utcMillis(order.value?.expiresTime)
  return Number.isFinite(expires) ? Math.max(0, Math.ceil((expires - now.value) / 1000)) : 0
})
const countdown = computed(
  () => `${Math.floor(remaining.value / 60)}分${String(remaining.value % 60).padStart(2, '0')}秒`,
)
let timer: ReturnType<typeof setInterval> | undefined
let disposed = false
let lastRefresh = 0
let generation = 0
async function load() {
  const current = ++generation
  lastRefresh = Date.now()
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getOrder(String(route.params.id))
    if (current === generation) {
      order.value = result
      errorMessage.value = ''
      const paymentResult = await getPaymentResult(result.id)
      if (current === generation) {
        payment.value = paymentResult
      }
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
async function cancel() {
  if (!order.value || busy.value || loading.value) {
    return
  }
  const orderId = order.value.id
  const orderNo = order.value.orderNo
  busy.value = true
  try {
    await showConfirmDialog({
      title: '取消订单',
      message: `确定取消订单 ${orderNo} 吗？取消后预占库存将释放`,
    })
  } catch {
    busy.value = false
    return
  }
  try {
    if (String(route.params.id) !== orderId) {
      return
    }
    await cancelOrder(orderId)
  } catch (error) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  } finally {
    if (String(route.params.id) === orderId) {
      await load()
    }
    busy.value = false
  }
}
async function pay(success: boolean) {
  if (!order.value || busy.value || loading.value || !mockEnabled.value || remaining.value <= 0) {
    return
  }
  const orderId = order.value.id
  const amount = order.value.payAmount
  busy.value = true
  try {
    await showConfirmDialog({
      title: success ? '模拟支付成功' : '模拟支付失败',
      message: `将模拟支付 ¥${formatMoney(amount)} 的${success ? '成功' : '失败'}结果，不产生真实扣款`,
    })
  } catch {
    busy.value = false
    return
  }
  try {
    if (String(route.params.id) !== orderId) {
      return
    }
    const result = await mockPayment(orderId, success)
    if (result.status === 'SUCCESS') {
      showSuccessToast(result.statusDesc)
    } else {
      showNotify({ type: 'danger', message: `${result.statusDesc}，可以重新尝试` })
    }
  } catch (error) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  } finally {
    if (String(route.params.id) === orderId) {
      await load()
    }
    busy.value = false
  }
}

async function receive() {
  if (!order.value || busy.value || loading.value) {
    return
  }
  const orderId = order.value.id
  busy.value = true
  try {
    await showConfirmDialog({
      title: '确认收货',
      message: `请确认订单 ${order.value.orderNo} 的商品已收到且完好`,
    })
  } catch {
    busy.value = false
    return
  }
  try {
    if (String(route.params.id) !== orderId) {
      return
    }
    await receiveOrder(orderId)
    showSuccessToast('订单已完成')
  } catch (error) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  } finally {
    if (String(route.params.id) === orderId) {
      await load()
    }
    busy.value = false
  }
}
watch(
  () => route.params.id,
  () => {
    rebuyVisible.value = false
    rebuyResults.value = []
    pendingRebuy = undefined
    order.value = null
    payment.value = null
    void load()
  },
  { immediate: true },
)
onMounted(async () => {
  try {
    const config = await getPaymentConfig()
    if (disposed) {
      return
    }
    mockEnabled.value = config.mockEnabled
  } catch (error) {
    if (!disposed) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  }
  if (disposed) {
    return
  }
  timer = setInterval(() => {
    now.value = Date.now()
    if (
      order.value?.status === 'PENDING_PAYMENT' &&
      !busy.value &&
      !loading.value &&
      Date.now() - lastRefresh > 15000
    ) {
      void load()
    }
  }, 1000)
})
onUnmounted(() => {
  disposed = true
  generation++
  clearInterval(timer)
})
</script>

<template>
  <main class="commerce-page">
    <VanNavBar
      title="订单详情"
      left-text="我的订单"
      left-arrow
      @click-left="router.push('/orders')"
    />
    <p v-if="errorMessage" class="commerce-error" role="alert">
      {{ errorMessage }} <button class="commerce-link" @click="load">刷新</button>
    </p>
    <div v-if="loading && !order" class="commerce-empty"><VanLoading /></div>
    <template v-if="order"
      ><section class="commerce-intro">
        <small>SHIWU ORDER</small>
        <h1>
          {{
            order.refundStatus === 'REFUNDED'
              ? '已退款'
              : order.refundStatus === 'PENDING'
                ? '退款审核中'
                : order.statusDesc
          }}
        </h1>
        <p class="commerce-order-number">{{ order.orderNo }}</p>
        <p v-if="order.status === 'PENDING_PAYMENT'">
          请在 {{ formatCommerceTime(order.expiresTime) }} 前支付
        </p>
      </section>
      <section v-if="order.status === 'PENDING_PAYMENT'" class="commerce-card">
        <h2>{{ remaining > 0 ? `支付剩余 ${countdown}` : '支付时间已到，等待更新状态' }}</h2>
        <template v-if="mockEnabled"
          ><p class="commerce-note">模拟支付仅用于项目演示，不产生真实扣款</p>
          <p v-if="payment?.status === 'FAILED'" class="commerce-invalid">
            上次模拟支付失败，可以重新尝试
          </p>
          <div class="commerce-actions">
            <VanButton round plain :disabled="busy || loading || remaining <= 0" @click="pay(false)"
              >模拟失败</VanButton
            ><VanButton
              round
              type="primary"
              :disabled="busy || loading || remaining <= 0"
              :loading="busy"
              @click="pay(true)"
              >模拟支付成功</VanButton
            >
          </div></template
        >
        <p v-else class="commerce-note">当前环境未开启模拟支付</p>
      </section>
      <section v-if="payment?.status === 'SUCCESS'" class="commerce-card">
        <h2>{{ payment.statusDesc }}</h2>
        <p>支付金额 ¥ {{ formatMoney(payment.amount) }}</p>
        <p class="commerce-muted">{{ formatCommerceTime(payment.createTime) }}</p>
      </section>
      <RefundPanel :order="order" :disabled="busy || loading" @changed="load" />
      <section class="commerce-card">
        <h2>收货信息</h2>
        <div class="commerce-row">
          <strong>{{ order.recipient }}</strong><span>{{ order.phone }}</span>
        </div>
        <p>{{ order.addressText }}</p>
      </section>
      <section class="commerce-card">
        <h2>订单好物</h2>
        <VanButton
          size="small"
          round
          plain
          type="primary"
          :disabled="loading"
          :loading="busy"
          @click="rebuy"
          >整单再次购买</VanButton
        >
        <div v-for="item in order.items" :key="item.id ?? item.skuId" class="commerce-item">
          <img :src="item.coverUrl" :alt="item.name" class="commerce-image" />
          <div class="commerce-item-content">
            <h3>{{ item.name }}</h3>
            <button class="commerce-link" @click="router.push(`/products/${item.productId}`)">
              再次购买 ↗
            </button>
            <p>
              {{ item.skuName || '默认规格' }} · ¥ {{ formatMoney(item.price) }} ×
              {{ item.quantity }}
            </p>
            <strong class="commerce-price">¥ {{ formatMoney(item.amount) }}</strong>
          </div>
        </div>
        <div class="commerce-row">
          <p>运费</p>
          <span>¥ {{ formatMoney(order.shippingAmount) }}</span>
        </div>
        <div class="commerce-row">
          <strong>实付 / 应付金额</strong
          ><strong class="commerce-price">¥ {{ formatMoney(order.payAmount) }}</strong>
        </div>
        <div v-if="order.discountAmount" class="commerce-row">
          <p>{{ order.couponName || '优惠券减免' }}</p>
          <span>− ¥ {{ formatMoney(order.discountAmount) }}</span>
        </div>
        <p v-if="order.remark" class="commerce-snapshot">备注：{{ order.remark }}</p>
      </section>
      <section v-if="order.carrier" class="commerce-card">
        <h2>物流信息</h2>
        <p>{{ order.carrier }} · {{ order.trackingNo }}</p>
        <p class="commerce-muted">发货时间 {{ formatCommerceTime(order.shippedTime) }}</p>
      </section>
      <section class="commerce-card">
        <h2>订单进度</h2>
        <div v-for="operation in order.operations" :key="operation.id" style="margin-bottom: 18px">
          <p>{{ operation.description }}</p>
          <small class="commerce-muted">{{ formatCommerceTime(operation.createTime) }}</small>
        </div>
        <p class="commerce-muted">创建时间 {{ formatCommerceTime(order.createTime) }}</p>
      </section>
      <footer class="commerce-fixed">
        <VanButton
          v-if="order.status === 'COMPLETED'"
          round
          type="primary"
          @click="router.push(`/orders/${order.id}/review`)"
          >去评价</VanButton
        >
        <VanButton plain round :disabled="busy || loading" @click="load">刷新状态</VanButton
        ><VanButton
          v-if="order.status === 'PENDING_PAYMENT'"
          plain
          round
          :loading="busy"
          @click="cancel"
          >取消订单</VanButton
        ><VanButton
          v-else-if="order.status === 'SHIPPED'"
          round
          type="primary"
          :loading="busy"
          :disabled="loading"
          @click="receive"
          >确认收货</VanButton
        >
        <VanButton v-else round type="primary" @click="router.push('/products')"
          >继续逛逛</VanButton
        >
      </footer></template
    >
    <VanPopup
      @opened="acknowledgeRebuy"
      v-model:show="rebuyVisible"
      position="bottom"
      round
      closeable
      :style="{ maxHeight: '75vh', padding: '24px 18px' }"
    >
      <h2>再次购买结果</h2>
      <p>
        成功
        {{ rebuyResults.filter((item) => item.code === 0).length }} 项；价格与库存按当前商品为准
      </p>
      <div v-for="item in rebuyResults" :key="item.skuId" class="commerce-card">
        <strong>{{ item.name }} × {{ item.quantity }}</strong>
        <p :class="item.code ? 'form-error' : 'commerce-muted'">
          {{ item.code === 0 ? '已加入购物车' : item.message }}
        </p>
      </div>
      <VanButton round block type="primary" @click="router.push('/cart')">前往购物车</VanButton>
    </VanPopup>
  </main>
</template>
