export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  siteUrl: import.meta.env.VITE_SITE_URL ?? 'https://seupoupi.com.br',
} as const
