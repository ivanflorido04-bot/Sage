// Envía los avisos para apuntar las comidas.
// La base de datos la llama solo cuando toca alguno (ver la migración de los avisos).
// Llamarla de más no hace daño: cada aviso se recoge una sola vez.
import webpush from 'npm:web-push@3.6.7'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}
const reply = (status: number, body: unknown) => Response.json(body, { status, headers: cors })

interface Reminder {
  endpoint: string
  p256dh: string
  auth_key: string
  meal_type: string
  animal: string | null
  color: string | null
}

const api = `${Deno.env.get('SUPABASE_URL')}/rest/v1`
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const asService = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' }

async function call(name: string, body = {}) {
  const response = await fetch(`${api}/rpc/${name}`, { method: 'POST', headers: asService, body: JSON.stringify(body) })
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  return await response.json()
}

// Las claves con las que el navegador sabe que el aviso es nuestro. Se crean una sola vez y no salen de aquí.
async function loadKeys(): Promise<{ public_key: string; private_key: string }> {
  const [saved] = await call('push_keys')
  if (saved) return saved
  const { publicKey, privateKey } = webpush.generateVAPIDKeys()
  const [created] = await call('push_keys', { new_public: publicKey, new_private: privateKey })
  return created
}

const questions: Record<string, string> = {
  breakfast: '¿Qué has desayunado?',
  lunch: '¿Qué has comido?',
  dinner: '¿Qué has cenado?',
}
const animals: Record<string, string> = { otter: 'nutria', rabbit: 'conejo', cat: 'gato', panda: 'panda' }

function messageFor({ meal_type, animal, color }: Reminder, test: boolean) {
  const mine = animal && animals[animal] ? animal : 'otter'
  const shade = color && /^[a-z]+$/.test(color) ? color : 'cinnamon'
  return {
    title: test ? 'Así te avisaré' : questions[meal_type],
    body: test ? 'Los avisos funcionan en este dispositivo.' : `Tu ${animals[mine]} tiene hambre. Apúntalo en un momento.`,
    icon: `/avisos/${mine}-${shade}.png`,
    tag: test ? 'test' : meal_type,
    url: test ? '/' : `/?apuntar=${meal_type}`,
  }
}

async function send(reminder: Reminder, keys: { public_key: string; private_key: string }, test = false) {
  try {
    await webpush.sendNotification(
      { endpoint: reminder.endpoint, keys: { p256dh: reminder.p256dh, auth: reminder.auth_key } },
      JSON.stringify(messageFor(reminder, test)),
      {
        vapidDetails: { subject: 'https://sage-five-psi.vercel.app', publicKey: keys.public_key, privateKey: keys.private_key },
        TTL: 60 * 60, // sin conexión, espera una hora. Después ya no viene a cuento
        urgency: 'high',
        timeout: 8000,
      },
    )
    return true
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    console.error('aviso no enviado', status ?? String(error))
    // Ese dispositivo ya no existe o ha quitado el permiso.
    if (status === 404 || status === 410) {
      await fetch(`${api}/push_devices?endpoint=eq.${encodeURIComponent(reminder.endpoint)}`, { method: 'DELETE', headers: asService })
    }
    return false
  }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors })
  try {
    const keys = await loadKeys()
    // La clave pública es la que necesita el navegador para encender los avisos.
    if (request.method === 'GET') return reply(200, { publicKey: keys.public_key })
    if (request.method !== 'POST') return reply(405, { error: 'method' })

    // «Enviar una prueba»: con la sesión de quien la pide, así que solo llega a sus dispositivos.
    const { test } = await request.json().catch(() => ({}))
    if (typeof test === 'string') {
      const headers = { apikey: request.headers.get('apikey') ?? '', Authorization: request.headers.get('Authorization') ?? '' }
      const found = await fetch(`${api}/push_devices?select=endpoint,p256dh,auth_key&endpoint=eq.${encodeURIComponent(test)}`, { headers })
      if (!found.ok) return reply(401, { error: 'session' })
      const [device] = await found.json()
      if (!device) return reply(404, { error: 'device' })
      const profile = await fetch(`${api}/profiles?select=mascot`, { headers }).then((response) => (response.ok ? response.json() : []))
      const sent = await send({ ...device, ...profile[0]?.mascot }, keys, true)
      return reply(sent ? 200 : 502, { sent })
    }

    const reminders: Reminder[] = await call('take_reminders')
    const sent = await Promise.all(reminders.map((reminder) => send(reminder, keys)))
    return reply(200, { sent: sent.filter(Boolean).length })
  } catch (error) {
    console.error(String(error))
    return reply(500, { error: 'server' })
  }
})
