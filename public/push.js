// Se carga dentro del service worker, que sigue vivo con la app cerrada.
// Recibe los avisos y los enseña (los envía supabase/functions/send-reminders).
self.addEventListener('push', (event) => {
  const { title, body, icon, tag, url } = event.data.json()
  event.waitUntil(self.registration.showNotification(title, { body, icon, tag, badge: '/avisos/badge.png', lang: 'es', data: { url } }))
})

// Al tocarlo: si la app ya está abierta la usamos. Si no, la abrimos.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url ?? '/', self.location.origin).href
  event.waitUntil(
    (async () => {
      const [app] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (!app) return self.clients.openWindow(url)
      app.postMessage({ open: url })
      await app.focus()
    })(),
  )
})
