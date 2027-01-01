import { supabase } from './supabase'

// Los avisos del navegador («web push»). El navegador nos da una dirección secreta de este dispositivo,
// la guardamos en Supabase y desde allí se envían, aunque la app esté cerrada.
export const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export async function currentSubscription() {
  const registration = canPush ? await navigator.serviceWorker.getRegistration() : undefined
  return (await registration?.pushManager.getSubscription()) ?? null
}

// Guarda este dispositivo, o apunta que hoy has abierto la app.
export async function saveDevice(subscription: PushSubscription) {
  const { keys } = subscription.toJSON()
  const { error } = await supabase.from('push_devices').upsert({
    endpoint: subscription.endpoint,
    p256dh: keys!.p256dh!,
    auth_key: keys!.auth!,
    time_zone: timeZone(),
    seen_at: new Date().toISOString(),
  })
  if (error) throw error
}

// El service worker tarda un momento en estar listo la primera vez. En local no hay.
function whenReady() {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('no service worker')), 6000)),
  ])
}

export async function subscribe() {
  const registration = await whenReady()
  const { data, error } = await supabase.functions.invoke<{ publicKey: string }>('send-reminders', { method: 'GET' })
  if (error || !data) throw error ?? new Error('no key')
  // Empezamos de cero, por si quedaba una dirección de otra cuenta.
  await (await registration.pushManager.getSubscription())?.unsubscribe()
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: data.publicKey })
  try {
    await saveDevice(subscription)
  } catch (problem) {
    await subscription.unsubscribe()
    throw problem
  }
}

// Al apagarlos, y también al cerrar la sesión: los avisos son de quien ha entrado.
export async function unsubscribe() {
  const subscription = await currentSubscription()
  if (!subscription) return
  await supabase.from('push_devices').delete().eq('endpoint', subscription.endpoint)
  await subscription.unsubscribe()
}

export async function sendTest() {
  const subscription = await currentSubscription()
  const { error } = await supabase.functions.invoke('send-reminders', { body: { test: subscription?.endpoint ?? '' } })
  if (error) throw error
}
