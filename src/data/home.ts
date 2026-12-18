import cup from '@/assets/storefront/cup.svg'
import vase from '@/assets/storefront/vase.svg'
import lamp from '@/assets/storefront/lamp.svg'
import linen from '@/assets/storefront/linen.svg'
import bag from '@/assets/storefront/bag.svg'
import aroma from '@/assets/storefront/aroma.svg'
import bowl from '@/assets/storefront/bowl.svg'
import cushion from '@/assets/storefront/cushion.svg'
import homeScene from '@/assets/storefront/hero-home.svg'
import tableScene from '@/assets/storefront/hero-table.svg'
import slowScene from '@/assets/storefront/hero-slow.svg'

/**
 * 首页展示模型，商品和运营接口接入后替换此文件中的示例内容
 */
export interface HomeProduct {
  id: string
  name: string
  description: string
  category: string
  image: string
  price: number
  tag: string
  detail: string
}

export const categories = [
  { id: 'home', name: '居家日用', image: vase, subtitle: '把家住成喜欢的样子' },
  { id: 'kitchen', name: '餐厨器皿', image: cup, subtitle: '认真对待每一餐' },
  { id: 'scent', name: '香氛洗护', image: aroma, subtitle: '留住喜欢的气息' },
  { id: 'textile', name: '舒适家纺', image: linen, subtitle: '柔软地拥抱日常' },
  { id: 'travel', name: '出行好物', image: bag, subtitle: '轻装，去遇见生活' },
]

export const heroSlides = [
  {
    id: 'daily',
    eyebrow: 'THE EVERYDAY COLLECTION',
    title: ['给生活，', '一点留白。'],
    description: '简单的设计，自然的质感\n拾起日常里恰到好处的美好',
    action: '发现日常好物',
    category: 'home',
    image: homeScene,
    color: '#e7e9df',
    label: '日常的美好，从一件喜欢的好物开始',
  },
  {
    id: 'table',
    eyebrow: 'A MOMENT AT THE TABLE',
    title: ['一人食，', '也有好心情。'],
    description: '温润的器物，盛放热气腾腾的日常\n让每一餐都有一点仪式感',
    action: '逛逛餐桌好物',
    category: 'kitchen',
    image: tableScene,
    color: '#ede3d5',
    label: '好好吃饭，是对生活温柔的回应',
  },
  {
    id: 'slow',
    eyebrow: 'SLOW DOWN, FEEL MORE',
    title: ['慢下来，', '刚刚好。'],
    description: '把柔软留给自己，把时间还给生活\n收藏属于你的松弛时刻',
    action: '寻找柔软日常',
    category: 'textile',
    image: slowScene,
    color: '#e7e5dc',
    label: '给忙碌的日常，留一个舒服的角落',
  },
]

export const homeProducts: HomeProduct[] = [
  {
    id: 'cup',
    name: '原色陶瓷马克杯',
    description: '温润手感 · 陪你慢慢喝一杯',
    category: 'kitchen',
    image: cup,
    price: 3900,
    tag: '日常之选',
    detail: '自然原色与简洁杯型，让咖啡、热茶和一杯温水，都成为日常里值得停留的片刻。',
  },
  {
    id: 'vase',
    name: '森绿釉陶瓷花器',
    description: '一枝绿意，让家有了呼吸',
    category: 'home',
    image: vase,
    price: 6900,
    tag: '编辑推荐',
    detail: '克制的森绿色与圆润轮廓，适合一束鲜花，也适合一枝从散步路上带回的绿意。',
  },
  {
    id: 'linen',
    name: '自然肌理棉麻方巾',
    description: '柔软亲肤 · 细腻织物肌理',
    category: 'textile',
    image: linen,
    price: 2900,
    tag: '自然材质',
    detail: '低饱和的自然色彩与细腻织物肌理，让每一次使用，都多一点轻柔的触感。',
  },
  {
    id: 'aroma',
    name: '林间漫步无火香氛',
    description: '清浅木质调 · 安放一室好心情',
    category: 'scent',
    image: aroma,
    price: 8900,
    tag: '灵感好物',
    detail: '把散步时遇见的木质气息留在房间，在书桌、玄关或床边，营造自己的安静角落。',
  },
  {
    id: 'lamp',
    name: '暖光蘑菇桌灯',
    description: '柔和光晕 · 点亮独处时光',
    category: 'home',
    image: lamp,
    price: 15900,
    tag: '本周新意',
    detail: '圆润的灯罩与温暖的色调，让阅读、发呆和夜晚的小小仪式，都有一盏灯陪伴。',
  },
  {
    id: 'bag',
    name: '日常帆布托特包',
    description: '轻盈好装 · 出门就带这一只',
    category: 'travel',
    image: bag,
    price: 5900,
    tag: '轻装出发',
    detail: '把书、日记本和出门的小物放进包里，以轻盈的姿态出发，遇见今天的新鲜事。',
  },
  {
    id: 'bowl',
    name: '原色深盘餐碗',
    description: '一器多用 · 盛放简单好滋味',
    category: 'kitchen',
    image: bowl,
    price: 4500,
    tag: '餐桌美学',
    detail: '从早餐麦片到晚间的一碗热汤，干净的线条和温润的颜色，都能让餐桌更舒服。',
  },
  {
    id: 'cushion',
    name: '鼠尾草绿棉麻靠垫',
    description: '恰好的支撑 · 让身体松弛下来',
    category: 'textile',
    image: cushion,
    price: 7900,
    tag: '舒适日常',
    detail: '用一抹温柔的鼠尾草绿，装点沙发、床头或喜欢的椅子，让日常有一个柔软的依靠。',
  },
]

export const storyImage = slowScene

/**
 * 按分存储并格式化展示价格
 */
export function formatPrice(cents: number): string {
  return (cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)
}
