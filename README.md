# Nutrición

Diario de comidas y calorías que se instala en el móvil como una app. Hecho con Vue 3, TypeScript, Tailwind y Supabase.

## Qué hace

- **Apuntar comidas** buscando el alimento, por voz o con una foto. Lo apuntado se puede corregir o cambiar por otro.
- **Alimentos y platos propios**: cada plato lleva sus ingredientes, sus raciones y un icono. También se crean a partir de una foto, de la voz o de lo ya apuntado.
- **Calorías y macros** de cada día, con el objetivo que propone el cuestionario o el que elijas.
- **Peso**: gráfico con la tendencia y una meta opcional.
- **Checklist** de comidas y suplementos, favoritos y una mascota que se personaliza.
- **Avisos** para apuntar las comidas, solo si a la hora que elijas aún no has apuntado nada.
- **Ajustes**: cuenta, plan, aspecto, privacidad y descarga de los datos en CSV o JSON.

## Arrancar

```sh
npm install   # solo la primera vez
npm run dev   # abre http://localhost:3000
```

Las claves de Supabase están en `.env.local`, que no se sube a Git. Si clonas el proyecto en otro ordenador, copia `.env.example` como `.env.local` y rellénalo.

`npm run build` comprueba los tipos y genera la versión para publicar. `npm run preview` la abre, y es donde se prueba la PWA.

## Cómo está organizado

| Carpeta | Qué hay |
| --- | --- |
| `src/views` | Las pantallas: panel, cuestionario y acceso |
| `src/components` | Las piezas de las pantallas. Los ajustes están en `settings` y el cuestionario en `quiz` |
| `src/stores` | Los datos compartidos (Pinia) y su conexión con Supabase |
| `src/lib` | Cálculos y utilidades: calorías, macros, peso, fechas, el cristal y las animaciones |
| `src/assets` | Los estilos comunes y las imágenes |
| `supabase/migrations` | Los cambios de la base de datos, en orden |
| `supabase/functions` | Lo que se ejecuta en el servidor: reconocer las fotos y enviar los avisos |
| `public/push.js` | Recibe los avisos en el móvil, aunque la app esté cerrada |

## Base de datos, fotos y avisos

Cada cuenta solo puede leer y cambiar sus propios datos. Si cambias las tablas, añade una migración y actualiza `src/lib/database.types.ts`.

Las fotos las reconoce la función `recognize-meal`, que necesita al menos una de estas claves en los secretos de Supabase: `GROQ_API_KEY` (la principal) o `NVIDIA_API_KEY` (la de reserva). Nunca van en el código. El `git push` no publica las funciones ni las migraciones: eso se hace en Supabase.

Los avisos los envía la función `send-reminders`. Una tarea de la base de datos (`meal-reminders`) mira cada 5 minutos si toca alguno, y solo entonces la llama. Sus claves las crea ella misma la primera vez. En local no hay avisos: se prueban en la app publicada.

## Publicar

Cada `git push` a `main` publica la app en Vercel: https://sage-five-psi.vercel.app

La versión publicada usa los datos de `.env.production`, que son públicos. `vercel.json` hace que direcciones como `/entrar` funcionen al abrirlas directamente.
