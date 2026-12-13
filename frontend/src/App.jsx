// React 版 App：Vue 里的 ref 在这里一律换成 useState。
// 核心区别只有一个：React 改状态必须调 set 函数、并且传"新值"，
// 原地修改（obj.x = 1）不会触发页面刷新。
import { useEffect, useState } from 'react'

// 接口请求统一封装（纯 JS，和框架无关，原样复用）
import { api } from './api/client'
// 全站唯一的分类数组
import { CATEGORIES } from './constants'
// 三个子组件
import ProductList from './components/ProductList'
import PublishForm from './components/PublishForm'
import OrderList from './components/OrderList'

export default function App() {
  // 商品数组 + 加载状态（页面刚打开时先显示"加载中"）
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  // 搜索关键词 / 选中的分类，空字符串代表"不限"
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('')

  // 全站唯一的"操作成功"提示条。
  // 挂在 App 而不是卡片里，是因为 search() 会把列表整块卸载重建，
  // 卡片里的本地状态活不过那一次刷新；App 自己永远不销毁，所以提示放它身上才留得住。
  const [notice, setNotice] = useState('')

  // 订单数组 + 它自己的一套加载状态（分开是有意的：订单区转圈不应该把商品区也变空）
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)

  // 搜索：把 keyword 和 category 传给服务器。
  // 参数带默认值，不传就取当前 state；
  // 为什么允许显式传？因为 setState 之后马上读 state 读到的还是旧值
  // （React 的更新是异步的），有些地方必须把"新值"直接传进来。
  async function search(kw = keyword, cat = category) {
    setLoading(true)
    try {
      const data = await api.listProducts({ keyword: kw, category: cat, pageSize: 50 })
      setProducts(data.items)
    } catch (e) {
      console.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  // 拉订单列表：服务器按 id 倒序返回，最新的一单在最上面
  async function loadOrders() {
    setOrdersLoading(true)
    try {
      const data = await api.listOrders({ pageSize: 20 })
      setOrders(data.items)
    } catch (e) {
      console.error(e.message)
    } finally {
      setOrdersLoading(false)
    }
  }

  // 上下架：App 负责调 API，成功后更新 products 里对应商品的状态。
  // React 不能像 Vue 那样 row.status = next 原地改，
  // 必须用 map 生成一个新数组、目标商品换成 {...p, status} 新对象，页面才会刷新。
  async function onToggle(product) {
    const next = product.status === 'on' ? 'off' : 'on'
    try {
      await api.setProductStatus(product.id, next)
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, status: next } : p)))
    } catch (e) {
      console.error(e.message)
    }
  }

  // 下单成功：写提示 + 两张列表都重拉。
  // Promise.all 让它们并发跑，不用排队等两个请求
  async function onOrdered(payload) {
    setNotice(`下单成功，订单号 ${payload.orderNo}`)
    await Promise.all([search(), loadOrders()])
  }

  // 清空筛选：state 清空后按"空条件"重新搜索（新值直接传参数）
  function clearQuery() {
    setKeyword('')
    setCategory('')
    search('', '')
  }

  // Vue 的 onMounted ≈ React 的 useEffect(fn, [])。
  // 第二个参数是空数组 = 只在组件挂载后跑一次。
  // 不 await：两个请求并发跑，谁先回来谁先渲染，互不阻塞
  useEffect(() => {
    search()
    loadOrders()
  }, [])

  return (
    <div className="app">
      <h1>校园好物市集</h1>

      <div className="filters">
        {/* v-model 的等价物：value 绑值 + onChange 拿到新值再 setState（这叫"受控输入"） */}
        <input
          type="text"
          placeholder="搜索商品名称"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyUp={(e) => e.key === 'Enter' && search()}
        />

        {/* 下拉框：选中的值存进 state，顺手用"这个新值"立刻触发一次搜索 */}
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value)
            search(keyword, e.target.value)
          }}
        >
          <option value="">全部分类</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <button onClick={() => search()}>搜索</button>
        <button onClick={clearQuery}>清空筛选</button>
      </div>

      {/* Vue 里子组件 emit('created') 通知父组件；
          在 React 里等价于：父组件传一个 onCreated 函数进去，子组件直接调用它 */}
      <PublishForm onCreated={() => search()} />

      {/* v-if 的等价物：条件 && JSX，条件为假就什么都不渲染 */}
      {notice && <p className="notice">{notice}</p>}

      <ProductList
        products={products}
        loading={loading}
        onToggle={onToggle}
        onClearQuery={clearQuery}
        onOrdered={onOrdered}
      />

      <h2 className="orders-title">我的订单</h2>
      <OrderList orders={orders} loading={ordersLoading} />
    </div>
  )
}
