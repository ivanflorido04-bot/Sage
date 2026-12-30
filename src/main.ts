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
