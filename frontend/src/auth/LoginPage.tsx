import { type FormEvent, useId, useRef, useState } from 'react'
import { usePageTitle } from '../lib/hooks'
import { signIn } from './session'

export function LoginPage() {
  usePageTitle('Connexion')
  const id = useId()
  const password = useRef<HTMLInputElement>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string>()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    const values = new FormData(event.currentTarget)
    setIsSubmitting(true)
    setError(undefined)
    try {
      await signIn(String(values.get('email')).trim(), String(values.get('password')))
    } catch (failure) {
      setError((failure as Error).message)
      password.current?.select()
    }
    setIsSubmitting(false)
  }

  return (
    <main className="login">
      <div className="panel">
        <h1>Accountable</h1>
        <p className="tagline">Vos clients et vos affaires, au même endroit</p>
        <form noValidate onSubmit={submit}>
          <div className="field">
            <label htmlFor={`${id}-email`}>E-mail</label>
            <input id={`${id}-email`} className="control" name="email" type="email" autoComplete="username" />
          </div>
          <div className="field">
            <label htmlFor={`${id}-password`}>Mot de passe</label>
            <input
              ref={password}
              id={`${id}-password`}
              className="control"
              name="password"
              type="password"
              autoComplete="current-password"
            />
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary" type="submit" disabled={isSubmitting}>
            Se connecter
          </button>
        </form>
      </div>
    </main>
  )
}
