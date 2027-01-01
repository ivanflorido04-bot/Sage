<script setup lang="ts">
const drawings = {
  calories: 'M12 3.5c3.5 3.5 5.5 6 5.5 9.5a5.5 5.5 0 0 1-11 0c0-1.8.8-3.2 2-4.5.4 1.5 1.2 2.2 2 2.5 0-2.8.3-5 1.5-7.5z',
  weight: 'M5 4.5h14A1.5 1.5 0 0 1 20.5 6v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5zM8 11a4 4 0 0 1 8 0zM12 11l1.5-2',
  quiz: 'M7 4.5h10A1.5 1.5 0 0 1 18.5 6v12a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 18V6A1.5 1.5 0 0 1 7 4.5zM8.5 9h7M8.5 12.5h7M8.5 16h4',
  checklist: 'M4 7l1.5 1.5L8 6M4 15l1.5 1.5L8 14M11.5 7.5H20M11.5 15.5H20',
  reminders: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10.3 20.5h3.4M12 5.5V4',
  foods: 'M3.5 11.5h17a8.5 8.5 0 0 1-5.2 7.8v1.2H8.7v-1.2a8.5 8.5 0 0 1-5.2-7.8zM9.5 8.5c-1-1.3 1-2.2 0-3.8M14 8.5c-1-1.3 1-2.2 0-3.8',
  mascot: 'M12 12c2.5 0 4.5 2.5 4.5 4.5 0 1.5-1 2.5-2.3 2.5-.9 0-1.4-.4-2.2-.4s-1.3.4-2.2.4c-1.3 0-2.3-1-2.3-2.5C7.5 14.5 9.5 12 12 12zM6 9.5V11M9.7 5.5V7M14.3 5.5V7M18 9.5V11',
  look: 'M12 3.5c4 4.5 6 7.5 6 10.5a6 6 0 0 1-12 0c0-3 2-6 6-10.5zM9 14a3 3 0 0 0 2.5 3',
  privacy: 'M6.5 10.5h11A1.5 1.5 0 0 1 19 12v6.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5V12a1.5 1.5 0 0 1 1.5-1.5zM8 10.5V8a4 4 0 0 1 8 0v2.5',
  export: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14',
}
export type SettingsIconId = keyof typeof drawings
defineProps<{ id: SettingsIconId }>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="drawings[id]" />
  </svg>
</template>
