import { getData, postData, isObject, isId } from './commerce-client'
export interface Refund {
  version: number
  id: string
  orderId: string
  orderNo: string
  memberId: string
  amount: number
  status: 'PENDING' | 'REJECTED' | 'REFUNDED'
  statusDesc: string
  reason: string
  reviewReason: string
  reviewTime: string | null
  createTime: string
  updateTime: string
  operations: {
    id: string
    action: string
    description: string
    operatorId: string
    createTime: string
  }[]
}
export function isRefund(value: unknown): value is Refund {
  return (
    isObject(value) &&
    Number.isSafeInteger(value.version) &&
    Number(value.version) >= 0 &&
    isId(value.id) &&
    isId(value.orderId) &&
    typeof value.orderNo === 'string' &&
    Number.isSafeInteger(value.amount) &&
    Number(value.amount) >= 0 &&
    ['PENDING', 'REJECTED', 'REFUNDED'].includes(String(value.status)) &&
    typeof value.statusDesc === 'string' &&
    typeof value.reason === 'string' &&
    typeof value.reviewReason === 'string' &&
    Array.isArray(value.operations)
  )
}
export function getRefund(orderId: string) {
  return getData(
    `/refund/order/${encodeURIComponent(orderId)}`,
    (value): value is Refund | null => value === null || isRefund(value),
  )
}
export function applyRefund(orderId: string, reason: string) {
  return postData('/refund/apply', { orderId, reason }, isId)
}
