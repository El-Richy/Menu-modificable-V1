import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { errorText, supabase } from './client'

export function Login({ adminClaimed }: { adminClaimed: boolean }) {
  const [mode, setMode] = useState<'entrar' | 'crear'>('entrar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setInfo('')
    try {
      if (mode === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : error.message)
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href } })
        if (error) throw error
        if (!data.session) setInfo('Te enviamos un correo para confirmar la cuenta. Ábrelo y luego vuelve aquí a iniciar sesión.')
      }
    } catch (err) {
      toast.error('No se pudo continuar', { description: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="glass-panel fade-up mx-auto mt-10 max-w-sm space-y-4 p-7">
      <div className="text-center">
        <h2 className="text-xl font-semibold">{mode === 'entrar' ? 'Inicia sesión' : 'Crea la cuenta del dueño'}</h2>
        <p className="mt-1 text-sm opacity-70">
          {mode === 'entrar' ? 'Para editar el menú del día.' : 'La primera cuenta que se cree podrá reclamar la administración.'}
        </p>
      </div>
      <label className="field">
        <span className="field-label">Correo</span>
        <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        <span className="field-label">Contraseña</span>
        <input className="input" type="password" required minLength={8} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {info ? <p className="rounded-2xl bg-emerald-100/80 px-4 py-3 text-sm text-emerald-900">{info}</p> : null}
      <GlassButton type="submit" material="tinted" className="w-full bg-[#c2410c] text-white" disabled={busy}>
        {busy ? 'Un momento…' : mode === 'entrar' ? 'Entrar' : 'Crear cuenta'}
      </GlassButton>
      {!adminClaimed ? (
        <button type="button" className="mx-auto block text-sm underline-offset-4 opacity-75 hover:underline" onClick={() => setMode(mode === 'entrar' ? 'crear' : 'entrar')}>
          {mode === 'entrar' ? '¿Primera vez? Crea la cuenta del dueño' : 'Ya tengo cuenta'}
        </button>
      ) : null}
    </form>
  )
}
