import { request } from '@/utils/request'
import { parseApiResponse } from '@/utils/api-response'
import type { Category, Product, ProductPage, ProductFilters, Banner } from '@/types/product'

/**
 * 校验商品列表项的必要字段
 */
export function isProduct(value: unknown): value is Product {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'price' in value &&
    Number.isSafeInteger(value.price) &&
    'stock' in value &&
    Number.isSafeInteger(value.stock) &&
    'coverUrl' in value &&
    typeof value.coverUrl === 'string'
  )
}

/**
 * 查询分类数据
 */
export async function getCategories(): Promise<Category[]> {
  const result = await request.get<unknown>('/product/category/list')
  return parseApiResponse(
    result.data,
    (value): value is Category[] =>
      Array.isArray(value) &&
      value.every(
        (item) =>
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.parentId === 'string',
      ),
    result.status,
  ).data
}

/**
 * 查询商品分页
 */
export async function getProducts(params: ProductFilters = {}): Promise<ProductPage> {
  const result = await request.get<unknown>('/product/page', { params })
  return parseApiResponse(
    result.data,
    (value): value is ProductPage =>
      typeof value === 'object' &&
      value !== null &&
      'records' in value &&
      Array.isArray(value.records) &&
      value.records.every(isProduct) &&
      'total' in value &&
      typeof value.total === 'number',
    result.status,
  ).data
}

/**
 * 查询商品详情及全部有序图片
 */
export async function getProduct(id: string): Promise<Product> {
  const result = await request.get<unknown>(`/product/detail/${encodeURIComponent(id)}`)
  return parseApiResponse(result.data, isProduct, result.status).data
}

/**
 * 查询首页轮播数据
 */
export async function getBanners(): Promise<Banner[]> {
  const result = await request.get<unknown>('/product/banner/list')
  return parseApiResponse(
    result.data,
    (value): value is Banner[] =>
      Array.isArray(value) &&
      value.every(
        (item) =>
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          typeof item.imageUrl === 'string',
      ),
    result.status,
  ).data
}
