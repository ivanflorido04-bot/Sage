# Nutrición

Diario de comidas y calorías. Hecho con Vue 3, TypeScript, Tailwind y Supabase.

## Arrancar

```sh
npm install   # solo la primera vez
npm run dev   # abre http://localhost:3000
```

Las claves de Supabase están en `.env.local`, que no se sube a Git. Si clonas el proyecto en otro ordenador, copia `.env.example` como `.env.local` y rellénalo.

`npm run build` comprueba los tipos y genera la versión para publicar. `npm run preview` la abre, y es donde se prueba la PWA.

## Publicar

Cada `git push` a `main` publica la app en Vercel: https://sage-five-psi.vercel.app

La versión publicada usa los datos de `.env.production`, que son públicos. `vercel.json` hace que direcciones como `/entrar` funcionen al abrirlas directamente.
