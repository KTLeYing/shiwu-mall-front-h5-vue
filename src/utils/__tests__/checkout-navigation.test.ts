import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { completeCheckoutNavigation } from '../checkout-navigation'

function router() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/checkout', name: 'checkout', component: {} },
      { path: '/orders/:id', name: 'order-detail', component: {} },
    ],
  })
}

describe('下单成功凭据与路由确认', () => {
  it('路由守卫中止跳转时保留成功凭据，刷新后不能新建重复订单', async () => {
    const instance = router()
    await instance.push('/checkout')
    instance.beforeEach((to) => (to.name === 'order-detail' ? false : undefined))
    const clear = vi.fn()
    expect(await completeCheckoutNavigation(instance, '123', clear)).toBe(false)
    expect(clear).not.toHaveBeenCalled()
  })

  it('只有确认进入相同订单详情才清理，也兼容已在目标页面', async () => {
    const instance = router()
    await instance.push('/checkout')
    const clear = vi.fn()
    expect(await completeCheckoutNavigation(instance, '123', clear)).toBe(true)
    expect(await completeCheckoutNavigation(instance, '123', clear)).toBe(true)
    expect(clear).toHaveBeenCalledTimes(2)
  })
})
