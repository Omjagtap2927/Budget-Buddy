-- Budget Buddy - Supabase Schema
-- Run this in your Supabase project SQL Editor after creating the project.
-- Then copy VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from Settings > API into .env

-- ---------------------------------------------------------------------------
-- Profiles (extends auth.users with app settings)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  currency text default 'INR',
  dark_mode boolean default false,
  seeded boolean default false,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------
create table if not exists public.accounts (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  icon text,
  color text,
  balance numeric default 0,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  icon text,
  color text,
  type text check (type in ('expense', 'income')),
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Transactions
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  type text check (type in ('income', 'expense', 'transfer')) not null,
  amount numeric not null check (amount >= 0),
  account_id uuid references accounts(id) on delete cascade,
  to_account_id uuid references accounts(id) on delete cascade,
  category_id uuid references categories(id),
  date date not null,
  payment_mode text,
  note text,
  tags text[] default '{}',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Budgets
-- ---------------------------------------------------------------------------
create table if not exists public.budgets (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id uuid references categories(id) on delete cascade,
  "limit" numeric not null check ("limit" >= 0),
  month text not null,
  created_at timestamptz default now(),
  unique (user_id, category_id, month)
);

-- ---------------------------------------------------------------------------
-- Goals
-- ---------------------------------------------------------------------------
create table if not exists public.goals (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  target numeric not null check (target >= 0),
  saved numeric default 0 check (saved >= 0),
  icon text,
  deadline date,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Recurring
-- ---------------------------------------------------------------------------
create table if not exists public.recurring (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  amount numeric not null check (amount >= 0),
  category_id uuid references categories(id),
  account_id uuid references accounts(id) on delete cascade,
  frequency text,
  next_date date,
  payment_mode text,
  note text,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists transactions_user_id_date_idx on public.transactions (user_id, date);
create index if not exists transactions_user_id_created_at_idx on public.transactions (user_id, created_at desc);
create index if not exists accounts_user_id_idx on public.accounts (user_id);
create index if not exists categories_user_id_idx on public.categories (user_id);
create index if not exists budgets_user_id_month_idx on public.budgets (user_id, month);
create index if not exists goals_user_id_idx on public.goals (user_id);
create index if not exists recurring_user_id_idx on public.recurring (user_id);


-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.goals enable row level security;
alter table public.recurring enable row level security;

grant usage on schema public to authenticated;

grant select, insert, update, delete on table
  public.profiles,
  public.accounts,
  public.categories,
  public.transactions,
  public.budgets,
  public.goals,
  public.recurring
to authenticated;

-- Profiles: users manage their own row
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id);
drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_delete_own on public.profiles
  for delete using (auth.uid() = id);

-- Generic user-owned tables: auth.uid() = user_id
drop policy if exists accounts_select_own on public.accounts;
create policy accounts_select_own on public.accounts
  for select using (auth.uid() = user_id);
drop policy if exists accounts_insert_own on public.accounts;
create policy accounts_insert_own on public.accounts
  for insert with check (auth.uid() = user_id);
drop policy if exists accounts_update_own on public.accounts;
create policy accounts_update_own on public.accounts
  for update using (auth.uid() = user_id);
drop policy if exists accounts_delete_own on public.accounts;
create policy accounts_delete_own on public.accounts
  for delete using (auth.uid() = user_id);

drop policy if exists categories_select_own on public.categories;
create policy categories_select_own on public.categories
  for select using (auth.uid() = user_id);
drop policy if exists categories_insert_own on public.categories;
create policy categories_insert_own on public.categories
  for insert with check (auth.uid() = user_id);
drop policy if exists categories_update_own on public.categories;
create policy categories_update_own on public.categories
  for update using (auth.uid() = user_id);
drop policy if exists categories_delete_own on public.categories;
create policy categories_delete_own on public.categories
  for delete using (auth.uid() = user_id);

drop policy if exists transactions_select_own on public.transactions;
create policy transactions_select_own on public.transactions
  for select using (auth.uid() = user_id);
drop policy if exists transactions_insert_own on public.transactions;
create policy transactions_insert_own on public.transactions
  for insert with check (auth.uid() = user_id);
drop policy if exists transactions_update_own on public.transactions;
create policy transactions_update_own on public.transactions
  for update using (auth.uid() = user_id);
drop policy if exists transactions_delete_own on public.transactions;
create policy transactions_delete_own on public.transactions
  for delete using (auth.uid() = user_id);

drop policy if exists budgets_select_own on public.budgets;
create policy budgets_select_own on public.budgets
  for select using (auth.uid() = user_id);
drop policy if exists budgets_insert_own on public.budgets;
create policy budgets_insert_own on public.budgets
  for insert with check (auth.uid() = user_id);
drop policy if exists budgets_update_own on public.budgets;
create policy budgets_update_own on public.budgets
  for update using (auth.uid() = user_id);
drop policy if exists budgets_delete_own on public.budgets;
create policy budgets_delete_own on public.budgets
  for delete using (auth.uid() = user_id);

drop policy if exists goals_select_own on public.goals;
create policy goals_select_own on public.goals
  for select using (auth.uid() = user_id);
drop policy if exists goals_insert_own on public.goals;
create policy goals_insert_own on public.goals
  for insert with check (auth.uid() = user_id);
drop policy if exists goals_update_own on public.goals;
create policy goals_update_own on public.goals
  for update using (auth.uid() = user_id);
drop policy if exists goals_delete_own on public.goals;
create policy goals_delete_own on public.goals
  for delete using (auth.uid() = user_id);

drop policy if exists recurring_select_own on public.recurring;
create policy recurring_select_own on public.recurring
  for select using (auth.uid() = user_id);
drop policy if exists recurring_insert_own on public.recurring;
create policy recurring_insert_own on public.recurring
  for insert with check (auth.uid() = user_id);
drop policy if exists recurring_update_own on public.recurring;
create policy recurring_update_own on public.recurring
  for update using (auth.uid() = user_id);
drop policy if exists recurring_delete_own on public.recurring;
create policy recurring_delete_own on public.recurring
  for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Auto-create profile on signup (recommended)
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, currency, dark_mode, seeded)
  values (new.id, new.email, 'INR', false, false);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
