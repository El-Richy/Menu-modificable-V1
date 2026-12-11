// Lógica pura del pedido: dinero, carrito y mensaje de WhatsApp.
// Adaptada de menu-la-cayenne (menu-logic.js).
import type { Category, Dish } from './types'

export const MAX_QTY = 20
export const NOTE_MAX = 200
export const CART_MAX_AGE_MS = 12 * 60 * 60 * 1000

/** 47000 → "$47.000" (pesos colombianos, sin decimales). */
export function formatMoney(n: number): string {
  const value = Math.round(Number(n) || 0)
  const negative = value < 0
  let s = String(Math.abs(value))
  let out = ''
  while (s.length > 3) {
    out = '.' + s.slice(-3) + out
    s = s.slice(0, -3)
  }
  return (negative ? '-$' : '$') + s + out
}

/** "$14.000", "14.000", "14000" → 14000. Devuelve null si no hay número. */
export function parsePrice(text: string): number | null {
  const digits = String(text ?? '').replace(/[^\d]/g, '')
  if (!digits) return null
  return Number(digits)
}

export function nextQty(current: number, delta: number): number {
  const n = Math.round(Number(current) + Number(delta))
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(n, MAX_QTY)
}

/** Deja solo dígitos; un celular colombiano de 10 dígitos (3xx) recibe el indicativo 57. */
export function normalizeWhatsApp(raw: string): string {
  let digits = String(raw ?? '').replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 10 && digits.startsWith('3')) digits = '57' + digits
  return digits.slice(0, 15)
}

export function isValidWhatsApp(raw: string): boolean {
  const d = normalizeWhatsApp(raw)
  return d.length >= 8 && d.length <= 15
}

export function whatsAppHref(number: string, message: string): string {
  const text = message.trim() ? message : 'Hola, quiero hacer un pedido'
  return `https://wa.me/${normalizeWhatsApp(number)}?text=${encodeURIComponent(text)}`
}

export type Cart = Record<number, number> // dishId → cantidad

export type CartLine = { id: number; name: string; unit: number; qty: number }

export function setQty(cart: Cart, id: number, qty: number): Cart {
  const next = { ...cart }
  const q = nextQty(qty, 0)
  if (q <= 0) delete next[id]
  else next[id] = q
  return next
}

/** Líneas del carrito según los platos disponibles ahora (los que ya no están se descartan). */
export function cartLines(cart: Cart, dishes: Dish[]): CartLine[] {
  const lines: CartLine[] = []
  for (const dish of dishes) {
    const qty = cart[dish.id]
    if (qty && qty > 0 && dish.is_available) lines.push({ id: dish.id, name: dish.name, unit: dish.price, qty })
  }
  return lines
}

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0)
export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.unit * l.qty, 0)

export type OrderMode = 'mesa' | 'recoger'

export type OrderDetails = {
  restaurant?: string
  name?: string
  mode?: OrderMode
  table?: string
  note?: string
}

export function buildOrderMessage(lines: CartLine[], details: OrderDetails = {}): string {
  const greeting = details.restaurant?.trim()
    ? `Hola, ${details.restaurant.trim()}. Quiero hacer este pedido:`
    : 'Hola, quiero hacer este pedido:'
  const rows = lines.map((l) => `• ${l.qty} × ${l.name} — ${formatMoney(l.unit * l.qty)}`)
  const out = [greeting, '', ...rows, '', `*Total: ${formatMoney(cartTotal(lines))}*`]

  const extra: string[] = []
  const name = details.name?.trim()
  if (name) extra.push(`Nombre: ${name}`)
  if (details.mode === 'mesa') {
    const table = details.table?.trim()
    extra.push(table ? `Para comer aquí · Mesa ${table}` : 'Para comer aquí')
  } else if (details.mode === 'recoger') {
    extra.push('Para recoger')
  }
  const note = details.note?.trim().slice(0, NOTE_MAX)
  if (note) extra.push(`Nota: ${note}`)
  if (extra.length) out.push('', ...extra)
  return out.join('\n')
}

export type MenuSection = { id: number | null; name: string; dishes: Dish[] }

/** Agrupa por categoría en orden; las categorías vacías no aparecen; lo sin categoría va al final. */
export function groupByCategory(categories: Category[], dishes: Dish[]): MenuSection[] {
  const byOrder = <T extends { sort_order: number; id: number }>(a: T, b: T) => a.sort_order - b.sort_order || a.id - b.id
  const sorted = [...dishes].sort((a, b) => Number(b.is_special) - Number(a.is_special) || byOrder(a, b))
  const known = new Set(categories.map((c) => c.id))
  const sections: MenuSection[] = [...categories].sort(byOrder).map((c) => ({
    id: c.id,
    name: c.name,
    dishes: sorted.filter((d) => d.category_id === c.id),
  }))
  const orphans = sorted.filter((d) => d.category_id == null || !known.has(d.category_id))
  if (orphans.length) sections.push({ id: null, name: 'Otros', dishes: orphans })
  return sections.filter((s) => s.dishes.length > 0)
}

export function packCart(cart: Cart, now: number): string {
  return JSON.stringify({ cart, savedAt: now })
}

export function unpackCart(stored: string | null, now: number): Cart {
  if (!stored) return {}
  try {
    const parsed = JSON.parse(stored)
    if (!parsed || typeof parsed !== 'object' || typeof parsed.savedAt !== 'number') return {}
    if (now - parsed.savedAt >= CART_MAX_AGE_MS || now < parsed.savedAt) return {}
    const out: Cart = {}
    for (const [k, v] of Object.entries(parsed.cart ?? {})) {
      const id = Number(k)
      const qty = nextQty(Number(v), 0)
      if (Number.isInteger(id) && id > 0 && qty > 0) out[id] = qty
    }
    return out
  } catch {
    return {}
  }
}
