import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/theme'

/** Porte le nom du mode vers lequel il bascule. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const [Icon, label] = theme === 'dark' ? [Sun, 'Mode clair'] : [Moon, 'Mode sombre']
  return (
    <button className="theme-toggle" type="button" onClick={toggleTheme}>
      <Icon size={18} aria-hidden />
      {label}
    </button>
  )
}
