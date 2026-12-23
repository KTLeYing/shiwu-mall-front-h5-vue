import type { Cart, CartItem } from '@/types/commerce'
import { getData, postData, isObject, isId, isEmpty } from './commerce-client'

/**
 * 检查购物车行的数量、金额和可操作状态
 */
export function isCartItem(value: unknown): value is CartItem {
  return (
    isObject(value) &&
    isId(value.id) &&
    isId(value.productId) &&
    isId(value.skuId) &&
    typeof value.name === 'string' &&
    typeof value.coverUrl === 'string' &&
    Number.isSafeInteger(value.price) &&
    Number.isSafeInteger(value.stock) &&
    Number.isInteger(value.quantity) &&
    Number.isInteger(value.version) &&
    typeof value.selected === 'boolean' &&
    typeof value.valid === 'boolean' &&
    typeof value.invalidReason === 'string'
  )
}

export function getCart() {
  return getData<Cart>(
    '/cart/list',
    (value): value is Cart =>
      isObject(value) &&
      Array.isArray(value.items) &&
      value.items.every(isCartItem) &&
      Number.isSafeInteger(value.selectedAmount) &&
      Number.isSafeInteger(value.selectedQuantity) &&
      Number.isSafeInteger(value.totalQuantity),
  )
}

export function addCart(skuId: string, quantity: number) {
  return postData('/cart/add', { skuId, quantity }, isId)
}

export function updateCart(item: CartItem, quantity: number) {
  return postData('/cart/update', { id: item.id, quantity, version: item.version }, isEmpty)
}

export function selectCart(ids: string[], selected: boolean) {
  return postData('/cart/select', { ids, selected }, isEmpty)
}

export function removeCart(ids: string[]) {
  return postData('/cart/remove', { ids }, isEmpty)
}
