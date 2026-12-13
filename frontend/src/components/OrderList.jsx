// 订单是"扫读型"数据，用表格；商品是"操作型"数据，用卡片。这是两者的分工。
// orders 和 loading 都是 App 传下来的，这个组件只负责画，不碰数据
import { fenToYuan } from '../utils/money'
import './OrderList.css'

// 状态中文映射，全站只维护这一份
const STATUS_TEXT = {
  created: '待支付',
  paid: '已支付',
}

// 兜底：遇到没见过的状态就原样显示，绝不留空白
function statusText(status) {
  return STATUS_TEXT[status] || status
}

export default function OrderList({ orders = [], loading = false }) {
  return (
    <div className="order-list-root">
      {/* 三态互斥：加载中 / 空态 / 表格 */}
      {loading ? (
        <p className="state">加载中…</p>
      ) : !orders.length ? (
        <p className="state">还没有订单。</p>
      ) : (
        <table className="order-table">
          <thead>
            <tr>
              <th>订单号</th>
              <th>商品</th>
              <th>数量</th>
              <th>金额</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {/* 服务器按 id 倒序返回，最新的订单自动在最上面 */}
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="mono">{order.orderNo}</td>

                {/* 商品名：服务器冗余存了一份 productTitle，
                    不用回查商品表，也不怕商品后来被改名或下架 */}
                <td className="title">{order.productTitle}</td>

                <td className="num">{order.quantity}</td>

                {/* 金额直接用服务器的 totalAmount，不在前端重算 */}
                <td className="num amount">{fenToYuan(order.totalAmount)}</td>

                <td>
                  {/* 动态类名：paid 绿、created 橙，和商品徽标同一套配色逻辑 */}
                  <span className={`badge ${order.status}`}>{statusText(order.status)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
