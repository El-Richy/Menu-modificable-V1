-- Datos de ejemplo (is_example = true). Para borrarlos:
--   delete from public.dishes where is_example; delete from public.categories where is_example;
with cats as (
  insert into public.categories (name, sort_order, is_example) values
    ('Entradas', 1, true),
    ('Platos fuertes', 2, true),
    ('Bebidas', 3, true)
  returning id, name
)
insert into public.dishes (category_id, name, description, price, sort_order, is_available, is_example)
select c.id, d.name, d.description, d.price, d.sort_order, d.is_available, true
from (values
  ('Entradas', 'Empanadas (ejemplo)', 'Tres empanadas de carne con ají de la casa.', 9000, 1, true),
  ('Entradas', 'Patacones con hogao (ejemplo)', 'Patacón crocante con hogao casero.', 8000, 2, false),
  ('Platos fuertes', 'Bandeja del día (ejemplo)', 'Arroz, fríjoles, carne, maduro y ensalada.', 22000, 1, true),
  ('Platos fuertes', 'Ajiaco (ejemplo)', 'Con pollo, mazorca, alcaparras y crema.', 20000, 2, true),
  ('Platos fuertes', 'Pechuga a la plancha (ejemplo)', 'Con papa criolla y ensalada fresca.', 21000, 3, false),
  ('Bebidas', 'Limonada de coco (ejemplo)', 'Bien fría.', 7000, 1, true),
  ('Bebidas', 'Jugo natural (ejemplo)', 'En agua o en leche. Pregunta por los sabores del día.', 6000, 2, true)
) as d(cat, name, description, price, sort_order, is_available)
join cats c on c.name = d.cat;
