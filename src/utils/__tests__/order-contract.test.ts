import { describe, expect, it } from 'vitest'
import { isOrder } from '@/api/order'
import { utcMillis, formatCommerceTime } from '../commerce-time'

describe('订单协议与时间展示', () => {
  const line = {
    id: '4',
    productId: '2',
    skuId: '3',
    name: '马克杯',
    coverUrl: '/api/h5/order/image/4',
    price: 3900,
    quantity: 2,
    amount: 7800,
  }
  const order = {
    id: '1',
    orderNo: 'SW1',
    memberId: '5',
    recipient: '演示收件人',
    phone: '13800000000',
    addressText: '演示地址',
    status: 'PENDING_PAYMENT',
    statusDesc: '待支付',
    totalAmount: 7800,
    shippingAmount: 0,
    payAmount: 7800,
    items: [line],
    operations: [{ id: '6', description: '订单已创建', action: 'CREATE', operatorId: '5' }],
  }

  it('订单各层金额必须为安全整数分', () => {
    expect(isOrder(order)).toBe(true)
    expect(isOrder({ ...order, shippingAmount: 0.5 })).toBe(false)
    expect(isOrder({ ...order, totalAmount: Number.MAX_SAFE_INTEGER + 1 })).toBe(false)
    expect(isOrder({ ...order, items: [{ ...line, amount: '7800' }] })).toBe(false)
    expect(isOrder({ ...order, items: [{ ...line, quantity: 0 }] })).toBe(false)
    expect(isOrder({ ...order, operations: [null] })).toBe(false)
  })

  it('北京时间倒计时与展示基于同一UTC时刻，跨日不偏移', () => {
    expect(utcMillis('2026-12-16 16:30:00')).toBe(Date.parse('2026-12-16T16:30:00Z'))
    expect(formatCommerceTime('2026-12-16 16:30:00')).toBe('2026-12-17 00:30:00')
    expect(formatCommerceTime(null)).toBe('—')
  })
})
