import { getData, postData, isEmpty, isObject } from './commerce-client'

export interface SecuritySummary {
  maskedEmail: string
  emailVerified: boolean
  contactVersion: number
}

export function getSecuritySummary() {
  return getData(
    '/member/security/summary',
    (value): value is SecuritySummary =>
      isObject(value) &&
      typeof value.maskedEmail === 'string' &&
      typeof value.emailVerified === 'boolean' &&
      Number.isSafeInteger(value.contactVersion) &&
      Number(value.contactVersion) >= 0,
  )
}

export function sendEmailVerification(currentPassword: string, contactVersion: number) {
  return postData('/member/security/email/send', { currentPassword, contactVersion }, isEmpty)
}

export function verifyEmail(code: string, contactVersion: number) {
  return postData('/member/security/email/verify', { code: code.trim(), contactVersion }, isEmpty)
}

export function changePassword(currentPassword: string, newPassword: string) {
  return postData('/member/security/password/change', { currentPassword, newPassword }, isEmpty)
}

export function sendPasswordReset(username: string, email: string) {
  return postData(
    '/member/security/password/reset/send',
    {
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
    },
    isEmpty,
  )
}

export function resetPassword(username: string, email: string, code: string, newPassword: string) {
  return postData(
    '/member/security/password/reset',
    {
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      code: code.trim(),
      newPassword,
    },
    isEmpty,
  )
}
