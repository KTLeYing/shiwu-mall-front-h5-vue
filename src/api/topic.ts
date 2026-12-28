import { getData, isObject } from './commerce-client'
import { isProduct } from './product'
import type { Product } from '@/types/product'
export interface TopicSummary {
  id: string
  title: string
  description: string
  imageUrl: string
}
export interface TopicDetail extends TopicSummary {
  products: Product[]
}
export function isTopicSummary(value: unknown): value is TopicSummary {
  return (
    isObject(value) &&
    ['id', 'title', 'description', 'imageUrl'].every((key) => typeof value[key] === 'string')
  )
}
export function getTopics() {
  return getData(
    '/operations/topic/list',
    (value): value is TopicSummary[] => Array.isArray(value) && value.every(isTopicSummary),
  )
}
export function getTopicDetail(id: string) {
  return getData(
    '/operations/topic/detail/' + encodeURIComponent(id),
    (value): value is TopicDetail =>
      isTopicSummary(value) &&
      'products' in value &&
      Array.isArray(value.products) &&
      value.products.every(isProduct),
  )
}
