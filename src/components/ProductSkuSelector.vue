<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Product, ProductSku } from '@/types/product'
import { productSkus, selectedSku, canSelectValue } from '@/utils/product-skus'
const props = defineProps<{ product: Product; disabled?: boolean }>()
const emit = defineEmits<{ change: [sku: ProductSku | null] }>()
const values = ref<string[]>([])
const skus = computed(() => productSkus(props.product))
const current = computed(() => selectedSku(skus.value, values.value))
watch(
  () => props.product,
  (product) => {
    const available =
      productSkus(product).find((sku) => sku.status === 1 && sku.stock > 0) ??
      productSkus(product).find((sku) => sku.status === 1)
    values.value = available
      ? [...available.specValues]
      : (product.specifications ?? []).map(() => '')
  },
  { immediate: true },
)
watch(current, (sku) => emit('change', sku ?? null), { immediate: true })
</script>
<template>
  <div class="sku-selector">
    <template v-if="product.specifications?.length"
      ><div v-for="(spec, index) in product.specifications" :key="spec.name" class="sku-dimension">
        <p>{{ spec.name }}</p>
        <div>
          <button
            v-for="value in spec.values"
            :key="value"
            :class="{ selected: values[index] === value }"
            :disabled="disabled || !canSelectValue(skus, values, index, value)"
            :aria-pressed="values[index] === value"
            @click="values = values.map((selected, i) => (i === index ? value : selected))"
          >
            {{ value }}
          </button>
        </div>
      </div>
      <p class="sku-hint">已选：{{ current?.name ?? '请选择有效规格组合' }}</p>
      <button class="sku-reset" :disabled="disabled" @click="values = values.map(() => '')">
        重新选择规格
      </button></template
    >
    <p v-else class="sku-hint">默认规格</p>
  </div>
</template>
<style scoped>
.sku-selector {
  margin: 22px 0;
}
.sku-dimension {
  margin: 14px 0;
}
.sku-dimension p,
.sku-hint {
  font-size: 13px;
  color: #728477;
}
.sku-dimension > div {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.sku-dimension button {
  padding: 9px 16px;
  border: 1px solid #dce3d6;
  border-radius: 8px;
  background: white;
  color: #44604b;
}
.sku-dimension button.selected {
  border-color: #315e45;
  background: #eef4e9;
}
.sku-dimension button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.sku-reset {
  border: 0;
  background: transparent;
  color: #668c76;
  font-size: 12px;
  padding: 0;
  text-decoration: underline;
}
</style>
