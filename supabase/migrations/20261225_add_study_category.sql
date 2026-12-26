-- Allow the study category while retaining values saved by older versions.
alter table public.posts add column if not exists item_category text;

alter table public.posts drop constraint if exists posts_item_category_check;
alter table public.posts add constraint posts_item_category_check
  check (item_category is null or item_category in (
    'personal', 'electronics', 'cards', 'study', 'other',
    'parking_card', 'student_card', 'phone', 'headphones', 'mouse',
    'laptop', 'charger', 'wallet', 'backpack', 'glasses', 'comb'
  ));
