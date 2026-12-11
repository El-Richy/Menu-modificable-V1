import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { isValidWhatsApp, normalizeWhatsApp, whatsAppHref } from '@/lib/order'
import type { Settings } from '@/lib/types'
import { errorText, supabase } from './client'
import { ImageField } from './ImageField'

export function SettingsTab({ settings, onSaved }: { settings: Settings; onSaved: (s: Settings) => void }) {
  const [form, setForm] = useState({
    restaurant_name: settings.restaurant_name,
    tagline: settings.tagline,
    logo_url: settings.logo_url ?? '',
    whatsapp_number: settings.whatsapp_number,
    opening_hours: settings.opening_hours,
    notes: settings.notes,
  })
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form, v: string) => setForm({ ...form, [k]: v })
  const wa = normalizeWhatsApp(form.whatsapp_number)
  const waOk = !form.whatsapp_number.trim() || isValidWhatsApp(form.whatsapp_number)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!waOk) return toast.warning('Revisa el número de WhatsApp')
    setBusy(true)
    const row = {
      restaurant_name: form.restaurant_name.trim() || 'Mi Restaurante',
      tagline: form.tagline.trim(),
      logo_url: form.logo_url.trim() || null,
      whatsapp_number: wa,
      opening_hours: form.opening_hours.trim(),
      notes: form.notes.trim(),
    }
    const { data, error } = await supabase.from('settings').update(row).eq('id', 1).select().single()
    setBusy(false)
    if (error) return toast.error('No se pudo guardar', { description: errorText(error) })
    onSaved(data as Settings)
    toast.success('Ajustes guardados')
  }

  return (
    <form onSubmit={save} className="glass-panel space-y-4 p-5">
      <p className="eyebrow">Tu restaurante</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          <span className="field-label">Nombre</span>
          <input className="input" maxLength={60} value={form.restaurant_name} onChange={(e) => set('restaurant_name', e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Frase corta <span className="opacity-60">(opcional)</span></span>
          <input className="input" maxLength={120} value={form.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="Comida casera hecha con cariño" />
        </label>
        <label className="field">
          <span className="field-label">WhatsApp para pedidos</span>
          <input className="input" inputMode="tel" value={form.whatsapp_number} onChange={(e) => set('whatsapp_number', e.target.value)} placeholder="300 123 4567" aria-invalid={!waOk} />
          <span className={`text-xs ${waOk ? 'opacity-65' : 'text-red-700'}`}>
            {!form.whatsapp_number.trim() ? 'Sin número, los clientes no pueden enviar pedidos.' : waOk ? `Se guardará como +${wa}` : 'Número inválido. Usa el celular con o sin +57.'}
          </span>
        </label>
        <label className="field">
          <span className="field-label">Horario <span className="opacity-60">(opcional)</span></span>
          <input className="input" maxLength={200} value={form.opening_hours} onChange={(e) => set('opening_hours', e.target.value)} placeholder="Lun a sáb · 11:30 a.m. – 3:30 p.m." />
        </label>
        <label className="field sm:col-span-2">
          <span className="field-label">Aviso para los clientes <span className="opacity-60">(opcional)</span></span>
          <textarea className="input min-h-20" maxLength={300} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Ej.: Hoy hay domicilios gratis en el barrio." />
        </label>
        <div className="sm:col-span-2">
          <ImageField label="Logo (opcional)" folder="logo" value={form.logo_url} onChange={(v) => set('logo_url', v)} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {isValidWhatsApp(form.whatsapp_number) ? (
          <GlassButton asChild size="md">
            <a href={whatsAppHref(wa, 'Prueba del menú digital')} target="_blank" rel="noopener noreferrer">Probar WhatsApp</a>
          </GlassButton>
        ) : null}
        <GlassButton type="submit" material="tinted" className="bg-[#c2410c] text-white" disabled={busy}>{busy ? 'Guardando…' : 'Guardar ajustes'}</GlassButton>
      </div>
    </form>
  )
}
