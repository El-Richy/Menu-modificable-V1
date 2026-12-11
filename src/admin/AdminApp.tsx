import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { createConfirm, GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription, GlassDialogFooter, GlassDialogTitle } from '@/components/liquid-glass/glass-dialog'
import type { Category, Dish, Settings } from '@/lib/types'
import { publicMenuUrl } from '@/lib/supabase'
import { Backdrop } from '@/ui/Backdrop'
import { errorText, supabase } from './client'
import { Login } from './Login'
import { TodayTab } from './TodayTab'
import { DishesTab } from './DishesTab'
import { SettingsTab } from './SettingsTab'
import { QrTab } from './QrTab'

type Role = 'checking' | 'admin' | 'can-claim' | 'denied'
type Tab = 'hoy' | 'platos' | 'ajustes' | 'qr'

export type ConfirmText = { title: string; description?: string; action: string }

export function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [role, setRole] = useState<Role>('checking')
  const [tab, setTab] = useState<Tab>('hoy')
  const [settings, setSettings] = useState<Settings | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [ask] = useState(() => createConfirm())
  const [askText, setAskText] = useState<ConfirmText>({ title: '', action: '' })

  const confirm = useCallback(
    (text: ConfirmText) => {
      setAskText(text)
      return ask()
    },
    [ask],
  )

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const loadSettings = useCallback(async () => {
    const { data } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle()
    if (data) setSettings(data as Settings)
    return data as Settings | null
  }, [])

  const loadMenu = useCallback(async () => {
    const [c, d] = await Promise.all([
      supabase.from('categories').select('id,name,sort_order,is_example').order('sort_order').order('id'),
      supabase.from('dishes').select('*').order('sort_order').order('id'),
    ])
    if (c.error || d.error) {
      toast.error('No se pudo cargar el menú', { description: errorText(c.error ?? d.error) })
      return
    }
    setCategories(c.data as Category[])
    setDishes(d.data as Dish[])
  }, [])

  // ¿Esta cuenta es administradora?
  useEffect(() => {
    if (!session) {
      setRole('checking')
      loadSettings()
      return
    }
    let cancelled = false
    ;(async () => {
      const [{ data: row }, s] = await Promise.all([
        supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle(),
        loadSettings(),
      ])
      if (cancelled) return
      if (row) {
        setRole('admin')
        loadMenu()
      } else setRole(s && !s.admin_claimed ? 'can-claim' : 'denied')
    })()
    return () => {
      cancelled = true
    }
  }, [session, loadSettings, loadMenu])

  const claim = async () => {
    if (!session) return
    const { error } = await supabase.from('admins').insert({ user_id: session.user.id })
    if (error) {
      toast.error('No se pudo reclamar la administración', { description: errorText(error) })
      setRole('denied')
      return
    }
    toast.success('¡Listo! Ahora eres el administrador.')
    setRole('admin')
    loadSettings()
    loadMenu()
  }

  const signOut = () => supabase.auth.signOut()

  let body: React.ReactNode
  if (session === undefined) body = <p className="mt-20 text-center opacity-70">Cargando…</p>
  else if (!session) body = <Login adminClaimed={settings?.admin_claimed ?? true} />
  else if (role === 'checking') body = <p className="mt-20 text-center opacity-70">Revisando permisos…</p>
  else if (role === 'can-claim')
    body = (
      <CenterCard title="Reclama la administración" text={`Aún no hay administrador. ¿Quieres que ${session.user.email} sea el administrador del menú? Solo la primera cuenta puede hacerlo.`}>
        <GlassButton material="tinted" className="bg-[#c2410c] text-white" onClick={claim}>Ser administrador</GlassButton>
        <button type="button" className="text-sm underline-offset-4 opacity-70 hover:underline" onClick={signOut}>Cerrar sesión</button>
      </CenterCard>
    )
  else if (role === 'denied')
    body = (
      <CenterCard title="Esta cuenta no tiene permisos" text={`${session.user.email} no es administradora de este menú. Entra con la cuenta del dueño.`}>
        <GlassButton onClick={signOut}>Cerrar sesión</GlassButton>
      </CenterCard>
    )
  else
    body = (
      <>
        <div className="admin-tabs">
          <GlassTabs
            aria-label="Secciones del panel"
            value={tab}
            onValueChange={(v) => setTab(v as Tab)}
            options={[
              { value: 'hoy', label: 'Hoy' },
              { value: 'platos', label: 'Platos' },
              { value: 'ajustes', label: 'Ajustes' },
              { value: 'qr', label: 'QR' },
            ]}
          />
        </div>
        <div key={tab} className="fade-up mt-5">
          {tab === 'hoy' ? <TodayTab categories={categories} dishes={dishes} setDishes={setDishes} reload={loadMenu} confirm={confirm} /> : null}
          {tab === 'platos' ? <DishesTab categories={categories} dishes={dishes} reload={loadMenu} confirm={confirm} /> : null}
          {tab === 'ajustes' && settings ? <SettingsTab settings={settings} onSaved={setSettings} /> : null}
          {tab === 'qr' ? <QrTab url={publicMenuUrl()} name={settings?.restaurant_name ?? 'Mi Restaurante'} /> : null}
        </div>
      </>
    )

  return (
    <>
      <Backdrop />
      <GlassToaster />
      <GlassDialog alert controller={ask.controller}>
        <GlassDialogContent>
          <GlassDialogTitle>{askText.title}</GlassDialogTitle>
          {askText.description ? <GlassDialogDescription>{askText.description}</GlassDialogDescription> : null}
          <GlassDialogFooter>
            <GlassDialogClose>Cancelar</GlassDialogClose>
            <GlassDialogClose variant="solid" value="confirm">{askText.action}</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
      <header className="admin-header">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="eyebrow">Panel de administración</p>
            <h1 className="truncate text-lg font-semibold">{settings?.restaurant_name || 'Mi Restaurante'}</h1>
          </div>
          <div className="flex items-center gap-2">
            <GlassButton asChild size="sm">
              <a href={publicMenuUrl()} target="_blank" rel="noopener">Ver menú</a>
            </GlassButton>
            {session ? <GlassButton size="sm" onClick={signOut}>Salir</GlassButton> : null}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 pt-4 pb-24 sm:px-6">{body}</main>
    </>
  )
}

function CenterCard({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="glass-panel fade-up mx-auto mt-12 max-w-md p-7 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm opacity-75">{text}</p>
      <div className="mt-6 flex flex-col items-center gap-3">{children}</div>
    </div>
  )
}
