<script setup lang="ts">
import AppLogo from './AppLogo.vue'
import DotAvocado from './DotAvocado.vue'
import { shouldPlayIntro } from '@/lib/intro'

defineProps<{ title: string; subtitle?: string }>()

const intro = shouldPlayIntro()
</script>

<template>
  <!--
    Una sola pantalla para móvil y ordenador. Las clases normales son para móvil
    y las que empiezan por md: solo se aplican a partir de 768 píxeles de ancho.
  -->
  <div :class="{ intro }" class="on-dark relative isolate grid min-h-dvh overflow-hidden bg-night p-4 text-white scheme-dark md:place-items-center md:p-8">
    <!-- Fondo de móvil: colinas -->
    <svg
      class="absolute inset-0 -z-10 size-full md:hidden"
      viewBox="0 0 400 800" preserveAspectRatio="none" aria-hidden="true"
    >
      <rect width="400" height="800" fill="#7fae8b" />
      <path fill="#5d9a72" d="M0 200c60-60 130-10 210-40s120-30 190 20v620H0z" />
      <path fill="#367c54" d="M0 370c80-70 150 0 230-30s110-40 170-10v470H0z" />
      <path fill="#1f6b45" d="M0 530c90-50 170 20 250-10s100-20 150 0v280H0z" />
      <path fill="#0c2f1d" d="M0 700c120-40 260 30 400-10v110H0z" />
    </svg>

    <!-- Fondo de ordenador: luz desde arriba -->
    <div class="light auth-light absolute inset-0 -z-10 hidden md:block" aria-hidden="true" />

    <main
      class="card auth-card flex w-full flex-col rounded-3xl border border-white/20 px-6 pt-4 pb-8 md:w-104 md:rounded-[2.25rem] md:p-9 md:text-center"
    >
      <!-- El aguacate ocupa solo el espacio que sobra: así no obliga a desplazarse. -->
      <div class="art auth-art flex min-h-0 flex-1 items-center justify-center md:hidden">
        <DotAvocado :animated="intro" class="h-full max-h-60 w-auto" />
      </div>
      <AppLogo class="auth-logo self-start text-lime md:self-center" />
      <div class="auth-content mt-4">
        <h1 class="text-3xl font-bold tracking-tight text-balance">{{ title }}</h1>
        <p v-if="subtitle" class="mt-1.5 text-mist">{{ subtitle }}</p>
        <!-- Aquí se coloca lo que cada vista escriba entre <AuthLayout> y </AuthLayout> -->
        <div class="mt-7"><slot /></div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.card {
  background: linear-gradient(#0a1f13, #0d2a1a 22%, #154d31 48%, #1c6040);
}

/* Si queda muy poco sitio, el aguacate se oculta. */
.art {
  container-type: size;
}
@container (height < 5rem) {
  .art > canvas {
    display: none;
  }
}

@media (min-width: 768px) {
  .light {
    background:
      radial-gradient(24rem 40rem at 50% 0, rgb(201 226 101 / 0.45), transparent),
      radial-gradient(38rem 26rem at 50% 0, rgb(47 145 96 / 0.6), transparent);
  }
  /* Efecto cristal: fondo casi transparente que desenfoca lo que hay detrás. */
  .card {
    background: linear-gradient(rgb(7 22 14 / 0.35), rgb(255 255 255 / 0.07));
    backdrop-filter: blur(18px);
    box-shadow: inset 0 0 40px rgb(255 255 255 / 0.07);
  }
}
</style>
