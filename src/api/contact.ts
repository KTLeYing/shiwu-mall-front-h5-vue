import { getData, postData, isObject } from './commerce-client'

export interface GenderOption {
  code: string
  desc: string
}
export interface ContactInput {
  email: string
  phone: string
  gender: string
  birthday: string
  emailNotificationEnabled: boolean
}
export interface MemberContact extends ContactInput {
  contactVersion: number
}
export const emptyContact = (): ContactInput => ({
  email: '',
  phone: '',
  gender: '',
  birthday: '',
  emailNotificationEnabled: true,
})
function isContact(value: unknown): value is MemberContact {
  return (
    isObject(value) &&
    ['email', 'phone', 'gender', 'birthday'].every((key) => typeof value[key] === 'string') &&
    typeof value.emailNotificationEnabled === 'boolean' &&
    Number.isSafeInteger(value.contactVersion)
  )
}
export function getGenderOptions() {
  return getData(
    '/member/contact/options',
    (value): value is GenderOption[] =>
      Array.isArray(value) &&
      value.every(
        (item) => isObject(item) && typeof item.code === 'string' && typeof item.desc === 'string',
      ),
  )
}
export function getContact() {
  return getData('/member/contact', isContact)
}
export function saveContact(input: MemberContact) {
  return postData(
    '/member/contact/save',
    { ...input, email: input.email.trim().toLowerCase(), phone: input.phone.trim() },
    isContact,
  )
}
