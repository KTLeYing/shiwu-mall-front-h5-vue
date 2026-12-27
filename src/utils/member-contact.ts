/**
 * 校验会员联系资料，日期边界按北京时间计算
 */
export function beijingToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${value('year')}-${value('month')}-${value('day')}`
}
export function validEmail(value: string): boolean {
  return value.trim().length <= 256 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}
export function validPhone(value: string): boolean {
  return /^1[3-9]\d{9}$/.test(value.trim())
}
export function validBirthday(value: string, today = beijingToday()): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= '1900-01-01' &&
    value <= today &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  )
}
