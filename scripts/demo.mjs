// Lance l'application sur une base SQLite temporaire, avec un faux Supabase Auth.
// Ne lit pas .env et n'atteint jamais Supabase. Tout est effacé à l'arrêt.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { start } from './dev.mjs'
import { MARIE, PAUL, PUBLISHABLE_KEY, startFakeAuth } from './fake-auth.mjs'
import { run } from './setup.mjs'

const describe = ({ email, password }) => `  Compte de test : ${email}, mot de passe : ${password}\n`

await run(async () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'accountable-demo-'))
  const auth = await startFakeAuth()
  try {
    await start({
      settings: {
        DATABASE_URL: `sqlite:///${path.join(folder, 'demo.db')}`,
        SUPABASE_URL: auth.url,
        SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY,
      },
      notice: [MARIE, PAUL].map(describe).join(''),
    })
  } finally {
    await auth.stop()
    rmSync(folder, { recursive: true, force: true })
  }
})
