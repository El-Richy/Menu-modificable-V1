import { createClient } from '@supabase/supabase-js'

// Llave pública (publishable): es segura en el navegador porque la base de datos está
// protegida con RLS. Nunca pongas aquí la llave service_role / secret.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://jdjjmwnoufccuklgwnsq.supabase.co'
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_f1C5S7nCAuQZF8r7CCI8Cw_r_jlwmCF'

/** Cliente del menú público: no guarda sesión, siempre ve el menú como un cliente. */
export const publicClient = () =>
  createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

/** Cliente del panel de administración: guarda la sesión del dueño. */
export const adminClient = () =>
  createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'menu-admin-auth' },
  })

export const IMAGE_BUCKET = 'menu-images'

/** URL pública del menú (la del QR): la raíz del sitio. */
export function publicMenuUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).toString()
}
