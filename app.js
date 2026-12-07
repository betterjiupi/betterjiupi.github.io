// ===== 舊埤里服務網站 主程式 =====
const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/>',
  megaphone: '<path d="M3 10v4h4l7 5V5L7 10z"/><path d="M18 9a4 4 0 010 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
  phone: '<path d="M5 3h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4a2 2 0 01-2 2A18 18 0 013 5a2 2 0 012-2z"/>',
  doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h8"/>',
  heart: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 018-3 4.5 4.5 0 018 3c0 6-8 11-8 11z"/>',
  plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  building: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0114 0"/><circle cx="17" cy="8" r="3"/><path d="M17 14a5 5 0 015 5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 00-4 12.7V16h8v-1.3A7 7 0 0012 2z"/>',
  road: '<path d="M4 8h16M4 16h16"/><path d="M8 12h2l1-2 2 4 1-2h2"/>',
  drop: '<path d="M12 3s7 7.5 7 12a7 7 0 01-14 0c0-4.5 7-12 7-12z"/>',
  trash: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  paw: '<circle cx="6" cy="10" r="2"/><circle cx="10" cy="5" r="2"/><circle cx="14" cy="5" r="2"/><circle cx="18" cy="10" r="2"/><path d="M8 18c0-3 2-5 4-5s4 2 4 5c0 2-2 2-4 2s-4 0-4-2z"/>',
  alert: '<path d="M12 3L2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  chat: '<path d="M4 4h16v12H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  pin: '<path d="M12 22s7-7 7-12a7 7 0 00-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="M5 12l5 5 9-10"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const telHref = 'tel:' + CONFIG.phone.replace(/-/g, '');
const DEMO = !CONFIG.API_URL || /[?&]demo\b/.test(location.search);

// 里民服務（首頁下方六格）
const SERVICES = {
  cert:     { name: '開證明',   icon: 'doc',      desc: '清寒證明、居住證明等，填好資料里長會聯絡您。', options: ['清寒證明', '居住證明', '其他證明'] },
  care:     { name: '關懷到府', icon: 'heart',    desc: '家中長輩、身障或需要關心的鄰居，里長親自到府關懷。' },
  rescue:   { name: '急難救助', icon: 'plus',     desc: '遇到急難狀況需要協助，請直接打電話最快；也可以留言。' },
  center:   { name: '活動中心', icon: 'building', desc: '借用里活動中心，請填寫日期與用途。', needDate: true },
  neighbor: { name: '找鄰長',   icon: 'users' },
  signup:   { name: '活動報名', icon: 'calendar' }
};

// ===== 小工具 =====
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._timer); t._timer = setTimeout(() => (t.hidden = true), 2800);
}
const isValidPhone = p => /^09\d{8}$/.test(p) || /^0\d{8,9}$/.test(p);
const cleanPhone = p => String(p || '').replace(/[\s-]/g, '');

// 這台手機送出過的案件（方便查進度時一鍵帶入；讀不到也不影響使用）
const MY_CASES_KEY = 'jiupi_my_cases';
function getMyCases() {
  try { return JSON.parse(localStorage.getItem(MY_CASES_KEY)) || []; } catch { return []; }
}
function saveMyCase(c) {
  try { localStorage.setItem(MY_CASES_KEY, JSON.stringify([c, ...getMyCases()].slice(0, 10))); } catch {}
}

async function api(action, data = {}) {
  if (DEMO) return demoApi(action, data);
  if (action === 'submit') {
    // text/plain 避免 CORS 預檢，Apps Script 可正常讀取
    const res = await fetch(CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
    return res.json();
  }
  const qs = new URLSearchParams({ action, ...data });
  const res = await fetch(`${CONFIG.API_URL}?${qs}`);
  return res.json();
}

// 示範模式：尚未接 Google 試算表時，用假資料讓網站可以先看
function demoApi(action, data) {
  const today = new Date().toISOString().slice(0, 10);
  return new Promise(r => setTimeout(() => {
    if (action === 'news') r({ ok: true, items: [
      { date: today, type: '活動', title: '（示範）里民歲末聯歡晚會', content: '時間地點確定後公告，歡迎里民踴躍參加！' },
      { date: today, type: '消毒', title: '（示範）登革熱環境消毒', content: '請里民配合清除積水容器。' }
    ] });
    else if (action === 'status') r({ ok: true, items: [{ caseNo: data.caseNo, date: today, item: '（示範）路燈不亮', status: '處理中', reply: '已通報公所' }] });
    else r({ ok: true, caseNo: '999' + Date.now().toString().slice(-6) });
  }, 400));
}

function compressImage(file, max = 1280) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

const demoNote = () => DEMO ? '<div class="demo-note">⚠️ 示範模式：資料尚未連接 Google 試算表，送出不會真的存檔。</div>' : '';
const callButton = (extra = '') => `
  <a class="btn btn-outline btn-call ${extra}" href="${telHref}">
    <span class="row">${icon('phone')}打給${esc(CONFIG.name.slice(-2))}</span>
    <span class="num">${esc(CONFIG.phone)}</span>
  </a>`;

// ===== 頁面 =====
const PAGES = {
  home: { tab: 'home', render: renderHome },
  report: { tab: 'report', title: '拍照反映', render: renderReport },
  news: { tab: 'news', title: '公告', render: renderNews },
  status: { tab: 'status', title: '查進度', render: renderStatus },
  service: { title: '里民服務', render: renderService },
  phones: { title: '常用電話', render: renderPhones }
};

// 首頁日期時間：2026/12/7（一）下午 15:18
function clockText(d = new Date()) {
  const ampm = d.getHours() < 12 ? '上午' : '下午';
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `<span>${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}（${'日一二三四五六'[d.getDay()]}）</span><strong>${ampm} ${hm}</strong>`;
}
setInterval(() => {
  const el = document.getElementById('clock');
  if (el) el.innerHTML = clockText();
}, 1000);

// 天氣（Open-Meteo 免費、不用金鑰；抓不到就不顯示）
const WEATHER_CODES = [
  [0, '☀️', '晴'], [2, '🌤️', '晴時多雲'], [3, '☁️', '陰'], [48, '🌫️', '有霧'],
  [57, '🌦️', '毛毛雨'], [67, '🌧️', '下雨'], [77, '❄️', '下雪'], [82, '🌧️', '陣雨'], [99, '⛈️', '雷雨']
];
let weatherCache = null;
function loadWeather() {
  if (!weatherCache) {
    const qs = new URLSearchParams({
      latitude: CONFIG.weather.lat, longitude: CONFIG.weather.lon, timezone: 'Asia/Taipei', forecast_days: 1,
      current: 'temperature_2m,weather_code', daily: 'precipitation_probability_max'
    });
    weatherCache = fetch('https://api.open-meteo.com/v1/forecast?' + qs).then(r => r.json()).then(d => {
      const [, emoji, text] = WEATHER_CODES.find(([max]) => d.current.weather_code <= max) || WEATHER_CODES[WEATHER_CODES.length - 1];
      return { emoji, text, temp: Math.round(d.current.temperature_2m), rain: d.daily.precipitation_probability_max[0] };
    }).catch(() => { weatherCache = null; return null; });
    setTimeout(() => (weatherCache = null), 30 * 60e3); // 半小時更新一次
  }
  return weatherCache;
}
function showWeather() {
  loadWeather().then(w => {
    const el = document.getElementById('weather');
    if (!el || !w) return;
    el.innerHTML = `<span class="w-emoji">${w.emoji}</span>${esc(CONFIG.weather.place)} ${w.temp}°C ${esc(w.text)}`
      + (w.rain != null ? `<span class="w-rain">☔ 降雨 ${w.rain}%</span>` : '');
    el.hidden = false;
  });
}

// 垃圾車 App：iPhone 開 App Store，其他開 Play 商店
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const garbageAppHref = isIOS ? CONFIG.garbageApp.ios : CONFIG.garbageApp.android;
const garbageCard = () => `<a class="phonebook-link garbage-link" href="${garbageAppHref}" target="_blank" rel="noopener">
  <span class="g-emoji">🚛</span><span><strong>垃圾車現在到哪？</strong><small>下載「${esc(CONFIG.garbageApp.name)}」App，即時看垃圾車位置</small></span></a>`;

function renderHome(app) {
  app.innerHTML = `
    <section class="hero">
      <div class="clock-box">
        <div class="clock" id="clock">${clockText()}</div>
        <div class="weather" id="weather" hidden></div>
      </div>
      <div class="profile">
        <img src="images/portrait.jpg" alt="${esc(CONFIG.title)} ${esc(CONFIG.name)}">
        <div class="who">
          <small>${esc(CONFIG.area)}</small>
          <strong>${esc(CONFIG.title)} ${esc(CONFIG.name)}</strong>
          <span class="slogan"><span>${esc(CONFIG.slogan[0])}</span><span>${esc(CONFIG.slogan[1])}</span></span>
        </div>
      </div>
      <a class="btn btn-primary" href="#report">${icon('camera')}拍照反映</a>
      ${callButton()}
      <a class="link-center" href="#status">查我反映的進度</a>
    </section>

    <section class="section">
      <div class="services">
        <span class="badge">里民服務</span>
        <h2>這些也能在這裡辦</h2>
        <div class="grid grid-3">
          ${Object.entries(SERVICES).map(([k, s]) => `<a class="tile" href="#service/${k}">${icon(s.icon)}${esc(s.name)}</a>`).join('')}
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:0">
      <a class="phonebook-link" href="#phones">${icon('phone')}<span><strong>常用電話</strong><small>報案、公所、清潔隊、停水停電，一按就撥</small></span></a>
      ${garbageCard()}
    </section>

    <p class="pledges">${CONFIG.pledges.map(esc).join('・')}</p>

    <section class="section" style="padding-top:0">
      <div class="contact-card">
        <p><strong>${esc(CONFIG.title)}辦公處</strong></p>
        <p>📍 ${esc(CONFIG.address)}</p>
        <p>📞 <a href="${telHref}">${esc(CONFIG.phone)}</a></p>
      </div>
    </section>`;
  showWeather();
}

function renderReport(app, param) {
  const type = CONFIG.reportTypes.find(t => t.name === param);
  if (!type) {
    app.innerHTML = `<section class="section">
      <div class="grid grid-2">
        ${CONFIG.reportTypes.map(t => `<a class="tile tile-lg" href="#report/${encodeURIComponent(t.name)}">${icon(t.icon)}${esc(t.name)}</a>`).join('')}
      </div>
      ${callButton()}
    </section>`;
    return;
  }
  app.innerHTML = `<section class="section">${demoNote()}${caseForm({
    category: '反映', item: type.name, photos: true, location: true,
    header: `<div class="selected-type"><span>${esc(type.name)}</span><button type="button" onclick="location.hash='#report'">換類別</button></div>`,
    descLabel: '狀況說明', descRequired: false
  })}</section>`;
  bindCaseForm(app);
}

function renderService(app, key) {
  const s = SERVICES[key];
  if (!s) { location.hash = '#home'; return; }
  document.getElementById('pageTitle').textContent = s.name;

  if (key === 'neighbor') {
    app.innerHTML = `<section class="section">
      ${CONFIG.neighbors.length
        ? CONFIG.neighbors.map(n => `<div class="card"><div class="meta"><span class="tag">${esc(n.lin)}</span></div>
            <h3>${esc(n.name)}</h3>${n.phone ? `<p><a href="tel:${cleanPhone(n.phone)}">📞 ${esc(n.phone)}</a></p>` : ''}</div>`).join('')
        : '<p class="empty">鄰長名單建置中，有事請直接聯絡里長。</p>'}
      ${callButton()}
    </section>`;
    return;
  }
  if (key === 'signup') {
    app.innerHTML = `<section class="section"><p class="empty">載入中…</p></section>`;
    loadNews().then(items => {
      const acts = items.filter(n => n.type === '活動');
      app.innerHTML = `<section class="section">${demoNote()}
        ${acts.length ? acts.map(n => `<div class="card"><div class="meta">${esc(n.date)}</div><h3>${esc(n.title)}</h3>
          ${n.content ? `<p>${esc(n.content)}</p>` : ''}
          <button class="btn-small" data-act="${esc(n.title)}">${icon('calendar')}我要報名</button></div>`).join('')
          : '<p class="empty">目前沒有開放報名的活動。</p>'}
        <div id="signupForm"></div></section>`;
      app.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        const box = app.querySelector('#signupForm');
        box.innerHTML = `<div class="card">${caseForm({ category: '活動報名', item: b.dataset.act,
          header: `<div class="selected-type"><span>${esc(b.dataset.act)}</span></div>`,
          descLabel: '報名人數／備註', descRequired: false, nameRequired: true })}</div>`;
        bindCaseForm(box);
        box.scrollIntoView({ behavior: 'smooth' });
      });
    });
    return;
  }

  app.innerHTML = `<section class="section">${demoNote()}
    <p style="margin-bottom:16px">${esc(s.desc)}</p>
    ${key === 'rescue' ? callButton() + '<div style="height:20px"></div>' : ''}
    ${caseForm({ category: s.name, item: s.name, options: s.options, needDate: s.needDate,
      descLabel: key === 'center' ? '用途說明' : '需要協助的內容', descRequired: true, nameRequired: true, location: key === 'care' })}
  </section>`;
  bindCaseForm(app);
}

// 常用電話：一按就撥
function renderPhones(app) {
  app.innerHTML = `<section class="section">
    ${garbageCard()}
    ${CONFIG.phoneBook.map(g => `<h2 class="pb-group${g.urgent ? ' urgent' : ''}">${esc(g.group)}</h2>
      <div class="pb-list">${g.items.map(x => `<a class="pb-item" href="tel:${cleanPhone(x.phone)}">
        <span class="pb-name">${esc(x.name)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span>
        <span class="pb-num">${icon('phone')}${esc(x.phone)}</span></a>`).join('')}</div>`).join('')}
    <h2 class="pb-group">${esc(CONFIG.title)}</h2>
    ${callButton()}
    <p class="pb-note">號碼如有變動，歡迎告訴里長更新。</p>
  </section>`;
}

// 共用表單（反映、服務申請、活動報名）
function caseForm(o) {
  return `<form class="form" data-category="${esc(o.category)}" data-item="${esc(o.item)}" novalidate>
    ${o.header || ''}
    ${o.options ? `<div class="field"><label>申請項目 <span class="req">*</span></label>
      <select class="input" name="item">${o.options.map(x => `<option>${esc(x)}</option>`).join('')}</select></div>` : ''}
    ${o.photos ? `<div class="field"><label>拍照或上傳照片</label>
      <div class="photo-row" data-photos>
        <label class="photo-add">${icon('camera')}加照片<input type="file" accept="image/*" multiple hidden></label>
      </div><p class="hint">最多 3 張，可不放</p></div>` : ''}
    ${o.location ? `<div class="field"><label>地點 <span class="req">*</span></label>
      <input class="input" name="location" placeholder="例如：新平路19號旁 電線桿">
      <button type="button" class="btn-small" data-gps>${icon('pin')}用目前位置</button>
      <input type="hidden" name="gps"></div>` : ''}
    ${o.needDate ? `<div class="field"><label>借用日期 <span class="req">*</span></label>
      <input class="input" type="date" name="date"></div>` : ''}
    <div class="field"><label>${esc(o.descLabel)} ${o.descRequired ? '<span class="req">*</span>' : ''}</label>
      <textarea class="input" name="desc" ${o.descRequired ? 'data-required' : ''}></textarea></div>
    <div class="field"><label>您的稱呼 ${o.nameRequired ? '<span class="req">*</span>' : ''}</label>
      <input class="input" name="name" placeholder="例如：王先生" ${o.nameRequired ? 'data-required' : ''}></div>
    <div class="field"><label>您的手機號碼 <span class="req">*</span></label>
      <input class="input" name="phone" type="tel" inputmode="numeric" placeholder="例如 0912345678">
      <p class="hint">用來查詢處理進度，不會公開</p></div>
    <div class="hp" aria-hidden="true"><label>網站<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <button class="btn btn-primary" type="submit">送出</button>
  </form>`;
}

function bindCaseForm(root) {
  const form = root.querySelector('form');
  const photos = [];
  const photoRow = form.querySelector('[data-photos]');

  if (photoRow) {
    const input = photoRow.querySelector('input');
    const draw = () => {
      photoRow.querySelectorAll('.photo-thumb').forEach(e => e.remove());
      photos.forEach((src, i) => {
        const d = document.createElement('div');
        d.className = 'photo-thumb';
        d.innerHTML = `<img src="${src}" alt="照片${i + 1}"><button type="button" aria-label="刪除">✕</button>`;
        d.querySelector('button').onclick = () => { photos.splice(i, 1); draw(); };
        photoRow.insertBefore(d, photoRow.lastElementChild);
      });
      photoRow.lastElementChild.hidden = photos.length >= 3;
    };
    input.onchange = async () => {
      for (const f of [...input.files].slice(0, 3 - photos.length)) {
        try { photos.push(await compressImage(f)); } catch { toast('有一張照片讀取失敗'); }
      }
      input.value = ''; draw();
    };
  }

  const gpsBtn = form.querySelector('[data-gps]');
  if (gpsBtn) gpsBtn.onclick = () => {
    if (!navigator.geolocation) return toast('這支手機不支援定位');
    gpsBtn.textContent = '定位中…';
    navigator.geolocation.getCurrentPosition(p => {
      const g = `${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`;
      form.gps.value = g;
      if (!form.location.value) form.location.value = '（已附上目前位置）';
      gpsBtn.innerHTML = `${icon('check')}已取得位置`;
    }, () => { gpsBtn.innerHTML = `${icon('pin')}用目前位置`; toast('無法取得位置，請手動輸入地點'); },
    { enableHighAccuracy: true, timeout: 10000 });
  };

  form.onsubmit = async e => {
    e.preventDefault();
    const phone = cleanPhone(form.phone.value);
    for (const el of form.querySelectorAll('[data-required]')) {
      if (!el.value.trim()) { el.focus(); return toast('請填寫「' + el.closest('.field').querySelector('label').textContent.replace('*', '').trim() + '」'); }
    }
    if (form.location && !form.location.value.trim()) { form.location.focus(); return toast('請填寫地點'); }
    if (form.date && !form.date.value) { form.date.focus(); return toast('請選擇日期'); }
    if (!isValidPhone(phone)) { form.phone.focus(); return toast('手機號碼格式不對，例如 0912345678'); }

    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = '送出中…';
    const desc = [form.date ? `借用日期：${form.date.value}` : '', form.desc.value.trim()].filter(Boolean).join('\n');
    const item = form.item?.value || form.dataset.item;
    let r;
    try {
      r = await api('submit', {
        category: form.dataset.category, item,
        name: form.name.value.trim(), phone,
        location: form.location?.value.trim() || '', gps: form.gps?.value || '',
        desc, photos, website: form.website.value
      });
    } catch (err) {
      console.error(err);
      r = { ok: false };
    }
    if (!r.ok) {
      btn.disabled = false; btn.textContent = '送出';
      return toast(r.error || '送出失敗，請稍後再試或直接打電話');
    }
    saveMyCase({ caseNo: String(r.caseNo), phone, item, date: new Date().toISOString().slice(0, 10) });
    showSuccess(r.caseNo);
  };
}

function showSuccess(caseNo) {
  document.getElementById('app').innerHTML = `<section class="success">
    <div class="check">${icon('check')}</div>
    <h2>已收到，謝謝您！</h2>
    <p>您的案件編號</p>
    <div class="caseno">${esc(caseNo)}</div>
    <p class="keep-note">📸 請<strong>截圖</strong>或記下這個編號<br>查進度時要輸入「手機號碼＋案件編號」</p>
    <p>里長會盡快處理。</p>
    <a class="btn btn-primary" href="#status">${icon('search')}查進度</a>
    <a class="btn btn-outline" href="#home" style="margin-top:12px">${icon('home')}回首頁</a>
  </section>`;
  window.scrollTo(0, 0);
}

let newsCache = null;
function loadNews() {
  if (!newsCache) newsCache = api('news').then(r => r.items || []).catch(() => { newsCache = null; return []; });
  return newsCache;
}

// 分享到 LINE：帶公告標題、內容和網站連結
function lineShareHref(n) {
  const content = n.content && n.content.length > 300 ? n.content.slice(0, 300) + '…' : n.content;
  const text = [`【${CONFIG.title}公告】${n.title}`, n.date, content, '', `更多公告：${location.origin}${location.pathname}#news`]
    .filter(x => x != null).join('\n');
  return 'https://line.me/R/share?text=' + encodeURIComponent(text);
}

function renderNews(app) {
  let filter = '全部';
  app.innerHTML = `<section class="section">
    <div class="chips">${['全部', ...CONFIG.newsTypes].map(t => `<button class="chip${t === filter ? ' active' : ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div id="newsList"><p class="empty">載入中…</p></div></section>`;
  const list = app.querySelector('#newsList');
  const draw = items => {
    const shown = filter === '全部' ? items : items.filter(n => n.type === filter);
    list.innerHTML = shown.length ? shown.map(n => `<article class="card">
      <div class="meta"><span class="tag">${esc(n.type)}</span>${esc(n.date)}</div>
      <h3>${esc(n.title)}</h3>${n.content ? `<p>${esc(n.content)}</p>` : ''}
      <a class="btn-small btn-line" href="${lineShareHref(n)}" target="_blank" rel="noopener">${icon('chat')}分享到 LINE</a></article>`).join('')
      : '<p class="empty">目前沒有公告。</p>';
  };
  loadNews().then(items => {
    draw(items);
    app.querySelectorAll('.chip').forEach(c => c.onclick = () => {
      filter = c.dataset.t;
      app.querySelectorAll('.chip').forEach(x => x.classList.toggle('active', x === c));
      draw(items);
    });
  });
}

function renderStatus(app) {
  const mine = getMyCases();
  app.innerHTML = `<section class="section">
    ${mine.length ? `<div class="field" style="margin-bottom:16px"><label>這支手機送出過的案件</label>
      <div class="my-cases">${mine.map((c, i) => `<button type="button" class="btn-small" data-i="${i}">
        ${esc(c.item)}｜${esc(c.caseNo)}</button>`).join('')}</div></div>` : ''}
    <form class="form" id="statusForm" novalidate>
      <div class="field"><label for="qPhone">您的手機號碼</label>
        <input class="input" id="qPhone" type="tel" inputmode="numeric" placeholder="例如 0912345678"></div>
      <div class="field"><label for="qCase">案件編號</label>
        <input class="input" id="qCase" inputmode="numeric" placeholder="送出後畫面上的編號，例如 261207001">
        <p class="hint">忘記編號？請直接打電話詢問</p></div>
      <button class="btn btn-primary" type="submit">查詢</button>
    </form>
    <div id="statusList" style="margin-top:20px"></div>
    ${callButton()}
  </section>`;
  const form = app.querySelector('#statusForm');
  const list = app.querySelector('#statusList');
  app.querySelectorAll('.my-cases [data-i]').forEach(b => b.onclick = () => {
    const c = mine[b.dataset.i];
    form.qPhone.value = c.phone; form.qCase.value = c.caseNo;
    form.requestSubmit();
  });
  form.onsubmit = async e => {
    e.preventDefault();
    const phone = cleanPhone(form.qPhone.value);
    const caseNo = form.qCase.value.replace(/\D/g, '');
    if (!isValidPhone(phone)) return toast('手機號碼格式不對，例如 0912345678');
    if (!caseNo) { form.qCase.focus(); return toast('請輸入案件編號'); }
    list.innerHTML = '<p class="empty">查詢中…</p>';
    try {
      const r = await api('status', { phone, caseNo });
      const items = (r.items || []).filter(c => String(c.caseNo) === caseNo);
      list.innerHTML = items.length ? items.map(c => `<div class="card">
        <div class="meta"><span class="status status-${esc(c.status)}">${esc(c.status)}</span>${esc(c.date)}</div>
        <h3>${esc(c.item)}</h3>
        <p style="color:var(--muted);font-size:15px">案件編號 ${esc(c.caseNo)}</p>
        ${c.reply ? `<p>💬 ${esc(c.reply)}</p>` : ''}</div>`).join('')
        : `<p class="empty">查不到，請確認手機號碼和案件編號是否正確。</p>${DEMO ? demoNote() : ''}`;
    } catch {
      list.innerHTML = '<p class="empty">查詢失敗，請稍後再試。</p>';
    }
  };
}

// ===== 路由 =====
function router() {
  const [page, ...rest] = (location.hash.slice(1) || 'home').split('/');
  const param = decodeURIComponent(rest.join('/'));
  const p = PAGES[page] || PAGES.home;
  const app = document.getElementById('app');
  const topbar = document.getElementById('topbar');
  topbar.hidden = p === PAGES.home;
  document.getElementById('pageTitle').textContent = p.title || '';
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('active', a.dataset.tab === p.tab));
  p.render(app, param);
  window.scrollTo(0, 0);
}

document.getElementById('tabbar').innerHTML = [
  ['home', 'home', '首頁'], ['report', 'camera', '反映'], ['news', 'megaphone', '公告'], ['status', 'search', '查進度']
].map(([k, ic, label]) => `<a href="#${k}" data-tab="${k}">${icon(ic)}${label}</a>`).join('');

document.getElementById('backBtn').onclick = () => {
  if (history.length > 1) history.back(); else location.hash = '#home';
};

window.addEventListener('hashchange', router);
router();
