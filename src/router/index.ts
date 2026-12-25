import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { animateRoutes } from './transitions'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // Cada página empieza arriba, salvo al volver atrás, que recupera su posición.
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    // meta.access: 'user' = hay que haber entrado, 'guest' = solo sin sesión.
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue'), meta: { access: 'user' } },
    { path: '/entrar', name: 'login', component: () => import('@/views/LoginView.vue'), meta: { access: 'guest' } },
    { path: '/registro', name: 'register', component: () => import('@/views/RegisterView.vue'), meta: { access: 'guest' } },
    { path: '/recuperar', name: 'forgot', component: () => import('@/views/ForgotPasswordView.vue'), meta: { access: 'guest' } },
    // Se llega desde el enlace del correo; la propia vista comprueba si es válido.
    { path: '/nueva-contrasena', name: 'reset', component: () => import('@/views/ResetPasswordView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Este "guard" se ejecuta antes de cada cambio de página.
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.init()
  if (to.meta.access === 'user' && !auth.isLoggedIn) return { name: 'login' }
  if (to.meta.access === 'guest' && auth.isLoggedIn) return { name: 'home' }
})

animateRoutes(router)

export default router
