import { getData, postData, isObject, isId, isEmpty } from './commerce-client'

export interface Payment {
  id: string
  orderId: string
  status: string
  statusDesc: string
  amount: number
  createTime: string | null
  updateTime: string | null
}

function isPayment(value: unknown): value is Payment {
  return (
    isObject(value) &&
    isId(value.id) &&
    isId(value.orderId) &&
    typeof value.status === 'string' &&
    typeof value.statusDesc === 'string' &&
    Number.isSafeInteger(value.amount)
  )
}

export function getPaymentConfig() {
  return getData<{ mockEnabled: boolean }>(
    '/payment/config',
    (value): value is { mockEnabled: boolean } =>
      isObject(value) && typeof value.mockEnabled === 'boolean',
  )
}

export function mockPayment(orderId: string, success: boolean) {
  return postData('/payment/mock', { orderId, success }, isPayment)
}

export function getPaymentResult(orderId: string) {
  return getData<Payment | null>(
    `/payment/result/${encodeURIComponent(orderId)}`,
    (value): value is Payment | null => value === null || isPayment(value),
  )
}

export function receiveOrder(id: string) {
  return postData('/order/receive', { id }, isEmpty)
}
