import { it, expect } from 'vitest'
import { selectedSku, canSelectValue } from '@/utils/product-skus'
const rows = [
  { id: '1', name: '白 / 大', specValues: ['白', '大'], price: 1900, stock: 2, status: 1 },
  { id: '2', name: '绿 / 小', specValues: ['绿', '小'], price: 2900, stock: 0, status: 1 },
]
it('价格库存取选中SKU，缺货和不存在组合不可选', () => {
  expect(selectedSku(rows, ['白', '大'])?.price).toBe(1900)
  expect(selectedSku(rows, ['白', '小'])).toBeUndefined()
  expect(canSelectValue(rows, ['', ''], 0, '绿')).toBe(false)
  expect(canSelectValue(rows, ['', ''], 0, '白')).toBe(true)
})
