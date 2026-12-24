<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import {
  Button as VanButton,
  Popup as VanPopup,
  Form as VanForm,
  Field as VanField,
  showNotify,
  showSuccessToast,
} from 'vant'
import { getRefund, applyRefund, type Refund } from '@/api/refund'
import type { Order } from '@/types/commerce'
import { formatMoney } from '@/types/product'
import { formatCommerceTime } from '@/utils/commerce-time'
import { getRequestErrorMessage } from '@/utils/request'
const props = defineProps<{ order: Order; disabled: boolean }>()
const emit = defineEmits<{ changed: [] }>()
const refund = ref<Refund | null>(null)
const ready = ref(false)
const loading = ref(false)
const busy = ref(false)
const visible = ref(false)
const reason = ref('')
const errorMessage = ref('')
let generation = 0
let disposed = false
const canApply = computed(
  () =>
    ready.value &&
    props.order.status === 'PENDING_SHIPMENT' &&
    (!refund.value || refund.value.status === 'REJECTED'),
)
async function load() {
  const current = ++generation
  const id = props.order.id
  loading.value = true
  ready.value = false
  errorMessage.value = ''
  try {
    const result = await getRefund(id)
    if (current === generation && !disposed) {
      refund.value = result
      ready.value = true
    }
  } catch (error) {
    if (current === generation && !disposed) {
      errorMessage.value = getRequestErrorMessage(error)
    }
  } finally {
    if (current === generation && !disposed) {
      loading.value = false
    }
  }
}
function open() {
  if (!canApply.value || busy.value || props.disabled) {
    return
  }
  reason.value = ''
  visible.value = true
}
async function submit() {
  if (busy.value || !canApply.value || props.disabled || !reason.value.trim()) {
    return
  }
  const id = props.order.id
  busy.value = true
  try {
    await applyRefund(id, reason.value.trim())
    if (props.order.id === id && !disposed) {
      visible.value = false
      showSuccessToast('退款申请已提交')
      await load()
      emit('changed')
    }
  } catch (error) {
    if (props.order.id === id && !disposed) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  } finally {
    busy.value = false
  }
}
watch(
  () => props.order,
  (next, previous) => {
    if (next.id !== previous?.id) {
      refund.value = null
      visible.value = false
    }
    void load()
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  disposed = true
  generation++
})
</script>
<template>
  <section
    v-if="refund || order.status === 'PENDING_SHIPMENT' || errorMessage"
    class="commerce-card"
  >
    <h2>{{ refund?.statusDesc ?? '售后服务' }}</h2>
    <p v-if="errorMessage" class="commerce-invalid">{{ errorMessage }}</p>
    <template v-if="refund"
      ><p>退款金额 ¥ {{ formatMoney(refund.amount) }}</p>
      <p>申请原因：{{ refund.reason }}</p>
      <p v-if="refund.reviewReason">审核说明：{{ refund.reviewReason }}</p>
      <p v-if="refund.status === 'PENDING'" class="commerce-note">
        申请审核期间暂停发货，请等待后台处理
      </p>
      <p v-if="refund.status === 'REFUNDED'" class="commerce-note">
        模拟退款已完成，不产生真实资金流转；使用的优惠券不退回
      </p>
      <div v-for="item in refund.operations" :key="item.id" class="refund-operation">
        <p>{{ item.description }}</p>
        <small class="commerce-muted">{{ formatCommerceTime(item.createTime) }}</small>
      </div></template
    >
    <p v-else class="commerce-note">已支付、未发货的订单可申请整单退款</p>
    <div class="commerce-actions">
      <VanButton v-if="canApply" round plain :disabled="disabled || busy" @click="open">{{
        refund?.status === 'REJECTED' ? '重新申请退款' : '申请退款'
      }}</VanButton
      ><VanButton size="small" round plain :loading="loading" :disabled="busy" @click="load"
        >刷新售后进度</VanButton
      >
    </div>
    <VanPopup
      v-model:show="visible"
      position="bottom"
      round
      :close-on-click-overlay="!busy"
      :closeable="!busy"
      ><div class="refund-form">
        <h2>申请整单退款</h2>
        <p class="commerce-note">退款金额 ¥ {{ formatMoney(order.payAmount) }}，当前为模拟退款</p>
        <VanForm @submit="submit"
          ><VanField
            v-model="reason"
            name="reason"
            label="退款原因"
            required
            type="textarea"
            maxlength="256"
            show-word-limit
            :disabled="busy"
            :rules="[{ validator: (value: string) => !!value.trim(), message: '请填写退款原因' }]"
            placeholder="请简单说明退款原因"
          /><VanButton block round type="primary" native-type="submit" :loading="busy"
            >提交申请</VanButton
          ></VanForm
        >
      </div></VanPopup
    >
  </section>
</template>
<style scoped>
.refund-form {
  padding: 24px 18px 36px;
}
.refund-form .van-button {
  margin-top: 24px;
}
.refund-operation {
  margin: 16px 0;
  border-left: 2px solid #dfebe5;
  padding-left: 12px;
}
</style>
