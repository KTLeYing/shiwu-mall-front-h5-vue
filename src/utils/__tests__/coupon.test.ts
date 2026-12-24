import { it, expect } from 'vitest'
import { isMemberCoupon } from '@/api/coupon'
it('拒绝错误券ID、零金额及不合法优惠门槛', () => {
  const row = {
    id: '123',
    templateId: '456',
    name: '体验券',
    thresholdAmount: 1000,
    discountAmount: 100,
    startTime: '2026-12-01 00:00:00',
    endTime: '2027-01-01 00:00:00',
    status: 'AVAILABLE',
    statusDesc: '可使用',
  }
  expect(isMemberCoupon(row)).toBe(true)
  expect(isMemberCoupon({ ...row, id: 123 })).toBe(false)
  expect(isMemberCoupon({ ...row, discountAmount: 0 })).toBe(false)
  expect(isMemberCoupon({ ...row, discountAmount: 1000 })).toBe(false)
})
