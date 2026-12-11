export type Category = {
  id: number
  name: string
  sort_order: number
  is_example: boolean
}

export type Dish = {
  id: number
  category_id: number | null
  name: string
  description: string
  price: number
  image_url: string | null
  sort_order: number
  is_available: boolean
  is_special: boolean
  is_example: boolean
}

export type Settings = {
  id: number
  restaurant_name: string
  tagline: string
  logo_url: string | null
  whatsapp_number: string
  opening_hours: string
  notes: string
  admin_claimed: boolean
  menu_updated_at: string
}
