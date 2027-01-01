import { createApp } from 'vue'
import { createPinia } from 'pinia'

import './assets/main.css'
import { brand } from './brand'
import App from './App.vue'
import { vGlass } from './lib/glass'
import { startLook } from './lib/look'
import router from './router'

document.title = brand.name

startLook()

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.directive('glass', vGlass)

app.mount('#app')

// Al tocar un aviso con la app ya abierta, el service worker nos dice a dónde ir (public/push.js).
navigator.serviceWorker?.addEventListener('message', ({ data }) => {
  if (typeof data?.open !== 'string') return
  const { origin, pathname, search } = new URL(data.open)
  if (origin === location.origin) router.push(pathname + search)
})
