import { describe, expect, it } from 'vitest'
import { validEmail, validPhone, validBirthday } from '../member-contact'
describe('会员基础资料校验', () => {
  it.each(['qq.com', '163.com', 'gmail.com', 'example.org'])(
    '允许 %s 收件邮箱，不按系统发件箱限制域名',
    (domain) => {
      expect(validEmail(`member@${domain}`)).toBe(true)
    },
  )
  it('拒绝无效联系地址并接受去除空白后的有效输入', () => {
    expect(validEmail(' member@example.test ')).toBe(true)
    expect(validEmail('invalid@')).toBe(false)
    expect(validPhone(' 13800000000 ')).toBe(true)
    expect(validPhone('123')).toBe(false)
  })
  it('出生日期拒绝未来日期、错误闰日和越界年份', () => {
    expect(validBirthday('2000-02-29', '2026-12-16')).toBe(true)
    expect(validBirthday('2001-02-29', '2026-12-16')).toBe(false)
    expect(validBirthday('2026-12-17', '2026-12-16')).toBe(false)
    expect(validBirthday('1899-12-31', '2026-12-16')).toBe(false)
    expect(validBirthday('', '2026-12-16')).toBe(false)
  })
})
