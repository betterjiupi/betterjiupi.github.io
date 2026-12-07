// ===== 里長專用：發布公告 =====
const DEMO = !CONFIG.API_URL || /[?&]demo\b/.test(location.search);
const PW_KEY = 'jiupi_admin_pw';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const app = document.getElementById('app');
let password = '';

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._timer); t._timer = setTimeout(() => (t.hidden = true), 2800);
}

// 記住密碼只存在這支手機（讀不到就每次輸入）
function loadPw() { try { return localStorage.getItem(PW_KEY) || ''; } catch { return ''; } }
function savePw(pw) { try { pw ? localStorage.setItem(PW_KEY, pw) : localStorage.removeItem(PW_KEY); } catch {} }

// 示範模式資料
const demoNews = [{ row: 2, date: today(), type: '活動', title: '（示範）里民服務網上線囉', content: '歡迎多加利用', shown: true }];

async function adminApi(op, data = {}) {
  if (DEMO) {
    await new Promise(r => setTimeout(r, 300));
    if (password !== 'demo123') return { ok: false, error: '密碼錯誤' };
    if (op === 'changepw') { if (data.newPassword.length < 6) return { ok: false, error: '新密碼至少 6 個字' }; return { ok: true }; }
    if (op === 'add') demoNews.push({ row: demoNews.length + 2, shown: true, ...data });
    if (op === 'hide' || op === 'show') { const n = demoNews.find(n => n.row === data.row); if (n) n.shown = op === 'show'; }
    return { ok: true, items: [...demoNews].reverse() };
  }
  const res = await fetch(CONFIG.API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'admin', op, password, ...data })
  });
  return res.json();
}

function renderLogin(msg = '') {
  app.innerHTML = `<section class="section">
    ${DEMO ? '<div class="demo-note">⚠️ 示範模式：密碼 demo123</div>' : ''}
    <form class="form" id="loginForm" novalidate>
      <div class="field"><label for="pw">里長密碼</label>
        <input class="input" id="pw" type="password" autocomplete="current-password"></div>
      <label class="remember"><input type="checkbox" id="remember" checked>記住這支手機，下次不用再輸入</label>
      ${msg ? `<p style="color:var(--red);font-weight:700">${esc(msg)}</p>` : ''}
      <button class="btn btn-primary" type="submit">登入</button>
    </form></section>`;
  const form = app.querySelector('#loginForm');
  form.onsubmit = async e => {
    e.preventDefault();
    password = form.pw.value.trim();
    if (!password) return toast('請輸入密碼');
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = '登入中…';
    const r = await adminApi('list').catch(() => ({ ok: false, error: '連線失敗，請稍後再試' }));
    if (!r.ok) { password = ''; return renderLogin(r.error); }
    savePw(form.remember.checked ? password : '');
    renderMain(r.items);
  };
}

// 加到手機桌面：Android 可直接按鈕安裝，iPhone 顯示步驟；已從桌面開啟就不顯示
let installEvent = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; drawInstall(); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);

function drawInstall() {
  const box = app.querySelector('#install');
  if (!box) return;
  if (isStandalone()) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = `<p><strong>📲 把這頁放到手機桌面</strong><br>以後點桌面上紅色「發公告」圖示就能直接發，不用打網址。</p>
    ${installEvent ? '<button type="button" class="btn btn-primary" id="installBtn">加到桌面</button>'
      : isIOS ? '<p>用 Safari 開這頁 → 按下方「分享」<b>⬆</b> → 選「<b>加入主畫面</b>」</p>'
      : '<p>按右上角「<b>⋮</b>」→ 選「<b>加到主畫面</b>」或「<b>安裝應用程式</b>」</p>'}`;
  const b = box.querySelector('#installBtn');
  if (b) b.onclick = async () => {
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    installEvent = null;
    if (outcome === 'accepted') { box.hidden = true; toast('✅ 已加到桌面'); } else drawInstall();
  };
}

function renderMain(items) {
  let type = CONFIG.newsTypes[0];
  app.innerHTML = `<section class="section">
    <div class="card install" id="install" hidden></div>
    <form class="form" id="newsForm" novalidate>
      <div class="field"><label>分類</label>
        <div class="type-grid">${CONFIG.newsTypes.map(t =>
          `<button type="button" class="chip${t === type ? ' active' : ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
      <div class="field"><label for="nTitle">標題 <span class="req">*</span></label>
        <input class="input" id="nTitle" maxlength="100" placeholder="例如：12/12 上午停水"></div>
      <div class="field"><label for="nContent">內容</label>
        <textarea class="input" id="nContent" maxlength="2000" placeholder="時間、地點、注意事項…"></textarea></div>
      <div class="field"><label for="nDate">日期</label>
        <input class="input" id="nDate" type="date" value="${today()}"></div>
      <button class="btn btn-primary" type="submit">📢 發布</button>
    </form>

    <h2 class="sec">已發布的公告</h2>
    <div id="list"></div>
    <h2 class="sec">🔑 修改密碼</h2>
    <form class="form card" id="pwForm" novalidate>
      <div class="field"><label for="newPw">新密碼（至少 6 個字）</label>
        <input class="input" id="newPw" type="password" autocomplete="new-password"></div>
      <div class="field"><label for="newPw2">再輸入一次新密碼</label>
        <input class="input" id="newPw2" type="password" autocomplete="new-password"></div>
      <button class="btn btn-outline" type="submit">修改密碼</button>
    </form>
    <button class="logout" id="logout" type="button">登出（忘記這支手機的密碼）</button>
  </section>`;

  const form = app.querySelector('#newsForm');
  form.querySelectorAll('.chip').forEach(c => c.onclick = () => {
    type = c.dataset.t;
    form.querySelectorAll('.chip').forEach(x => x.classList.toggle('active', x === c));
  });
  form.onsubmit = async e => {
    e.preventDefault();
    const title = form.nTitle.value.trim();
    if (!title) { form.nTitle.focus(); return toast('請填標題'); }
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = '發布中…';
    const r = await adminApi('add', { type, title, content: form.nContent.value.trim(), date: form.nDate.value })
      .catch(() => ({ ok: false, error: '連線失敗，請稍後再試' }));
    btn.disabled = false; btn.textContent = '📢 發布';
    if (!r.ok) return toast(r.error || '發布失敗');
    form.nTitle.value = ''; form.nContent.value = '';
    toast('✅ 已發布！網站上已經看得到');
    refresh();
  };
  const pwForm = app.querySelector('#pwForm');
  pwForm.onsubmit = async e => {
    e.preventDefault();
    const np = pwForm.newPw.value.trim();
    if (np.length < 6) { pwForm.newPw.focus(); return toast('新密碼至少 6 個字'); }
    if (np !== pwForm.newPw2.value.trim()) { pwForm.newPw2.focus(); return toast('兩次輸入的密碼不一樣'); }
    const btn = pwForm.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = '修改中…';
    const r = await adminApi('changepw', { newPassword: np }).catch(() => ({ ok: false, error: '連線失敗，請稍後再試' }));
    btn.disabled = false; btn.textContent = '修改密碼';
    if (!r.ok) return toast(r.error || '修改失敗');
    password = np;
    if (loadPw()) savePw(np);
    pwForm.reset();
    toast('✅ 密碼已修改，下次請用新密碼');
  };
  app.querySelector('#logout').onclick = () => { savePw(''); password = ''; renderLogin(); };
  drawList(items);
  drawInstall();
}

function drawList(items) {
  const list = app.querySelector('#list');
  if (!list) return;
  list.innerHTML = items.length ? items.map(n => `<article class="card${n.shown ? '' : ' hidden-news'}">
      <div class="meta"><span class="tag">${esc(n.type)}</span>${esc(n.date)}
        <span class="${n.shown ? 'shown' : 'off'}">${n.shown ? '● 顯示中' : '● 已下架'}</span></div>
      <h3>${esc(n.title)}</h3>${n.content ? `<p>${esc(n.content)}</p>` : ''}
      <div class="actions"><button type="button" class="btn-small" data-row="${n.row}" data-op="${n.shown ? 'hide' : 'show'}">
        ${n.shown ? '下架' : '重新上架'}</button></div></article>`).join('')
    : '<p class="empty">還沒有公告。</p>';
  list.querySelectorAll('[data-row]').forEach(b => b.onclick = async () => {
    const n = items.find(x => String(x.row) === b.dataset.row);
    b.disabled = true;
    const r = await adminApi(b.dataset.op, { row: n.row, title: n.title }).catch(() => ({ ok: false }));
    if (!r.ok) { b.disabled = false; return toast(r.error || '操作失敗'); }
    toast(b.dataset.op === 'hide' ? '已下架' : '已重新上架');
    refresh();
  });
}

async function refresh() {
  const r = await adminApi('list').catch(() => ({ ok: false }));
  if (r.ok) drawList(r.items);
}

// 啟動：有記住的密碼就直接登入
(async () => {
  password = loadPw();
  if (!password) return renderLogin();
  app.innerHTML = '<section class="section"><p class="empty">登入中…</p></section>';
  const r = await adminApi('list').catch(() => ({ ok: false }));
  if (r.ok) renderMain(r.items);
  else { savePw(''); password = ''; renderLogin(r.error === '密碼錯誤' ? '密碼已變更，請重新輸入' : r.error); }
})();
