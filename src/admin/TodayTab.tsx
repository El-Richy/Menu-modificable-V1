import { useMemo, useState } from 'react'
import { GlassButton, GlassSlideToConfirm } from '@/components/liquid-glass'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { toast } from '@/components/liquid-glass/glass-toast'
import { formatMoney, groupByCategory, parsePrice } from '@/lib/order'
import type { Category, Dish } from '@/lib/types'
import { SparkIcon } from '@/ui/icons'
import { errorText, supabase } from './client'
import type { ConfirmText } from './AdminApp'

type Props = {
  categories: Category[]
  dishes: Dish[]
  setDishes: React.Dispatch<React.SetStateAction<Dish[]>>
  reload: () => Promise<void>
  confirm: (t: ConfirmText) => Promise<boolean>
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function TodayTab({ categories, dishes, setDishes, reload, confirm }: Props) {
  const [query, setQuery] = useState('')
  const available = dishes.filter((d) => d.is_available).length
  const filtered = useMemo(() => (query.trim() ? dishes.filter((d) => fold(d.name).includes(fold(query.trim()))) : dishes), [dishes, query])
  const sections = useMemo(() => groupByCategory(categories, filtered), [categories, filtered])

  const toggle = async (dish: Dish, on: boolean) => {
    setDishes((list) => list.map((d) => (d.id === dish.id ? { ...d, is_available: on } : d)))
    const { error } = await supabase.from('dishes').update({ is_available: on }).eq('id', dish.id)
    if (error) {
      setDishes((list) => list.map((d) => (d.id === dish.id ? { ...d, is_available: !on } : d)))
      toast.error('No se guardó el cambio', { description: errorText(error) })
    }
  }

  const setAll = async (on: boolean) => {
    const { error } = await supabase.from('dishes').update({ is_available: on, ...(on ? {} : { is_special: false }) }).eq('is_available', !on)
    if (error) throw error
    await reload()
  }

  const newDay = async () => {
    await setAll(false)
    toast.success('¡Nuevo día!', { description: 'Todo quedó apagado. Prende lo que hay hoy.' })
  }

  const allOn = async () => {
    if (!(await confirm({ title: '¿Mostrar todos los platos?', description: 'Todos los platos del catálogo aparecerán en el menú de hoy.', action: 'Mostrar todo' }))) return
    try {
      await setAll(true)
      toast.success('Todos los platos están visibles')
    } catch (e) {
      toast.error('No se pudo', { description: errorText(e) })
    }
  }

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Menú de hoy</p>
            <p className="text-3xl font-semibold tabular-nums">
              {available} <span className="text-base font-normal opacity-70">de {dishes.length} platos visibles</span>
            </p>
          </div>
          <GlassButton size="sm" onClick={allOn}>Mostrar todo</GlassButton>
        </div>
        <p className="mt-3 text-sm opacity-75">Cada mañana: desliza para empezar de cero y luego prende lo que hay hoy. Los clientes lo ven al instante.</p>
        <GlassSlideToConfirm
          className="mt-4 w-full"
          pendingLabel="Apagando todo"
          successLabel="Nuevo día listo"
          errorLabel="No se pudo, intenta otra vez"
          resetAfter={2200}
          fillClassName="bg-[#c2410c] text-white"
          onConfirm={newDay}
        >
          Desliza para empezar un nuevo día
        </GlassSlideToConfirm>
      </div>

      <QuickSpecial categories={categories} onAdded={reload} />

      <div className="glass-panel p-5">
        <label className="field">
          <span className="field-label">Buscar plato</span>
          <input className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ej.: ajiaco" />
        </label>
        {dishes.length === 0 ? <p className="mt-4 text-sm opacity-75">Aún no tienes platos. Agrégalos en la pestaña «Platos» o con el especial rápido.</p> : null}
        {sections.map((s) => (
          <section key={String(s.id)} className="mt-5">
            <h3 className="mb-2 text-sm font-semibold tracking-wide uppercase opacity-70">{s.name}</h3>
            <ul className="divide-y divide-black/5" role="list">
              {s.dishes.map((d) => (
                <li key={d.id} className="flex items-center gap-2 py-2.5 [&>div]:flex-1 [&>div]:justify-between">
                  {d.is_special ? <SparkIcon className="size-3.5 shrink-0 text-[#c2410c]" /> : null}
                  <Switch
                    label={d.name}
                    description={`${formatMoney(d.price)}${d.is_special ? ' · Especial' : ''}`}
                    labelSide="left"
                    size="lg"
                    checked={d.is_available}
                    onChange={(on) => toggle(d, on)}
                    color="#16a34a"
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

function QuickSpecial({ categories, onAdded }: { categories: Category[]; onAdded: () => Promise<void> }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState<string>('')
  const [busy, setBusy] = useState(false)

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const value = parsePrice(price)
    if (!name.trim() || value == null) {
      toast.warning('Escribe el nombre y el precio')
      return
    }
    setBusy(true)
    const { error } = await supabase.from('dishes').insert({
      name: name.trim(),
      price: value,
      category_id: category ? Number(category) : null,
      is_available: true,
      is_special: true,
      sort_order: 0,
    })
    setBusy(false)
    if (error) {
      toast.error('No se pudo agregar', { description: errorText(error) })
      return
    }
    toast.success(`«${name.trim()}» ya está en el menú`)
    setName('')
    setPrice('')
    onAdded()
  }

  return (
    <form onSubmit={add} className="glass-panel p-5">
      <p className="eyebrow">Especial rápido</p>
      <p className="mb-3 text-sm opacity-75">Agrega un plato nuevo y queda visible de una vez, marcado como «Especial del día».</p>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1.3fr_auto] sm:items-end">
        <label className="field">
          <span className="field-label">Nombre</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ej.: Sancocho de gallina" />
        </label>
        <label className="field">
          <span className="field-label">Precio</span>
          <input className="input" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="numeric" placeholder="$18.000" />
        </label>
        <label className="field">
          <span className="field-label">Categoría</span>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Sin categoría</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <GlassButton type="submit" material="tinted" className="bg-[#c2410c] text-white" disabled={busy}>Agregar</GlassButton>
      </div>
    </form>
  )
}
