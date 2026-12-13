import { fenToYuan } from '../utils/money'
import BuyPanel from './BuyPanel'
import './ProductList.css'

// props 直接写在函数参数里（等价于 Vue 的 defineProps）：
// products / loading 是父组件传下来的数据；
// onToggle / onClearQuery / onOrdered 是父组件传下来的"回调函数"，
// 子组件想通知父组件，直接调用它们就行（等价于 Vue 的 emit）
export default function ProductList({
  products = [],
  loading = false,
  onToggle,
  onClearQuery,
  onOrdered,
}) {
  return (
    <div className="product-list-root">
      {/* 三态互斥：加载中 / 空态 / 列表，三元表达式保证它们不可能同时出现 */}
      {loading ? (
        <p className="state">加载中…</p>
      ) : !products.length ? (
        <div className="state">
          <p>没找到匹配的商品。</p>
          {/* 组件自己不知道 keyword 是什么（那是 App 的数据），
              所以只能调用父组件给的 onClearQuery，请父亲去清空 */}
          <button onClick={onClearQuery}>清空筛选</button>
        </div>
      ) : (
        <div className="product-list">
          {/* v-for 的等价物：数组 .map(...) 生成一组 JSX，key 帮 React 准确追踪每个卡片 */}
          {products.map((product) => (
            <div key={product.id} className="product-card">

              {/* 卡片头部：标题 + 状态徽标 */}
              <div className="card-header">
                {/* { } 插值会自动转义 HTML，
                    mock 里那条 <script>alert('xss')</script> 会安全地显示成文字 */}
                <h3 className="title">{product.title}</h3>

                {/* 动态类名：status 是 "on" 时 class 是 "badge on"，"off" 时是 "badge off" */}
                <span className={`badge ${product.status}`}>
                  {product.status === 'on' ? '在售' : '已下架'}
                </span>
              </div>

              {/* 价格：fenToYuan 把分转成 ¥xx.xx */}
              <p className="price">{fenToYuan(product.price)}</p>

              <p className="meta">
                <span>库存 {product.stock}</span>
                <span>{product.category}</span>
                {/* 条件渲染：库存为 0 时才显示"缺货" */}
                {product.stock === 0 && <span className="out-of-stock">缺货</span>}
              </p>

              <p className="seller">{product.sellerName}</p>

              {/* 上下架按钮：在售时显示"下架"，已下架时显示"上架" */}
              <div className="actions">
                <button onClick={() => onToggle(product)}>
                  {product.status === 'on' ? '下架' : '上架'}
                </button>
              </div>

              {/* 每个卡片一个购买面板，下单成功后原样往上转告 App */}
              <BuyPanel product={product} onOrdered={onOrdered} />

            </div>
          ))}
        </div>
      )}
    </div>
  )
}
