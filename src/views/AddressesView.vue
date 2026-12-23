<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NavBar as VanNavBar,
  Button as VanButton,
  Popup as VanPopup,
  Form as VanForm,
  Field as VanField,
  Switch as VanSwitch,
  Tag as VanTag,
  Loading as VanLoading,
  showNotify,
  showSuccessToast,
  showConfirmDialog,
} from 'vant'
import { getAddresses, saveAddress, deleteAddress, defaultAddress } from '@/api/address'
import type { Address, AddressInput } from '@/types/commerce'
import { getRequestErrorMessage } from '@/utils/request'
import { ApiError } from '@/utils/api-response'

const router = useRouter()
const route = useRoute()
const addresses = ref<Address[]>([])
const loading = ref(true)
const busy = ref(false)
const visible = ref(false)
const errorMessage = ref('')
let loadGeneration = 0
const form = reactive<AddressInput>({
  recipient: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  detailAddress: '',
  isDefault: false,
  version: 0,
})
const required = (label: string) => [
  {
    required: true,
    message: `请填写${label}`,
    validator: (value: string) => Boolean(value?.trim()),
  },
]

async function load() {
  const generation = ++loadGeneration
  loading.value = true
  try {
    const result = await getAddresses()
    if (generation !== loadGeneration) {
      return
    }
    addresses.value = result
    errorMessage.value = ''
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

function open(address?: Address) {
  if (busy.value || loading.value) {
    return
  }
  Object.assign(
    form,
    {
      id: undefined,
      recipient: '',
      phone: '',
      province: '',
      city: '',
      district: '',
      detailAddress: '',
      isDefault: addresses.value.length === 0,
      version: 0,
    },
    address
      ? {
          id: address.id,
          recipient: address.recipient,
          phone: address.phone,
          province: address.province,
          city: address.city,
          district: address.district,
          detailAddress: address.detailAddress,
          isDefault: address.isDefault,
          version: address.version,
        }
      : {},
  )
  visible.value = true
}

async function mutate(action: () => Promise<unknown>, success: string) {
  if (busy.value || loading.value) {
    return
  }
  busy.value = true
  try {
    await action()
    visible.value = false
    showSuccessToast(success)
  } catch (error) {
    if (error instanceof ApiError && error.code === 61002) {
      visible.value = false
    }
    showNotify({ type: 'danger', message: getRequestErrorMessage(error) })
  } finally {
    await load()
    busy.value = false
  }
}

async function remove(address: Address) {
  try {
    await showConfirmDialog({
      title: '删除收货地址',
      message: '删除后将无法恢复，历史订单地址不受影响',
    })
  } catch {
    return
  }
  await mutate(() => deleteAddress(address), '地址已删除')
}

function choose(address: Address) {
  if (busy.value || loading.value) {
    return
  }
  if (route.query.select !== '1') {
    return
  }
  const back =
    typeof route.query.back === 'string' && route.query.back.startsWith('/checkout')
      ? route.query.back
      : '/checkout'
  const resolved = router.resolve(back)
  void router.replace({ path: '/checkout', query: { ...resolved.query, addressId: address.id } })
}
onMounted(load)
</script>

<template>
  <main class="commerce-page">
    <VanNavBar
      :title="route.query.select === '1' ? '选择收货地址' : '收货地址'"
      left-text="返回"
      left-arrow
      @click-left="router.back()"
    />
    <section class="commerce-intro">
      <small>A PLACE FOR YOUR FAVORITES</small>
      <h1>把好物，送到你身边。</h1>
      <p>管理常用地址，让每一次收货更轻松</p>
    </section>
    <p v-if="errorMessage" class="commerce-error" role="alert">
      {{ errorMessage }} <button class="commerce-link" @click="load">重试</button>
    </p>
    <div v-if="loading && !addresses.length" class="commerce-empty"><VanLoading /></div>
    <section v-else-if="!addresses.length && !errorMessage" class="commerce-empty">
      <h2>还没有收货地址</h2>
      <p>添加一个地址，准备迎接你的日常好物</p>
    </section>
    <section v-for="address in addresses" :key="address.id" class="commerce-card">
      <button class="commerce-list-button" @click="choose(address)">
        <div class="commerce-row">
          <strong>{{ address.recipient }}</strong><span>{{ address.phone }}</span>
        </div>
        <p>
          {{ address.province }} {{ address.city }} {{ address.district }}<br />{{
            address.detailAddress
          }}
        </p>
        <VanTag v-if="address.isDefault" plain type="primary">默认地址</VanTag
        ><span v-if="route.query.select === '1'" class="commerce-muted"> 点击选择此地址 ↗</span>
      </button>
      <div class="commerce-actions">
        <VanButton
          v-if="!address.isDefault"
          size="small"
          plain
          round
          :disabled="busy"
          @click="mutate(() => defaultAddress(address), '已设为默认地址')"
          >设为默认</VanButton
        ><VanButton size="small" plain round :disabled="busy" @click="open(address)">编辑</VanButton
        ><VanButton size="small" plain round type="danger" :disabled="busy" @click="remove(address)"
          >删除</VanButton
        >
      </div>
    </section>
    <footer class="commerce-fixed">
      <span class="commerce-muted">{{ addresses.length }} / 20 个地址</span
      ><VanButton round type="primary" :disabled="busy || addresses.length >= 20" @click="open()"
        >＋ 新增收货地址</VanButton
      >
    </footer>
    <VanPopup
      v-model:show="visible"
      round
      position="bottom"
      :close-on-click-overlay="!busy"
      :closeable="!busy"
      ><div class="commerce-popup">
        <h2>{{ form.id ? '编辑收货地址' : '新增收货地址' }}</h2>
        <VanForm @submit="mutate(() => saveAddress({ ...form }), '地址已保存')"
          ><VanField
            v-model="form.recipient"
            name="recipient"
            label="收货人"
            required
            maxlength="32"
            placeholder="请输入收货人姓名"
            :rules="required('收货人')"
          /><VanField
            v-model="form.phone"
            name="phone"
            label="手机号码"
            required
            type="tel"
            maxlength="11"
            placeholder="请输入11位手机号码"
            :rules="[
              { required: true, message: '请输入手机号码' },
              { pattern: /^\d{11}$/, message: '请输入正确的11位手机号码' },
            ]"
          /><VanField
            v-model="form.province"
            label="省份"
            required
            maxlength="64"
            placeholder="例如：广东省"
            :rules="required('省份')"
          /><VanField
            v-model="form.city"
            label="城市"
            required
            maxlength="64"
            placeholder="例如：深圳市"
            :rules="required('城市')"
          /><VanField
            v-model="form.district"
            label="区县"
            required
            maxlength="64"
            placeholder="例如：南山区"
            :rules="required('区县')"
          /><VanField
            v-model="form.detailAddress"
            label="详细地址"
            required
            type="textarea"
            rows="2"
            maxlength="256"
            placeholder="街道、门牌号等详细信息"
            :rules="required('详细地址')"
          /><VanField label="默认地址"
            ><template #input><VanSwitch v-model="form.isDefault" size="22" /></template
          ></VanField>
          <p class="commerce-note" style="padding: 0 16px">
            省市区先使用文字填写，首个地址会自动设为默认地址
          </p>
          <div class="form-actions">
            <VanButton block round type="primary" native-type="submit" :loading="busy"
              >保存地址</VanButton
            >
          </div></VanForm
        >
      </div></VanPopup
    >
  </main>
</template>
