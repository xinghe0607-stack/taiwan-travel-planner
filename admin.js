const $ = (selector) => document.querySelector(selector);
const config = window.SUPABASE_CONFIG || {};
const supabaseUrl = String(config.url || '').trim().replace(/\/$/, '');
const supabaseKey = String(config.publishableKey || config.anonKey || '').trim();
const isConfigured = Boolean(supabaseUrl && supabaseKey);
let supabase = null;

let currentUser = null;
let places = [];
let routes = [];
let routeItems = [];
let editingPlaceId = null;
let editingRouteId = null;

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2800);
}

function setMessage(selector, text, success = false) {
  const el = $(selector);
  el.textContent = text || '';
  el.classList.toggle('success', success);
}

function setConnection(status, hint, state = '') {
  $('#connectionStatus').textContent = status;
  $('#connectionHint').textContent = hint;
  const card = $('.connection-card');
  card.classList.toggle('ready', state === 'ready');
  card.classList.toggle('warning', state === 'warning');
}

function splitList(value) {
  return [...new Set(String(value || '')
    .split(/[,，、]/)
    .map((item) => item.trim())
    .filter(Boolean))];
}

function joinList(values) {
  return Array.isArray(values) ? values.join(', ') : '';
}

function friendlyError(error) {
  const message = error?.message || String(error || '發生未知錯誤');
  if (/invalid login credentials/i.test(message)) return 'Email 或密碼不正確。';
  if (/email not confirmed/i.test(message)) return '這個管理員帳號尚未完成 Email 確認，請到 Supabase Authentication 檢查。';
  if (/row-level security|permission denied|not authorized/i.test(message)) {
    return '目前帳號沒有管理員權限，請確認它已加入 admin_users。';
  }
  if (/foreign key|violates foreign key/i.test(message)) {
    return '這個景點仍被精選路線使用，請先從路線中移除，再刪除景點。';
  }
  if (/duplicate key|unique constraint/i.test(message)) {
    return 'ID 或路線順序重複，請換一個 ID，或調整景點的天數與排序。';
  }
  if (/check constraint/i.test(message)) {
    return '有欄位不符合資料規則，請檢查 ID、地區、照片 URL 與數值範圍。';
  }
  return message;
}

async function verifyAdmin(user) {
  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id,email')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

async function showDashboard(user) {
  currentUser = user;
  $('#loginPanel').hidden = true;
  $('#setupPanel').hidden = true;
  $('#dashboard').hidden = false;
  $('#logoutButton').hidden = false;
  setConnection('已登入管理員', user.email || 'Supabase Auth', 'ready');
  await loadData();
}

function showLogin(message = '') {
  currentUser = null;
  $('#dashboard').hidden = true;
  $('#logoutButton').hidden = true;
  $('#loginPanel').hidden = !isConfigured;
  $('#setupPanel').hidden = isConfigured;
  if (isConfigured) {
    setConnection('等待管理員登入', 'Supabase 設定已填入', 'ready');
  } else {
    setConnection('尚未連接 Supabase', '請先填入 Project URL 與 publishable key', 'warning');
  }
  if (message) setMessage('#loginMessage', message);
}

async function initializeAuth() {
  if (!isConfigured) {
    showLogin();
    return;
  }

  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    const user = data.session?.user;
    if (!user) {
      showLogin();
      return;
    }
    if (!(await verifyAdmin(user))) {
      await supabase.auth.signOut();
      showLogin('這個帳號不是管理員，請確認 admin_users 設定。');
      return;
    }
    await showDashboard(user);
  } catch (error) {
    showLogin(friendlyError(error));
  }
}

async function loadData() {
  if (!currentUser) return;
  setConnection('讀取資料中…', currentUser.email || 'Supabase', 'ready');
  const [placeResult, routeResult, itemResult] = await Promise.all([
    supabase.from('places').select('*').order('sort_order', { ascending: true }).order('score', { ascending: false }),
    supabase.from('routes').select('*').order('sort_order', { ascending: true }),
    supabase.from('route_items').select('*').order('route_id').order('day').order('sort_order')
  ]);
  const error = placeResult.error || routeResult.error || itemResult.error;
  if (error) {
    setConnection('資料讀取失敗', friendlyError(error), 'warning');
    toast(friendlyError(error));
    return;
  }
  places = placeResult.data || [];
  routes = routeResult.data || [];
  routeItems = itemResult.data || [];
  setConnection('資料已同步', `${places.length} 個景點 · ${routes.length} 條路線`, 'ready');
  renderAll();
}

function renderAll() {
  renderStats();
  renderPlaces();
  renderRoutes();
}

function renderStats() {
  $('#statPlaces').textContent = places.length;
  $('#statPublishedPlaces').textContent = places.filter((place) => place.is_published).length;
  $('#statRoutes').textContent = routes.length;
  $('#statPublishedRoutes').textContent = routes.filter((route) => route.is_published).length;
}

function renderPlaces() {
  const keyword = $('#placeSearch').value.trim().toLowerCase();
  const region = $('#placeRegionFilter').value;
  const status = $('#placeStatusFilter').value;
  const filtered = places.filter((place) => {
    const haystack = [place.name, place.city, place.region, ...(place.themes || []), ...(place.tags || [])]
      .join(' ')
      .toLowerCase();
    return (!keyword || haystack.includes(keyword))
      && (region === 'all' || place.region === region)
      && (status === 'all' || (status === 'published') === Boolean(place.is_published));
  });

  $('#placesEmpty').hidden = filtered.length > 0;
  $('#placesTableBody').innerHTML = filtered.map((place) => `
    <tr>
      <td><div class="place-cell"><img src="${escapeHtml(place.image_url)}" alt="${escapeHtml(place.image_alt || place.name)}"><div><strong>${escapeHtml(place.name)}</strong><small>${escapeHtml(place.city)} · ${escapeHtml(place.id)}</small></div></div></td>
      <td>${escapeHtml(place.region)}<br><small>${escapeHtml((place.themes || []).join(' · '))}</small></td>
      <td>${escapeHtml(place.score)}</td>
      <td>${escapeHtml(place.hours)} 小時<br><small>NT$${Number(place.cost || 0).toLocaleString('zh-TW')}</small></td>
      <td><span class="badge ${place.is_published ? '' : 'draft'}">${place.is_published ? '已發布' : '草稿'}</span></td>
      <td>${escapeHtml(place.sort_order)}</td>
      <td><div class="row-actions">
        <button class="button secondary small" type="button" data-edit-place="${escapeHtml(place.id)}">編輯</button>
        <button class="button secondary small" type="button" data-toggle-place="${escapeHtml(place.id)}">${place.is_published ? '下架' : '發布'}</button>
        <button class="button danger small" type="button" data-delete-place="${escapeHtml(place.id)}">刪除</button>
      </div></td>
    </tr>
  `).join('');

  document.querySelectorAll('[data-edit-place]').forEach((button) => {
    button.addEventListener('click', () => openPlaceEditor(button.dataset.editPlace));
  });
  document.querySelectorAll('[data-toggle-place]').forEach((button) => {
    button.addEventListener('click', () => togglePlacePublished(button.dataset.togglePlace));
  });
  document.querySelectorAll('[data-delete-place]').forEach((button) => {
    button.addEventListener('click', () => deletePlace(button.dataset.deletePlace));
  });
}

function routeItemsFor(routeId) {
  return routeItems
    .filter((item) => item.route_id === routeId)
    .sort((a, b) => (a.day - b.day) || (a.sort_order - b.sort_order));
}

function renderRoutes() {
  $('#routesEmpty').hidden = routes.length > 0;
  $('#routesList').innerHTML = routes.map((route) => {
    const items = routeItemsFor(route.id);
    const firstPlace = places.find((place) => place.id === items[0]?.place_id);
    const cover = route.cover_image_url || firstPlace?.image_url || '';
    const names = items
      .map((item) => places.find((place) => place.id === item.place_id)?.name)
      .filter(Boolean)
      .join(' → ');
    return `<article class="route-admin-card">
      ${cover ? `<img src="${escapeHtml(cover)}" alt="${escapeHtml(route.cover_image_alt || route.name)}">` : '<div></div>'}
      <div>
        <span class="route-meta">${escapeHtml(route.label || `${route.days} 天路線`)}</span>
        <h3>${escapeHtml(route.name)}</h3>
        <p>${escapeHtml(route.description || names)}</p>
        <p><small>${items.length} 個景點 · 排序 ${escapeHtml(route.sort_order)} · ${escapeHtml(route.id)}</small></p>
      </div>
      <div class="row-actions">
        <span class="badge ${route.is_published ? '' : 'draft'}">${route.is_published ? '已發布' : '草稿'}</span>
        <button class="button secondary small" type="button" data-edit-route="${escapeHtml(route.id)}">編輯</button>
        <button class="button secondary small" type="button" data-toggle-route="${escapeHtml(route.id)}">${route.is_published ? '下架' : '發布'}</button>
        <button class="button danger small" type="button" data-delete-route="${escapeHtml(route.id)}">刪除</button>
      </div>
    </article>`;
  }).join('');

  document.querySelectorAll('[data-edit-route]').forEach((button) => {
    button.addEventListener('click', () => openRouteEditor(button.dataset.editRoute));
  });
  document.querySelectorAll('[data-toggle-route]').forEach((button) => {
    button.addEventListener('click', () => toggleRoutePublished(button.dataset.toggleRoute));
  });
  document.querySelectorAll('[data-delete-route]').forEach((button) => {
    button.addEventListener('click', () => deleteRoute(button.dataset.deleteRoute));
  });
}

function updatePlacePreview() {
  const url = $('#placeImage').value.trim();
  const preview = $('#placeImagePreview');
  const wrap = preview.parentElement;
  if (/^https:\/\//.test(url)) {
    preview.src = url;
    wrap.classList.add('has-image');
  } else {
    preview.removeAttribute('src');
    wrap.classList.remove('has-image');
  }
}

function openPlaceEditor(placeId = null) {
  editingPlaceId = placeId;
  const place = places.find((item) => item.id === placeId);
  $('#placeDialogTitle').textContent = place ? `編輯景點：${place.name}` : '新增景點';
  $('#placeId').value = place?.id || '';
  $('#placeId').readOnly = Boolean(place);
  $('#placeName').value = place?.name || '';
  $('#placeCity').value = place?.city || '';
  $('#placeRegion').value = place?.region || '北部';
  $('#placeThemes').value = joinList(place?.themes);
  $('#placeImage').value = place?.image_url || '';
  $('#placeImageAlt').value = place?.image_alt || '';
  $('#placeHours').value = place?.hours ?? 3;
  $('#placeCost').value = place?.cost ?? 500;
  $('#placeScore').value = place?.score ?? 90;
  $('#placeSortOrder').value = place?.sort_order ?? ((places.length + 1) * 10);
  $('#placeBestTime').value = place?.best_time || '';
  $('#placeTransport').value = place?.transport || '';
  $('#placeTags').value = joinList(place?.tags);
  $('#placeDescription').value = place?.description || '';
  $('#placePublished').checked = place ? Boolean(place.is_published) : true;
  setMessage('#placeFormMessage', '');
  updatePlacePreview();
  $('#placeDialog').showModal();
}

async function savePlace(event) {
  event.preventDefault();
  const payload = {
    id: $('#placeId').value.trim(),
    name: $('#placeName').value.trim(),
    city: $('#placeCity').value.trim(),
    region: $('#placeRegion').value,
    themes: splitList($('#placeThemes').value),
    image_url: $('#placeImage').value.trim(),
    image_alt: $('#placeImageAlt').value.trim(),
    hours: Number($('#placeHours').value),
    cost: Number($('#placeCost').value),
    score: Number($('#placeScore').value),
    sort_order: Number($('#placeSortOrder').value),
    best_time: $('#placeBestTime').value.trim(),
    transport: $('#placeTransport').value.trim(),
    tags: splitList($('#placeTags').value),
    description: $('#placeDescription').value.trim(),
    is_published: $('#placePublished').checked
  };

  $('#savePlaceButton').disabled = true;
  try {
    const query = editingPlaceId
      ? supabase.from('places').update(payload).eq('id', editingPlaceId)
      : supabase.from('places').insert(payload);
    const { error } = await query;
    if (error) throw error;
    $('#placeDialog').close();
    toast(editingPlaceId ? '景點已更新' : '景點已新增');
    await loadData();
  } catch (error) {
    setMessage('#placeFormMessage', friendlyError(error));
  } finally {
    $('#savePlaceButton').disabled = false;
  }
}

async function togglePlacePublished(placeId) {
  const place = places.find((item) => item.id === placeId);
  if (!place) return;
  const { error } = await supabase
    .from('places')
    .update({ is_published: !place.is_published })
    .eq('id', placeId);
  if (error) {
    toast(friendlyError(error));
    return;
  }
  toast(place.is_published ? '景點已下架' : '景點已發布');
  await loadData();
}

async function deletePlace(placeId) {
  const place = places.find((item) => item.id === placeId);
  if (!place || !confirm(`確定要刪除「${place.name}」嗎？這個動作無法復原。`)) return;
  const { error } = await supabase.from('places').delete().eq('id', placeId);
  if (error) {
    toast(friendlyError(error));
    return;
  }
  toast('景點已刪除');
  await loadData();
}

function placeOptions(selectedId = '') {
  return places.map((place) => (
    `<option value="${escapeHtml(place.id)}" ${place.id === selectedId ? 'selected' : ''}>${escapeHtml(place.name)}（${escapeHtml(place.city)}）${place.is_published ? '' : ' · 草稿'}</option>`
  )).join('');
}

function addRouteItemRow(item = {}) {
  const row = document.createElement('div');
  row.className = 'route-item-row';
  row.innerHTML = `
    <label>景點<select class="route-item-place" required>${placeOptions(item.place_id || places[0]?.id || '')}</select></label>
    <label>第幾天<input class="route-item-day" type="number" min="1" max="30" step="1" value="${escapeHtml(item.day || 1)}" required></label>
    <label>順序<input class="route-item-sort" type="number" step="10" value="${escapeHtml(item.sort_order || ((document.querySelectorAll('.route-item-row').length + 1) * 10))}" required></label>
    <button class="button danger small remove-route-item" type="button">移除</button>
  `;
  row.querySelector('.remove-route-item').addEventListener('click', () => row.remove());
  $('#routeItemsEditor').append(row);
}

function openRouteEditor(routeId = null) {
  editingRouteId = routeId;
  const route = routes.find((item) => item.id === routeId);
  $('#routeDialogTitle').textContent = route ? `編輯路線：${route.name}` : '新增路線';
  $('#routeId').value = route?.id || '';
  $('#routeId').readOnly = Boolean(route);
  $('#routeName').value = route?.name || '';
  $('#routeLabel').value = route?.label || '';
  $('#routeDays').value = route?.days ?? 2;
  $('#routeCoverImage').value = route?.cover_image_url || '';
  $('#routeCoverAlt').value = route?.cover_image_alt || '';
  $('#routeDescription').value = route?.description || '';
  $('#routeSortOrder').value = route?.sort_order ?? ((routes.length + 1) * 10);
  $('#routePublished').checked = route ? Boolean(route.is_published) : true;
  $('#routeItemsEditor').innerHTML = '';
  const items = route ? routeItemsFor(route.id) : [];
  if (items.length) items.forEach((item) => addRouteItemRow(item));
  else addRouteItemRow();
  setMessage('#routeFormMessage', '');
  $('#routeDialog').showModal();
}

function collectRouteItems(routeId) {
  const rows = [...document.querySelectorAll('.route-item-row')];
  const items = rows.map((row) => ({
    route_id: routeId,
    place_id: row.querySelector('.route-item-place').value,
    day: Number(row.querySelector('.route-item-day').value),
    sort_order: Number(row.querySelector('.route-item-sort').value)
  }));
  if (!items.length) throw new Error('路線至少要加入一個景點。');
  if (new Set(items.map((item) => item.place_id)).size !== items.length) {
    throw new Error('同一景點不能在同一條路線重複出現。');
  }
  if (new Set(items.map((item) => `${item.day}:${item.sort_order}`)).size !== items.length) {
    throw new Error('同一天的路線順序不能重複，請調整排序數字。');
  }
  return items;
}

async function saveRoute(event) {
  event.preventDefault();
  const routeId = $('#routeId').value.trim();
  const payload = {
    id: routeId,
    name: $('#routeName').value.trim(),
    label: $('#routeLabel').value.trim(),
    days: Number($('#routeDays').value),
    cover_image_url: $('#routeCoverImage').value.trim(),
    cover_image_alt: $('#routeCoverAlt').value.trim(),
    description: $('#routeDescription').value.trim(),
    sort_order: Number($('#routeSortOrder').value),
    is_published: $('#routePublished').checked
  };

  $('#saveRouteButton').disabled = true;
  try {
    const items = collectRouteItems(routeId);
    if (items.some((item) => item.day > payload.days)) {
      throw new Error('景點天數不能大於路線總天數。');
    }

    const { error } = await supabase.rpc('save_route', {
      route_data: payload,
      route_items_data: items.map(({ place_id, day, sort_order }) => ({ place_id, day, sort_order }))
    });
    if (error) throw error;

    $('#routeDialog').close();
    toast(editingRouteId ? '路線已更新' : '路線已新增');
    await loadData();
  } catch (error) {
    setMessage('#routeFormMessage', friendlyError(error));
  } finally {
    $('#saveRouteButton').disabled = false;
  }
}

async function toggleRoutePublished(routeId) {
  const route = routes.find((item) => item.id === routeId);
  if (!route) return;
  const { error } = await supabase
    .from('routes')
    .update({ is_published: !route.is_published })
    .eq('id', routeId);
  if (error) {
    toast(friendlyError(error));
    return;
  }
  toast(route.is_published ? '路線已下架' : '路線已發布');
  await loadData();
}

async function deleteRoute(routeId) {
  const route = routes.find((item) => item.id === routeId);
  if (!route || !confirm(`確定要刪除「${route.name}」嗎？路線中的景點安排也會一併刪除。`)) return;
  const { error } = await supabase.from('routes').delete().eq('id', routeId);
  if (error) {
    toast(friendlyError(error));
    return;
  }
  toast('路線已刪除');
  await loadData();
}

function exportBackup() {
  const backup = {
    version: 1,
    exported_at: new Date().toISOString(),
    places,
    routes,
    route_items: routeItems
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `formosa-trip-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  toast('備份已匯出');
}

function cleanPlaceForImport(place) {
  return {
    id: String(place.id || '').trim(),
    name: String(place.name || '').trim(),
    city: String(place.city || '').trim(),
    region: String(place.region || '').trim(),
    themes: Array.isArray(place.themes) ? place.themes.map(String) : [],
    image_url: String(place.image_url || '').trim(),
    image_alt: String(place.image_alt || ''),
    hours: Number(place.hours),
    cost: Number(place.cost),
    score: Number(place.score),
    best_time: String(place.best_time || ''),
    transport: String(place.transport || ''),
    description: String(place.description || ''),
    tags: Array.isArray(place.tags) ? place.tags.map(String) : [],
    is_published: Boolean(place.is_published),
    sort_order: Number(place.sort_order || 0)
  };
}

function cleanRouteForImport(route) {
  return {
    id: String(route.id || '').trim(),
    name: String(route.name || '').trim(),
    label: String(route.label || ''),
    days: Number(route.days),
    description: String(route.description || ''),
    cover_image_url: String(route.cover_image_url || ''),
    cover_image_alt: String(route.cover_image_alt || ''),
    is_published: Boolean(route.is_published),
    sort_order: Number(route.sort_order || 0)
  };
}

async function importBackup(file) {
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    if (!Array.isArray(backup.places) || !Array.isArray(backup.routes) || !Array.isArray(backup.route_items)) {
      throw new Error('備份格式不正確，需要 places、routes 與 route_items。');
    }
    if (!confirm(`將匯入 ${backup.places.length} 個景點與 ${backup.routes.length} 條路線；相同 ID 的資料會被覆寫。確定繼續嗎？`)) return;

    const importedPlaces = backup.places.map(cleanPlaceForImport);
    const importedRoutes = backup.routes.map(cleanRouteForImport);
    const importedItems = backup.route_items.map((item) => ({
      route_id: String(item.route_id || ''),
      place_id: String(item.place_id || ''),
      day: Number(item.day),
      sort_order: Number(item.sort_order || 0)
    }));

    let result = await supabase.from('places').upsert(importedPlaces, { onConflict: 'id' });
    if (result.error) throw result.error;
    result = await supabase.from('routes').upsert(importedRoutes, { onConflict: 'id' });
    if (result.error) throw result.error;

    for (const route of importedRoutes) {
      result = await supabase.from('route_items').delete().eq('route_id', route.id);
      if (result.error) throw result.error;
    }
    if (importedItems.length) {
      result = await supabase.from('route_items').insert(importedItems);
      if (result.error) throw result.error;
    }

    toast('備份匯入完成');
    await loadData();
  } catch (error) {
    toast(friendlyError(error));
  } finally {
    $('#importInput').value = '';
  }
}

function switchTab(tab) {
  const placesActive = tab === 'places';
  $('#placesTab').classList.toggle('active', placesActive);
  $('#routesTab').classList.toggle('active', !placesActive);
  $('#placesTab').setAttribute('aria-selected', String(placesActive));
  $('#routesTab').setAttribute('aria-selected', String(!placesActive));
  $('#placesPanel').hidden = !placesActive;
  $('#routesPanel').hidden = placesActive;
}

$('#loginForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!isConfigured) return;
  $('#loginButton').disabled = true;
  setMessage('#loginMessage', '登入中…', true);
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: $('#loginEmail').value.trim(),
      password: $('#loginPassword').value
    });
    if (error) throw error;
    if (!(await verifyAdmin(data.user))) {
      await supabase.auth.signOut();
      throw new Error('這個帳號不是管理員，請確認 admin_users 設定。');
    }
    $('#loginPassword').value = '';
    setMessage('#loginMessage', '');
    await showDashboard(data.user);
  } catch (error) {
    setMessage('#loginMessage', friendlyError(error));
  } finally {
    $('#loginButton').disabled = false;
  }
});

$('#logoutButton').addEventListener('click', async () => {
  if (supabase) await supabase.auth.signOut();
  showLogin();
  toast('已登出');
});

$('#refreshButton').addEventListener('click', loadData);
$('#exportButton').addEventListener('click', exportBackup);
$('#importInput').addEventListener('change', (event) => importBackup(event.target.files[0]));
$('#placesTab').addEventListener('click', () => switchTab('places'));
$('#routesTab').addEventListener('click', () => switchTab('routes'));
$('#newPlaceButton').addEventListener('click', () => openPlaceEditor());
$('#newRouteButton').addEventListener('click', () => openRouteEditor());
$('#placeForm').addEventListener('submit', savePlace);
$('#routeForm').addEventListener('submit', saveRoute);
$('#placeImage').addEventListener('input', updatePlacePreview);
$('#addRouteItemButton').addEventListener('click', () => addRouteItemRow());
['placeSearch', 'placeRegionFilter', 'placeStatusFilter'].forEach((id) => {
  $('#' + id).addEventListener('input', renderPlaces);
});
document.querySelectorAll('[data-close-dialog]').forEach((button) => {
  button.addEventListener('click', () => document.getElementById(button.dataset.closeDialog).close());
});

initializeAuth();
