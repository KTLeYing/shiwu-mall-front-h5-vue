import { getData, postData, isObject, isEmpty } from './commerce-client'

export interface MemberNotice {
  id: string
  type: string
  typeDesc: string
  title: string
  content: string
  orderId: string
  orderNo: string
  read: boolean
  createTime: string | null
  updateTime: string | null
}
export interface NoticePage {
  records: MemberNotice[]
  total: number
  page: number
  pageSize: number
}
function isNotice(value: unknown): value is MemberNotice {
  return (
    isObject(value) &&
    ['id', 'type', 'typeDesc', 'title', 'content', 'orderId', 'orderNo'].every(
      (key) => typeof value[key] === 'string',
    ) &&
    typeof value.read === 'boolean'
  )
}
export function getNotices(page: number, unreadOnly: boolean) {
  return getData(
    '/notification/page?' +
      new URLSearchParams({ page: String(page), pageSize: '10', unreadOnly: String(unreadOnly) }),
    (value): value is NoticePage =>
      isObject(value) &&
      Array.isArray(value.records) &&
      value.records.every(isNotice) &&
      Number.isSafeInteger(value.total),
  )
}
export function getUnreadCount() {
  return getData(
    '/notification/unread-count',
    (value): value is number => Number.isSafeInteger(value) && Number(value) >= 0,
  )
}
export function readNotice(id: string) {
  return postData('/notification/read', { id }, isEmpty)
}
export function readAllNotices() {
  return postData('/notification/read-all', {}, isEmpty)
}
