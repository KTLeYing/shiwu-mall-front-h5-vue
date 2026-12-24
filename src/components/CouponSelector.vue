<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { Cell as VanCell, Popup as VanPopup, Button as VanButton, showNotify } from 'vant'
import { getMyCoupons, type MemberCoupon } from '@/api/coupon'
import { formatMoney } from '@/types/product'
import { getRequestErrorMessage } from '@/utils/request'
const props = defineProps<{ totalAmount: number; modelValue: string; disabled: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [id: string] }>()
const coupons = ref<MemberCoupon[]>([]),
  visible = ref(false),
  loading = ref(false)
let disposed = false,
  generation = 0
const eligible = computed(() =>
  coupons.value.filter(
    (item) => item.status === 'AVAILABLE' && item.thresholdAmount <= props.totalAmount,
  ),
)
const selected = computed(() => coupons.value.find((item) => item.id === props.modelValue))
async function load() {
  const current = ++generation
  loading.value = true
  try {
    const result = await getMyCoupons()
    if (!disposed && current === generation) {
      coupons.value = result
    }
  } catch (error) {
    if (!disposed && current === generation) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  } finally {
    if (!disposed && current === generation) {
      loading.value = false
    }
  }
}
function choose(id: string) {
  if (props.disabled) {
    return
  }
  visible.value = false
  emit('update:modelValue', id)
}
function open() {
  if (props.disabled) {
    return
  }
  visible.value = true
  void load()
}
onMounted(load)
onBeforeUnmount(() => {
  disposed = true
  generation++
})
</script>
<template>
  <section class="commerce-card">
    <VanCell
      title="优惠券"
      :value="
        selected
          ? `减 ¥ ${formatMoney(selected.discountAmount)}`
          : modelValue
            ? '已选券，请重新确认'
            : eligible.length
              ? `${eligible.length}张可用`
              : '不使用优惠券'
      "
      is-link
      :disabled="disabled"
      @click="open"
    />
    <p class="commerce-note">一单限用一张，最终优惠以服务端试算为准</p>
    <VanPopup v-model:show="visible" round position="bottom" closeable
      ><div class="coupon-picker">
        <h2>选择优惠券</h2>
        <p class="commerce-note">按当前商品金额筛选可用券，取消订单释放；退款不退券</p>
        <VanButton block plain round :disabled="disabled" @click="choose('')"
          >不使用优惠券</VanButton
        >
        <p v-if="loading" class="commerce-muted">正在读取券包…</p>
        <p v-else-if="!eligible.length" class="commerce-muted">暂无满足门槛的可用券</p>
        <button
          v-for="item in eligible"
          :key="item.id"
          class="coupon-choice"
          :disabled="disabled"
          @click="choose(item.id)"
        >
          <strong>{{ item.name }} · 减¥{{ formatMoney(item.discountAmount) }}</strong
          ><small
            >满¥{{ formatMoney(item.thresholdAmount) }}可用
            {{ modelValue === item.id ? '✓' : '' }}</small
          >
        </button>
      </div></VanPopup
    >
  </section>
</template>
<style scoped>
.coupon-picker {
  padding: 26px 20px 40px;
  max-height: 70dvh;
  overflow: auto;
}
.coupon-choice {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  margin-top: 14px;
  padding: 18px;
  border: 1px solid #e0e7db;
  border-radius: 12px;
  background: #fafbf5;
  text-align: left;
  color: #356b59;
}
.coupon-choice small {
  color: #879080;
}
</style>
