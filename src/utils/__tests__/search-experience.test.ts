import { afterEach, expect, it, vi } from 'vitest'
import {
  normalizeSearchKeyword,
  validSearchKeyword,
  readGuestSearches,
  writeGuestSearches,
  createSuggestionSearch,
} from '@/utils/search-history'
import { recordSearch, clearSearchHistory, getSearchSuggestions } from '@/api/search'
import { request, session } from '@/utils/request'
const originalAdapter = request.defaults.adapter
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  request.defaults.adapter = originalAdapter
  session.clearCsrf()
})
it('游客记录规范化去重并限制十项，不读取会员数据', () => {
  let stored = ''
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value
    },
  })
  writeGuestSearches([
    '  Daily   CUP ',
    'daily cup',
    ...Array.from({ length: 12 }, (_, index) => `好物${index}`),
  ])
  expect(readGuestSearches()).toHaveLength(10)
  expect(readGuestSearches()[0]).toBe('daily cup')
  stored = '[12,{},"测试",null]'
  expect(readGuestSearches()).toEqual(['测试'])
  expect(validSearchKeyword('物'.repeat(64))).toBe(true)
  expect(validSearchKeyword('物'.repeat(65))).toBe(false)
  expect(normalizeSearchKeyword(' \t Hello\nWorld ')).toBe('hello world')
})
it('浏览器存储不可用或数据损坏时仍可以使用搜索', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('full')
    },
  })
  expect(readGuestSearches()).toEqual([])
  expect(() => writeGuestSearches(['保温杯'])).not.toThrow()
  vi.stubGlobal('localStorage', { getItem: () => '{invalid' })
  expect(readGuestSearches()).toEqual([])
})
it('防抖只查询最新输入，旧响应与卸载后的响应不回写', async () => {
  vi.useFakeTimers()
  const resolvers = new Map<string, (items: string[]) => void>()
  const change = vi.fn()
  const fetcher = vi.fn(
    (keyword: string) => new Promise<string[]>((resolve) => resolvers.set(keyword, resolve)),
  )
  const suggestions = createSuggestionSearch(fetcher, change)
  suggestions.update('cu')
  suggestions.update('cup')
  await vi.advanceTimersByTimeAsync(250)
  expect(fetcher.mock.calls.map((call) => call[0])).toEqual(['cup'])
  suggestions.update('tea')
  await vi.advanceTimersByTimeAsync(250)
  resolvers.get('tea')?.(['茶杯'])
  await Promise.resolve()
  resolvers.get('cup')?.(['过时结果'])
  await Promise.resolve()
  expect(change.mock.lastCall?.[0].items).toEqual(['茶杯'])
  suggestions.update('book')
  await vi.advanceTimersByTimeAsync(250)
  suggestions.dispose()
  const calls = change.mock.calls.length
  resolvers.get('book')?.(['书'])
  await Promise.resolve()
  expect(change).toHaveBeenCalledTimes(calls)
})
it('会员历史写请求使用CSRF且不接受客户端会员归属，建议编码特殊字符', async () => {
  const calls: { url: string; body: unknown }[] = []
  request.defaults.adapter = async (config) => {
    if (config.url !== '/auth/csrf') {
      calls.push({ url: config.url!, body: config.data ? JSON.parse(config.data) : null })
    }
    if (config.url === '/search/history/save' || config.url === '/search/history/clear') {
      expect(config.headers.get('X-CSRF-TOKEN')).toBe('search-test')
    }
    return {
      data: {
        code: 0,
        message: '成功',
        requestId: 'search-test',
        data:
          config.url === '/auth/csrf'
            ? { token: 'search-test', headerName: 'X-CSRF-TOKEN' }
            : config.method === 'get'
              ? []
              : null,
      },
      status: 200,
      statusText: '',
      headers: {},
      config,
    }
  }
  await recordSearch('保温杯')
  await clearSearchHistory()
  await getSearchSuggestions('杯 %_')
  expect(calls).toEqual([
    { url: '/search/history/save', body: { keyword: '保温杯' } },
    { url: '/search/history/clear', body: {} },
    { url: '/search/suggest?keyword=' + encodeURIComponent('杯 %_'), body: null },
  ])
})
