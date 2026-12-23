import { describe, expect, it } from 'vitest'
import { isCartItem } from '@/api/cart'
import { isAddress } from '@/api/address'

describe('交易接口响应校验', () => {
  const item = {
    id: '1',
    productId: '2',
    skuId: '3',
    name: '马克杯',
    subtitle: '',
    coverUrl: '/api/h5/product/image/4',
    price: 3900,
    stock: 10,
    quantity: 2,
    selected: true,
    valid: true,
    invalidReason: '',
    version: 0,
  }

  it('失效商品仍能显示和移除，价格金额保持整数分', () => {
    expect(isCartItem(item)).toBe(true)
    expect(isCartItem({ ...item, valid: false, stock: 0, invalidReason: '商品已下架' })).toBe(true)
    expect(isCartItem({ ...item, price: 39.01 })).toBe(false)
    expect(isCartItem({ ...item, price: Number.MAX_SAFE_INTEGER + 1 })).toBe(false)
  })

  it('拒绝数字ID和缺失状态，避免越界精度与错误勾选', () => {
    expect(isCartItem({ ...item, id: 1 })).toBe(false)
    expect(isCartItem({ ...item, selected: 1 })).toBe(false)
    expect(isCartItem({ ...item, version: undefined })).toBe(false)
  })

  it('默认地址和版本必须由服务端明确返回', () => {
    const address = {
      id: '1',
      recipient: '测试收件人',
      phone: '13800000000',
      province: '广东省',
      city: '深圳市',
      district: '南山区',
      detailAddress: '演示街道1号',
      isDefault: true,
      version: 0,
    }
    expect(isAddress(address)).toBe(true)
    expect(isAddress({ ...address, isDefault: undefined })).toBe(false)
    expect(isAddress({ ...address, phone: null })).toBe(false)
  })
})
