import { getData, postData, isEmpty, isObject } from './commerce-client'
export interface SearchKeyword {
  id: string
  keyword: string
}
export interface SearchSuggestion {
  productId: string
  name: string
}
function isKeywords(value: unknown): value is SearchKeyword[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => isObject(item) && typeof item.id === 'string' && typeof item.keyword === 'string',
    )
  )
}
export function getHotSearches() {
  return getData('/search/hot', isKeywords)
}
export function getSearchHistory() {
  return getData('/search/history', isKeywords)
}
export function recordSearch(keyword: string) {
  return postData('/search/history/save', { keyword }, isEmpty)
}
export function removeSearch(id: string) {
  return postData('/search/history/remove', { id }, isEmpty)
}
export function clearSearchHistory() {
  return postData('/search/history/clear', {}, isEmpty)
}
export function getSearchSuggestions(keyword: string) {
  return getData(
    '/search/suggest?keyword=' + encodeURIComponent(keyword),
    (value): value is SearchSuggestion[] =>
      Array.isArray(value) &&
      value.every(
        (item) =>
          isObject(item) && typeof item.productId === 'string' && typeof item.name === 'string',
      ),
  )
}
