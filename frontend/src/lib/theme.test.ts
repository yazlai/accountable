import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { useTheme } from './theme'

const root = document.documentElement

beforeEach(() => {
  delete root.dataset.theme
  localStorage.clear()
})

test('sans attribut sur la page, le mode est clair', () => {
  expect(renderHook(useTheme).result.current.theme).toBe('light')
})

test('avec l’attribut déjà posé, le mode initial est sombre', () => {
  root.dataset.theme = 'dark'
  expect(renderHook(useTheme).result.current.theme).toBe('dark')
})

test('basculer change la page et mémorise le choix, dans les deux sens', () => {
  const { result } = renderHook(useTheme)
  act(() => result.current.toggleTheme())
  expect(result.current.theme).toBe('dark')
  expect(root).toHaveAttribute('data-theme', 'dark')
  expect(Object.values({ ...localStorage })).toEqual(['dark'])

  act(() => result.current.toggleTheme())
  expect(result.current.theme).toBe('light')
  expect(root).not.toHaveAttribute('data-theme')
  expect(Object.values({ ...localStorage })).toEqual(['light'])
})

test('si le choix ne peut pas être mémorisé, la bascule fonctionne quand même', () => {
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Stockage refusé', 'SecurityError')
  })
  const { result } = renderHook(useTheme)
  act(() => result.current.toggleTheme())
  expect(write).toHaveBeenCalled()
  expect(result.current.theme).toBe('dark')
  expect(root).toHaveAttribute('data-theme', 'dark')
})
