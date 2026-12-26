-- Run in the Supabase SQL Editor before using explicit item categories.
alter table public.posts add column if not exists item_category text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'posts_item_category_check'
      and conrelid = 'public.posts'::regclass
  ) then
    alter table public.posts add constraint posts_item_category_check
      check (item_category is null or item_category in (
        'parking_card', 'student_card', 'phone', 'headphones', 'mouse',
        'laptop', 'charger', 'wallet', 'backpack', 'glasses', 'comb', 'other'
      ));
  end if;
end
$$;
