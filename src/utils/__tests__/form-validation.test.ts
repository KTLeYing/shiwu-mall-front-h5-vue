import { describe, expect, it } from 'vitest'
import { validPassword } from '@/utils/form-validation'

describe('密码校验', () => {
  it('允许 6 至 64 个字符并拒绝边界外的密码', () => {
    expect(validPassword('x'.repeat(5))).toBe(false)
    expect(validPassword('x'.repeat(6))).toBe(true)
    expect(validPassword('x'.repeat(9))).toBe(true)
    expect(validPassword('x'.repeat(64))).toBe(true)
    expect(validPassword('x'.repeat(65))).toBe(false)
  })

  it('按 Unicode 码点计数并保留 BCrypt 的 72 字节限制', () => {
    expect(validPassword('😀'.repeat(5))).toBe(false)
    expect(validPassword('😀'.repeat(6))).toBe(true)
    expect(validPassword('😀'.repeat(18))).toBe(true)
    expect(validPassword('😀'.repeat(19))).toBe(false)
    expect(validPassword('密'.repeat(24))).toBe(true)
    expect(validPassword('密'.repeat(25))).toBe(false)
  })
})
