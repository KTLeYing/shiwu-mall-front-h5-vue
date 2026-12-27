<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Field as VanField,
  Loading as VanLoading,
  showNotify,
} from 'vant'
import { getCart } from '@/api/cart'
import { getAddresses } from '@/api/address'
import { getProduct } from '@/api/product'
import { productSkus } from '@/utils/product-skus'
import { createOrder, previewOrder } from '@/api/order'
import type { CheckoutInput, OrderPreview, Address } from '@/types/commerce'
import { getRequestErrorMessage } from '@/utils/request'
import { formatMoney } from '@/types/product'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/utils/api-response'
import { completeCheckoutNavigation } from '@/utils/checkout-navigation'
import CouponSelector from '@/components/CouponSelector.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const preview = ref<OrderPreview | null>(null)
const address = ref<Address | null>(null)
const loading = ref(false)
const busy = ref(false)
const errorMessage = ref('')
const remark = ref('')
const input = ref<CheckoutInput | null>(null)
const pending = ref<CheckoutInput | null>(null)
const canRecheck = ref(false)
const completedId = ref('')
const selectedCouponId = ref('')
const couponTotal = ref(0)
let generation = 0
let disposed = false
const storageKey = computed(() => `shiwu:checkout:${auth.user?.id ?? ''}`)

function restorePending() {
  completedId.value = ''
  try {
    const raw = sessionStorage.getItem(storageKey.value)
    if (!raw) {
      pending.value = null
      return
    }
    const saved = JSON.parse(raw) as CheckoutInput & { completedOrderId?: string }
    if (
      typeof saved.completedOrderId === 'string' &&
      /^[1-9]\d{0,18}$/.test(saved.completedOrderId)
    ) {
      completedId.value = saved.completedOrderId
      pending.value = null
      return
    }
    pending.value =
      saved &&
      typeof saved.requestKey === 'string' &&
      Array.isArray(saved.items) &&
      typeof saved.addressId === 'string'
        ? saved
        : null
  } catch {
    pending.value = null
  }
}

async function load() {
  const current = ++generation
  loading.value = true
  errorMessage.value = ''
  preview.value = null
  restorePending()
  if (pending.value || completedId.value) {
    loading.value = false
    return
  }
  try {
    const addresses = await getAddresses()
    const chosen =
      addresses.find((item) => item.id === route.query.addressId) ??
      addresses.find((item) => item.isDefault) ??
      addresses[0] ??
      null
    if (current !== generation) {
      return
    }
    address.value = chosen
    if (!chosen) {
      return
    }
    const body: CheckoutInput = {
      addressId: chosen.id,
      items: [],
      cartItemIds: [],
      remark: remark.value,
      couponId: selectedCouponId.value || undefined,
    }
    if (typeof route.query.cartIds === 'string' && route.query.cartIds) {
      const ids = [...new Set(route.query.cartIds.split(','))]
      const cart = await getCart()
      const selected = cart.items.filter((item) => ids.includes(item.id))
      if (
        selected.length !== ids.length ||
        selected.some((item) => !item.valid || !item.selected)
      ) {
        throw new Error('购物车已变化，请返回购物车重新选择')
      }
      body.cartItemIds = ids
      body.items = selected.map((item) => ({ skuId: item.skuId, quantity: item.quantity }))
    } else if (typeof route.query.productId === 'string') {
      const product = await getProduct(route.query.productId)
      const quantity = Number(route.query.quantity ?? 1)
      const selected = productSkus(product).find(
        (item) => item.id === route.query.skuId && item.status === 1,
      )
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99 || !selected) {
        throw new Error('购买信息已变化，请返回商品详情重新选择')
      }
      body.items = [{ skuId: selected!.id, quantity }]
    } else {
      throw new Error('请选择需要购买的商品')
    }
    const result = await previewOrder(body)
    if (current === generation) {
      address.value = result.address
      body.addressVersion = result.address.version
      input.value = body
      preview.value = result
      couponTotal.value = result.totalAmount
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

function chooseAddress() {
  if (busy.value || pending.value) {
    return
  }
  void router.push({ path: '/addresses', query: { select: '1', back: route.fullPath } })
}

function chooseCoupon(id: string) {
  if (busy.value || pending.value || completedId.value) {
    return
  }
  selectedCouponId.value = id
  void load()
}

async function submit() {
  if (busy.value || loading.value || (!pending.value && (!preview.value || !input.value))) {
    return
  }
  busy.value = true
  canRecheck.value = false
  const checkoutStorageKey = storageKey.value
  const ownerId = auth.user?.id
  const submittedPath = route.fullPath
  const body = pending.value ?? {
    ...input.value!,
    remark: remark.value.trim(),
    expectedAmount: preview.value!.payAmount,
    requestKey: crypto.randomUUID(),
  }
  // 提交前保存原请求，网络超时或刷新后使用同一幂等键查询提交结果
  pending.value = body
  try {
    sessionStorage.setItem(checkoutStorageKey, JSON.stringify(body))
    const id = await createOrder(body)
    completedId.value = id
    sessionStorage.setItem(checkoutStorageKey, JSON.stringify({ ...body, completedOrderId: id }))
    if (auth.user?.id === ownerId && !disposed && route.fullPath === submittedPath) {
      await completeCheckoutNavigation(router, id, () => {
        if (auth.user?.id === ownerId) {
          sessionStorage.removeItem(checkoutStorageKey)
          pending.value = null
        }
      })
    }
  } catch (error) {
    canRecheck.value = error instanceof ApiError && error.code > 0
    errorMessage.value = getRequestErrorMessage(error)
    showNotify({ type: 'danger', message: errorMessage.value })
  } finally {
    busy.value = false
  }
}

function recheck() {
  // 明确业务失败可以重新试算；网络不确定结果优先用原请求重试，避免重复下单
  if (busy.value || !canRecheck.value) {
    return
  }
  sessionStorage.removeItem(storageKey.value)
  pending.value = null
  void load()
}
async function viewCreated() {
  if (!completedId.value || busy.value) {
    return
  }
  busy.value = true
  const checkoutStorageKey = storageKey.value
  const ownerId = auth.user?.id
  const orderId = completedId.value
  try {
    await completeCheckoutNavigation(router, orderId, () => {
      if (auth.user?.id === ownerId) {
        sessionStorage.removeItem(checkoutStorageKey)
      }
    })
  } catch (error) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  } finally {
    busy.value = false
  }
}
watch(() => route.fullPath, load, { immediate: true })
onBeforeUnmount(() => {
  disposed = true
  generation++
})
</script>

<template>
  <main class="commerce-page">
    <VanNavBar title="确认订单" left-text="返回" left-arrow @click-left="router.back()" />
    <section class="commerce-intro">
      <small>ONE STEP CLOSER</small>
      <h1>好物，准备出发。</h1>
      <p>请确认收货信息与商品金额</p>
    </section>
    <div v-if="errorMessage" class="commerce-error" role="alert">{{ errorMessage }}</div>
    <section v-if="completedId" class="commerce-card">
      <h2>订单已创建</h2>
      <p>订单已经提交成功，可以继续查看进度</p>
      <VanButton round type="primary" :loading="busy" @click="viewCreated">查看订单</VanButton>
    </section>
    <section v-else-if="pending" class="commerce-card">
      <h2>确认上次提交结果</h2>
      <p>为避免重复下单，将使用原请求重新确认。请先点击“确认提交结果”。</p>
      <VanButton round type="primary" :loading="busy" @click="submit">确认提交结果</VanButton>
      <p class="commerce-note">
        如明确提示商品、库存或价格变化，请重新试算；网络超时请优先确认原提交结果
      </p>
      <VanButton
        v-if="errorMessage && canRecheck"
        size="small"
        plain
        :disabled="busy"
        @click="recheck"
        >重新试算</VanButton
      >
    </section>
    <section v-else>
      <div class="commerce-card">
        <button class="commerce-list-button" @click="chooseAddress">
          <template v-if="address"
            ><div class="commerce-row">
              <strong>{{ address.recipient }}</strong><span>{{ address.phone }}</span>
            </div>
            <p>
              {{ address.province }} {{ address.city }} {{ address.district }}
              {{ address.detailAddress }}
            </p>
            <span class="commerce-muted">更换地址 ↗</span></template
          ><template v-else
            ><h2>＋ 添加收货地址</h2>
            <p>先添加地址，再确认商品金额</p></template
          >
        </button>
      </div>
      <div v-if="loading" class="commerce-empty"><VanLoading>正在确认价格与库存</VanLoading></div>
      <CouponSelector
        v-if="address && couponTotal > 0"
        :total-amount="couponTotal"
        :model-value="selectedCouponId"
        :disabled="busy || loading"
        @update:model-value="chooseCoupon"
      />
      <template v-if="preview"
        ><section class="commerce-card">
          <h2>这次选择的好物</h2>
          <div v-for="item in preview.items" :key="item.skuId" class="commerce-item">
            <img :src="item.coverUrl" :alt="item.name" class="commerce-image" />
            <div class="commerce-item-content">
              <h3>{{ item.name }}</h3>
              <p>{{ item.skuName || '默认规格' }} × {{ item.quantity }}</p>
              <strong class="commerce-price">¥ {{ formatMoney(item.amount) }}</strong>
            </div>
          </div>
        </section>
        <section class="commerce-card">
          <VanField
            v-model="remark"
            label="买家备注"
            maxlength="256"
            show-word-limit
            type="textarea"
            placeholder="选填，可填写需要注意的事项"
          />
          <div class="commerce-row">
            <p>商品金额</p>
            <span>¥ {{ formatMoney(preview.totalAmount) }}</span>
          </div>
          <div v-if="preview.discountAmount" class="commerce-row">
            <p>优惠券减免</p>
            <span>− ¥ {{ formatMoney(preview.discountAmount) }}</span>
          </div>
          <div class="commerce-row">
            <p>运费</p>
            <span>{{
              preview.shippingAmount ? `¥ ${formatMoney(preview.shippingAmount)}` : '包邮'
            }}</span>
          </div>
          <p class="commerce-note">下单后预占库存，请在30分钟内完成支付</p>
        </section>
        <footer class="commerce-fixed">
          <div>
            <span class="commerce-muted">应付</span
            ><strong class="commerce-price"> ¥ {{ formatMoney(preview.payAmount) }}</strong>
          </div>
          <VanButton round type="primary" :disabled="loading" :loading="busy" @click="submit"
            >提交订单</VanButton
          >
        </footer></template
      >
      <div v-else-if="errorMessage" class="form-actions">
        <VanButton block plain round @click="load">重新确认</VanButton>
      </div>
    </section>
  </main>
</template>
