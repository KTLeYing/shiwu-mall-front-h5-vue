import type {
  CheckoutInput,
  Order,
  OrderLine,
  OrderPreview,
  OrderPage,
  EnumOption,
} from '@/types/commerce'
import { getData, postData, isObject, isId, isEmpty } from './commerce-client'
import { isAddress } from './address'

function isOrderLine(value: unknown): value is OrderLine {
  return (
    isObject(value) &&
    isId(value.productId) &&
    isId(value.skuId) &&
    typeof value.name === 'string' &&
    typeof value.coverUrl === 'string' &&
    Number.isSafeInteger(value.price) &&
    Number.isSafeInteger(value.amount) &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity >= 1 &&
    value.quantity <= 99
  )
}

export function isOrder(value: unknown): value is Order {
  return (
    isObject(value) &&
    isId(value.id) &&
    typeof value.orderNo === 'string' &&
    typeof value.status === 'string' &&
    typeof value.statusDesc === 'string' &&
    typeof value.memberId === 'string' &&
    typeof value.recipient === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.addressText === 'string' &&
    Number.isSafeInteger(value.totalAmount) &&
    Number.isSafeInteger(value.shippingAmount) &&
    Number.isSafeInteger(value.payAmount) &&
    Number.isSafeInteger(value.discountAmount ?? 0) &&
    Number(value.discountAmount ?? 0) >= 0 &&
    value.payAmount ===
      Number(value.totalAmount) +
        Number(value.shippingAmount) -
        Number(value.discountAmount ?? 0) &&
    Array.isArray(value.items) &&
    value.items.every(isOrderLine) &&
    Array.isArray(value.operations) &&
    value.operations.every(
      (item) =>
        isObject(item) &&
        isId(item.id) &&
        typeof item.description === 'string' &&
        typeof item.action === 'string' &&
        typeof item.operatorId === 'string',
    )
  )
}

export function previewOrder(input: CheckoutInput) {
  return postData<OrderPreview>(
    '/order/preview',
    input,
    (value): value is OrderPreview =>
      isObject(value) &&
      Array.isArray(value.items) &&
      value.items.every(isOrderLine) &&
      isAddress(value.address) &&
      Number.isSafeInteger(value.totalAmount) &&
      Number.isSafeInteger(value.shippingAmount) &&
      Number.isSafeInteger(value.payAmount) &&
      Number.isSafeInteger(value.discountAmount ?? 0) &&
      Number(value.discountAmount ?? 0) >= 0 &&
      value.payAmount ===
        Number(value.totalAmount) +
          Number(value.shippingAmount) -
          Number(value.discountAmount ?? 0),
  )
}

export function createOrder(input: CheckoutInput) {
  return postData('/order/create', input, isId)
}

export function getOrders(page: number, status = '') {
  return getData<OrderPage>(
    `/order/page?${new URLSearchParams({ page: String(page), pageSize: '10', status })}`,
    (value): value is OrderPage =>
      isObject(value) &&
      Array.isArray(value.records) &&
      value.records.every(isOrder) &&
      Number.isSafeInteger(value.total) &&
      Number.isInteger(value.page),
  )
}

export function getOrder(id: string) {
  return getData(`/order/detail/${encodeURIComponent(id)}`, isOrder)
}

export function getOrderOptions() {
  return getData<EnumOption[]>(
    '/order/options',
    (value): value is EnumOption[] =>
      Array.isArray(value) &&
      value.every(
        (item) => isObject(item) && typeof item.code === 'string' && typeof item.desc === 'string',
      ),
  )
}

export function cancelOrder(id: string) {
  return postData('/order/cancel', { id }, isEmpty)
}

/**
 * 按原规格整单加购，网络重试使用相同请求键
 */
export interface RebuyItem {
  skuId: string
  name: string
  quantity: number
  code: number
  message: string
}

export function rebuyOrder(id: string, requestKey: string) {
  return postData(
    '/order/rebuy',
    { id, requestKey },
    (value): value is RebuyItem[] =>
      Array.isArray(value) &&
      value.every(
        (item) =>
          isObject(item) &&
          typeof item.skuId === 'string' &&
          typeof item.name === 'string' &&
          Number.isInteger(item.quantity) &&
          typeof item.code === 'number' &&
          typeof item.message === 'string',
      ),
  )
}
