const DAILY_EMAILS_CRON = '0 12 * * *'
const RETRY_DELAY_MS = 60_000

async function ping(url) {
  const started = Date.now()
  try {
    const response = await fetch(url, { headers: { 'User-Agent': 'poupi-keepalive' } })
    console.log(`health ${response.status} em ${Date.now() - started} ms`)
  } catch (error) {
    console.error(`health falhou depois de ${Date.now() - started} ms: ${error}`)
  }
}

async function requestDailyEmails(env) {
  const response = await fetch(env.DAILY_EMAILS_URL, {
    method: 'POST',
    headers: { 'User-Agent': 'poupi-keepalive', 'X-Job-Key': env.JOB_KEY },
  })
  const body = await response.text()
  console.log(`avisos do dia: ${response.status} ${body}`)
  return response.ok || (response.status >= 400 && response.status < 500)
}

async function runDailyEmails(env) {
  if (!env.JOB_KEY) {
    console.error('JOB_KEY não configurada: avisos do dia não disparados')
    return
  }
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      if (await requestDailyEmails(env)) return
    } catch (error) {
      console.error(`avisos do dia falharam (tentativa ${attempt}): ${error}`)
    }
    if (attempt === 1) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
  }
}

export default {
  async scheduled(controller, env, ctx) {
    if (controller.cron === DAILY_EMAILS_CRON) {
      ctx.waitUntil(runDailyEmails(env))
      return
    }
    ctx.waitUntil(ping(env.HEALTH_URL))
  },
}
