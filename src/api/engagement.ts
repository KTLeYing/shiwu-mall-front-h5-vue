import { getData, postData, isObject, isEmpty, isId } from './commerce-client'
export interface EngagementItem {
  productId: string
  name: string
  coverUrl: string
  price: number
  valid: boolean
  invalidReason: string
  visitedTime: string | null
  createTime: string | null
  updateTime: string | null
}
export interface EngagementPage {
  records: EngagementItem[]
  total: number
  page: number
  pageSize: number
}
export function isEngagementItem(value: unknown): value is EngagementItem {
  return (
    isObject(value) &&
    isId(value.productId) &&
    typeof value.name === 'string' &&
    typeof value.coverUrl === 'string' &&
    Number.isSafeInteger(value.price) &&
    Number(value.price) >= 0 &&
    typeof value.valid === 'boolean' &&
    typeof value.invalidReason === 'string' &&
    (value.visitedTime === null || typeof value.visitedTime === 'string') &&
    (value.createTime === null || typeof value.createTime === 'string') &&
    (value.updateTime === null || typeof value.updateTime === 'string')
  )
}
export function getProductState(productId: string) {
  return getData(
    `/member/product/state/${encodeURIComponent(productId)}`,
    (value): value is { favorited: boolean } =>
      isObject(value) && typeof value.favorited === 'boolean',
  )
}
export function setFavorite(productId: string, favorited: boolean) {
  return postData('/member/product/favorite', { productId, favorited }, isEmpty)
}
export function recordVisit(productId: string) {
  return postData('/member/product/visit', { productId }, isEmpty)
}
export function getEngagement(kind: 'favorites' | 'history', page: number) {
  return getData(
    `/member/product/${kind}?page=${page}&pageSize=10`,
    (value): value is EngagementPage =>
      isObject(value) &&
      Array.isArray(value.records) &&
      value.records.every(isEngagementItem) &&
      Number.isSafeInteger(value.total) &&
      Number(value.total) >= 0 &&
      Number.isSafeInteger(value.page) &&
      Number(value.page) >= 1 &&
      Number.isSafeInteger(value.pageSize) &&
      Number(value.pageSize) >= 1,
  )
}
export function removeHistory(productId: string) {
  return postData('/member/product/history/remove', { productId }, isEmpty)
}
export function clearHistory() {
  return postData('/member/product/history/clear', {}, isEmpty)
}
