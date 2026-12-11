# Menú modificable

Menú digital para un restaurante cuya carta **cambia todos los días**. El dueño mantiene su catálogo de platos una sola vez y cada mañana solo prende o apaga lo que hay hoy desde el celular. Los clientes escanean un QR, ven el menú del día y envían su pedido por WhatsApp.

- **Menú público:** https://el-richy.github.io/Menu-modificable-V1/
- **Panel de administración:** https://el-richy.github.io/Menu-modificable-V1/admin/

## Cómo funciona

| Página | Para quién | Qué hace |
| --- | --- | --- |
| `/` | Clientes | Muestra solo los platos disponibles hoy, agrupados por categoría. Carrito con cantidades, nombre, «comer aquí» (con mesa) o «para recoger», nota para la cocina y botón **Enviar pedido por WhatsApp** (`wa.me`). Se actualiza en vivo cuando el dueño cambia algo. |
| `/admin/` | Dueño | Login con correo y contraseña. Pestañas **Hoy** (interruptores de disponibilidad, «nuevo día», especial rápido), **Platos** (catálogo y categorías, con fotos), **Ajustes** (nombre, logo, WhatsApp, horario, aviso) y **QR** (descargar PNG, imprimir, copiar enlace). |

### El flujo diario (menos de un minuto)

1. Abre `/admin/` en el celular (queda la sesión guardada).
2. En **Hoy**, desliza «Desliza para empezar un nuevo día»: todo queda apagado.
3. Prende con los interruptores lo que hay hoy.
4. ¿Algo nuevo? Usa **Especial rápido**: nombre + precio, y aparece de una vez como «Especial del día».

El QR apunta siempre a la misma dirección, así que se imprime una sola vez.

## Primera configuración (una sola vez)

1. Entra a `/admin/` y toca **«¿Primera vez? Crea la cuenta del dueño»** (solo aparece mientras no haya administrador). Usa tu correo y una contraseña de 8+ caracteres.
   - Si Supabase pide confirmar el correo, abre el enlace que te llega y vuelve a `/admin/` a iniciar sesión.
   - Alternativa sin correo: en Supabase → *Authentication → Users → Add user → Create new user*, marca *Auto Confirm User*, y luego inicia sesión en `/admin/`.
2. Toca **Ser administrador**. Solo la **primera** cuenta puede hacerlo; después nadie más puede reclamarlo.
3. Recomendado: en Supabase → *Authentication → Sign In / Providers → Email*, desactiva **Allow new users to sign up** para que nadie más cree cuentas.
4. En **Ajustes**, pon el nombre del restaurante y el **número de WhatsApp** (por ejemplo `300 123 4567`; se guarda como `573001234567`). Toca «Probar WhatsApp».
5. En **Platos**, borra los datos de ejemplo y carga tus platos. En **QR**, descarga o imprime el código.

## Tecnología

- [Vite](https://vite.dev) + React 19 + TypeScript + Tailwind CSS v4.
- [Supabase](https://supabase.com): base de datos Postgres con RLS, autenticación, Realtime y Storage (bucket `menu-images` para fotos y logo).
- [Liquid Glass UI](https://liquidglass.onemorethink.dev) (MIT) para el vidrio líquido: `GlassCard` (tarjetas de platos, QR), `GlassButton` (barra del carrito, WhatsApp, acciones), `GlassTabs` (comer aquí / recoger y pestañas del panel), `Switch` (disponibilidad), `Checkbox`, `GlassSlideToConfirm` («nuevo día»), `GlassDialog` (confirmaciones) y `GlassToaster` (avisos). Instalado con su comando oficial; ver [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Los paneles grandes y la hoja del carrito usan vidrio en CSS (`backdrop-filter`), como recomienda el kit.
- Animaciones: entrada escalonada de tarjetas, rebote al agregar, total animado, hoja del carrito deslizante y fondo de gradientes que se mueve lento. Todo respeta `prefers-reduced-motion`.
- `qrcode` para generar el QR en el navegador.

## Base de datos

Migraciones en [`supabase/migrations/`](supabase/migrations/):

- `categories`, `dishes` (precio entero en COP, `is_available` = visible hoy, `is_special`, `is_example`), `settings` (una sola fila), `admins` (`user_id` → `auth.users`).
- **RLS en todo**: cualquiera puede leer categorías, ajustes y **solo los platos disponibles**; solo quien está en `admins` puede escribir. La primera cuenta puede insertarse en `admins` únicamente si la tabla está vacía (funciones auxiliares `security definer` en el esquema no expuesto `private`).
- Un trigger actualiza `settings.menu_updated_at` en cada cambio del menú; el menú público escucha esa fila por Realtime y se recarga (así también desaparecen al instante los platos que se apagan).
- Datos de ejemplo marcados con `is_example = true` (se borran desde el panel con «Borrar ejemplos»).

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:5173/Menu-modificable-V1/
npm test           # pruebas del carrito y del mensaje de WhatsApp
npm run build
```

La URL y la llave **publicable** de Supabase están en `src/lib/supabase.ts` (se pueden cambiar con `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`). La llave publicable es segura en el navegador porque la base está protegida con RLS. **Nunca** pongas la llave `service_role`/secret en este repo.

## Despliegue

Cada push a `main` ejecuta `.github/workflows/deploy.yml`: instala, corre las pruebas, compila y publica `dist/` en GitHub Pages. Si cambias el nombre del repo, ajusta `base` en `vite.config.ts` (o define `VITE_BASE`).
