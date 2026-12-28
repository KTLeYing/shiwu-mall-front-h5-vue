const KEY = 'shiwu-mall:search:guest-history'
export function normalizeSearchKeyword(value: string): string {
  return value.trim().replace(/\s+/gu, ' ').toLowerCase()
}
export function validSearchKeyword(value: string): boolean {
  const normalized = normalizeSearchKeyword(value)
  return normalized.length > 0 && Array.from(normalized).length <= 64
}
export function readGuestSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(parsed)
      ? [
          ...new Set(
            parsed
              .filter(
                (item): item is string => typeof item === 'string' && validSearchKeyword(item),
              )
              .map(normalizeSearchKeyword),
          ),
        ].slice(0, 10)
      : []
  } catch {
    return []
  }
}
export function writeGuestSearches(keywords: string[]): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify(
        [...new Set(keywords.map(normalizeSearchKeyword).filter(validSearchKeyword))].slice(0, 10),
      ),
    )
  } catch {
    /* 本机存储受限时仍可搜索 */
  }
}

/**
 * 防抖查询只提交最新响应，更新输入及卸载都使旧请求失效
 */
export function createSuggestionSearch<T>(
  fetcher: (keyword: string) => Promise<T[]>,
  change: (state: { items: T[]; loading: boolean; error?: unknown }) => void,
) {
  let generation = 0,
    active = true,
    timer: ReturnType<typeof setTimeout> | undefined
  return {
    update(keyword: string) {
      if (!active) {
        return
      }
      const current = ++generation
      clearTimeout(timer)
      if (!validSearchKeyword(keyword)) {
        change({ items: [], loading: false })
        return
      }
      change({ items: [], loading: true })
      timer = setTimeout(async () => {
        try {
          const items = await fetcher(normalizeSearchKeyword(keyword))
          if (active && current === generation) {
            change({ items, loading: false })
          }
        } catch (error) {
          if (active && current === generation) {
            change({ items: [], loading: false, error })
          }
        }
      }, 250)
    },
    dispose() {
      active = false
      generation++
      clearTimeout(timer)
    },
  }
}
