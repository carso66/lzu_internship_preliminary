// 发布商品的表单。
// 和 Vue 版相比最大的变化：每个 state 都是 [值, set值] 一对，
// 输入框改成"受控"——value 绑 state、onChange 改 state（替代 v-model）。
import { useState } from 'react'

import { api } from '../api/client'
// 分类全站唯一来源
import { CATEGORIES } from '../constants'
import { yuanToFen } from '../utils/money'
import './PublishForm.css'

// onCreated：发布成功后由 App 传进来的回调（等价于 Vue 的 emit('created')）
export default function PublishForm({ onCreated }) {
  // 表单数据。price 和 stock 存的是用户敲进去的"文本"，
  // 因为校验要看原始字符串（比如 "1.999" 必须能识别出来当非法）
  const [form, setForm] = useState({
    title: '',
    price: '',
    stock: '',
    category: '',
    description: '',
  })

  // 每个字段各自的错误信息，空字符串 = 这个字段没有错误
  const [errors, setErrors] = useState({ title: '', price: '', stock: '', category: '' })

  // 表单顶部的整体错误（来自服务器，比如 503）
  const [topError, setTopError] = useState('')
  // 发布成功的行内提示
  const [success, setSuccess] = useState('')
  // 是否正在提交：true 时按钮禁用并显示"提交中…"，防止连点重复发布
  const [submitting, setSubmitting] = useState(false)

  // 改一个字段的通用写法：
  // setForm 传"新对象"（展开旧的 + 覆盖这一个字段），绝不能写 form.title = ...
  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  // 校验函数：返回 true 表示全部通过，false 表示有错
  // 每次进来把错误对象整个换成新的，避免上次的红字残留
  function validate() {
    const next = { title: '', price: '', stock: '', category: '' }

    // 标题：先去掉首尾空格再算长度，全是空格等于没填
    const title = form.title.trim()
    if (title.length === 0) {
      next.title = '请填写商品标题'
    } else if (title.length > 50) {
      next.title = `标题最多 50 个字，当前 ${title.length} 个`
    }

    // 价格：yuanToFen 返回 null 就说明不是合法的"元"
    // 覆盖了：空、0、负数、"abc"、超过两位小数
    if (yuanToFen(form.price) === null) {
      next.price = '价格必须大于 0，且最多两位小数'
    }

    // 库存：/^\d+$/ 只允许纯数字，"-1"、"1.5"、"1e3" 都会被拒绝
    const stockText = String(form.stock).trim()
    if (!/^\d+$/.test(stockText)) {
      next.stock = '库存必须是 0~999 的整数'
    } else if (Number(stockText) > 999) {
      next.stock = '库存不能超过 999'
    }

    // 分类：必须真的是 CATEGORIES 里的一项，防止有人手改 DOM 传非法值
    if (!CATEGORIES.includes(form.category)) {
      next.category = '请选择分类'
    }

    setErrors(next)
    // 四个字段都没错才算通过
    return !next.title && !next.price && !next.stock && !next.category
  }

  // 提交成功或用户手动清空时调用：把所有输入恢复成初始状态
  function resetForm() {
    setForm({ title: '', price: '', stock: '', category: '', description: '' })
    setErrors({ title: '', price: '', stock: '', category: '' })
    setTopError('')
  }

  // 表单提交：按钮是 type="submit"，所以监听 form 的 onSubmit。
  // evt.preventDefault() 阻止浏览器默认的整页刷新（Vue 里是 @submit.prevent）
  async function onSubmit(evt) {
    evt.preventDefault()

    // 双保险：上一次还没回来时，直接忽略新的提交
    if (submitting) return

    // 每次提交先清掉上一次的成功/失败提示
    setTopError('')
    setSuccess('')

    // 校验不过就直接 return，一个请求都不发
    if (!validate()) return

    // 能走到这里说明价格一定合法
    const priceFen = yuanToFen(form.price)

    setSubmitting(true)
    try {
      // price 传的是"分"的整数，绝对不传用户输入的 "19.90" 字符串
      const created = await api.createProduct({
        title: form.title.trim(),
        price: priceFen,
        stock: Number(String(form.stock).trim()),
        category: form.category,
        description: form.description.trim(),
      })

      // 标题必须在 resetForm() 之前取！resetForm 会把 form.title 清空
      const createdTitle = (created && created.title) || form.title.trim()

      // 服务器确认成功后才清空表单，失败了要保留用户填的内容让他改
      resetForm()
      setSuccess(`发布成功！《${createdTitle}》已上架`)

      // 通知父组件"发布成功了"，父组件收到后去调 search() 刷新列表
      onCreated()
    } catch (e) {
      // client.js 抛出来的就是后端 message，直接显示在表单顶部
      setTopError(e.message)
    } finally {
      // 不管成功失败都要解除禁用，否则失败后按钮永远点不动
      setSubmitting(false)
    }
  }

  return (
    <form className="publish-form" onSubmit={onSubmit}>
      <h2 className="form-title">发布商品</h2>

      {/* 顶部提示二选一：成功用 role="status"（温和播报），失败用 role="alert"（立刻打断朗读） */}
      {success ? (
        <p className="form-success" role="status">{success}</p>
      ) : topError ? (
        <p className="form-error" role="alert">{topError}</p>
      ) : null}

      {/* 标题。React 里 label 和 input 的关联属性叫 htmlFor（对应 HTML 的 for） */}
      <div className="field">
        <label htmlFor="publish-title">标题</label>
        <input
          id="publish-title"
          type="text"
          placeholder="例如：九成新自行车"
          value={form.title}
          onChange={(e) => updateField('title', e.target.value)}
        />
        {/* 错误紧贴在输入框正下方，不用 alert */}
        {errors.title && <p className="field-error">{errors.title}</p>}
      </div>

      {/* 价格：用 inputMode 而不是 type="number"：
          number 输入框会吞掉非法字符，导致看不到用户到底敲了什么 */}
      <div className="field">
        <label htmlFor="publish-price">价格（元）</label>
        <input
          id="publish-price"
          type="text"
          inputMode="decimal"
          placeholder="例如：19.90"
          value={form.price}
          onChange={(e) => updateField('price', e.target.value)}
        />
        {errors.price && <p className="field-error">{errors.price}</p>}
      </div>

      {/* 库存 */}
      <div className="field">
        <label htmlFor="publish-stock">库存</label>
        <input
          id="publish-stock"
          type="text"
          inputMode="numeric"
          placeholder="0~999 的整数"
          value={form.stock}
          onChange={(e) => updateField('stock', e.target.value)}
        />
        {errors.stock && <p className="field-error">{errors.stock}</p>}
      </div>

      {/* 分类：选项从 CATEGORIES 生成，不硬编码 */}
      <div className="field">
        <label htmlFor="publish-category">分类</label>
        <select
          id="publish-category"
          value={form.category}
          onChange={(e) => updateField('category', e.target.value)}
        >
          {/* 空 value 代表"还没选"，校验时会因为不在 CATEGORIES 里而被拦下 */}
          <option value="">请选择分类</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {errors.category && <p className="field-error">{errors.category}</p>}
      </div>

      {/* 描述：选填。maxLength 拦住输入，服务器也会校验 */}
      <div className="field">
        <label htmlFor="publish-description">描述（选填，最多 200 字）</label>
        <textarea
          id="publish-description"
          rows="3"
          maxLength={200}
          placeholder="新旧程度、取货地点等"
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)}
        />
      </div>

      {/* disabled 提交中变禁用，文案也跟着变，让用户知道"点了，正在等服务器" */}
      <button type="submit" className="submit-btn" disabled={submitting}>
        {submitting ? '提交中…' : '发布商品'}
      </button>
    </form>
  )
}
