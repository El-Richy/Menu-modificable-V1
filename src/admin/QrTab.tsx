import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { DownloadIcon, LinkIcon, PrintIcon } from '@/ui/icons'

export function QrTab({ url, name }: { url: string; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [png, setPng] = useState('')

  useEffect(() => {
    const opts = { errorCorrectionLevel: 'M' as const, margin: 2, width: 1024, color: { dark: '#1c1917', light: '#ffffff' } }
    QRCode.toDataURL(url, opts).then(setPng)
    if (canvas.current) QRCode.toCanvas(canvas.current, url, { ...opts, width: 260 })
  }, [url])

  const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'menu'

  const print = () => {
    const w = window.open('', '_blank', 'width=600,height=800')
    if (!w) return toast.warning('Permite las ventanas emergentes para imprimir')
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>QR · ${escapeHtml(name)}</title>
<style>body{font-family:system-ui,sans-serif;text-align:center;padding:48px}h1{font-size:28px;margin:0 0 8px}p{color:#444;margin:0 0 24px}img{width:320px;height:320px}small{display:block;margin-top:16px;color:#666;word-break:break-all}</style></head>
<body><h1>${escapeHtml(name)}</h1><p>Escanea para ver el menú de hoy y pedir por WhatsApp</p><img src="${png}" alt="Código QR del menú"><small>${escapeHtml(url)}</small>
<script>window.onload=()=>{window.print()}</script></body></html>`)
    w.document.close()
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Enlace copiado')
    } catch {
      toast.warning('No se pudo copiar', { description: url })
    }
  }

  return (
    <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
      <GlassCard className="mx-auto p-5" blur={8}>
        <canvas ref={canvas} className="block rounded-2xl" width={260} height={260} aria-label="Código QR del menú" role="img" />
      </GlassCard>
      <div className="glass-panel space-y-4 p-5">
        <div>
          <p className="eyebrow">Código QR del menú</p>
          <p className="mt-1 text-sm opacity-75">Este QR siempre abre el mismo enlace, así que imprímelo una sola vez: el menú que muestra cambia solo cada día.</p>
          <p className="mt-3 rounded-xl bg-white/60 px-3 py-2 font-mono text-xs break-all">{url}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GlassButton asChild material="tinted" className="bg-[#c2410c] text-white" icon={<DownloadIcon />} iconPosition="start">
            <a href={png || undefined} download={`qr-${slug}.png`}>Descargar PNG</a>
          </GlassButton>
          <GlassButton icon={<PrintIcon />} iconPosition="start" onClick={print} disabled={!png}>Imprimir</GlassButton>
          <GlassButton icon={<LinkIcon />} iconPosition="start" onClick={copy}>Copiar enlace</GlassButton>
        </div>
      </div>
    </div>
  )
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}
