import { plain, type FoodItem, type Portion } from './nutrition'

// Entiende frases como "dos huevos, 150 gramos de arroz y un vaso de leche".
// No usa ninguna IA: busca números, medidas y alimentos de la base, de izquierda a derecha.

const list = (words: string) => words.split(' ')

const numbers: Record<string, number> = {
  medio: 0.5, media: 0.5, cuarto: 0.25, cuartos: 0.25, un: 1, una: 1, uno: 1, par: 2, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, docena: 12, trece: 13, catorce: 14, quince: 15,
  dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veinticinco: 25, treinta: 30, cuarenta: 40,
  cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300,
  cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900, mil: 1000,
}
// Medidas exactas, en gramos o mililitros.
const weights: Record<string, number> = {
  g: 1, gr: 1, gramo: 1, gramos: 1, kg: 1000, kilo: 1000, kilos: 1000, kilogramo: 1000, kilogramos: 1000,
  ml: 1, mililitro: 1, mililitros: 1, cl: 10, centilitro: 10, centilitros: 10, l: 1000, litro: 1000, litros: 1000,
}
// Medidas de cocina. El número es lo que pesan si el alimento no tiene esa misma ración. 0: vale su ración.
const measures: Record<string, number> = {
  vaso: 200, taza: 250, copa: 150, cana: 200, tercio: 330, botellin: 200, jarra: 500, bol: 300, cucharada: 15, cucharadita: 5, punado: 30,
  lata: 0, plato: 0, racion: 0, unidad: 0, pieza: 0, porcion: 0, trozo: 0, rebanada: 0, loncha: 0, filete: 0, lomo: 0, tajada: 0,
  rodaja: 0, onza: 0, diente: 0, cazo: 0, cacito: 0, bola: 0, capsula: 0, pastilla: 0, bolsa: 0,
}
// Lo que pesa uno, cuando la ración habitual son varios.
const pieces: Record<string, number> = {
  Fresas: 12, Arándanos: 1.5, Frambuesas: 4, Cerezas: 8, Uvas: 5, Almendras: 1.2, Nueces: 5, Avellanas: 1.5, Anacardos: 1.6,
  Pistachos: 0.7, Cacahuetes: 0.8, Champiñones: 18, 'Espárragos cocidos': 16, 'Gambas cocidas': 10, 'Mejillones cocidos': 8,
  'Sardinas en lata': 25, 'Huevos revueltos': 55,
}
// Con una palabra tan general, lo más habitual, por orden.
const usual: Record<string, string[]> = {
  pan: ['Pan de barra', 'Pan de molde blanco'], pavo: ['Pechuga de pavo a la plancha'], tostada: ['Tostada con tomate y aceite'],
  avena: ['Copos de avena'], atun: ['Atún en lata al natural'], leche: ['Leche semidesnatada'], salmon: ['Salmón a la plancha'],
  proteina: ['Proteína de suero (whey)'],
}

const links = new Set(list('de del la el los las lo al a en sin'))
const fillers = new Set(list(
  'he hemos me comido tomado bebido cenado desayunado almorzado merendado comi cene desayune tome bebi hoy ayer para comer cenar desayunar merendar ' +
  'desayuno comida cena merienda almuerzo y e con mas tambien luego despues ademas otro otra unos unas algo poco poquito mucho pues eh bueno mi agua ' +
  'que como fue era por manana tarde noche mediodia aproximadamente casi menos solo sola',
))
// Dicen cómo es un alimento: nunca empiezan uno.
const traits = new Set(list(
  'blanco cocido natural plancha integral crudo rojo verde negro largo entero desnatado semidesnatado firme frito duro mixto griego guisado asado ' +
  'hervido horno vapor grande pequeno fresco caliente frio casero salteado light maduro exprimido',
).map(stem))

// Quita el plural y el género: "cocidas" y "cocido" son la misma palabra.
function stem(word: string) {
  let base = word.length > 3 ? word.replace(/s$/, '') : word
  if (base.length > 3) base = base.replace(/e$/, '')
  if (base.length > 4) base = base.replace(/[ao]$/, '')
  return base.replace(/z$/, 'c')
}

const measureOf = (word: string) => Object.keys(measures).find((name) => stem(name) === stem(word))

interface Amount {
  count: number | null
  weight?: number
  measure?: string
}

export function gramsFor(food: FoodItem, { count, weight, measure }: Amount) {
  const half = food.serving.startsWith('media ') // "media unidad": una entera son dos raciones
  const serving = plain(food.serving)
  let one = food.servingGrams
  if (weight) one = weight
  else if (measure && measure !== serving && measures[measure]) one = measures[measure]!
  else if (count !== null && (!measure || measure === 'unidad' || measure === 'pieza')) {
    if (pieces[food.name]) one = pieces[food.name]!
    else if (half) one *= 2
    else if (!measure && count >= 30) one = 1 // "200 de pollo"
  }
  return Math.min(3000, Math.max(1, Math.round(one * (count ?? 1))))
}

interface Entry {
  food: FoodItem
  name: string[] // sin "de", "la"…, para comparar
  all: Set<string>
  joined: boolean // "Arroz con pollo": solo vale si se dice seguido
}

const stems = (text: string) => plain(text).split(/[^a-z0-9]+/).filter((word) => word && !links.has(word)).map(stem)

function matches(entries: Entry[], words: string[], measure?: string) {
  const together = words.join(' ')
  const linked = words.includes('con') || words.includes('y')
  const usualNames = (words.length === 1 && Object.entries(usual).find(([word]) => stem(word) === words[0])?.[1]) || []
  return entries
    .filter(({ name, all, joined }) => {
      if (words.length === 1) return all.has(words[0]!)
      if (linked || joined) return `${name.join(' ')} `.startsWith(`${together} `)
      return words.every((word) => all.has(word))
    })
    .map((entry, order) => {
      const { food, name } = entry
      const place = name[0] === words[0] ? 0 : food.kind === 'dish' ? 3 : name.includes(words[0]!) ? 1 : 2
      const exact = name.join(' ') === together
      const served = measure !== undefined && plain(food.serving) === measure
      const known = usualNames.indexOf(food.name)
      return { food, rank: [exact ? 0 : 1, served ? 0 : 1, known < 0 ? usualNames.length : known, place, name.length, order] }
    })
    .sort((a, b) => {
      const i = a.rank.findIndex((value, at) => value !== b.rank[at])
      return i < 0 ? 0 : a.rank[i]! - b.rank[i]!
    })
    .map(({ food }) => food)
}

let lastId = 0

export function understand(text: string, known: FoodItem[]): { portions: Portion[]; unknown: string[] } {
  const entries = known.map((food): Entry => {
    const name = stems(food.name)
    return { food, name, all: new Set([...name, ...stems(food.words)]), joined: name.includes('con') }
  })
  // "200g" → "200 g", "1/2" → "0.5", "1,5" → "1.5". Las comas de la frase se quedan sueltas.
  const words = plain(text)
    .replace(/½|\b1\/2\b/g, ' 0.5 ').replace(/¼|\b1\/4\b/g, ' 0.25 ')
    .replace(/(\d)[.](\d{3})(?!\d)/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d)([a-z])/g, '$1 $2').replace(/\.(?!\d)|[,;:\n]/g, ' , ')
    .split(/[^a-z0-9.,]+/).filter(Boolean)

  const numberAt = (at: number) => {
    const word = words[at] ?? ''
    return /^\d+(\.\d+)?$/.test(word) ? Number(word) : Object.hasOwn(numbers, word) ? numbers[word]! : null
  }

  const found: { foods: FoodItem[]; amount: Amount }[] = []
  const unknown: string[] = []
  let amount: Amount = { count: null }
  let joined = true // si lo que viene es algo nuevo y no la cantidad de lo anterior
  let i = 0

  while (i < words.length) {
    const word = words[i]!

    // Una cantidad: "dos", "treinta y cinco", "un vaso y medio"…
    let count = numberAt(i)
    if (count !== null) {
      i++
      for (;;) {
        const and = words[i] === 'y' ? 1 : 0
        const next = numberAt(i + and)
        const previous = words[i - 1]!
        if (next === null || /^\d/.test(words[i + and]!)) break
        if (/^cuartos?$/.test(words[i + and]!) && !and) count *= next // "tres cuartos"
        else if (next === 0.5 && and) count += next
        else if (words[i + and] === 'par' || words[i + and] === 'docena') count *= next // "media docena"
        else if (next === 1000) count *= next
        else if (count >= 20 && next < count && next >= 1 && (count >= 100 || (and && next < 10)) && !/^\d/.test(previous)) count += next
        else break
        i += and + 1
      }
      if (words[i] === 'de' && Object.hasOwn(weights, words[i + 1] ?? '')) i++ // "un cuarto de kilo"
      amount = { count }
      const unit = words[i] ?? ''
      if (Object.hasOwn(weights, unit)) {
        amount.weight = weights[unit]!
        i++
      } else {
        const measure = measureOf(unit)
        if (measure) {
          amount.measure = measure
          i++
        }
      }
      if ((amount.weight || amount.measure) && words[i] === 'y' && /^medi[oa]$/.test(words[i + 1] ?? '')) {
        amount.count = count + 0.5
        i += 2
      }
      // "Arroz, 150 gramos": la cantidad va detrás.
      const last = found.at(-1)
      if (amount.weight && last && last.amount.count === null && !joined && words[i] !== 'de') {
        last.amount = amount
        amount = { count: null }
      }
      continue
    }

    if (word === 'sin') {
      i += 2 // "sin azúcar" no es azúcar
      continue
    }
    if (word === ',' || links.has(word) || fillers.has(word)) {
      if (word === 'y' || word === 'con' || word === 'mas') joined = true
      i++
      continue
    }

    // Un alimento: nos quedamos con el nombre más largo que exista.
    let foods: FoodItem[] = []
    let end = i + 1
    if (!traits.has(stem(word))) {
      const phrase: string[] = []
      for (let j = i; j < words.length && phrase.length < 6; j++) {
        const next = words[j]!
        if (next === ',' || /^\d/.test(next)) break
        if (links.has(next)) continue
        phrase.push(stem(next))
        if (next === 'y' || next === 'con') continue
        const here = matches(entries, phrase, amount.measure)
        if (here.length) {
          foods = here
          end = j + 1
        }
      }
    }
    // "Sopa de miso": si solo le suena "sopa", mejor decir que no lo conoce.
    const rest = words[end] === 'de' ? words[end + 1] : undefined
    const vague = foods.length && rest && !stems(foods[0]!.name).includes(stem(word)) && !matches(entries, [stem(rest)]).length
    if (vague) foods = []

    if (foods.length) {
      found.push({ foods, amount })
      amount = { count: null }
      joined = false
    } else if (!traits.has(stem(word)) && word.length > 2) {
      // Las palabras seguidas que no conoce van juntas: "sopa de miso".
      while (end < words.length) {
        const next = words[end]!
        const after = links.has(next) ? words[end + 1] : next
        if (!after || after === ',' || fillers.has(after) || links.has(after) || numberAt(links.has(next) ? end + 1 : end) !== null) break
        if (matches(entries, [stem(after)]).length) break
        end += links.has(next) ? 2 : 1
      }
      unknown.push(words.slice(i, end).join(' '))
      amount = { count: null }
      joined = false
    }
    i = end
  }

  const portions = found.map(({ foods, amount: said }): Portion => {
    const options = foods.slice(0, 12).map((food) => ({ food, grams: gramsFor(food, said) }))
    return { id: ++lastId, food: options[0]!.food, grams: options[0]!.grams, estimated: false, options }
  })
  return { portions, unknown: [...new Set(unknown)] }
}
