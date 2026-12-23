import type { Address, AddressInput } from '@/types/commerce'
import { getData, postData, isObject, isId, isEmpty } from './commerce-client'

export function isAddress(value: unknown): value is Address {
  return (
    isObject(value) &&
    isId(value.id) &&
    typeof value.recipient === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.province === 'string' &&
    typeof value.city === 'string' &&
    typeof value.district === 'string' &&
    typeof value.detailAddress === 'string' &&
    typeof value.isDefault === 'boolean' &&
    Number.isInteger(value.version)
  )
}

export function getAddresses() {
  return getData<Address[]>(
    '/member/address/list',
    (value): value is Address[] => Array.isArray(value) && value.every(isAddress),
  )
}

export function saveAddress(input: AddressInput) {
  return postData('/member/address/save', input, isId)
}

export function defaultAddress(address: Address) {
  return postData('/member/address/default', { id: address.id, version: address.version }, isEmpty)
}

export function deleteAddress(address: Address) {
  return postData('/member/address/delete', { id: address.id, version: address.version }, isEmpty)
}
