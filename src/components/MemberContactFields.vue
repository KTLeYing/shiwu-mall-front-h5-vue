<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Field as VanField,
  Switch as VanSwitch,
  Popup as VanPopup,
  Picker as VanPicker,
} from 'vant'
import type { ContactInput, GenderOption } from '@/api/contact'
import { beijingToday, validEmail, validPhone, validBirthday } from '@/utils/member-contact'
const props = defineProps<{
  modelValue: ContactInput
  genders: GenderOption[]
  disabled?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: ContactInput] }>()
const genderVisible = ref(false)
const columns = computed(() => props.genders.map((item) => ({ text: item.desc, value: item.code })))
function update<K extends keyof ContactInput>(key: K, value: ContactInput[K]) {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}
function chooseGender({ selectedValues }: { selectedValues: (string | number)[] }) {
  update('gender', String(selectedValues[0] ?? ''))
  genderVisible.value = false
}
</script>
<template>
  <VanField
    :model-value="modelValue.email"
    label="邮箱"
    name="email"
    required
    type="email"
    autocomplete="email"
    placeholder="QQ、163、Gmail 等邮箱"
    :maxlength="256"
    :disabled="disabled"
    :rules="[{ validator: validEmail, message: '请填写有效的邮箱地址' }]"
    @update:model-value="update('email', $event)"
  />
  <VanField
    :model-value="modelValue.phone"
    label="手机号"
    name="phone"
    required
    type="tel"
    autocomplete="tel"
    placeholder="请输入11位手机号"
    :maxlength="11"
    :disabled="disabled"
    :rules="[{ validator: validPhone, message: '请填写有效的11位手机号' }]"
    @update:model-value="update('phone', $event)"
  />
  <VanField
    :model-value="genders.find((item) => item.code === modelValue.gender)?.desc ?? ''"
    label="性别"
    name="gender"
    required
    readonly
    is-link
    placeholder="请选择，也可选择保密"
    :disabled="disabled"
    :rules="[{ required: true, message: '请选择性别' }]"
    @click="!disabled && (genderVisible = true)"
  />
  <VanField
    :model-value="modelValue.birthday"
    label="出生日期"
    name="birthday"
    required
    :rules="[
      {
        validator: (value: string) => validBirthday(value),
        message: '请选择1900年至今天的有效出生日期',
      },
    ]"
  >
    <template #input
      ><input
        aria-label="出生日期"
        type="date"
        :value="modelValue.birthday"
        min="1900-01-01"
        :max="beijingToday()"
        :disabled="disabled"
        style="width: 100%; border: 0; background: transparent; color: inherit"
        @input="update('birthday', ($event.target as HTMLInputElement).value)"
    /></template>
  </VanField>
  <VanField label="邮件通知"
    ><template #input
      ><VanSwitch
        :model-value="modelValue.emailNotificationEnabled"
        :disabled="disabled"
        size="22"
        aria-label="接收邮件通知"
        @update:model-value="update('emailNotificationEnabled', $event)" /></template
  ></VanField>
  <VanPopup v-model:show="genderVisible" position="bottom" round
    ><VanPicker
      title="选择性别"
      :columns="columns"
      :model-value="modelValue.gender ? [modelValue.gender] : []"
      @confirm="chooseGender"
      @cancel="genderVisible = false"
  /></VanPopup>
</template>
