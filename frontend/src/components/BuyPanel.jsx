// 购买面板：嵌在每个商品卡片里。
// Vue 版里用 computed 算出的 valid 和 totalFen，在 React 里就是普通变量——
// 组件函数每次渲染会整个重跑，值自然就是最新算出来的，不需要额外包装。
import { useState } from 'react'
import { api } from '../api/client'
import { fenToYuan } from '../utils/money'
import './BuyPanel.css'

// product：父组件传下来的商品（读 price / stock / status / id）
// onOrdered：下单成功后的回调，由 App 层层传进来（等价于 Vue 的 emit('ordered')）
export default function BuyPanel({ product, onOrdered }) {
  // 数量存文本，不存数字："1.5"、"-1"、"abc" 这些非法输入得先看到原始字符串才能判非法
  const [quantity, setQuantity] = useState('1')

  // 下单失败的提示，直接放后端返回的 message
  // 失败不会触发列表重拉，组件不会被销毁，所以这条红字放本地是安全的
  const [error, setError] = useState('')

  // 提交中禁用按钮，防止连点下两单
  const [submitting, setSubmitting] = useState(false)

  // 本地只校验格式：必须是正整数。
  // 库存够不够、有没有下架，故意不在这里判——那两个是状态问题，交给服务器
  const s = quantity.trim()
  const valid = /^\d+$/.test(s) && Number(s) > 0

  // 预估合计，单位是"分"。分是整数，整数 × 整数 = 精确整数，不可能出现浮点尾巴
  const totalFen = valid ? product.price * Number(s) : null

  async function submit() {
    // 上一次请求还没回来就再点，直接忽略
    if (submitting) return

    // 每次先清掉上一条红字
    setError('')

    if (!valid) {
      setError('购买数量必须是正整数')
      return
    }

    setSubmitting(true)
    try {
      // quantity 必须传"数字"，不能传 "2" 这种字符串
      const order = await api.createOrder({
        productId: product.id,
        quantity: Number(quantity.trim()),
      })

      // 数量重置回 1：不重置的话，用户看到提示以为没点上，再点一次就重复下单了
      setQuantity('1')

      // 成功提示不在这里显示：下面这句回调会引来 App 的 search()，
      // 整个列表会被卸载重建，本地状态活不过那一刻。
      // 所以把订单号交给上层，由永远不会被卸载的 App 去显示
      onOrdered({ productId: product.id, orderNo: order.orderNo })
    } catch (e) {
      // client.js 抛出来的就是后端的 message："库存不足" / "商品已下架" 都这样自动显示
      setError(e.message)
    } finally {
      // 失败也要解禁，否则按钮永久点不动
      setSubmitting(false)
    }
  }

  return (
    <div className="buy">
      {/* label 包住 input，就不用 htmlFor/id 了，也不会有 id 撞车的问题 */}
      <label className="qty-label">
        数量
        <input
          className="qty"
          type="text"
          inputMode="numeric"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
      </label>

      {/* 合计：分算完再交给 fenToYuan 统一格式化成 ¥xx.xx；数量非法时显示破折号 */}
      <span className="total">{totalFen === null ? '—' : fenToYuan(totalFen)}</span>

      <button type="button" className="buy-btn" disabled={submitting} onClick={submit}>
        {submitting ? '提交中…' : '购买'}
      </button>

      {/* 只在这里显示失败提示；成功提示由 App 统一显示 */}
      {error && <p className="buy-error">{error}</p>}
    </div>
  )
}
