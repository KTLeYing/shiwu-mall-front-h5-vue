/**
 * 当前会员的收货地址，标识使用字符串
 */
export interface Address {
  id: string
  recipient: string
  phone: string
  province: string
  city: string
  district: string
  detailAddress: string
  isDefault: boolean
  version: number
  createTime?: string | null
  updateTime?: string | null
}

export type AddressInput = Omit<Address, 'id' | 'createTime' | 'updateTime'> & { id?: string }

/**
 * 购物车显示实时价格和有效性，金额单位为分
 */
export interface CartItem {
  skuName?: string
  id: string
  productId: string
  skuId: string
  name: string
  subtitle: string
  coverUrl: string
  price: number
  stock: number
  quantity: number
  selected: boolean
  valid: boolean
  invalidReason: string
  version: number
}

export interface Cart {
  items: CartItem[]
  selectedAmount: number
  selectedQuantity: number
  totalQuantity: number
}

export interface OrderLine {
  skuName?: string
  id?: string | null
  productId: string
  skuId: string
  name: string
  coverUrl: string
  price: number
  quantity: number
  amount: number
}

export interface CheckoutInput {
  couponId?: string
  addressId: string
  addressVersion?: number
  items: { skuId: string; quantity: number }[]
  cartItemIds: string[]
  remark: string
  expectedAmount?: number
  requestKey?: string
}

export interface OrderPreview {
  discountAmount?: number
  couponName?: string | null
  items: OrderLine[]
  address: Address
  totalAmount: number
  shippingAmount: number
  payAmount: number
}

export interface OrderOperation {
  id: string
  action: string
  description: string
  operatorId: string
  createTime: string
}

export interface Order {
  couponId?: string | null
  couponName?: string | null
  discountAmount?: number
  refundStatus?: string | null
  refundStatusDesc?: string | null
  id: string
  orderNo: string
  memberId: string
  status: string
  statusDesc: string
  totalAmount: number
  shippingAmount: number
  payAmount: number
  recipient: string
  phone: string
  addressText: string
  remark: string
  expiresTime: string | null
  paidTime: string | null
  shippedTime: string | null
  receivedTime: string | null
  carrier: string
  trackingNo: string
  createTime: string | null
  updateTime: string | null
  items: OrderLine[]
  operations: OrderOperation[]
}

export interface OrderPage {
  records: Order[]
  total: number
  page: number
  pageSize: number
}

export interface EnumOption {
  code: string
  desc: string
}
