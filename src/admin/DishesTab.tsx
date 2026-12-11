import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox'
import { toast } from '@/components/liquid-glass/glass-toast'
import { formatMoney, groupByCategory, parsePrice } from '@/lib/order'
import type { Category, Dish } from '@/lib/types'
import { EditIcon, PlusIcon, TrashIcon } from '@/ui/icons'
import { errorText, supabase } from './client'
import { ImageField } from './ImageField'
import type { ConfirmText } from './AdminApp'

type Props = {
  categories: Category[]
  dishes: Dish[]
  reload: () => Promise<void>
  confirm: (t: ConfirmText) => Promise<boolean>
}

type Draft = {
  id?: number
  name: string
  description: string
  price: string
  category_id: string
  image_url: string
  sort_order: string
  is_available: boolean
  is_special: boolean
}

const emptyDraft = (categoryId = ''): Draft => ({ name: '', description: '', price: '', category_id: categoryId, image_url: '', sort_order: '0', is_available: true, is_special: false })

export function DishesTab({ categories, dishes, reload, confirm }: Props) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const sections = groupByCategory(categories, dishes)
  const examples = dishes.filter((d) => d.is_example).length + categories.filter((c) => c.is_example).length

  const edit = (d: Dish) =>
    setDraft({
      id: d.id,
      name: d.name,
      description: d.description,
      price: String(d.price),
      category_id: d.category_id ? String(d.category_id) : '',
      image_url: d.image_url ?? '',
      sort_order: String(d.sort_order),
      is_available: d.is_available,
      is_special: d.is_special,
    })

  const remove = async (d: Dish) => {
    if (!(await confirm({ title: `¿Borrar «${d.name}»?`, description: 'Se borra del catálogo. Si solo no lo hay hoy, mejor apágalo en «Hoy».', action: 'Borrar' }))) return
    const { error } = await supabase.from('dishes').delete().eq('id', d.id)
    if (error) return toast.error('No se pudo borrar', { description: errorText(error) })
    toast.success('Plato borrado')
    reload()
  }

  const removeExamples = async () => {
    if (!(await confirm({ title: '¿Borrar los datos de ejemplo?', description: 'Se borran los platos y categorías marcados como ejemplo.', action: 'Borrar ejemplos' }))) return
    const a = await supabase.from('dishes').delete().eq('is_example', true)
    const b = await supabase.from('categories').delete().eq('is_example', true)
    if (a.error || b.error) return toast.error('No se pudo', { description: errorText(a.error ?? b.error) })
    toast.success('Ejemplos borrados')
    reload()
  }

  return (
    <div className="space-y-5">
      {examples > 0 ? (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm">Tienes datos de ejemplo para que veas cómo luce. Bórralos cuando cargues los tuyos.</p>
          <GlassButton size="sm" onClick={removeExamples}>Borrar ejemplos</GlassButton>
        </div>
      ) : null}

      <CategoriesPanel categories={categories} reload={reload} confirm={confirm} />

      {draft ? (
        <DishEditor draft={draft} setDraft={setDraft} categories={categories} onSaved={() => { setDraft(null); reload() }} />
      ) : (
        <div className="flex justify-end">
          <GlassButton material="tinted" className="bg-[#c2410c] text-white" icon={<PlusIcon />} iconPosition="start" onClick={() => setDraft(emptyDraft(categories[0] ? String(categories[0].id) : ''))}>
            Nuevo plato
          </GlassButton>
        </div>
      )}

      <div className="glass-panel p-5">
        <p className="eyebrow">Catálogo ({dishes.length})</p>
        {dishes.length === 0 ? <p className="mt-3 text-sm opacity-75">Aún no hay platos.</p> : null}
        {sections.map((s) => (
          <section key={String(s.id)} className="mt-4">
            <h3 className="mb-2 text-sm font-semibold tracking-wide uppercase opacity-70">{s.name}</h3>
            <ul className="divide-y divide-black/5" role="list">
              {s.dishes.map((d) => (
                <li key={d.id} className="flex items-center gap-3 py-2.5">
                  <div className="thumb thumb--sm">{d.image_url ? <img src={d.image_url} alt="" /> : <span aria-hidden>{d.name.slice(0, 1)}</span>}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{d.name}</p>
                    <p className="text-sm opacity-65">
                      {formatMoney(d.price)} · {d.is_available ? 'Visible hoy' : 'Oculto hoy'}
                      {d.is_special ? ' · Especial' : ''}
                    </p>
                  </div>
                  <button type="button" className="icon-btn" onClick={() => edit(d)} aria-label={`Editar ${d.name}`}><EditIcon /></button>
                  <button type="button" className="icon-btn" onClick={() => remove(d)} aria-label={`Borrar ${d.name}`}><TrashIcon /></button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

function DishEditor({ draft, setDraft, categories, onSaved }: { draft: Draft; setDraft: (d: Draft | null) => void; categories: Category[]; onSaved: () => void }) {
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft({ ...draft, [k]: v })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const price = parsePrice(draft.price)
    if (!draft.name.trim() || price == null) return toast.warning('Escribe el nombre y el precio')
    setBusy(true)
    const row = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      price,
      category_id: draft.category_id ? Number(draft.category_id) : null,
      image_url: draft.image_url.trim() || null,
      sort_order: Number(draft.sort_order) || 0,
      is_available: draft.is_available,
      is_special: draft.is_special,
    }
    const { error } = draft.id ? await supabase.from('dishes').update(row).eq('id', draft.id) : await supabase.from('dishes').insert(row)
    setBusy(false)
    if (error) return toast.error('No se pudo guardar', { description: errorText(error) })
    toast.success(draft.id ? 'Plato actualizado' : 'Plato creado')
    onSaved()
  }

  return (
    <form onSubmit={save} className="glass-panel fade-up space-y-4 p-5">
      <p className="eyebrow">{draft.id ? 'Editar plato' : 'Nuevo plato'}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          <span className="field-label">Nombre</span>
          <input className="input" required maxLength={80} value={draft.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Precio (COP)</span>
          <input className="input" required inputMode="numeric" value={draft.price} onChange={(e) => set('price', e.target.value)} placeholder="$18.000" />
        </label>
        <label className="field sm:col-span-2">
          <span className="field-label">Descripción <span className="opacity-60">(opcional)</span></span>
          <textarea className="input min-h-20" maxLength={300} value={draft.description} onChange={(e) => set('description', e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Categoría</span>
          <select className="input" value={draft.category_id} onChange={(e) => set('category_id', e.target.value)}>
            <option value="">Sin categoría</option>
            {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Orden <span className="opacity-60">(menor sale primero)</span></span>
          <input className="input" type="number" value={draft.sort_order} onChange={(e) => set('sort_order', e.target.value)} />
        </label>
        <div className="sm:col-span-2">
          <ImageField label="Foto (opcional)" folder="platos" value={draft.image_url} onChange={(v) => set('image_url', v)} />
        </div>
      </div>
      <div className="flex flex-wrap gap-6">
        <Checkbox label="Visible hoy" checked={draft.is_available} onChange={(v) => set('is_available', v)} color="#16a34a" />
        <Checkbox label="Especial del día" checked={draft.is_special} onChange={(v) => set('is_special', v)} color="#c2410c" />
      </div>
      <div className="flex justify-end gap-2">
        <GlassButton type="button" onClick={() => setDraft(null)}>Cancelar</GlassButton>
        <GlassButton type="submit" material="tinted" className="bg-[#c2410c] text-white" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</GlassButton>
      </div>
    </form>
  )
}

function CategoriesPanel({ categories, reload, confirm }: { categories: Category[]; reload: () => Promise<void>; confirm: Props['confirm'] }) {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: number; name: string; sort: string } | null>(null)

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const sort = Math.max(0, ...categories.map((c) => c.sort_order)) + 1
    const { error } = await supabase.from('categories').insert({ name: name.trim(), sort_order: sort })
    if (error) return toast.error('No se pudo crear', { description: errorText(error) })
    setName('')
    reload()
  }
  const save = async () => {
    if (!editing || !editing.name.trim()) return
    const { error } = await supabase.from('categories').update({ name: editing.name.trim(), sort_order: Number(editing.sort) || 0 }).eq('id', editing.id)
    if (error) return toast.error('No se pudo guardar', { description: errorText(error) })
    setEditing(null)
    reload()
  }
  const remove = async (c: Category) => {
    if (!(await confirm({ title: `¿Borrar la categoría «${c.name}»?`, description: 'Sus platos no se borran: quedan en «Otros».', action: 'Borrar' }))) return
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) return toast.error('No se pudo borrar', { description: errorText(error) })
    reload()
  }

  return (
    <div className="glass-panel p-5">
      <p className="eyebrow">Categorías</p>
      <ul className="mt-2 flex flex-wrap gap-2" role="list">
        {categories.map((c) =>
          editing?.id === c.id ? (
            <li key={c.id} className="flex flex-wrap items-center gap-2">
              <input className="input w-40" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} aria-label="Nombre de la categoría" />
              <input className="input w-20" type="number" value={editing.sort} onChange={(e) => setEditing({ ...editing, sort: e.target.value })} aria-label="Orden" />
              <button type="button" className="chip-btn" onClick={save}>Guardar</button>
              <button type="button" className="chip-btn" onClick={() => setEditing(null)}>Cancelar</button>
            </li>
          ) : (
            <li key={c.id} className="cat-pill">
              <span>{c.name}</span>
              <button type="button" onClick={() => setEditing({ id: c.id, name: c.name, sort: String(c.sort_order) })} aria-label={`Editar ${c.name}`}><EditIcon className="size-3.5" /></button>
              <button type="button" onClick={() => remove(c)} aria-label={`Borrar ${c.name}`}><TrashIcon className="size-3.5" /></button>
            </li>
          ),
        )}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input className="input flex-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nueva categoría (ej.: Postres)" aria-label="Nueva categoría" />
        <GlassButton type="submit" size="md">Agregar</GlassButton>
      </form>
    </div>
  )
}
