import { expect, it, vi } from 'vitest'
vi.mock('@/utils/request', () => ({ request: { get: vi.fn(), post: vi.fn() } }))
import { isEngagementItem } from '@/api/engagement'
import { isProductReview, isMyReview } from '@/api/review'

it('收藏失效快照仍可读取，但拒绝损坏的商品ID和金额', () => {
  const item = {
    productId: '2136146892782755842',
    name: '收藏商品',
    coverUrl: '',
    price: 0,
    valid: false,
    invalidReason: '已下架',
    visitedTime: null,
    createTime: '2026-12-16 01:00:00',
    updateTime: '2026-12-16 01:00:00',
  }
  expect(isEngagementItem(item)).toBe(true)
  expect(isEngagementItem({ ...item, createTime: null, updateTime: null })).toBe(true)
  expect(isEngagementItem({ ...item, productId: Number(item.productId) })).toBe(false)
  expect(isEngagementItem({ ...item, price: -1 })).toBe(false)
  expect(isEngagementItem({ ...item, valid: undefined })).toBe(false)
})
it('公开评价可不含订单字段，本人评价必须含归属和版本', () => {
  const review = {
    id: '1',
    productId: '2',
    productName: '棉麻方巾',
    skuName: '米白 / 小号',
    rating: 5,
    content: '细腻舒适',
    nickname: '会*',
    reply: '感谢分享',
    replyTime: null,
    createTime: '2026-12-16 01:00:00',
    updateTime: '2026-12-16 01:00:00',
  }
  expect(isProductReview(review)).toBe(true)
  expect(isMyReview(review)).toBe(false)
  expect(
    isMyReview({
      ...review,
      orderId: '3',
      orderItemId: '4',
      status: 'HIDDEN',
      statusDesc: '已隐藏',
      version: 1,
    }),
  ).toBe(true)
  for (const rating of [0, 6, 1.5, null]) {
    expect(isProductReview({ ...review, rating })).toBe(false)
  }
  expect(isProductReview({ ...review, id: 123 })).toBe(false)
})
