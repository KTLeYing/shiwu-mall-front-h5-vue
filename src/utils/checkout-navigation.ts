import { isNavigationFailure, NavigationFailureType, type Router } from 'vue-router'

/**
 * 确认已进入指定订单页后再移除提交凭据，路由取消或中止时保留幂等信息
 */
export async function completeCheckoutNavigation(
  router: Router,
  orderId: string,
  clearReceipt: () => void,
): Promise<boolean> {
  const failure = await router.replace({ name: 'order-detail', params: { id: orderId } })
  if (failure && !isNavigationFailure(failure, NavigationFailureType.duplicated)) {
    return false
  }
  if (
    router.currentRoute.value.name !== 'order-detail' ||
    router.currentRoute.value.params.id !== orderId
  ) {
    return false
  }
  clearReceipt()
  return true
}
