<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Checkbox as VanCheckbox,
  Stepper as VanStepper,
  Loading as VanLoading,
  showNotify,
  showConfirmDialog,
} from 'vant'
import { getCart, updateCart, selectCart, removeCart } from '@/api/cart'
import { formatMoney } from '@/types/product'
import type { Cart, CartItem } from '@/types/commerce'
import { getRequestErrorMessage } from '@/utils/request'

const router = useRouter()
const cart = ref<Cart>({ items: [], selectedAmount: 0, selectedQuantity: 0, totalQuantity: 0 })
const loading = ref(true)
const busy = ref(false)
const errorMessage = ref('')
let loadGeneration = 0
const validItems = computed(() => cart.value.items.filter((item) => item.valid))
const allSelected = computed(
  () => validItems.value.length > 0 && validItems.value.every((item) => item.selected),
)
const selectedItems = computed(() => cart.value.items.filter((item) => item.selected && item.valid))

async function load() {
  const generation = ++loadGeneration
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await getCart()
    if (generation === loadGeneration) {
      cart.value = result
    }
  } catch (error) {
    if (generation !== loadGeneration) {
      return
    }
    errorMessage.value = getRequestErrorMessage(error)
    showNotify({ type: 'danger', message: errorMessage.value })
  } finally {
    if (generation === loadGeneration) {
      loading.value = false
    }
  }
}

async function mutate(action: () => Promise<unknown>) {
  if (busy.value || loading.value) {
    return
  }
  busy.value = true
  try {
    await action()
  } catch (error) {
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  } finally {
    await load()
    busy.value = false
  }
}

function changeQuantity(item: CartItem, value: number | string) {
  const quantity = Number(value)
  if (quantity !== item.quantity) {
    void mutate(() => updateCart(item, quantity))
  }
}

async function remove(item: CartItem) {
  try {
    await showConfirmDialog({ title: '移出购物车', message: `确定移除“${item.name}”吗？` })
  } catch {
    return
  }
  await mutate(() => removeCart([item.id]))
}

function checkout() {
  if (busy.value || !selectedItems.value.length) {
    return
  }
  void router.push({
    path: '/checkout',
    query: { cartIds: selectedItems.value.map((item) => item.id).join(',') },
  })
}
onMounted(load)
</script>

<template>
  <main class="commerce-page">
    <VanNavBar
      title="购物车"
      left-text="继续逛逛"
      left-arrow
      @click-left="router.push('/products')"
      right-text="我的"
      @click-right="router.push('/profile')"
    />
    <section class="commerce-intro">
      <small>YOUR EVERYDAY COLLECTION</small>
      <h1>喜欢的，先放在这里。</h1>
      <p>共 {{ cart.totalQuantity }} 件好物，慢慢挑选你的日常</p>
    </section>
    <div v-if="errorMessage" class="commerce-error" role="alert">
      {{ errorMessage }} <button class="commerce-link" @click="load">重试</button>
    </div>
    <div v-if="loading && !cart.items.length" class="commerce-empty">
      <VanLoading>正在整理好物</VanLoading>
    </div>
    <section v-else-if="!cart.items.length && !errorMessage" class="commerce-empty">
      <h2>购物车还空着</h2>
      <p>一杯茶、一束光，发现让生活更好的小物</p>
      <VanButton round type="primary" @click="router.push('/products')">去发现好物</VanButton>
    </section>
    <section v-else class="commerce-card">
      <div v-for="item in cart.items" :key="`${item.id}-${item.version}`" class="commerce-item">
        <VanCheckbox
          :model-value="item.selected && item.valid"
          :disabled="busy || !item.valid"
          :aria-label="`选择${item.name}`"
          @update:model-value="(value) => mutate(() => selectCart([item.id], Boolean(value)))"
        />
        <RouterLink :to="`/products/${item.productId}`"
          ><img v-if="item.coverUrl" :src="item.coverUrl" :alt="item.name" class="commerce-image" />
          <div v-else class="commerce-image"
        /></RouterLink>
        <div class="commerce-item-content">
          <h3>{{ item.name }}</h3>
          <span class="commerce-muted">{{ item.skuName || '默认规格' }}</span>
          <p v-if="!item.valid" class="commerce-invalid">{{ item.invalidReason }}</p>
          <button
            v-if="!item.valid && item.stock > 0 && item.quantity > item.stock"
            class="commerce-link"
            :disabled="busy"
            @click="mutate(() => updateCart(item, Math.min(99, item.stock)))"
          >
            调整为 {{ Math.min(99, item.stock) }} 件
          </button>
          <div class="commerce-row wrap">
            <strong class="commerce-price">¥ {{ formatMoney(item.price) }}</strong
            ><VanStepper
              :model-value="item.quantity"
              :min="1"
              :max="Math.max(1, Math.min(99, item.stock))"
              :disabled="busy || !item.valid"
              :aria-label="`${item.name}数量`"
              @change="(value) => changeQuantity(item, value)"
            />
          </div>
          <div class="commerce-actions">
            <button class="commerce-link" :disabled="busy" @click="remove(item)">移除</button>
          </div>
        </div>
      </div>
      <p class="commerce-note">价格、库存以下单时的服务端确认结果为准</p>
    </section>
    <footer v-if="cart.items.length" class="commerce-fixed">
      <VanCheckbox
        :model-value="allSelected"
        :disabled="busy || !validItems.length"
        @update:model-value="
          (value) =>
            mutate(() =>
              selectCart(
                validItems.map((item) => item.id),
                Boolean(value),
              ),
            )
        "
        >全选</VanCheckbox
      >
      <div>
        <small class="commerce-muted">合计</small
        ><strong class="commerce-price"> ¥ {{ formatMoney(cart.selectedAmount) }}</strong>
      </div>
      <VanButton round type="primary" :disabled="busy || !selectedItems.length" @click="checkout"
        >去结算（{{ cart.selectedQuantity }}）</VanButton
      >
    </footer>
  </main>
</template>
