ALTER TABLE public.player_salaries
  ADD COLUMN IF NOT EXISTS salary_2030 text,
  ADD COLUMN IF NOT EXISTS must_keep boolean NOT NULL DEFAULT false;