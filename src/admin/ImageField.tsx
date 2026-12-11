import { useRef, useState } from 'react'
import { toast } from '@/components/liquid-glass/glass-toast'
import { errorText, uploadImage } from './client'

/** Foto: subir desde el celular o pegar un enlace. */
export function ImageField({ value, onChange, folder, label }: { value: string; onChange: (v: string) => void; folder: 'platos' | 'logo'; label: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const pick = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      onChange(await uploadImage(file, folder))
    } catch (e) {
      toast.error('No se pudo subir la imagen', { description: errorText(e) })
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="flex items-center gap-3">
        <div className="thumb">{value ? <img src={value} alt="" /> : <span aria-hidden>📷</span>}</div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="chip-btn" onClick={() => input.current?.click()} disabled={busy}>
              {busy ? 'Subiendo…' : value ? 'Cambiar foto' : 'Subir foto'}
            </button>
            {value ? <button type="button" className="chip-btn" onClick={() => onChange('')}>Quitar</button> : null}
          </div>
          <input className="input text-xs" value={value} onChange={(e) => onChange(e.target.value)} placeholder="…o pega un enlace https://" inputMode="url" />
        </div>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  )
}
