<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Loading as VanLoading,
  Empty as VanEmpty,
  showNotify,
  showSuccessToast,
} from 'vant'
import {
  getCouponCenter,
  getMyCoupons,
  claimCoupon,
  type CouponTemplate,
  type MemberCoupon,
} from '@/api/coupon'
import { formatMoney } from '@/types/product'
import { formatCommerceTime } from '@/utils/commerce-time'
import { getRequestErrorMessage } from '@/utils/request'
const router = useRouter()
const tab = ref('mine'),
  templates = ref<CouponTemplate[]>([]),
  coupons = ref<MemberCoupon[]>([])
const loading = ref(false),
  busyId = ref(''),
  errorMessage = ref('')
let generation = 0,
  disposed = false
async function load() {
  const current = ++generation
  loading.value = true
  errorMessage.value = ''
  try {
    const [center, mine] = await Promise.all([getCouponCenter(), getMyCoupons()])
    if (current === generation && !disposed) {
      templates.value = center
      coupons.value = mine
    }
  } catch (error) {
    if (current === generation && !disposed) {
      errorMessage.value = getRequestErrorMessage(error)
      showNotify({ type: 'danger', message: errorMessage.value })
    }
  } finally {
    if (current === generation && !disposed) {
      loading.value = false
    }
  }
}
async function claim(id: string) {
  if (busyId.value) {
    return
  }
  busyId.value = id
  try {
    await claimCoupon(id)
    if (!disposed) {
      showSuccessToast('优惠券已放入券包')
      await load()
    }
  } catch (error) {
    if (!disposed) {
      showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
    }
  } finally {
    busyId.value = ''
  }
}
onMounted(load)
onBeforeUnmount(() => {
  disposed = true
  generation++
})
</script>
<template>
  <main class="commerce-page">
    <VanNavBar
      title="优惠券"
      left-text="个人中心"
      left-arrow
      @click-left="router.push('/profile')"
    />
    <section class="commerce-intro">
      <small>A LITTLE EXTRA JOY</small>
      <h1>好物，也有小确幸。</h1>
      <p>全场满减，一单一张；退款后优惠券不退回</p>
    </section>
    <div class="coupon-tabs">
      <button :class="{ active: tab === 'mine' }" @click="tab = 'mine'">我的优惠券</button
      ><button :class="{ active: tab === 'center' }" @click="tab = 'center'">领券中心</button
      ><VanButton size="small" plain round :loading="loading" @click="load">刷新</VanButton>
    </div>
    <p v-if="errorMessage" class="commerce-error">{{ errorMessage }}</p>
    <div v-if="loading" class="commerce-empty"><VanLoading /></div>
    <template v-else-if="tab === 'mine'"
      ><VanEmpty v-if="!coupons.length" description="还没有优惠券，去领券中心看看" />
      <article
        v-for="item in coupons"
        :key="item.id"
        class="commerce-card coupon-ticket"
        :class="{ unavailable: item.status !== 'AVAILABLE' }"
      >
        <div class="coupon-amount">
          ¥ {{ formatMoney(item.discountAmount)
          }}<small>满{{ formatMoney(item.thresholdAmount) }}元可用</small>
        </div>
        <div>
          <h2>{{ item.name }}</h2>
          <p>{{ item.statusDesc }}</p>
          <small class="commerce-muted">{{ formatCommerceTime(item.endTime) }} 到期</small>
        </div>
        <VanButton
          v-if="item.status === 'AVAILABLE'"
          size="small"
          round
          plain
          @click="router.push('/products')"
          >去使用</VanButton
        >
      </article></template
    ><template v-else
      ><VanEmpty v-if="!templates.length" description="暂时没有可领取的优惠券" />
      <article v-for="item in templates" :key="item.id" class="commerce-card coupon-ticket">
        <div class="coupon-amount">
          ¥ {{ formatMoney(item.discountAmount)
          }}<small>满{{ formatMoney(item.thresholdAmount) }}元可用</small>
        </div>
        <div>
          <h2>{{ item.name }}</h2>
          <small class="commerce-muted">{{ formatCommerceTime(item.endTime) }} 到期</small>
          <p>剩余 {{ Math.max(0, item.totalCount - item.issuedCount) }} 张</p>
        </div>
        <VanButton
          size="small"
          round
          type="primary"
          :loading="busyId === item.id"
          :disabled="!!busyId || item.claimed || item.issuedCount >= item.totalCount"
          @click="claim(item.id)"
          >{{
            item.claimed ? '已领取' : item.issuedCount >= item.totalCount ? '已领完' : '领取'
          }}</VanButton
        >
      </article></template
    >
  </main>
</template>
<style scoped>
.coupon-tabs {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 20px;
}
.coupon-tabs > button {
  border: 0;
  background: none;
  color: #8b968c;
  font-size: 15px;
  padding: 10px 0;
}
.coupon-tabs > button.active {
  color: #23786d;
  border-bottom: 2px solid #23786d;
}
.coupon-ticket {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.coupon-ticket h2 {
  margin-bottom: 8px;
}
.coupon-amount {
  color: #b27c44;
  font-size: 25px;
  min-width: 90px;
}
.coupon-amount small {
  display: block;
  font-size: 11px;
  margin-top: 8px;
}
.unavailable {
  opacity: 0.6;
}
.coupon-ticket > .van-button {
  margin-left: auto;
}
</style>
