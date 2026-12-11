import { GlassCard } from '@/components/liquid-glass'
import { formatMoney } from '@/lib/order'
import type { Dish } from '@/lib/types'
import { MinusIcon, PlusIcon, SparkIcon } from '@/ui/icons'

export function DishCard({ dish, qty, onChange }: { dish: Dish; qty: number; onChange: (delta: number) => void }) {
  return (
    <GlassCard className="dish-card" tint={0.72} blur={10}>
      <div className={`dish-media ${dish.image_url ? '' : 'dish-media--empty'}`}>
        {dish.image_url ? (
          <img src={dish.image_url} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="dish-media-empty" aria-hidden>{dish.name.slice(0, 1)}</span>
        )}
        {dish.is_special ? (
          <span className="special-tag"><SparkIcon className="size-3.5" /> Especial del día</span>
        ) : null}
      </div>
      <div className="dish-body">
        <h3 className="dish-name">{dish.name}</h3>
        {dish.description ? <p className="dish-desc">{dish.description}</p> : null}
        <div className="dish-foot">
          <span className="dish-price">{formatMoney(dish.price)}</span>
          {qty === 0 ? (
            <button type="button" className="add-btn" onClick={() => onChange(1)} aria-label={`Agregar ${dish.name}`}>
              <PlusIcon className="size-4" /> Agregar
            </button>
          ) : (
            <div className="stepper" role="group" aria-label={`Cantidad de ${dish.name}`}>
              <button type="button" onClick={() => onChange(-1)} aria-label={`Quitar uno de ${dish.name}`}>
                <MinusIcon className="size-4" />
              </button>
              <span key={qty} className="stepper-qty pop" aria-live="polite">{qty}</span>
              <button type="button" onClick={() => onChange(1)} aria-label={`Agregar otro ${dish.name}`}>
                <PlusIcon className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  )
}
