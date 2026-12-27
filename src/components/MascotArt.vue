<script setup lang="ts">
import { computed } from 'vue'
import { colors, type Mascot, type Mood } from '@/lib/mascot'

const props = withDefaults(defineProps<{ mascot: Mascot; mood?: Mood; still?: boolean }>(), { mood: 'happy' })

const ink = '#1b2420'

// Una pieza es una forma con su relleno. flip la dibuja en espejo, al otro lado.
interface Piece {
  d: string
  fill: string
  flip?: boolean
}
interface Line {
  d: string
  width: number
  opacity?: number
  flip?: boolean
}

const head = 'M120 36C158 36 177 54 181 79C198 92 197 121 173 131C154 139 86 139 67 131C43 121 42 92 59 79C63 54 82 36 120 36Z'
const strongBody = 'M78 134C64 146 66 166 76 180C80 194 78 206 78 216C80 230 108 231 114 222C117 215 123 215 126 222C132 231 160 230 162 216C162 206 160 194 164 180C174 166 176 146 162 134Z'
const softBody = 'M84 134C74 160 71 190 75 215C78 229 107 231 113 222C116 215 124 215 127 222C133 231 162 229 165 215C169 190 166 160 156 134Z'
const roundTail = 'M158 208a11 11 0 1 0 22 0a11 11 0 1 0-22 0Z'
const arms = {
  relaxed: 'M150 146C172 144 190 158 188 171C185 183 166 178 152 168Z',
  raised: 'M150 164C166 160 180 148 186 134C194 124 208 132 204 146C198 166 174 180 152 178Z',
  flexed: 'M150 150C162 137 184 136 193 150C196 144 197 138 198 132C193 115 221 109 225 126C229 142 227 158 220 168C208 183 174 183 152 174Z',
  firm: 'M150 146C174 138 196 152 196 170C196 184 188 196 178 197C167 197 166 186 170 179C164 176 156 172 152 168Z',
  tummy: 'M162 141C186 145 195 164 185 178C175 191 152 191 140 186C130 180 135 169 146 170C154 170 157 165 154 157C150 148 153 140 162 141Z',
}

const strong = computed(() => props.mascot.build === 'strong')
const color = computed(() => colors.find(({ id }) => id === props.mascot.color) ?? colors[0])
const light = computed(() => (props.mascot.color === 'snow' ? '#ffffff' : '#fff8ec'))
const limb = computed(() => (props.mascot.animal === 'panda' ? color.value.dark : color.value.base))

const both = (d: string, fill: string): Piece[] => [{ d, fill }, { d, fill, flip: true }]

// Lo que va detrás de la cabeza: cola, orejas, brazos y cuerpo.
const back = computed<Piece[]>(() => {
  const { base, dark } = color.value
  const pieces: Piece[] = {
    otter: [
      { d: 'M150 206C176 214 200 206 211 186C219 176 232 184 228 198C220 224 184 236 148 226Z', fill: base },
      ...both('M171 74C168 56 180 45 191 51C203 58 199 76 184 82Z', dark),
    ],
    rabbit: [
      { d: roundTail, fill: base },
      { d: 'M108 46C92 38 80 8 88 -10C96 -24 112 -14 116 8C118 22 116 36 114 46Z', fill: base },
      { d: 'M128 46C126 22 138 -2 156 -10C176 -18 200 -2 204 20C206 34 192 36 184 24C176 14 166 16 160 28C156 38 150 46 144 50Z', fill: base },
    ],
    cat: [
      { d: 'M150 208C182 216 198 200 194 182C191 168 208 162 213 176C220 204 194 234 150 226Z', fill: dark },
      ...both('M140 44C152 30 166 20 176 19C183 32 184 52 180 72Z', base),
    ],
    panda: [{ d: roundTail, fill: dark }, ...both('M150 48C150 28 170 18 184 28C198 40 192 60 174 66Z', dark)],
  }[props.mascot.animal]

  if (props.mood !== 'hungry') {
    const up = strong.value ? arms.flexed : arms.raised
    const down = strong.value ? arms.firm : arms.relaxed
    const right = props.mood === 'party' ? up : props.mood === 'happy' && strong.value ? arms.flexed : down
    pieces.push({ d: right, fill: limb.value }, { d: props.mood === 'party' ? up : down, fill: limb.value, flip: true })
  }
  return [...pieces, { d: strong.value ? strongBody : softBody, fill: base }]
})

// Lo que va delante del cuerpo: las manos en la barriga y el pañuelo.
const front = computed<Piece[]>(() => [
  ...(props.mood === 'hungry' ? both(arms.tummy, limb.value) : []),
  ...(props.mascot.extra === 'scarf'
    ? [{ d: 'M78 130C100 142 140 142 162 130C166 138 164 146 158 148C148 152 136 153 132 153L120 172L108 153C104 153 92 152 82 148C76 146 74 138 78 130Z', fill: '#ff8f7a' }]
    : []),
])

const hat = computed<Piece[]>(() => {
  switch (props.mascot.extra) {
    case 'band':
      return [
        { d: 'M62 66C98 54 142 54 178 66L181 80C142 67 98 67 59 80Z', fill: '#c9e265' },
        { d: 'M178 66C190 58 204 58 208 64C202 68 200 72 204 80C194 82 186 80 180 78Z', fill: '#c9e265' },
      ]
    case 'leaf':
      return [{ d: 'M120 38C118 28 119 20 122 14C130 -4 152 -6 164 0C162 18 144 28 124 24C123 29 123 34 124 38Z', fill: '#8fd077' }]
    case 'cap':
      return [
        { d: 'M66 68C64 34 92 20 120 20C148 20 176 34 174 68C140 58 100 58 66 68Z', fill: '#2f9160' },
        { d: 'M100 60C134 52 176 56 200 72C204 80 194 82 184 79C158 70 128 68 102 70Z', fill: '#1f6b45' },
      ]
    default:
      return []
  }
})

const headPiece = computed<Piece>(() => ({ d: head, fill: color.value.base }))
const outline = computed(() => [...back.value, ...front.value, headPiece.value, ...hat.value])

const belly = computed(() => {
  if (props.mascot.color === 'snow') return ''
  if (strong.value) return 'M92 144C84 158 90 172 96 182C98 196 100 206 104 210C112 206 128 206 136 210C140 206 142 196 144 182C150 172 156 158 148 144Z'
  return props.mascot.animal === 'cat' ? '' : 'M120 150C140 150 148 172 146 190C143 204 97 204 94 190C92 172 100 150 120 150Z'
})

const muscles = computed<Line[]>(() => {
  if (!strong.value) return []
  const fist: Line[] = [
    { d: 'M205 128Q208 133 213 130M206 137Q210 141 215 137', width: 3, opacity: 0.8 },
    { d: 'M178 160Q186 166 194 160', width: 3, opacity: 0.55 },
  ]
  return [
    { d: 'M98 161Q109 171 120 162Q131 171 142 161', width: 3.4, opacity: 0.8 },
    { d: 'M120 176V198M108 181H114M126 181H132M109 192H114M126 192H131', width: 3, opacity: 0.65 },
    ...(props.mood === 'happy' || props.mood === 'party' ? fist : []),
    ...(props.mood === 'party' ? fist.map((line) => ({ ...line, flip: true })) : []),
  ]
})

const face = computed<Line[]>(() => {
  const { animal, extra } = props.mascot
  const closed = { party: 'M91 95Q98 84 105 95M135 95Q142 84 149 95', asleep: 'M91 92Q98 99 105 92M135 92Q142 99 149 92', happy: '', hungry: '' }[props.mood]
  return [
    ...(animal === 'cat' && extra !== 'band' && extra !== 'cap' ? [{ d: 'M120 42V54M107 44L109 53M133 44L131 53', width: 4, opacity: 0.8 }] : []),
    ...(animal === 'otter' || animal === 'cat' ? [{ d: 'M64 104L50 101M65 113L52 116M176 104L190 101M175 113L188 116', width: 3, opacity: 0.85 }] : []),
    ...(closed ? [{ d: closed, width: 4.5 }] : []),
    ...(props.mood === 'happy' || props.mood === 'asleep' ? [{ d: 'M112 110Q116 116 120 110Q124 116 128 110', width: 3.4 }] : []),
  ]
})

const mirror = (piece: { flip?: boolean }) => (piece.flip ? 'translate(240) scale(-1 1)' : undefined)
</script>

<template>
  <svg viewBox="-6 -30 252 272" class="mascot" :class="{ still }" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="120" cy="229" rx="62" ry="8" opacity=".28" />
    <g class="body">
      <!-- El borde claro de pegatina: las mismas piezas, con un trazo más gordo, por debajo de todo -->
      <g stroke="#fffdf6" stroke-width="19">
        <path v-for="(piece, i) in outline" :key="i" :d="piece.d" :fill="piece.fill" :transform="mirror(piece)" />
      </g>

      <g :stroke="ink" stroke-width="6.5">
        <path v-for="(piece, i) in back" :key="i" :d="piece.d" :fill="piece.fill" :transform="mirror(piece)" />
      </g>
      <path v-if="belly" :d="belly" :fill="light" opacity=".75" />
      <g fill="none" :stroke="ink">
        <path v-for="(line, i) in muscles" :key="i" :d="line.d" :stroke-width="line.width" :opacity="line.opacity" :transform="mirror(line)" />
      </g>
      <g :stroke="ink" stroke-width="6.5">
        <path v-for="(piece, i) in front" :key="i" :d="piece.d" :fill="piece.fill" :transform="mirror(piece)" />
      </g>

      <!-- Por dentro de las orejas -->
      <g v-if="mascot.animal === 'cat'" fill="#ffab9b">
        <path d="M156 38Q166 30 171 30Q174 42 173 54Z" />
        <path d="M156 38Q166 30 171 30Q174 42 173 54Z" transform="translate(240) scale(-1 1)" />
      </g>
      <path v-if="mascot.animal === 'rabbit'" d="M104 32C98 20 96 6 99 -2C105 -4 109 14 109 32Z" fill="#ffb4a6" />

      <path :d="head" :fill="headPiece.fill" :stroke="ink" stroke-width="6.5" />
      <g v-if="mascot.animal === 'panda'">
        <ellipse cx="96" cy="92" rx="16.5" ry="19" transform="rotate(18 96 92)" :fill="color.dark" />
        <ellipse cx="144" cy="92" rx="16.5" ry="19" transform="rotate(-18 144 92)" :fill="color.dark" />
        <circle cx="97" cy="92" r="9" fill="#fff" />
        <circle cx="143" cy="92" r="9" fill="#fff" />
      </g>
      <path v-if="mascot.animal === 'otter'" d="M120 97C140 95 152 106 149 118C146 131 94 131 91 118C88 106 100 95 120 97Z" :fill="light" opacity=".9" />
      <g fill="#ff8f7a" opacity=".55">
        <ellipse cx="78" cy="109" rx="9" ry="5.5" />
        <ellipse cx="162" cy="109" rx="9" ry="5.5" />
      </g>

      <template v-if="mood === 'happy' || mood === 'hungry'">
        <g v-for="x in [98, 142]" :key="x" class="eye">
          <ellipse :cx="x" cy="92" rx="5.4" :ry="mood === 'hungry' ? 8.6 : 7.6" :fill="ink" />
          <circle :cx="x + 1.7" cy="88.6" r="1.9" fill="#fff" />
        </g>
      </template>
      <path v-if="mascot.animal === 'otter'" d="M111 99Q120 94 129 99Q128 107 120 108Q112 107 111 99Z" :fill="ink" />
      <path v-else d="M114.5 101Q120 98 125.5 101Q124 106.5 120 107Q116 106.5 114.5 101Z" :fill="ink" />
      <g fill="none" :stroke="ink">
        <path v-for="(line, i) in face" :key="i" :d="line.d" :stroke-width="line.width" :opacity="line.opacity" />
      </g>
      <ellipse v-if="mood === 'hungry'" cx="120" cy="117" rx="3.6" ry="4.4" :fill="ink" />
      <template v-if="mood === 'party'">
        <path d="M110 111H130C130 121 126 126 120 126S110 121 110 111Z" :fill="ink" />
        <path d="M114.5 122Q120 116 125.5 122Q120 127 114.5 122Z" fill="#ff8f7a" />
      </template>

      <g :stroke="ink" stroke-width="6.5">
        <path v-for="(piece, i) in hat" :key="i" :d="piece.d" :fill="piece.fill" />
      </g>
      <g v-if="mascot.extra === 'glasses'" fill="#fff" fill-opacity=".22" :stroke="ink" stroke-width="5">
        <circle cx="98" cy="92" r="16" />
        <circle cx="142" cy="92" r="16" />
        <path fill="none" d="M114 90Q120 86 126 90M82 90L62 86M158 90L178 86" />
      </g>

      <g v-if="mood === 'asleep'" fill="none" stroke="#fffdf6" stroke-width="4.5">
        <path d="M205 32H216L205 46H216" />
        <path d="M222 4H237L222 23H237" opacity=".75" />
      </g>
      <g v-if="mood === 'party'" fill="#ffe28a">
        <path d="M18 24Q22 36 34 39Q22 42 18 54Q14 42 2 39Q14 36 18 24Z" />
        <path d="M224 26Q227 35 236 38Q227 41 224 50Q221 41 212 38Q221 35 224 26Z" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  /* Respira y pestañea, muy despacio para no distraer. */
  .mascot:not(.still) .body {
    transform-origin: 120px 226px;
    animation: breathe 3.6s ease-in-out infinite;
  }
  .mascot:not(.still) .eye {
    transform-box: fill-box;
    transform-origin: center;
    animation: blink 5.2s infinite;
  }
}
@keyframes breathe {
  50% {
    transform: scale(1.012, 0.982);
  }
}
@keyframes blink {
  0%,
  95%,
  100% {
    transform: none;
  }
  97.5% {
    transform: scaleY(0.1);
  }
}
</style>
