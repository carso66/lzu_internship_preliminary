// React 版的入口，和 Vue 的 createApp(App).mount('#app') 一一对应：
// createRoot 找到 index.html 里的 #root，把 <App /> 挂进去
import { createRoot } from 'react-dom/client'
import './style.css'
import './App.css'
import App from './App'

createRoot(document.getElementById('root')).render(<App />)
