import { computed, onBeforeUnmount, ref } from 'vue'

/**
 * 页面倒计时仅用于提示，真实发送限制由后端 Redis 控制
 */
export function useCodeCountdown() {
  const now = ref(Date.now())
  const deadline = ref(0)
  const seconds = computed(() => Math.max(0, Math.ceil((deadline.value - now.value) / 1000)))
  const timer = setInterval(() => {
    now.value = Date.now()
  }, 1000)
  onBeforeUnmount(() => clearInterval(timer))
  return {
    seconds,
    start: () => {
      now.value = Date.now()
      deadline.value = now.value + 60_000
    },
  }
}
