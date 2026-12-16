const PLACES = [
  {id:'taipei101',name:'台北101',city:'台北市',region:'北部',themes:['城市','美食'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/Taipei%20101%20sunset%20skyline%202015.jpg?width=1400',alt:'夕陽下的台北101與台北市天際線',hours:3,cost:600,score:98,best:'傍晚至夜間',transport:'捷運台北101／世貿站',desc:'登上觀景台俯瞰盆地與山稜，再到信義區品嚐美食，是認識現代台灣的第一站。',tags:['地標','夜景','購物']},
  {id:'jiufen',name:'九份老街',city:'新北市瑞芳區',region:'北部',themes:['文化','美食'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/A-mei%20Tea%20House.jpg?width=1400',alt:'九份阿妹茶樓與紅燈籠',hours:4,cost:500,score:97,best:'午後至入夜',transport:'火車至瑞芳轉公車',desc:'石階、茶樓與紅燈籠交織成山城風景，芋圓、草仔粿與海景一次滿足。',tags:['老街','茶樓','山城']},
  {id:'yehliu',name:'野柳地質公園',city:'新北市萬里區',region:'北部',themes:['自然','海岸'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/20190415%20Yehliu%20geopark%20rock%20formations-1.jpg?width=1400',alt:'野柳地質公園奇岩海岸',hours:2.5,cost:250,score:91,best:'上午',transport:'國光客運或台灣好行',desc:'女王頭與蕈狀岩是海風與浪花長年雕刻的作品，適合安排北海岸半日遊。',tags:['奇岩','北海岸','親子']},
  {id:'lanyang',name:'蘭陽博物館',city:'宜蘭縣頭城鎮',region:'北部',themes:['文化','海岸'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/%E5%AE%9C%E8%98%AD%20%E8%98%AD%E9%99%BD%E5%8D%9A%E7%89%A9%E9%A4%A8%20I-lan%20LanYang%20Museum%20Taiwan.jpg?width=1400',alt:'蘭陽博物館單面山造型建築',hours:2.5,cost:200,score:89,best:'上午或雨天',transport:'火車至頭城站轉公車',desc:'以單面山為靈感的建築本身就是地標，館內濃縮宜蘭的山海與人文故事。',tags:['博物館','建築','雨天備案']},
  {id:'sunmoon',name:'日月潭',city:'南投縣魚池鄉',region:'中部',themes:['自然','文化'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/Wenwu%20Temple%2C%20Sun%20%26%20Moon%20Lake%2C%20Taiwan%20-%20%E6%96%87%E6%AD%A6%E5%BB%9F%2C%20%E6%97%A5%E6%9C%88%E6%BD%AD%2C%20%E5%8F%B0%E6%B9%BE%20%2811353543594%29.jpg?width=1400',alt:'日月潭文武廟與湖景',hours:6,cost:800,score:98,best:'清晨與黃昏',transport:'高鐵台中站轉台灣好行',desc:'騎單車環湖、搭船遊潭，再走進文武廟與伊達邵，感受台灣最經典的湖光山色。',tags:['湖泊','單車','遊船']},
  {id:'lukang',name:'鹿港老街',city:'彰化縣鹿港鎮',region:'中部',themes:['文化','美食'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/%E9%B9%BF%E6%B8%AF%E8%80%81%E8%A1%97%E5%B0%8F%E5%B7%B707.jpg?width=1400',alt:'鹿港老街紅磚巷弄',hours:4,cost:450,score:92,best:'上午至午後',transport:'彰化火車站轉公車',desc:'紅磚巷弄、百年餅店與廟宇工藝保存完整，邊走邊吃是最道地的玩法。',tags:['老街','小吃','工藝']},
  {id:'alishan',name:'阿里山',city:'嘉義縣阿里山鄉',region:'南部',themes:['自然','文化'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/Alishan%2C%20Part%20IV%20-%20Alishan5348.jpg?width=1400',alt:'阿里山森林與雲海景色',hours:8,cost:1200,score:97,best:'清晨看日出',transport:'嘉義火車站轉台灣好行',desc:'森林鐵路、神木群與雲海日出，是台灣山林旅行最具代表性的體驗。',tags:['森林鐵路','日出','雲海']},
  {id:'anping',name:'安平古堡',city:'台南市安平區',region:'南部',themes:['文化','美食'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/%E8%87%BA%E5%8D%97%E5%B8%82%E5%AE%89%E5%B9%B3%E5%8D%80%E5%AE%89%E5%B9%B3%E5%8F%A4%E5%A0%A1%E8%88%87%E8%87%BA%E7%81%A3%E5%9F%8E%E6%AE%98%E8%B9%9F.jpg?width=1400',alt:'台南安平古堡歷史建築',hours:3,cost:350,score:94,best:'上午或傍晚',transport:'台南火車站轉公車',desc:'從熱蘭遮城走進台灣歷史，再到安平老街吃蝦捲、豆花與蜜餞。',tags:['古蹟','老街','小吃']},
  {id:'lotuspond',name:'蓮池潭龍虎塔',city:'高雄市左營區',region:'南部',themes:['文化','城市'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/Dragon%20and%20Tiger%20Pagodas%2002.jpg?width=1400',alt:'高雄蓮池潭龍虎塔',hours:2.5,cost:250,score:90,best:'傍晚',transport:'捷運生態園區站轉公車',desc:'龍口進、虎口出的祈福路線充滿台灣味，湖畔散步還能欣賞夕陽倒影。',tags:['廟宇','湖畔','祈福']},
  {id:'kenting',name:'墾丁南灣',city:'屏東縣恆春鎮',region:'南部',themes:['海岸','自然'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/Nanwan%20%28South%20Bay%29.jpg?width=1400',alt:'墾丁南灣沙灘與海景',hours:5,cost:900,score:95,best:'上午玩水、傍晚看夕陽',transport:'高鐵左營站轉墾丁快線',desc:'潔白沙灘與湛藍海水是南國假期代表，搭配恆春古城與夜市更完整。',tags:['海灘','戲水','夕陽']},
  {id:'taroko',name:'太魯閣',city:'花蓮縣秀林鄉',region:'東部',themes:['自然'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/Taroko%20Gorge4.jpg?width=1400',alt:'太魯閣峽谷岩壁與溪流',hours:6,cost:700,score:96,best:'上午',transport:'花蓮火車站轉台灣好行',desc:'大理岩峽谷與碧綠溪流震撼人心；出發前務必查詢步道、道路與天候公告。',tags:['峽谷','步道','國家公園']},
  {id:'sanxiantai',name:'三仙台',city:'台東縣成功鎮',region:'東部',themes:['海岸','自然'],image:'https://commons.wikimedia.org/wiki/Special:FilePath/Sansiantai%20Bridge%2001.jpg?width=1400',alt:'台東三仙台八拱橋與海岸',hours:3,cost:350,score:93,best:'清晨或傍晚',transport:'台東市區搭台灣好行',desc:'八拱跨海步橋連接礁島與太平洋，是東海岸最具辨識度的風景之一。',tags:['東海岸','跨海橋','日出']}
];

const ROUTES = {
  north:{name:'山城與城市夜色',days:2,items:[['taipei101',1],['yehliu',1],['lanyang',2],['jiufen',2]]},
  centralSouth:{name:'湖光、森林與古都',days:3,items:[['sunmoon',1],['lukang',2],['alishan',2],['anping',3]]},
  island:{name:'台灣山海大環線',days:5,items:[['taipei101',1],['jiufen',1],['sunmoon',2],['alishan',3],['anping',3],['lotuspond',4],['kenting',4],['sanxiantai',5],['taroko',5]]}
};

const $ = (selector) => document.querySelector(selector);
const money = (value) => `NT$${Math.round(value).toLocaleString('zh-TW')}`;
const placeById = Object.fromEntries(PLACES.map(place => [place.id, place]));
let state = loadState();

function loadState(){
  try {
    const saved = JSON.parse(localStorage.getItem('formosa-trip') || 'null');
    if(saved && Array.isArray(saved.items)) return saved;
  } catch (_) {}
  return {name:'我的台灣小旅行',days:2,travelers:2,budget:3200,items:[]};
}
function saveState(){ localStorage.setItem('formosa-trip', JSON.stringify(state)); }
function toast(text){
  const el = $('#toast'); el.textContent = text; el.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function renderPlaces(){
  const keyword = $('#keyword').value.trim().toLowerCase();
  const region = $('#regionFilter').value;
  const theme = $('#themeFilter').value;
  const sort = $('#sortSelect').value;
  let places = PLACES.filter(place => {
    const haystack = [place.name,place.city,place.region,...place.themes,...place.tags,place.desc].join(' ').toLowerCase();
    return (!keyword || haystack.includes(keyword)) && (region === 'all' || place.region === region) && (theme === 'all' || place.themes.includes(theme));
  });
  places.sort((a,b) => sort === 'hours' ? a.hours-b.hours : sort === 'cost' ? a.cost-b.cost : b.score-a.score);
  $('#resultCount').textContent = `找到 ${places.length} 個景點`;
  $('#emptyState').hidden = places.length > 0;
  $('#placeGrid').innerHTML = places.map(place => {
    const added = state.items.some(item => item.id === place.id);
    return `<article class="place-card">
      <div class="place-photo"><img src="${place.image}" alt="${place.alt}真實照片" loading="lazy"><span class="region">${place.region} · ${place.city}</span><span class="score">推薦 ${place.score}</span></div>
      <div class="place-body">
        <div class="place-meta"><span>${place.themes.join(' · ')}</span><span>${place.best}</span></div>
        <h3>${place.name}</h3><p>${place.desc}</p>
        <div class="tags">${place.tags.map(tag => `<span>#${tag}</span>`).join('')}</div>
        <div class="place-facts"><div><span>建議停留</span><strong>${place.hours} 小時</strong></div><div><span>景點花費</span><strong>${money(place.cost)}</strong></div><div><span>交通</span><strong>${place.transport}</strong></div></div>
        <button class="button ${added ? 'added' : 'primary'} add-place" data-id="${place.id}">${added ? '✓ 已加入行程' : '＋ 加入行程'}</button>
      </div>
    </article>`;
  }).join('');
  document.querySelectorAll('.add-place').forEach(button => button.addEventListener('click', () => togglePlace(button.dataset.id)));
}

function togglePlace(id){
  const existing = state.items.findIndex(item => item.id === id);
  if(existing >= 0){
    state.items.splice(existing,1); toast(`已移除${placeById[id].name}`);
  } else {
    const day = Math.min(state.days, Math.floor(state.items.length / 3) + 1);
    state.items.push({id,day}); toast(`${placeById[id].name}已加入第 ${day} 天`);
  }
  saveState(); renderPlaces(); renderPlanner();
}

function renderPlanner(){
  $('#tripName').value = state.name;
  $('#tripDays').value = String(state.days);
  $('#travelers').value = String(state.travelers);
  $('#budgetLevel').value = String(state.budget);
  $('#itineraryTitle').textContent = state.name || '我的台灣小旅行';
  $('#itineraryMeta').textContent = `${state.days} 天 · ${state.travelers} 人`;
  $('#headerCount').textContent = state.items.length;

  const attractionCost = state.items.reduce((sum,item) => sum + placeById[item.id].cost,0);
  const hours = state.items.reduce((sum,item) => sum + placeById[item.id].hours,0);
  const perPerson = state.items.length ? state.days * state.budget + attractionCost : 0;
  $('#summaryPlaces').textContent = `${state.items.length} 個`;
  $('#summaryHours').textContent = `${hours.toFixed(hours % 1 ? 1 : 0)} 小時`;
  $('#summaryPerPerson').textContent = money(perPerson);
  $('#summaryTotal').textContent = money(perPerson * state.travelers);
  $('#itineraryEmpty').hidden = state.items.length > 0;

  let html = '';
  for(let day=1; day<=state.days; day++){
    const dayItems = state.items.map((item,index)=>({...item,index})).filter(item=>item.day===day);
    if(!dayItems.length && state.items.length) continue;
    html += `<div class="day-block"><h4><span class="day-badge">Day ${day}</span>${dayItems.length ? dayItems.map(item=>placeById[item.id].city).filter((v,i,a)=>a.indexOf(v)===i).join(' · ') : '尚未安排'}</h4>`;
    html += dayItems.map(item => {
      const place = placeById[item.id];
      const options = Array.from({length:state.days},(_,i)=>`<option value="${i+1}" ${item.day===i+1?'selected':''}>第 ${i+1} 天</option>`).join('');
      return `<div class="trip-item"><img src="${place.image}" alt="${place.alt}"><div><h5>${place.name}</h5><p>${place.city} · 停留 ${place.hours} 小時 · ${place.transport}</p></div><div class="trip-tools"><select data-action="day" data-index="${item.index}" aria-label="調整${place.name}日期">${options}</select><button class="icon-button" data-action="up" data-index="${item.index}" aria-label="上移${place.name}">↑</button><button class="icon-button" data-action="down" data-index="${item.index}" aria-label="下移${place.name}">↓</button><button class="icon-button remove" data-action="remove" data-index="${item.index}" aria-label="移除${place.name}">×</button></div></div>`;
    }).join('');
    html += '</div>';
  }
  $('#itineraryList').innerHTML = html;

  document.querySelectorAll('[data-action]').forEach(control => {
    const eventName = control.tagName === 'SELECT' ? 'change' : 'click';
    control.addEventListener(eventName, () => handleTripAction(control));
  });

  const advice = $('#travelAdvice');
  if(state.items.length){
    const regions = [...new Set(state.items.map(item=>placeById[item.id].region))];
    const crowdedDay = Array.from({length:state.days},(_,i)=>state.items.filter(item=>item.day===i+1).reduce((sum,item)=>sum+placeById[item.id].hours,0)).some(hours=>hours>10);
    advice.hidden = false;
    advice.innerHTML = `<strong>皮皮的規劃提醒：</strong>這趟行程涵蓋${regions.join('、')}。${crowdedDay ? '其中一天景點停留超過 10 小時，建議移走一個景點或增加天數。' : '目前節奏大致舒適，記得預留交通、用餐與休息時間。'}山區與海岸景點出發前請再查天氣與官方公告。`;
  } else advice.hidden = true;
}

function handleTripAction(control){
  const index = Number(control.dataset.index);
  const action = control.dataset.action;
  if(action === 'day') state.items[index].day = Number(control.value);
  if(action === 'remove') state.items.splice(index,1);
  if(action === 'up' && index > 0) [state.items[index-1],state.items[index]] = [state.items[index],state.items[index-1]];
  if(action === 'down' && index < state.items.length-1) [state.items[index+1],state.items[index]] = [state.items[index],state.items[index+1]];
  saveState(); renderPlaces(); renderPlanner();
}

function tripText(){
  const lines = [`${state.name}（${state.days} 天 · ${state.travelers} 人）`,''];
  for(let day=1;day<=state.days;day++){
    const items = state.items.filter(item=>item.day===day);
    if(!items.length) continue;
    lines.push(`Day ${day}`);
    items.forEach((item,i)=>{const p=placeById[item.id];lines.push(`${i+1}. ${p.name}（${p.city}，約 ${p.hours} 小時；${p.transport}）`);});
    lines.push('');
  }
  lines.push(`每人預估：${$('#summaryPerPerson').textContent}；全團預估：${$('#summaryTotal').textContent}`);
  lines.push('提醒：票價、開放時間、天氣與路況請以官方公告為準。');
  return lines.join('\n');
}

['keyword','regionFilter','themeFilter','sortSelect'].forEach(id => $('#'+id).addEventListener('input',renderPlaces));
$('#resetFilters').addEventListener('click',()=>{$('#keyword').value='';$('#regionFilter').value='all';$('#themeFilter').value='all';renderPlaces();});
$('#heroSearch').addEventListener('submit',event=>{event.preventDefault();$('#keyword').value=$('#heroKeyword').value;renderPlaces();document.querySelector('#places').scrollIntoView({behavior:'smooth'});});

document.querySelectorAll('.route-load').forEach(button=>button.addEventListener('click',()=>{
  const route = ROUTES[button.dataset.route];
  state.name = route.name; state.days = route.days;
  state.items = route.items.map(([id,day])=>({id,day}));
  saveState(); renderPlaces(); renderPlanner();
  document.querySelector('#planner').scrollIntoView({behavior:'smooth'});
  toast(`已套用「${route.name}」`);
}));

$('#tripName').addEventListener('input',event=>{state.name=event.target.value;saveState();$('#itineraryTitle').textContent=state.name||'我的台灣小旅行';});
$('#tripDays').addEventListener('change',event=>{state.days=Number(event.target.value);state.items.forEach(item=>item.day=Math.min(item.day,state.days));saveState();renderPlanner();});
$('#travelers').addEventListener('change',event=>{state.travelers=Number(event.target.value);saveState();renderPlanner();});
$('#budgetLevel').addEventListener('change',event=>{state.budget=Number(event.target.value);saveState();renderPlanner();});
$('#clearTrip').addEventListener('click',()=>{if(!state.items.length)return;state.items=[];saveState();renderPlaces();renderPlanner();toast('行程已清空');});
$('#copyTrip').addEventListener('click',async()=>{
  if(!state.items.length){toast('先加入至少一個景點');return;}
  try{await navigator.clipboard.writeText(tripText());$('#plannerMessage').textContent='行程已複製，可以貼到訊息或筆記中分享。';toast('行程複製成功');}
  catch(_){$('#plannerMessage').textContent='瀏覽器不允許自動複製，請使用列印功能保存。';}
});
$('#printTrip').addEventListener('click',()=>window.print());
$('#year').textContent = new Date().getFullYear();

renderPlaces();
renderPlanner();
