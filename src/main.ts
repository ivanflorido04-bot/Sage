import { createApp } from 'vue'
import { createPinia } from 'pinia'

import './assets/main.css'
import { brand } from './brand'
import App from './App.vue'
import router from './router'

document.title = brand.name

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
