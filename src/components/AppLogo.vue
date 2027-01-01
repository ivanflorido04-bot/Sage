<script setup lang="ts">
import leaf from '@/assets/logo-leaf.webp'
import tab from '@/assets/logo-tab.webp'
import { brand } from '@/brand'
</script>

<!-- El logo son dos piezas, una encima de otra, para poder animarlas por separado (intro.css). -->
<template>
  <span class="inline-flex items-center gap-2.5 text-lg font-bold">
    <span class="logo-mark relative block aspect-[250/384] h-9 shrink-0" aria-hidden="true">
      <img :src="tab" alt="" class="logo-tab absolute inset-0 size-full" />
      <img :src="leaf" alt="" class="logo-leaf absolute inset-0 size-full" />
    </span>
    <span class="logo-name">{{ brand.name }}</span>
  </span>
</template>
