import type { Product, ProductSku } from '@/types/product'
export function productSkus(product: Product): ProductSku[] {
  return (
    product.skus ?? [
      {
        id: product.skuId,
        name: '默认规格',
        specValues: [],
        price: product.price,
        stock: product.stock,
        status: 1,
      },
    ]
  )
}
export function selectedSku(skus: ProductSku[], values: string[]): ProductSku | undefined {
  return skus.find(
    (sku) =>
      sku.status === 1 &&
      sku.specValues.length === values.length &&
      sku.specValues.every((value, index) => value === values[index]),
  )
}
export function canSelectValue(
  skus: ProductSku[],
  selected: string[],
  index: number,
  value: string,
): boolean {
  return skus.some(
    (sku) =>
      sku.status === 1 &&
      sku.stock > 0 &&
      sku.specValues[index] === value &&
      selected.every((choice, i) => i === index || !choice || sku.specValues[i] === choice),
  )
}
