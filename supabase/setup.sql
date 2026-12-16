-- 島嶼漫遊 Supabase 後台初始化
-- 使用方式：在 Supabase Dashboard 的 SQL Editor 貼上並執行整份檔案。
-- 本檔案可重複執行；景點與路線 seed 會以 id 更新，不會刪除你在後台新增的其他資料。

begin;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.places (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9_-]*$'),
  name text not null check (char_length(trim(name)) > 0),
  city text not null check (char_length(trim(city)) > 0),
  region text not null check (region in ('北部', '中部', '南部', '東部')),
  themes text[] not null default '{}',
  image_url text not null check (image_url ~ '^https://'),
  image_alt text not null default '',
  hours numeric(5,2) not null default 2 check (hours > 0 and hours <= 24),
  cost integer not null default 0 check (cost >= 0),
  score integer not null default 80 check (score between 0 and 100),
  best_time text not null default '',
  transport text not null default '',
  description text not null default '',
  tags text[] not null default '{}',
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.routes (
  id text primary key check (id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]*$'),
  name text not null check (char_length(trim(name)) > 0),
  label text not null default '',
  days integer not null default 2 check (days between 1 and 30),
  description text not null default '',
  cover_image_url text not null default '' check (cover_image_url = '' or cover_image_url ~ '^https://'),
  cover_image_alt text not null default '',
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.route_items (
  route_id text not null references public.routes(id) on delete cascade,
  place_id text not null references public.places(id) on delete restrict,
  day integer not null check (day between 1 and 30),
  sort_order integer not null default 0,
  primary key (route_id, place_id),
  unique (route_id, day, sort_order)
);

create index if not exists places_published_sort_idx
  on public.places (is_published, sort_order, score desc);
create index if not exists routes_published_sort_idx
  on public.routes (is_published, sort_order);
create index if not exists route_items_route_day_sort_idx
  on public.route_items (route_id, day, sort_order);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists places_set_updated_at on public.places;
create trigger places_set_updated_at
before update on public.places
for each row execute function public.set_updated_at();

drop trigger if exists routes_set_updated_at on public.routes;
create trigger routes_set_updated_at
before update on public.routes
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
alter table public.places enable row level security;
alter table public.routes enable row level security;
alter table public.route_items enable row level security;

-- admin_users 不開放前端新增/修改/刪除，避免一般登入者把自己提升為管理員。
-- 管理員名單只能由 Supabase SQL Editor 或 secret/service_role 在伺服器端維護。
drop policy if exists "admin users can read own admin record" on public.admin_users;
create policy "admin users can read own admin record"
on public.admin_users
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "public can read published places" on public.places;
create policy "public can read published places"
on public.places
for select
to anon, authenticated
using (is_published or public.is_admin());

drop policy if exists "admins can insert places" on public.places;
create policy "admins can insert places"
on public.places
for insert
to authenticated
with check (public.is_admin());

drop policy if exists "admins can update places" on public.places;
create policy "admins can update places"
on public.places
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admins can delete places" on public.places;
create policy "admins can delete places"
on public.places
for delete
to authenticated
using (public.is_admin());

drop policy if exists "public can read published routes" on public.routes;
create policy "public can read published routes"
on public.routes
for select
to anon, authenticated
using (is_published or public.is_admin());

drop policy if exists "admins can insert routes" on public.routes;
create policy "admins can insert routes"
on public.routes
for insert
to authenticated
with check (public.is_admin());

drop policy if exists "admins can update routes" on public.routes;
create policy "admins can update routes"
on public.routes
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admins can delete routes" on public.routes;
create policy "admins can delete routes"
on public.routes
for delete
to authenticated
using (public.is_admin());

drop policy if exists "public can read published route items" on public.route_items;
create policy "public can read published route items"
on public.route_items
for select
to anon, authenticated
using (
  public.is_admin()
  or (
    exists (
      select 1 from public.routes
      where routes.id = route_items.route_id and routes.is_published
    )
    and exists (
      select 1 from public.places
      where places.id = route_items.place_id and places.is_published
    )
  )
);

drop policy if exists "admins can insert route items" on public.route_items;
create policy "admins can insert route items"
on public.route_items
for insert
to authenticated
with check (public.is_admin());

drop policy if exists "admins can update route items" on public.route_items;
create policy "admins can update route items"
on public.route_items
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admins can delete route items" on public.route_items;
create policy "admins can delete route items"
on public.route_items
for delete
to authenticated
using (public.is_admin());

revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

revoke all on public.places, public.routes, public.route_items from anon, authenticated;
grant select on public.places, public.routes, public.route_items to anon, authenticated;
grant insert, update, delete on public.places, public.routes, public.route_items to authenticated;


-- 以單一交易儲存路線與其景點安排，避免刪除舊安排後新增失敗而遺失資料。
create or replace function public.save_route(route_data jsonb, route_items_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  saved_route_id text := route_data ->> 'id';
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  insert into public.routes (
    id, name, label, days, description, cover_image_url, cover_image_alt,
    is_published, sort_order
  ) values (
    saved_route_id,
    route_data ->> 'name',
    coalesce(route_data ->> 'label', ''),
    (route_data ->> 'days')::integer,
    coalesce(route_data ->> 'description', ''),
    coalesce(route_data ->> 'cover_image_url', ''),
    coalesce(route_data ->> 'cover_image_alt', ''),
    coalesce((route_data ->> 'is_published')::boolean, true),
    coalesce((route_data ->> 'sort_order')::integer, 0)
  )
  on conflict (id) do update set
    name = excluded.name,
    label = excluded.label,
    days = excluded.days,
    description = excluded.description,
    cover_image_url = excluded.cover_image_url,
    cover_image_alt = excluded.cover_image_alt,
    is_published = excluded.is_published,
    sort_order = excluded.sort_order;

  delete from public.route_items where route_id = saved_route_id;

  insert into public.route_items (route_id, place_id, day, sort_order)
  select saved_route_id, item.place_id, item.day, item.sort_order
  from jsonb_to_recordset(route_items_data)
    as item(place_id text, day integer, sort_order integer);
end;
$$;

revoke all on function public.save_route(jsonb, jsonb) from public;
grant execute on function public.save_route(jsonb, jsonb) to authenticated;

insert into public.places (
  id, name, city, region, themes, image_url, image_alt, hours, cost, score,
  best_time, transport, description, tags, is_published, sort_order
) values
  ('taipei101', '台北101', '台北市', '北部', array['城市', '美食']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/Taipei%20101%20sunset%20skyline%202015.jpg?width=1400', '夕陽下的台北101與台北市天際線', 3, 600, 98, '傍晚至夜間', '捷運台北101／世貿站', '登上觀景台俯瞰盆地與山稜，再到信義區品嚐美食，是認識現代台灣的第一站。', array['地標', '夜景', '購物']::text[], true, 10),
  ('jiufen', '九份老街', '新北市瑞芳區', '北部', array['文化', '美食']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/A-mei%20Tea%20House.jpg?width=1400', '九份阿妹茶樓與紅燈籠', 4, 500, 97, '午後至入夜', '火車至瑞芳轉公車', '石階、茶樓與紅燈籠交織成山城風景，芋圓、草仔粿與海景一次滿足。', array['老街', '茶樓', '山城']::text[], true, 20),
  ('yehliu', '野柳地質公園', '新北市萬里區', '北部', array['自然', '海岸']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/20190415%20Yehliu%20geopark%20rock%20formations-1.jpg?width=1400', '野柳地質公園奇岩海岸', 2.5, 250, 91, '上午', '國光客運或台灣好行', '女王頭與蕈狀岩是海風與浪花長年雕刻的作品，適合安排北海岸半日遊。', array['奇岩', '北海岸', '親子']::text[], true, 30),
  ('lanyang', '蘭陽博物館', '宜蘭縣頭城鎮', '北部', array['文化', '海岸']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/%E5%AE%9C%E8%98%AD%20%E8%98%AD%E9%99%BD%E5%8D%9A%E7%89%A9%E9%A4%A8%20I-lan%20LanYang%20Museum%20Taiwan.jpg?width=1400', '蘭陽博物館單面山造型建築', 2.5, 200, 89, '上午或雨天', '火車至頭城站轉公車', '以單面山為靈感的建築本身就是地標，館內濃縮宜蘭的山海與人文故事。', array['博物館', '建築', '雨天備案']::text[], true, 40),
  ('sunmoon', '日月潭', '南投縣魚池鄉', '中部', array['自然', '文化']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/Wenwu%20Temple%2C%20Sun%20%26%20Moon%20Lake%2C%20Taiwan%20-%20%E6%96%87%E6%AD%A6%E5%BB%9F%2C%20%E6%97%A5%E6%9C%88%E6%BD%AD%2C%20%E5%8F%B0%E6%B9%BE%20%2811353543594%29.jpg?width=1400', '日月潭文武廟與湖景', 6, 800, 98, '清晨與黃昏', '高鐵台中站轉台灣好行', '騎單車環湖、搭船遊潭，再走進文武廟與伊達邵，感受台灣最經典的湖光山色。', array['湖泊', '單車', '遊船']::text[], true, 50),
  ('lukang', '鹿港老街', '彰化縣鹿港鎮', '中部', array['文化', '美食']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/%E9%B9%BF%E6%B8%AF%E8%80%81%E8%A1%97%E5%B0%8F%E5%B7%B707.jpg?width=1400', '鹿港老街紅磚巷弄', 4, 450, 92, '上午至午後', '彰化火車站轉公車', '紅磚巷弄、百年餅店與廟宇工藝保存完整，邊走邊吃是最道地的玩法。', array['老街', '小吃', '工藝']::text[], true, 60),
  ('alishan', '阿里山', '嘉義縣阿里山鄉', '南部', array['自然', '文化']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/Alishan%2C%20Part%20IV%20-%20Alishan5348.jpg?width=1400', '阿里山森林與雲海景色', 8, 1200, 97, '清晨看日出', '嘉義火車站轉台灣好行', '森林鐵路、神木群與雲海日出，是台灣山林旅行最具代表性的體驗。', array['森林鐵路', '日出', '雲海']::text[], true, 70),
  ('anping', '安平古堡', '台南市安平區', '南部', array['文化', '美食']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/%E8%87%BA%E5%8D%97%E5%B8%82%E5%AE%89%E5%B9%B3%E5%8D%80%E5%AE%89%E5%B9%B3%E5%8F%A4%E5%A0%A1%E8%88%87%E8%87%BA%E7%81%A3%E5%9F%8E%E6%AE%98%E8%B9%9F.jpg?width=1400', '台南安平古堡歷史建築', 3, 350, 94, '上午或傍晚', '台南火車站轉公車', '從熱蘭遮城走進台灣歷史，再到安平老街吃蝦捲、豆花與蜜餞。', array['古蹟', '老街', '小吃']::text[], true, 80),
  ('lotuspond', '蓮池潭龍虎塔', '高雄市左營區', '南部', array['文化', '城市']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/Dragon%20and%20Tiger%20Pagodas%2002.jpg?width=1400', '高雄蓮池潭龍虎塔', 2.5, 250, 90, '傍晚', '捷運生態園區站轉公車', '龍口進、虎口出的祈福路線充滿台灣味，湖畔散步還能欣賞夕陽倒影。', array['廟宇', '湖畔', '祈福']::text[], true, 90),
  ('kenting', '墾丁南灣', '屏東縣恆春鎮', '南部', array['海岸', '自然']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/Nanwan%20%28South%20Bay%29.jpg?width=1400', '墾丁南灣沙灘與海景', 5, 900, 95, '上午玩水、傍晚看夕陽', '高鐵左營站轉墾丁快線', '潔白沙灘與湛藍海水是南國假期代表，搭配恆春古城與夜市更完整。', array['海灘', '戲水', '夕陽']::text[], true, 100),
  ('taroko', '太魯閣', '花蓮縣秀林鄉', '東部', array['自然']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/Taroko%20Gorge4.jpg?width=1400', '太魯閣峽谷岩壁與溪流', 6, 700, 96, '上午', '花蓮火車站轉台灣好行', '大理岩峽谷與碧綠溪流震撼人心；出發前務必查詢步道、道路與天候公告。', array['峽谷', '步道', '國家公園']::text[], true, 110),
  ('sanxiantai', '三仙台', '台東縣成功鎮', '東部', array['海岸', '自然']::text[], 'https://commons.wikimedia.org/wiki/Special:FilePath/Sansiantai%20Bridge%2001.jpg?width=1400', '台東三仙台八拱橋與海岸', 3, 350, 93, '清晨或傍晚', '台東市區搭台灣好行', '八拱跨海步橋連接礁島與太平洋，是東海岸最具辨識度的風景之一。', array['東海岸', '跨海橋', '日出']::text[], true, 120)
on conflict (id) do update set
  name = excluded.name,
  city = excluded.city,
  region = excluded.region,
  themes = excluded.themes,
  image_url = excluded.image_url,
  image_alt = excluded.image_alt,
  hours = excluded.hours,
  cost = excluded.cost,
  score = excluded.score,
  best_time = excluded.best_time,
  transport = excluded.transport,
  description = excluded.description,
  tags = excluded.tags,
  is_published = excluded.is_published,
  sort_order = excluded.sort_order;

insert into public.routes (
  id, name, label, days, description, cover_image_url, cover_image_alt,
  is_published, sort_order
) values
  ('north', '山城與城市夜色', '2 天 1 夜 · 北部', 2, '台北101 → 野柳 → 蘭陽博物館 → 九份。適合週末小旅行與第一次深度玩北部。', 'https://commons.wikimedia.org/wiki/Special:FilePath/A-mei%20Tea%20House.jpg?width=1400', '九份阿妹茶樓與紅燈籠', true, 10),
  ('centralSouth', '湖光、森林與古都', '3 天 2 夜 · 中南部', 3, '日月潭 → 鹿港老街 → 阿里山 → 安平古堡。把自然、老街與歷史一次收藏。', 'https://commons.wikimedia.org/wiki/Special:FilePath/Wenwu%20Temple%2C%20Sun%20%26%20Moon%20Lake%2C%20Taiwan%20-%20%E6%96%87%E6%AD%A6%E5%BB%9F%2C%20%E6%97%A5%E6%9C%88%E6%BD%AD%2C%20%E5%8F%B0%E6%B9%BE%20%2811353543594%29.jpg?width=1400', '日月潭文武廟與湖景', true, 20),
  ('island', '台灣山海大環線', '5 天 4 夜 · 環島精選', 5, '台北、九份、日月潭、阿里山、安平、蓮池潭、墾丁、三仙台與太魯閣的夢想清單。', 'https://commons.wikimedia.org/wiki/Special:FilePath/Sansiantai%20Bridge%2001.jpg?width=1400', '台東三仙台八拱橋與海岸', true, 30)
on conflict (id) do update set
  name = excluded.name,
  label = excluded.label,
  days = excluded.days,
  description = excluded.description,
  cover_image_url = excluded.cover_image_url,
  cover_image_alt = excluded.cover_image_alt,
  is_published = excluded.is_published,
  sort_order = excluded.sort_order;

insert into public.route_items (route_id, place_id, day, sort_order) values
  ('north', 'taipei101', 1, 10),
  ('north', 'yehliu', 1, 20),
  ('north', 'lanyang', 2, 30),
  ('north', 'jiufen', 2, 40),
  ('centralSouth', 'sunmoon', 1, 10),
  ('centralSouth', 'lukang', 2, 20),
  ('centralSouth', 'alishan', 2, 30),
  ('centralSouth', 'anping', 3, 40),
  ('island', 'taipei101', 1, 10),
  ('island', 'jiufen', 1, 20),
  ('island', 'sunmoon', 2, 30),
  ('island', 'alishan', 3, 40),
  ('island', 'anping', 3, 50),
  ('island', 'lotuspond', 4, 60),
  ('island', 'kenting', 4, 70),
  ('island', 'sanxiantai', 5, 80),
  ('island', 'taroko', 5, 90)
on conflict (route_id, place_id) do update set
  day = excluded.day,
  sort_order = excluded.sort_order;

commit;

-- 建立管理員帳號後，執行下面這段（把 email 換成你的管理員 email）：
-- insert into public.admin_users (user_id, email)
-- select id, email
-- from auth.users
-- where email = 'YOUR_ADMIN_EMAIL@example.com'
-- on conflict (user_id) do update set email = excluded.email;
