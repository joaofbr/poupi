import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://seupoupi.com.br',
  vite: {
    plugins: [tailwindcss()],
  },
})
