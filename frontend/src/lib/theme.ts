import { useState } from 'react'

export type Theme = 'light' | 'dark'

/** La même clé que dans `index.html`, qui lit ce choix avant le premier affichage. */
const STORAGE_KEY = 'accountable-theme'

const shownTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

function show(theme: Theme) {
  if (theme === 'dark') document.documentElement.dataset.theme = theme
  else delete document.documentElement.dataset.theme
}

function remember(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Stockage indisponible : le mode change quand même, jusqu'au prochain chargement.
  }
}

/** Le mode affiché, clair ou sombre, et de quoi passer à l'autre (spec 1.1). */
export function useTheme() {
  const [theme, setTheme] = useState(shownTheme)
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    show(next)
    remember(next)
    setTheme(next)
  }
  return { theme, toggleTheme }
}
