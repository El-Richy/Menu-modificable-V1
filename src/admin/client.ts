import { adminClient, IMAGE_BUCKET } from '@/lib/supabase'

export const supabase = adminClient()

/** Sube una imagen al bucket público y devuelve su URL. */
export async function uploadImage(file: File, folder: 'platos' | 'logo'): Promise<string> {
  if (file.size > 5 * 1024 * 1024) throw new Error('La imagen pesa más de 5 MB.')
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, { cacheControl: '31536000', contentType: file.type })
  if (error) throw error
  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
}

export function errorText(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return 'Algo salió mal. Inténtalo de nuevo.'
}
