import { describe, expect, it } from 'vitest'
import {
  buildOrderMessage, cartCount, cartLines, cartTotal, formatMoney, groupByCategory, isValidWhatsApp,
  MAX_QTY, nextQty, normalizeWhatsApp, packCart, parsePrice, setQty, unpackCart, whatsAppHref, CART_MAX_AGE_MS,
} from './order'
import type { Category, Dish } from './types'

const dish = (over: Partial<Dish>): Dish => ({
  id: 1, category_id: 1, name: 'Plato', description: '', price: 10000, image_url: null,
  sort_order: 0, is_available: true, is_special: false, is_example: false, ...over,
})
const cat = (id: number, name: string, sort_order = id): Category => ({ id, name, sort_order, is_example: false })

describe('dinero', () => {
  it('formatea pesos con punto de miles', () => {
    expect(formatMoney(0)).toBe('$0')
    expect(formatMoney(7000)).toBe('$7.000')
    expect(formatMoney(47000)).toBe('$47.000')
    expect(formatMoney(1234567)).toBe('$1.234.567')
  })
  it('lee precios escritos a mano', () => {
    expect(parsePrice('$14.000')).toBe(14000)
    expect(parsePrice('14000')).toBe(14000)
    expect(parsePrice('abc')).toBeNull()
  })
})

describe('cantidades', () => {
  it('nunca baja de 0 ni pasa del máximo', () => {
    expect(nextQty(0, -1)).toBe(0)
    expect(nextQty(1, 1)).toBe(2)
    expect(nextQty(MAX_QTY, 1)).toBe(MAX_QTY)
    expect(nextQty(NaN, 1)).toBe(0)
  })
  it('setQty quita la línea al llegar a 0', () => {
    expect(setQty({ 1: 2 }, 1, 0)).toEqual({})
    expect(setQty({}, 3, 2)).toEqual({ 3: 2 })
  })
})

describe('carrito', () => {
  const dishes = [dish({ id: 1, name: 'Ajiaco', price: 20000 }), dish({ id: 2, name: 'Limonada', price: 7000 }), dish({ id: 3, name: 'Agotado', is_available: false })]
  it('arma líneas solo con platos disponibles', () => {
    const lines = cartLines({ 1: 2, 2: 1, 3: 4, 99: 1 }, dishes)
    expect(lines.map((l) => l.id)).toEqual([1, 2])
    expect(cartCount(lines)).toBe(3)
    expect(cartTotal(lines)).toBe(47000)
  })
  it('guarda y recupera el carrito por 12 horas', () => {
    const now = 1_000_000
    const packed = packCart({ 1: 2 }, now)
    expect(unpackCart(packed, now + 1000)).toEqual({ 1: 2 })
    expect(unpackCart(packed, now + CART_MAX_AGE_MS)).toEqual({})
    expect(unpackCart('{malo', now)).toEqual({})
    expect(unpackCart(JSON.stringify({ cart: { 1: 500, x: 2, 2: -1 }, savedAt: now }), now)).toEqual({ 1: MAX_QTY })
  })
})

describe('WhatsApp', () => {
  it('normaliza números colombianos', () => {
    expect(normalizeWhatsApp('318 400 3076')).toBe('573184003076')
    expect(normalizeWhatsApp('+57 318-400-3076')).toBe('573184003076')
    expect(normalizeWhatsApp('0057 3184003076')).toBe('573184003076')
    expect(isValidWhatsApp('123')).toBe(false)
    expect(isValidWhatsApp('3184003076')).toBe(true)
  })
  it('construye el enlace wa.me con el texto codificado', () => {
    expect(whatsAppHref('3184003076', 'Hola & chao')).toBe('https://wa.me/573184003076?text=Hola%20%26%20chao')
    expect(whatsAppHref('573184003076', '  ')).toBe('https://wa.me/573184003076?text=Hola%2C%20quiero%20hacer%20un%20pedido')
  })
  it('arma un mensaje de pedido limpio', () => {
    const lines = [{ id: 1, name: 'Ajiaco', unit: 20000, qty: 2 }, { id: 2, name: 'Limonada', unit: 7000, qty: 1 }]
    expect(buildOrderMessage(lines, { restaurant: 'Mi Restaurante', name: ' Ana ', mode: 'mesa', table: '4', note: 'sin cebolla' })).toBe(
      'Hola, Mi Restaurante. Quiero hacer este pedido:\n\n' +
        '• 2 × Ajiaco — $40.000\n• 1 × Limonada — $7.000\n\n*Total: $47.000*\n\n' +
        'Nombre: Ana\nPara comer aquí · Mesa 4\nNota: sin cebolla',
    )
  })
  it('omite los datos vacíos', () => {
    const lines = [{ id: 1, name: 'Ajiaco', unit: 20000, qty: 1 }]
    expect(buildOrderMessage(lines, { name: '  ', mode: 'recoger', note: '' })).toBe(
      'Hola, quiero hacer este pedido:\n\n• 1 × Ajiaco — $20.000\n\n*Total: $20.000*\n\nPara recoger',
    )
    expect(buildOrderMessage(lines)).toBe('Hola, quiero hacer este pedido:\n\n• 1 × Ajiaco — $20.000\n\n*Total: $20.000*')
  })
})

describe('agrupar por categoría', () => {
  it('ordena categorías, pone especiales primero y oculta categorías vacías', () => {
    const cats = [cat(2, 'Bebidas', 2), cat(1, 'Platos', 1), cat(3, 'Postres', 3)]
    const dishes = [
      dish({ id: 1, category_id: 1, sort_order: 2 }),
      dish({ id: 2, category_id: 1, sort_order: 1 }),
      dish({ id: 3, category_id: 1, sort_order: 9, is_special: true }),
      dish({ id: 4, category_id: 2 }),
      dish({ id: 5, category_id: null }),
    ]
    const sections = groupByCategory(cats, dishes)
    expect(sections.map((s) => s.name)).toEqual(['Platos', 'Bebidas', 'Otros'])
    expect(sections[0].dishes.map((d) => d.id)).toEqual([3, 2, 1])
  })
})
