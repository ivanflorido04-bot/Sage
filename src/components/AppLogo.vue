<script setup lang="ts">
import { brand } from '@/brand'
</script>

<!-- Logo provisional: sustituye el <svg> por el tuyo y cambiará en toda la app.
     Conserva las clases logo-mark y logo-name: son las que se animan al abrirla. -->
<template>
  <span class="inline-flex items-center gap-2.5 text-lg font-bold">
    <svg viewBox="0 0 32 32" class="logo-mark size-8" aria-hidden="true">
      <circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="5" />
      <!-- El verde claro: al abrir la app se va rellenando (intro.css) -->
      <circle class="logo-fill" cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="5"
        stroke-linecap="round" pathLength="100" stroke-dasharray="68 100" transform="rotate(-90 16 16)" />
    </svg>
    <span class="logo-name">{{ brand.name }}</span>
  </span>
</template>
