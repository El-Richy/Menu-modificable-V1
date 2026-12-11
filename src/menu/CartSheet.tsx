import { useEffect, useRef, useState } from 'react'
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { buildOrderMessage, cartTotal, formatMoney, isValidWhatsApp, NOTE_MAX, whatsAppHref, type CartLine, type OrderMode } from '@/lib/order'
import type { Settings } from '@/lib/types'
import { AnimatedMoney } from '@/ui/AnimatedNumber'
import { CloseIcon, MinusIcon, PlusIcon, WhatsAppIcon } from '@/ui/icons'

const DETAILS_KEY = 'menu-datos-cliente'

type Props = {
  open: boolean
  onClose: () => void
  lines: CartLine[]
  settings: Settings | null
  onChange: (id: number, delta: number) => void
  onClear: () => void
}

export function CartSheet({ open, onClose, lines, settings, onChange, onClear }: Props) {
  const saved = (() => {
    try { return JSON.parse(localStorage.getItem(DETAILS_KEY) ?? '{}') } catch { return {} }
  })()
  const [name, setName] = useState<string>(saved.name ?? '')
  const [mode, setMode] = useState<OrderMode>(saved.mode === 'recoger' ? 'recoger' : 'mesa')
  const [table, setTable] = useState('')
  const [note, setNote] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const lastFocus = useRef<Element | null>(null)

  useEffect(() => {
    localStorage.setItem(DETAILS_KEY, JSON.stringify({ name, mode }))
  }, [name, mode])

  // Foco, Escape y bloqueo de scroll mientras está abierto.
  useEffect(() => {
    if (!open) return
    lastFocus.current = document.activeElement
    document.body.style.overflow = 'hidden'
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus(), 60)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      ;(lastFocus.current as HTMLElement | null)?.focus?.()
    }
  }, [open, onClose])

  useEffect(() => {
    if (open && lines.length === 0) onClose()
  }, [open, lines.length, onClose])

  const total = cartTotal(lines)
  const number = settings?.whatsapp_number ?? ''
  const canSend = lines.length > 0 && isValidWhatsApp(number)
  const message = buildOrderMessage(lines, { restaurant: settings?.restaurant_name, name, mode, table, note })
  const href = canSend ? whatsAppHref(number, message) : undefined

  return (
    <div className={`sheet-root ${open ? 'is-open' : ''}`} aria-hidden={!open} inert={!open}>
      <div className="sheet-scrim" onClick={onClose} />
      <div ref={panel} className="sheet glass-panel" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div className="sheet-grip" aria-hidden />
        <div className="flex items-center justify-between gap-3 px-5 pt-2 pb-3">
          <h2 id="sheet-title" className="text-xl font-semibold">Tu pedido</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar pedido" data-autofocus>
            <CloseIcon />
          </button>
        </div>

        <div className="sheet-scroll px-5">
          <ul className="space-y-2" role="list">
            {lines.map((l) => (
              <li key={l.id} className="line">
                <div className="min-w-0">
                  <p className="truncate font-medium">{l.name}</p>
                  <p className="text-sm opacity-70">{formatMoney(l.unit)} c/u</p>
                </div>
                <div className="stepper stepper--sm" role="group" aria-label={`Cantidad de ${l.name}`}>
                  <button type="button" onClick={() => onChange(l.id, -1)} aria-label={`Quitar uno de ${l.name}`}><MinusIcon className="size-4" /></button>
                  <span className="stepper-qty">{l.qty}</span>
                  <button type="button" onClick={() => onChange(l.id, 1)} aria-label={`Agregar otro ${l.name}`}><PlusIcon className="size-4" /></button>
                </div>
                <span className="line-total tabular-nums">{formatMoney(l.unit * l.qty)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 space-y-4">
            <div>
              <span className="field-label" id="modo-label">¿Cómo lo quieres?</span>
              <GlassTabs
                aria-label="Tipo de pedido"
                value={mode}
                onValueChange={(v) => setMode(v as OrderMode)}
                options={[
                  { value: 'mesa', label: 'Comer aquí' },
                  { value: 'recoger', label: 'Para recoger' },
                ]}
              />
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-3">
              <label className="field">
                <span className="field-label">Tu nombre</span>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="Ej.: Laura" />
              </label>
              {mode === 'mesa' ? (
                <label className="field w-24">
                  <span className="field-label">Mesa</span>
                  <input className="input" value={table} onChange={(e) => setTable(e.target.value)} maxLength={6} inputMode="numeric" placeholder="#" />
                </label>
              ) : null}
            </div>
            <label className="field">
              <span className="field-label">Nota para la cocina <span className="opacity-60">(opcional)</span></span>
              <textarea className="input min-h-20" value={note} onChange={(e) => setNote(e.target.value)} maxLength={NOTE_MAX} placeholder="Ej.: sin cebolla, salsa aparte…" />
            </label>
          </div>
        </div>

        <div className="sheet-foot">
          <div className="flex items-baseline justify-between px-1">
            <span className="text-sm opacity-75">Total</span>
            <AnimatedMoney value={total} className="text-2xl font-semibold tabular-nums" />
          </div>
          {canSend ? (
            <GlassButton asChild material="tinted" size="lg" className="w-full bg-[#128c4a] text-white" icon={<WhatsAppIcon />} iconPosition="start">
              <a href={href} target="_blank" rel="noopener noreferrer">Enviar pedido por WhatsApp</a>
            </GlassButton>
          ) : (
            <p className="rounded-2xl bg-amber-100/80 px-4 py-3 text-sm text-amber-900">
              El restaurante aún no ha configurado su WhatsApp. Pide directamente al personal.
            </p>
          )}
          <button type="button" className="mx-auto block text-sm underline-offset-4 opacity-70 hover:underline" onClick={onClear}>
            Vaciar pedido
          </button>
        </div>
      </div>
    </div>
  )
}
