const formatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

/**
 * 数据库存储UTC，无偏移接口时间按UTC解析
 */
export function utcMillis(value: string | null | undefined): number {
  if (!value) {
    return Number.NaN
  }
  return Date.parse(value.replace(' ', 'T') + (/Z$|[+-]\d{2}:\d{2}$/.test(value) ? '' : 'Z'))
}

export function formatCommerceTime(value: string | null | undefined): string {
  const millis = utcMillis(value)
  if (!Number.isFinite(millis)) {
    return '—'
  }
  const parts = Object.fromEntries(
    formatter.formatToParts(millis).map((item) => [item.type, item.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`
}
