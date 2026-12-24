import { getData, postData, isObject, isId } from './commerce-client'
export interface CouponBase {
  name: string
  thresholdAmount: number
  discountAmount: number
  startTime: string
  endTime: string
}
export interface CouponTemplate extends CouponBase {
  id: string
  totalCount: number
  issuedCount: number
  claimed: boolean
}
export interface MemberCoupon extends CouponBase {
  id: string
  templateId: string
  status: string
  statusDesc: string
}
function isBase(value: unknown): value is CouponBase & Record<string, unknown> {
  return (
    isObject(value) &&
    typeof value.name === 'string' &&
    Number.isSafeInteger(value.thresholdAmount) &&
    Number.isSafeInteger(value.discountAmount) &&
    Number(value.discountAmount) > 0 &&
    Number(value.thresholdAmount) > Number(value.discountAmount) &&
    typeof value.startTime === 'string' &&
    typeof value.endTime === 'string'
  )
}
export function isMemberCoupon(value: unknown): value is MemberCoupon {
  return (
    isBase(value) &&
    isId(value.id) &&
    isId(value.templateId) &&
    typeof value.status === 'string' &&
    typeof value.statusDesc === 'string'
  )
}
export function getCouponCenter() {
  return getData(
    '/coupon/center',
    (value): value is CouponTemplate[] =>
      Array.isArray(value) &&
      value.every(
        (item) =>
          isBase(item) &&
          isId(item.id) &&
          Number.isSafeInteger(item.totalCount) &&
          Number.isSafeInteger(item.issuedCount) &&
          typeof item.claimed === 'boolean',
      ),
  )
}
export function getMyCoupons() {
  return getData(
    '/coupon/mine',
    (value): value is MemberCoupon[] => Array.isArray(value) && value.every(isMemberCoupon),
  )
}
export function claimCoupon(templateId: string) {
  return postData('/coupon/claim', { templateId }, isId)
}
