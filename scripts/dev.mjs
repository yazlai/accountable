// Installe ce qui manque, vérifie les ports, puis lance l'application avec les réglages de .env.
// L'interface est compilée puis servie par le backend. Avec --live, Vite recharge la page à chaque changement du code.
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { ROOT, SetupError, run, setup } from './setup.mjs'

const FRONTEND = path.join(ROOT, 'frontend')
const DIST = path.join(FRONTEND, 'dist')

/** Lit les réglages de .env. Une variable déjà définie garde sa valeur. */
export function loadEnvFile() {
  try {
    process.loadEnvFile(path.join(ROOT, '.env'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error // Sans fichier, le backend nomme les réglages manquants.
  }
}

async function checkPort(port) {
  await new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', () =>
      reject(
        new SetupError(
          `Le port ${port} est déjà utilisé.\n` +
            'Accountable tourne peut-être déjà dans un autre terminal. ' +
            "Fermez-le, ou fermez l'application qui utilise ce port, puis relancez la commande.",
        ),
      ),
    )
    server.listen(port, '127.0.0.1', () => server.close(resolve))
  })
}

function buildFrontend() {
  console.log("Préparation de l'interface…")
  const vite = path.join(ROOT, 'node_modules/vite/bin/vite.js')
  const { status } = spawnSync(process.execPath, [vite, 'build', '--logLevel', 'warn'], {
    cwd: FRONTEND,
    env: { ...process.env, ACCOUNTABLE_DIST: DIST },
    stdio: 'inherit',
  })
  if (status !== 0) throw new SetupError("La préparation de l'interface a échoué. Le détail est ci-dessus.")
}

async function announceWhenReady({ apiPort, webPort, notice, state }) {
  const url = `http://127.0.0.1:${webPort}`
  const answers = (address) => fetch(address).then((r) => r.ok, () => false)
  while (!state.stopped) {
    // Le backend d'abord, sans passer par Vite, qui signalerait une erreur tant qu'il démarre.
    if ((await answers(`http://127.0.0.1:${apiPort}/api/health`)) && (await answers(url))) {
      console.log(`\n  Accountable est prêt : ${url}\n${notice}  Pour l'arrêter : Ctrl+C\n`)
      return
    }
    await sleep(200)
  }
}

/** Lance l'application jusqu'à Ctrl+C. `settings` s'ajoute aux variables d'environnement du backend. */
export async function start({ live = false, settings = {}, notice = '' } = {}) {
  setup()
  const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)
  const apiPort = live ? Number(process.env.ACCOUNTABLE_API_PORT ?? 8000) : webPort
  for (const port of new Set([webPort, apiPort])) await checkPort(port)
  if (!live) buildFrontend()

  const { concurrently } = await import('concurrently')
  const env = {
    ...settings,
    PYTHONUTF8: '1',
    ACCOUNTABLE_API_PORT: String(apiPort),
    ACCOUNTABLE_WEB_PORT: String(webPort),
  }
  const backend = {
    name: 'serveur',
    command: 'uv run --no-sync python -m app.main',
    cwd: path.join(ROOT, 'backend'),
    env: { ...env, ACCOUNTABLE_DIST: live ? '' : DIST }, // Vide : Vite sert l'interface.
  }
  const vite = { name: 'interface', command: 'node ../node_modules/vite/bin/vite.js --logLevel warn', cwd: FRONTEND, env }
  const { result } = concurrently(live ? [backend, vite] : [backend], {
    killOthersOn: ['failure', 'success'],
    prefixColors: ['cyan', 'green'],
  })
  const state = { stopped: false }
  void announceWhenReady({ apiPort, webPort, notice, state })
  await result.catch(() => {}) // Ctrl+C arrête les serveurs : ce n'est pas une erreur.
  state.stopped = true
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await run(async () => {
    loadEnvFile()
    await start({ live: process.argv.includes('--live') })
  })
}
