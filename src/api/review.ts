import { getData, postData, isObject, isId } from './commerce-client'

export interface ProductReview {
  id: string
  productId: string
  productName: string
  skuName: string
  rating: number
  content: string
  nickname: string
  reply: string
  replyTime: string | null
  createTime: string | null
  updateTime: string | null
}
export interface MyReview extends ProductReview {
  orderId: string
  orderItemId: string
  status: string
  statusDesc: string
  version: number
}
export interface ReviewPage<T> {
  records: T[]
  total: number
  page: number
  pageSize: number
}
export interface ProductReviewPage extends ReviewPage<ProductReview> {
  averageRating: number
  reviewCount: number
}
export interface EligibleReviewItem {
  orderItemId: string
  productId: string
  name: string
  skuName: string
  coverUrl: string
  reviewed: boolean
}
export function isProductReview(value: unknown): value is ProductReview {
  return (
    isObject(value) &&
    isId(value.id) &&
    isId(value.productId) &&
    typeof value.productName === 'string' &&
    typeof value.skuName === 'string' &&
    Number.isInteger(value.rating) &&
    Number(value.rating) >= 1 &&
    Number(value.rating) <= 5 &&
    typeof value.content === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.reply === 'string' &&
    (value.createTime === null || typeof value.createTime === 'string') &&
    (value.updateTime === null || typeof value.updateTime === 'string')
  )
}
export function isMyReview(value: unknown): value is MyReview {
  return (
    isProductReview(value) &&
    isObject(value) &&
    isId(value.orderId) &&
    isId(value.orderItemId) &&
    ['VISIBLE', 'HIDDEN'].includes(String(value.status)) &&
    typeof value.statusDesc === 'string' &&
    Number.isInteger(value.version) &&
    Number(value.version) >= 0
  )
}
export function getEligibleReviews(orderId: string) {
  return getData(
    `/review/eligible/${encodeURIComponent(orderId)}`,
    (value): value is EligibleReviewItem[] =>
      Array.isArray(value) &&
      value.every(
        (item) =>
          isObject(item) &&
          isId(item.orderItemId) &&
          isId(item.productId) &&
          typeof item.name === 'string' &&
          typeof item.skuName === 'string' &&
          typeof item.coverUrl === 'string' &&
          typeof item.reviewed === 'boolean',
      ),
  )
}
export function submitReview(orderItemId: string, rating: number, content: string) {
  return postData('/review/submit', { orderItemId, rating, content }, isId)
}
export function getMyReviews(page: number) {
  return getData(
    `/review/mine?page=${page}&pageSize=10`,
    (value): value is ReviewPage<MyReview> =>
      isObject(value) &&
      Array.isArray(value.records) &&
      value.records.every(isMyReview) &&
      Number.isSafeInteger(value.total) &&
      Number.isSafeInteger(value.page),
  )
}
export function getProductReviews(productId: string, page: number) {
  return getData(
    `/review/product/${encodeURIComponent(productId)}?page=${page}&pageSize=5`,
    (value): value is ProductReviewPage =>
      isObject(value) &&
      Array.isArray(value.records) &&
      value.records.every(isProductReview) &&
      Number.isSafeInteger(value.total) &&
      Number.isSafeInteger(value.page) &&
      Number.isFinite(value.averageRating) &&
      Number.isSafeInteger(value.reviewCount),
  )
}
