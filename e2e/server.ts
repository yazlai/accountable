import { type ChildProcess, execFile, spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { PUBLISHABLE_KEY, startFakeAuth } from '../scripts/fake-auth.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BACKEND = path.join(ROOT, 'backend')
/** L'interface compilée pour les tests par `build.ts`, à part de celle de `npm run dev`. */
export const DIST = path.join(ROOT, 'node_modules', '.accountable-e2e-dist')
// Python est lancé directement, sans uv, pour pouvoir l'arrêter de la même façon sur tous les systèmes.
const PYTHON = path.join(ROOT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')

/** L'application complète et son faux Supabase Auth, avec un port et une base réservés à un processus de test. */
export class TestServer {
  readonly url: string
  private readonly folder = mkdtempSync(path.join(tmpdir(), 'accountable-e2e-'))
  private readonly env: NodeJS.ProcessEnv
  private backend?: ChildProcess

  private constructor(
    index: number,
    private readonly auth: Awaited<ReturnType<typeof startFakeAuth>>,
  ) {
    const port = String(5300 + index)
    this.url = `http://127.0.0.1:${port}`
    // Les réglages imposés ici l'emportent sur ceux de l'ordinateur : les tests n'atteignent jamais Supabase.
    this.env = {
      ...process.env,
      PYTHONUTF8: '1',
      DATABASE_URL: `sqlite:///${path.join(this.folder, 'test.db')}`,
      SUPABASE_URL: auth.url,
      SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY,
      ACCOUNTABLE_API_PORT: port,
      ACCOUNTABLE_WEB_PORT: port,
      ACCOUNTABLE_DIST: DIST,
    }
  }

  static async start(index: number) {
    const server = new TestServer(index, await startFakeAuth())
    await server.startBackend()
    return server
  }

  get authUrl() {
    return this.auth.url
  }

  async startBackend() {
    this.backend = spawn(PYTHON, ['-m', 'app.main'], { cwd: BACKEND, env: this.env, stdio: 'inherit' })
    await waitFor(`${this.url}/api/health`)
  }

  async stopBackend() {
    await stop(this.backend)
  }

  async restartBackend() {
    await this.stopBackend()
    await this.startBackend()
  }

  /** Remet les données d'exemple, comme `npm run seed -- --yes`. */
  async seed() {
    await promisify(execFile)(PYTHON, ['-m', 'app.seed', '--yes'], { cwd: BACKEND, env: this.env })
  }

  async stop() {
    await Promise.all([this.stopBackend(), this.auth.stop()])
    rmSync(this.folder, { recursive: true, force: true })
  }
}

async function stop(child?: ChildProcess) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return
  const closed = new Promise((resolve) => child.once('exit', resolve))
  child.kill()
  await closed
}

async function waitFor(url: string) {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (await fetch(url).then((r) => r.ok, () => false)) return
    await sleep(100)
  }
  throw new Error(`Le serveur ne répond pas : ${url}`)
}
