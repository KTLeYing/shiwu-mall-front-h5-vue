import { expect, it, vi } from 'vitest'
vi.mock('@/api/commerce-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/commerce-client')>()),
}))
import { isRefund } from '@/api/refund'
it('拒绝未知退款状态和非字符串雪花ID', () => {
  const row = {
    version: 0,
    id: '2135433656244531201',
    orderId: '2',
    orderNo: 'SW2',
    amount: 3900,
    status: 'PENDING',
    statusDesc: '待审核',
    reason: '申请退款',
    reviewReason: '',
    operations: [],
  }
  expect(isRefund(row)).toBe(true)
  expect(isRefund({ ...row, id: Number(row.id) })).toBe(false)
  expect(isRefund({ ...row, status: 'SUCCESS' })).toBe(false)
  expect(isRefund({ ...row, amount: Number.MAX_SAFE_INTEGER + 1 })).toBe(false)
})
