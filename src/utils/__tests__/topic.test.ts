import { afterEach, expect, it } from 'vitest'
import { getTopics, getTopicDetail, isTopicSummary } from '@/api/topic'
import { request } from '@/utils/request'
const originalAdapter = request.defaults.adapter
afterEach(() => {
  request.defaults.adapter = originalAdapter
})
it('专题摘要和详情校验公开商品投影，不接受数字主键或缺失价格', async () => {
  const topic = {
    id: '9007199254740993',
    title: '慢慢生活',
    description: '一组好物',
    imageUrl: '/api/h5/operations/topic/image/9007199254740993',
  }
  expect(isTopicSummary(topic)).toBe(true)
  expect(isTopicSummary({ ...topic, id: 9007199254740993 })).toBe(false)
  request.defaults.adapter = async (config) => ({
    data: {
      code: 0,
      message: '成功',
      requestId: 'topic-test',
      data:
        config.url === '/operations/topic/list'
          ? [topic]
          : { ...topic, products: [{ id: '1', name: '商品', stock: 1, coverUrl: '' }] },
    },
    status: 200,
    statusText: '',
    headers: {},
    config,
  })
  expect(await getTopics()).toEqual([topic])
  await expect(getTopicDetail(topic.id)).rejects.toThrow()
})
