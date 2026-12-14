import { zh } from './zh-CN.ts'
import { en } from './en.ts'

export const dictionaries = { 'zh-CN': zh, en }
export type Locale = keyof typeof dictionaries
export type Localized = Record<Locale, string>
export type MessageKey = keyof typeof zh

const storageKey = 'jr-eki.locale'
const changes = new EventTarget()
let locale: Locale = 'zh-CN'
try {
  if (typeof window !== 'undefined' && window.localStorage.getItem(storageKey) === 'en') locale = 'en'
} catch {
  // Storage may be unavailable, including in a sandboxed browser.
}

export const getLocale = () => locale

export function setLocale(value: string) {
  if ((value !== 'zh-CN' && value !== 'en') || value === locale) return
  locale = value
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, locale)
  } catch {
    // The language still applies for the lifetime of this page.
  }
  changes.dispatchEvent(new Event('change'))
}

export function onLocaleChange(render: () => void, signal?: AbortSignal) {
  changes.addEventListener('change', render, { signal })
  render()
}

export function t(key: MessageKey, values?: Record<string, string | number>) {
  const message = dictionaries[locale][key]
  return values ? message.replace(/\{(\w+)\}/g, (_, name) => String(values[name])) : message
}

export function translate(root: HTMLElement) {
  // Translate leaf nodes only so icons, keyboard hints and form controls keep their state.
  for (const node of root.querySelectorAll<HTMLElement>('[data-i18n]'))
    node.textContent = t(node.dataset.i18n as MessageKey)
  for (const attribute of ['title', 'aria-label', 'placeholder']) {
    const key = 'data-i18n-' + attribute
    for (const node of root.querySelectorAll('[' + key + ']'))
      node.setAttribute(attribute, t(node.getAttribute(key) as MessageKey))
  }
}
