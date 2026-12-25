import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { ThemeToggle } from './ThemeToggle'

beforeEach(() => {
  delete document.documentElement.dataset.theme
  localStorage.clear()
})

test('le bouton nomme le mode vers lequel il bascule', async () => {
  render(<ThemeToggle />)
  await userEvent.click(screen.getByRole('button', { name: 'Mode sombre' }))
  await userEvent.click(screen.getByRole('button', { name: 'Mode clair' }))
  expect(screen.getByRole('button', { name: 'Mode sombre' })).toBeVisible()
})

test('il fonctionne au clavier et garde le focus', async () => {
  render(<ThemeToggle />)
  await userEvent.tab()
  await userEvent.keyboard('{Enter}')
  expect(screen.getByRole('button', { name: 'Mode clair' })).toHaveFocus()
  await userEvent.keyboard(' ')
  expect(screen.getByRole('button', { name: 'Mode sombre' })).toHaveFocus()
})
