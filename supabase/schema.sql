-- =====================================================================
--  LINGKAR - skema database. Jalankan SEKALI di Supabase > SQL Editor.
--  Isi: 3 tabel, 3 trigger, aturan keamanan (RLS), dan izin akses.
-- =====================================================================

-- ---------- 1. TABEL ----------------------------------------------
-- profiles = data publik tiap user. id-nya SAMA dengan id di auth.users
-- (auth.users itu tabel bawaan Supabase yang nyimpen email + password ter-hash)
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique,
  full_name   text,
  bio         text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint bio_length      check (char_length(bio) <= 200)
);

-- posts = status ala fesbuk. user_id otomatis keisi id user yang login
create table public.posts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  content     text not null check (char_length(btrim(content)) between 1 and 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index posts_created_at_idx on public.posts (created_at desc);
create index posts_user_id_idx    on public.posts (user_id);

-- likes = 1 user cuma bisa like 1 post 1x (dijaga primary key gabungan)
create table public.likes (
  post_id     bigint not null references public.posts (id) on delete cascade,
  user_id     uuid   not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index likes_user_id_idx on public.likes (user_id);

-- ---------- 2. TRIGGER --------------------------------------------
-- (a) Isi updated_at otomatis tiap baris diubah
create function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger posts_set_updated_at before update on public.posts
  for each row execute function public.set_updated_at();

-- (b) Begitu user BARU daftar (baris baru di auth.users), langsung bikinin profilnya.
--     Username & nama diambil dari data yang dikirim form register (raw_user_meta_data).
--     security definer = jalan dengan hak pemilik fungsi, soalnya user baru belum punya izin apa-apa.
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, full_name)
  values (
    new.id,
    coalesce(
      nullif(lower(new.raw_user_meta_data ->> 'username'), ''),
      'user_' || substr(replace(new.id::text, '-', ''), 1, 8)
    ),
    nullif(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- fungsi trigger nggak boleh bisa dipanggil lewat API
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------- 3. RLS (Row Level Security) ----------------------------
-- RLS = kunci di tiap baris. Tanpa policy, tabel yang RLS-nya nyala = TERKUNCI total.
-- auth.uid() = id user yang lagi login. "(select auth.uid())" lebih cepat dari auth.uid() polos.
alter table public.profiles enable row level security;
alter table public.posts    enable row level security;
alter table public.likes    enable row level security;

-- profiles: semua orang boleh LIHAT (anon perlu buat cek username sebelum daftar),
--           tapi cuma pemilik yang boleh UBAH. Tidak ada policy insert/delete:
--           insert dikerjakan trigger, delete ikut kehapus bareng akun (on delete cascade).
create policy "profil: semua boleh lihat" on public.profiles
  for select to anon, authenticated using (true);
create policy "profil: ubah punya sendiri" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- posts: yang login boleh baca semua; tulis/ubah/hapus cuma punya sendiri
create policy "post: user login boleh lihat" on public.posts
  for select to authenticated using (true);
create policy "post: tulis atas nama sendiri" on public.posts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "post: ubah punya sendiri" on public.posts
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "post: hapus punya sendiri" on public.posts
  for delete to authenticated using ((select auth.uid()) = user_id);

-- likes: lihat semua, like/unlike atas nama sendiri
create policy "like: user login boleh lihat" on public.likes
  for select to authenticated using (true);
create policy "like: tambah atas nama sendiri" on public.likes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "like: cabut punya sendiri" on public.likes
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- 4. GRANT (izin dasar ke tabel) -------------------------
-- RLS = "baris mana", GRANT = "boleh ngapain". Dua-duanya harus lolos.
grant select                         on public.profiles to anon, authenticated;
grant update                         on public.profiles to authenticated;
grant select, insert, update, delete on public.posts    to authenticated;
grant select, insert, delete         on public.likes    to authenticated;
