/* 健身记录 H5 主程序：多档案隔离 + 可收起侧边栏 + 热量校准。 */

const NAV = [
  { id: 'overview', name: '概览',       ico: '◈' },
  { id: 'profile',  name: '①个人档案', ico: '👤' },
  { id: 'report',   name: '②身体报告', ico: '📈' },
  { id: 'plan',     name: '③训练计划', ico: '📋' },
  { id: 'library',  name: '动作库',      ico: '💪' },
  { id: 'diet',     name: '④饮食方案', ico: '🥗' },
  { id: 'today',    name: '⑤今日记录', ico: '✏️' },
  { id: 'history',  name: '⑥历史记录', ico: '🕘' },
];

const App = {
  module: 'overview',
  collapsed: false,
  drawerOpen: false,
  historyDate: null,
};

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- 初始化 ---------------- */
function init() {
  Store.load();
  route();
  bindGlobal();
  window.addEventListener('hashchange', route);
}

function route() {
  const h = (location.hash || '').replace(/^#\//, '');
  const valid = NAV.find(n => n.id === h);
  App.module = valid ? valid.id : 'overview';
  render();
}

function bindGlobal() {
  document.addEventListener('click', (e) => {
    const mask = e.target.closest('.modal-mask');
    if (mask && e.target === mask) { closeModal(); return; }

    const btn = e.target.closest('[data-action]');
    if (btn) { handleAction(btn.dataset.action, btn, e); return; }

    const nav = e.target.closest('[data-nav]');
    if (nav) {
      App.drawerOpen = false;
      if (nav.dataset.nav === 'today') App.historyDate = null;
    }
  });

  $('#menu-btn').addEventListener('click', () => { App.drawerOpen = true; render(); });
  $('#drawer-mask').addEventListener('click', () => { App.drawerOpen = false; render(); });
}

/* ---------------- 渲染骨架 ---------------- */
function render() {
  renderSidebar();
  const nav = NAV.find(n => n.id === App.module);
  $('#page-title').textContent = nav.name;
  const p = Store.getActive();
  $('#current-profile-tag').textContent = p ? `当前：${p.name}` : '';
  $('#content').innerHTML = renderModule(App.module);
  bindModuleEvents();
}

function renderSidebar() {
  const p = Store.getActive();
  const sb = $('#sidebar');
  sb.className = 'sidebar' + (App.collapsed ? ' collapsed' : '') + (App.drawerOpen ? ' drawer-open' : '');
  $('#drawer-mask').hidden = !App.drawerOpen;
  sb.innerHTML = `
    <div class="profile-card">
      <div class="pc-row">
        <div class="avatar">${esc((p.name || '?')[0])}</div>
        <div class="pc-meta">
          <div class="pc-name">${esc(p.name)}</div>
          <div class="pc-sub">共 ${Store.listProfiles().length} 份档案</div>
        </div>
      </div>
      <div class="pc-actions">
        <button data-action="rename-profile">重命名</button>
        <button data-action="switch-profile">切换 / 新建</button>
      </div>
    </div>
    <nav class="nav">
      ${NAV.map(n => `<a class="nav-item ${App.module === n.id ? 'active' : ''}" href="#/${n.id}" data-nav="${n.id}">
        <span class="nav-ico">${n.ico}</span><span class="nav-label">${n.name}</span></a>`).join('')}
    </nav>
    <div class="sidebar-footer">
      <button data-action="toggle-sidebar">${App.collapsed ? '▶ 展开侧边栏' : '◀ 收起侧边栏'}</button>
    </div>`;
}

/* ---------------- 模块渲染 ---------------- */
function renderModule(id) {
  switch (id) {
    case 'overview': return viewOverview();
    case 'profile':  return viewProfile();
    case 'report':   return viewReport();
    case 'plan':     return viewPlan();
    case 'library':  return viewLibrary();
    case 'diet':     return viewDiet();
    case 'today':    return viewToday();
    case 'history':  return viewHistory();
    default: return '<div class="empty">未找到模块</div>';
  }
}

/* 概览 */
function viewOverview() {
  const p = Store.getActive();
  const today = Calc.todayStr();
  const s = Store.daySummary(p.id, today);
  const tdee = Calc.tdee(p);
  const target = Calc.targetKcal(p);
  const net = Math.round((s.foodKcal - s.exerciseKcal) * 10) / 10;
  const weight = p.settings.weightKg || (p.body.length ? p.body[p.body.length - 1].weight : '');

  // 近 7 天小结
  const weekDays = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    weekDays.push(Store.daySummary(p.id, Calc.dateStr(d)));
  }
  const weekFood = Math.round(weekDays.reduce((a, x) => a + x.foodKcal, 0));
  const weekEx = Math.round(weekDays.reduce((a, x) => a + x.exerciseKcal, 0));
  const recentBody = Store.getBodyEntries(p.id).slice(-7);
  const avgW = recentBody.length
    ? Math.round(recentBody.reduce((a, b) => a + Number(b.weight || 0), 0) / recentBody.length * 10) / 10
    : '—';
  let pT = 0, fT = 0, cT = 0;
  if (target != null) {
    pT = Math.round(target * 0.30 / 4);
    fT = Math.round(target * 0.25 / 9);
    cT = Math.round(target * 0.45 / 4);
  }

  return `
    <div class="grid">
      <div class="card">
        <h3>今日概览（${today}）</h3>
        <div class="stat-row">
          <div class="stat"><div class="num">${s.foodKcal}</div><div class="lbl">摄入 kcal</div></div>
          <div class="stat"><div class="num">${s.exerciseKcal}</div><div class="lbl">运动消耗 kcal</div></div>
          <div class="stat"><div class="num">${net}</div><div class="lbl">净值（摄入−运动）</div></div>
        </div>
        <div class="btn-row">
          <a class="btn" href="#/today">去记一笔</a>
          <a class="btn secondary" href="#/history">查看历史</a>
        </div>
      </div>
      <div class="card">
        <h3>身体与目标</h3>
        <div class="stat-row">
          <div class="stat"><div class="num">${weight || '—'}</div><div class="lbl">体重 kg</div></div>
          <div class="stat"><div class="num">${tdee ?? '—'}</div><div class="lbl">估算每日总消耗 kcal</div></div>
          <div class="stat"><div class="num">${target ?? '—'}</div><div class="lbl">建议摄入目标 kcal</div></div>
        </div>
        <p class="muted" style="margin-top:10px">${tdee == null ? '请先在「①个人档案」填全性别、年龄、身高、体重，即可估算消耗与目标。' : '热量为估算值，仅供参考。'}</p>
      </div>
      <div class="card">
        <h3>近 7 天小结</h3>
        <div class="stat-row">
          <div class="stat"><div class="num">${weekFood}</div><div class="lbl">累计摄入 kcal</div></div>
          <div class="stat"><div class="num">${weekEx}</div><div class="lbl">累计运动 kcal</div></div>
          <div class="stat"><div class="num">${avgW}</div><div class="lbl">近 7 天平均体重 kg</div></div>
        </div>
      </div>
      <div class="card">
        <h3>今日宏量营养素（已摄入 / 目标）</h3>
        ${macroRow('蛋白质', s.protein, pT)}
        ${macroRow('脂肪', s.fat, fT)}
        ${macroRow('碳水', s.carb, cT)}
      </div>
    </div>`;
}

/* 个人档案 */
function viewProfile() {
  const p = Store.getActive();
  const s = p.settings;
  const goalMap = { lose: '减重', maintain: '维持', gain: '增肌' };
  const actMap = { sedentary: '久坐', light: '轻度活动', moderate: '中度活动', active: '高强度' };

  const profileRows = Store.listProfiles().map(q => `
    <div class="list-item">
      <div class="li-main">
        <div class="li-title">${esc(q.name)}${q.id === p.id ? ' <span class="badge primary">当前</span>' : ''}</div>
        <div class="li-sub">${q.settings.weightKg ? `体重 ${q.settings.weightKg} kg` : '未填体重'}</div>
      </div>
      <div class="li-val" style="display:flex;gap:6px">
        ${q.id !== p.id ? `<button class="btn sm secondary" data-action="switch-profile" data-id="${q.id}">切换</button>` : ''}
        <button class="btn sm secondary" data-action="rename-profile" data-id="${q.id}">改名</button>
        ${Store.listProfiles().length > 1 ? `<button class="btn sm danger" data-action="delete-profile" data-id="${q.id}">删除</button>` : ''}
      </div>
    </div>`).join('');

  return `
    <div class="card">
      <h3>档案信息（${esc(p.name)}）</h3>
      <form id="profile-form" class="form-grid">
        <div class="field"><label>档案名称</label><input name="name" value="${esc(p.name)}" /></div>
        <div class="field"><label>性别</label>
          <select name="gender">
            <option value="female" ${s.gender === 'female' ? 'selected' : ''}>女</option>
            <option value="male" ${s.gender === 'male' ? 'selected' : ''}>男</option>
          </select>
        </div>
        <div class="field"><label>年龄</label><input name="age" type="number" min="10" max="100" value="${esc(s.age)}" /></div>
        <div class="field"><label>身高 cm</label><input name="heightCm" type="number" min="120" max="220" value="${esc(s.heightCm)}" /></div>
        <div class="field"><label>体重 kg</label><input name="weightKg" type="number" min="30" max="200" step="0.1" value="${esc(s.weightKg)}" /></div>
        <div class="field"><label>目标</label>
          <select name="goal">
            <option value="lose" ${s.goal === 'lose' ? 'selected' : ''}>减重</option>
            <option value="maintain" ${s.goal === 'maintain' ? 'selected' : ''}>维持</option>
            <option value="gain" ${s.goal === 'gain' ? 'selected' : ''}>增肌</option>
          </select>
        </div>
        <div class="field"><label>活动量</label>
          <select name="activity">
            <option value="sedentary" ${s.activity === 'sedentary' ? 'selected' : ''}>久坐，几乎不运动</option>
            <option value="light" ${s.activity === 'light' ? 'selected' : ''}>轻度（每周 1–3 次）</option>
            <option value="moderate" ${s.activity === 'moderate' ? 'selected' : ''}>中度（每周 3–5 次）</option>
            <option value="active" ${s.activity === 'active' ? 'selected' : ''}>高强度（每周 6–7 次）</option>
          </select>
        </div>
      </form>
      <div class="btn-row">
        <button class="btn" data-action="save-profile">保存档案信息</button>
      </div>
      <p class="muted" style="margin-top:10px">目标：${goalMap[s.goal]}；活动量：${actMap[s.activity]}。BMR 用 Mifflin-St Jeor 公式估算。</p>
    </div>

    <div class="card">
      <h3>多档案管理（数据相互隔离）</h3>
      ${profileRows}
      <div class="btn-row"><button class="btn secondary" data-action="new-profile">＋ 新建档案</button></div>
      <p class="muted" style="margin-top:10px">每份档案的身体数据、训练、饮食与历史记录单独存放，切换档案互不可见。</p>
    </div>`;
}

/* 身体报告 */
function viewReport() {
  const p = Store.getActive();
  const entries = Store.getBodyEntries(p.id).slice().reverse();
  const rows = entries.map(e => `
    <tr>
      <td>${e.date}</td><td>${e.weight || '—'}</td><td>${e.bodyFat || '—'}</td>
      <td>${e.waist || '—'}</td><td>${e.hip || '—'}</td>
    </tr>`).join('');

  return `
    <div class="card">
      <h3>记录身体数据</h3>
      <form id="body-form" class="form-grid">
        <div class="field"><label>日期</label><input name="date" type="date" value="${Calc.todayStr()}" /></div>
        <div class="field"><label>体重 kg</label><input name="weight" type="number" step="0.1" /></div>
        <div class="field"><label>体脂率 %</label><input name="bodyFat" type="number" step="0.1" /></div>
        <div class="field"><label>腰围 cm</label><input name="waist" type="number" step="0.1" /></div>
        <div class="field"><label>臀围 cm</label><input name="hip" type="number" step="0.1" /></div>
      </form>
      <div class="btn-row"><button class="btn" data-action="save-body">保存记录</button></div>
    </div>
    <div class="card">
      <h3>体重趋势</h3>
      <div class="chart-wrap">${lineChart(Store.getBodyEntries(p.id), 'weight', '体重')}</div>
    </div>
    <div class="card">
      <h3>体脂率趋势（%）</h3>
      <div class="chart-wrap">${lineChart(Store.getBodyEntries(p.id), 'bodyFat', '体脂')}</div>
    </div>
    <div class="card">
      <h3>腰围趋势（cm）</h3>
      <div class="chart-wrap">${lineChart(Store.getBodyEntries(p.id), 'waist', '腰围')}</div>
    </div>
    <div class="card">
      <h3>臀围趋势（cm）</h3>
      <div class="chart-wrap">${lineChart(Store.getBodyEntries(p.id), 'hip', '臀围')}</div>
    </div>
    <div class="card">
      <h3>历史记录</h3>
      ${entries.length ? `<table class="tbl"><thead><tr><th>日期</th><th>体重 kg</th><th>体脂 %</th><th>腰围 cm</th><th>臀围 cm</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">暂无身体数据</div>'}
    </div>`;
}

function lineChart(entries, field, label) {
  const pts = entries.filter(e => Number(e[field]));
  if (pts.length < 1) return '<div class="empty">暂无' + label + '数据</div>';
  const w = 320, h = 140, pad = 28;
  const vals = pts.map(e => Number(e[field]));
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = (max - min) || 1;
  const x = i => pad + (i * (w - 2 * pad)) / Math.max(pts.length - 1, 1);
  const y = v => h - pad - ((v - min) / range) * (h - 2 * pad);
  const line = pts.map((e, i) => `${x(i)},${y(Number(e[field]))}`).join(' ');
  const dots = pts.map((e, i) => `<circle cx="${x(i)}" cy="${y(Number(e[field]))}" r="3.5" fill="#0f766e"/>`).join('');
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%">
    <polyline points="${line}" fill="none" stroke="#0f766e" stroke-width="2.5"/>
    ${dots}
    <text x="4" y="14" class="muted" font-size="11">${min.toFixed(1)}</text>
    <text x="4" y="${h - 8}" class="muted" font-size="11">${max.toFixed(1)}</text>
  </svg>`;
}

function macroRow(name, consumed, target) {
  const pct = target > 0 ? Math.min(100, Math.round(consumed / target * 100)) : 0;
  return `
    <div class="macro-row">
      <div class="macro-head"><span>${name}</span><span>${consumed} / ${target} g</span></div>
      <div class="macro-bar"><div class="macro-fill" style="width:${pct}%"></div></div>
    </div>`;
}

/* 训练计划 */
function viewPlan() {
  const p = Store.getActive();
  const plan = Store.getPlan(p.id);
  const rows = plan.map((r, i) => `
    <div class="list-item">
      <div class="li-main">
        <div class="li-title">${esc(r.day)} · ${esc(r.focus || '未命名')}</div>
        <div class="li-sub">${esc(r.exercises || '—')}</div>
      </div>
      <div class="li-val" style="display:flex;gap:6px">
        <button class="btn sm secondary" data-action="edit-plan" data-i="${i}">编辑</button>
        <button class="btn sm danger" data-action="del-plan" data-i="${i}">删除</button>
      </div>
    </div>`).join('');

  return `
    <div class="card">
      <h3>每周训练计划</h3>
      ${rows || '<div class="empty">还没有计划，添加一条吧</div>'}
      <div class="btn-row"><button class="btn" data-action="add-plan">＋ 添加计划</button></div>
    </div>`;
}

/* 动作库 */
function viewLibrary() {
  const cats = ['有氧', '力量', '柔韧'];
  const html = cats.map(cat => {
    const items = EXERCISE_DB.filter(e => e.category === cat);
    return `<div class="card"><h3>${cat}</h3>
      ${items.map(e => `
        <div class="list-item">
          <div class="li-main">
            <div class="li-title">${esc(e.name)}</div>
            <div class="li-sub">${esc(e.note)}</div>
          </div>
          <span class="badge primary">${e.met} MET</span>
        </div>`).join('')}
    </div>`;
  }).join('');
  return `<div class="grid">${html}</div>
    <p class="muted">MET 取值依据《Compendium of Physical Activities》与 T/CSSS 002—2023；力量训练为活动期估算，组间休息未计入。</p>`;
}

/* 饮食方案 */
function viewDiet() {
  const p = Store.getActive();
  const target = Calc.targetKcal(p);
  let macroHtml = '<div class="empty">填全档案信息后给出宏量建议</div>';
  if (target != null) {
    // 建议供能比：蛋白 30%、脂肪 25%、碳水 45%
    const protein = Math.round(target * 0.30 / 4);
    const fat = Math.round(target * 0.25 / 9);
    const carb = Math.round(target * 0.45 / 4);
    macroHtml = `<div class="stat-row">
      <div class="stat"><div class="num">${target}</div><div class="lbl">建议摄入 kcal/天</div></div>
      <div class="stat"><div class="num">${protein} g</div><div class="lbl">蛋白质（30%）</div></div>
      <div class="stat"><div class="num">${fat} g</div><div class="lbl">脂肪（25%）</div></div>
      <div class="stat"><div class="num">${carb} g</div><div class="lbl">碳水（45%）</div></div>
    </div>`;
  }
  return `
    <div class="card"><h3>每日摄入目标</h3>${macroHtml}</div>
    <div class="card">
      <h3>记饮食的准确口径（避免常见误差）</h3>
      <div class="list-item"><div class="li-main"><div class="li-title">区分生重 / 熟重</div><div class="li-sub">米饭、面条、燕麦等条目已标注状态，不要把熟重按生重计（如大米生 365、熟饭 130 kcal/100g）。</div></div></div>
      <div class="list-item"><div class="li-main"><div class="li-title">按实际克重记录</div><div class="li-sub">份量估错是记录误差的主要来源；尽量称重，按 100g / 一份 / 自定义克重录入。</div></div></div>
      <div class="list-item"><div class="li-main"><div class="li-title">混合菜计入用油</div><div class="li-sub">家常菜按食材拆解，烹调油单独按克重计入；不使用"菜名固定热量"的粗估。</div></div></div>
      <div class="list-item"><div class="li-main"><div class="li-title">包装食品看标签</div><div class="li-sub">以营养标签每 100g / 每份为准，手动录入蛋白、脂肪、碳水与热量。</div></div></div>
    </div>`;
}

/* 今日记录 / 历史详情共用 */
function viewToday() {
  const p = Store.getActive();
  const date = App.historyDate || Calc.todayStr();
  const food = Store.getFood(p.id, date);
  const exercise = Store.getExercise(p.id, date);
  const photos = Store.getPhotos(p.id).filter(ph => ph.date === date);
  const s = Store.daySummary(p.id, date);

  const foodRows = food.map(e => `
    <div class="list-item">
      <div class="li-main">
        <div class="li-title">${esc(e.name)} <span class="badge">${esc(e.meal)}</span></div>
        <div class="li-sub">${esc(e.state)} · ${e.grams} g · 蛋白 ${e.protein} / 脂肪 ${e.fat} / 碳水 ${e.carb} g</div>
      </div>
      <div class="li-val">${e.kcal} kcal
        <button class="btn sm danger" data-action="del-food" data-id="${e.id}">删</button>
      </div>
    </div>`).join('');

  const exRows = exercise.map(e => `
    <div class="list-item">
      <div class="li-main">
        <div class="li-title">${esc(e.name)}</div>
        <div class="li-sub">${esc(e.category)} · ${e.minutes} 分钟${e.sets ? ` · ${e.sets} 组` : ''}${e.reps ? ` ×${e.reps}` : ''}${e.load ? ` · ${e.load}kg` : ''}${e.rpe ? ` · RPE ${e.rpe}` : ''} · MET ${e.met}</div>
      </div>
      <div class="li-val">${e.kcal} kcal
        <button class="btn sm danger" data-action="del-exercise" data-id="${e.id}">删</button>
      </div>
    </div>`).join('');

  return `
    <div class="card">
      <h3>${date === Calc.todayStr() ? '今日' : '历史'}记录</h3>
      <div class="stat-row">
        <div class="stat"><div class="num">${s.foodKcal}</div><div class="lbl">摄入 kcal</div></div>
        <div class="stat"><div class="num">${s.exerciseKcal}</div><div class="lbl">运动 kcal</div></div>
        <div class="stat"><div class="num">${s.protein}/${s.fat}/${s.carb}</div><div class="lbl">蛋白/脂肪/碳水 g</div></div>
      </div>
      ${date !== Calc.todayStr() ? `<p class="muted" style="margin-top:8px">正在查看 ${date}（历史只读，如需修改请回到当日记录）。</p>` : ''}
    </div>
    <div class="card">
      <h3>饮水</h3>
      <div class="stat-row">
        <div class="stat"><div class="num">${s.waterMl}</div><div class="lbl">当日饮水 ml</div></div>
        <div class="stat" style="display:flex;gap:8px;align-items:center">
          <button class="btn secondary sm" data-action="add-water" data-ml="-250">−250</button>
          <button class="btn secondary sm" data-action="add-water" data-ml="250">＋250 ml</button>
        </div>
      </div>
    </div>
    <div class="card">
      <h3>进度照片（${photos.length}）</h3>
      ${photos.length ? `<div class="photo-grid">${photos.map(ph => `
        <div class="photo-item">
          <img src="${ph.dataUrl}" alt="进度照片" />
          <button class="btn sm danger" data-action="del-photo" data-id="${ph.id}">删</button>
        </div>`).join('')}</div>` : '<div class="empty">暂无进度照片</div>'}
      ${date === Calc.todayStr() ? `<div class="btn-row">
        <input type="file" id="photo-input" accept="image/*" hidden />
        <button class="btn secondary" data-action="add-photo">＋ 上传照片</button>
      </div>` : ''}
    </div>
    <div class="card">
      <h3>饮食（${food.length}）</h3>
      ${foodRows || '<div class="empty">还没有饮食记录</div>'}
      <div class="btn-row"><button class="btn" data-action="add-food" ${date !== Calc.todayStr() ? 'disabled' : ''}>＋ 添加饮食</button></div>
    </div>
    <div class="card">
      <h3>运动（${exercise.length}）</h3>
      ${exRows || '<div class="empty">还没有运动记录</div>'}
      <div class="btn-row"><button class="btn" data-action="add-exercise" ${date !== Calc.todayStr() ? 'disabled' : ''}>＋ 添加运动</button></div>
    </div>`;
}

function viewHistory() {
  const p = Store.getActive();
  const dates = Store.listRecordDates(p.id);
  const rows = dates.map(d => {
    const s = Store.daySummary(p.id, d);
    return `<div class="list-item">
      <div class="li-main">
        <div class="li-title">${d}</div>
        <div class="li-sub">饮食 ${s.foodCount} 条 · 运动 ${s.exerciseCount} 条</div>
      </div>
      <div class="li-val">${s.foodKcal} / ${s.exerciseKcal} kcal
        <button class="btn sm secondary" data-action="view-date" data-id="${d}">查看</button>
      </div>
    </div>`;
  }).join('');
  return `<div class="card"><h3>历史记录</h3>${rows || '<div class="empty">暂无历史记录</div>'}</div>`;
}

/* ---------------- 事件处理 ---------------- */
function bindModuleEvents() {
  const pf = $('#profile-form');
  if (pf) pf.addEventListener('submit', (e) => e.preventDefault());

  const bf = $('#body-form');
  if (bf) bf.addEventListener('submit', (e) => e.preventDefault());
}

function handleAction(action, btn, e) {
  const p = Store.getActive();
  switch (action) {
    case 'toggle-sidebar':
      App.collapsed = !App.collapsed; render(); break;

    case 'rename-profile': {
      const id = btn.dataset.id || p.id;
      const target = Store.getProfile(id);
      openModal('重命名档案', `
        <div class="field"><label>档案名称</label><input id="rename-input" value="${esc(target.name)}" /></div>`,
        `<button class="btn secondary" data-action="close-modal">取消</button>
         <button class="btn" data-action="do-rename" data-id="${id}">保存</button>`);
      break;
    }
    case 'do-rename': {
      const id = btn.dataset.id;
      const input = $('#rename-input');
      Store.renameProfile(id, input.value);
      closeModal(); render(); break;
    }
    case 'switch-profile': {
      const id = btn.dataset.id;
      if (id) { Store.switchProfile(id); App.historyDate = null; closeModal(); render(); }
      else openSwitchModal();
      break;
    }
    case 'new-profile':
    case 'open-new-profile': {
      openModal('新建档案', `
        <div class="field"><label>档案名称</label><input id="new-name" placeholder="例如：训练后 / 家人" /></div>`,
        `<button class="btn secondary" data-action="close-modal">取消</button>
         <button class="btn" data-action="do-new-profile">创建</button>`);
      break;
    }
    case 'do-new-profile': {
      const name = $('#new-name').value;
      Store.createProfile(name);
      closeModal(); App.historyDate = null; render(); break;
    }
    case 'delete-profile': {
      const id = btn.dataset.id;
      const target = Store.getProfile(id);
      openModal('删除档案', `<p>确定删除「${esc(target.name)}」吗？该档案下的身体数据、训练、饮食与历史记录将一并清除，且不可恢复。</p>`,
        `<button class="btn secondary" data-action="close-modal">取消</button>
         <button class="btn danger" data-action="do-delete-profile" data-id="${id}">删除</button>`);
      break;
    }
    case 'do-delete-profile': {
      Store.deleteProfile(btn.dataset.id);
      closeModal(); App.historyDate = null; render(); break;
    }
    case 'save-profile': {
      const f = $('#profile-form');
      const fd = new FormData(f);
      const name = (fd.get('name') || '').trim();
      Store.updateSettings(p.id, {
        gender: fd.get('gender'), age: fd.get('age'), heightCm: fd.get('heightCm'),
        weightKg: fd.get('weightKg'), goal: fd.get('goal'), activity: fd.get('activity'),
      });
      if (name) Store.renameProfile(p.id, name);
      // 同步最新体重到身体记录
      const w = Number(fd.get('weightKg'));
      if (w) Store.addBodyEntry(p.id, { date: Calc.todayStr(), weight: w });
      render(); break;
    }
    case 'save-body': {
      const f = $('#body-form');
      const fd = new FormData(f);
      const num = (v) => v === '' ? '' : Number(v);
      Store.addBodyEntry(p.id, {
        date: fd.get('date'), weight: num(fd.get('weight')), bodyFat: num(fd.get('bodyFat')),
        waist: num(fd.get('waist')), hip: num(fd.get('hip')),
      });
      render(); break;
    }
    case 'add-plan': planModal(null); break;
    case 'edit-plan': planModal(Number(btn.dataset.i)); break;
    case 'del-plan': {
      const plan = Store.getPlan(p.id).filter((_, i) => i !== Number(btn.dataset.i));
      Store.setPlan(p.id, plan); render(); break;
    }
    case 'add-food': foodModal(); break;
    case 'del-food': Store.removeFood(p.id, App.historyDate || Calc.todayStr(), btn.dataset.id); render(); break;
    case 'add-exercise': exerciseModal(); break;
    case 'del-exercise': Store.removeExercise(p.id, App.historyDate || Calc.todayStr(), btn.dataset.id); render(); break;
    case 'add-water': Store.addWater(p.id, App.historyDate || Calc.todayStr(), Number(btn.dataset.ml)); render(); break;
    case 'del-photo': Store.removePhoto(p.id, btn.dataset.id); render(); break;
    case 'add-photo': {
      const date = App.historyDate || Calc.todayStr();
      const input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*';
      input.addEventListener('change', () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => { Store.addPhoto(p.id, date, reader.result); render(); };
        reader.readAsDataURL(file);
      });
      input.click();
      break;
    }
    case 'view-date': App.historyDate = btn.dataset.id; location.hash = '#/today'; render(); break;
    case 'close-modal': closeModal(); break;
  }
}

function openSwitchModal() {
  const rows = Store.listProfiles().map(q => `
    <div class="list-item">
      <div class="li-main"><div class="li-title">${esc(q.name)}</div></div>
      ${q.id === Store.getActive().id
        ? '<span class="badge primary">当前</span>'
        : `<button class="btn sm secondary" data-action="switch-profile" data-id="${q.id}">切换</button>`}
    </div>`).join('');
  openModal('切换档案', rows,
    `<button class="btn secondary" data-action="close-modal">关闭</button>
     <button class="btn" data-action="open-new-profile">新建档案</button>`);
}

/* ---------------- 计划弹窗 ---------------- */
function planModal(i) {
  const p = Store.getActive();
  const plan = Store.getPlan(p.id);
  const cur = i != null ? plan[i] : { day: '周一', focus: '', exercises: '' };
  const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  openModal(i != null ? '编辑计划' : '添加计划', `
    <div class="form-grid">
      <div class="field"><label>星期</label><select id="plan-day">${days.map(d => `<option ${d === cur.day ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
      <div class="field"><label>主题/部位</label><input id="plan-focus" value="${esc(cur.focus)}" placeholder="如：下肢推力 / 上肢拉力" /></div>
    </div>
    <div class="field" style="margin-top:12px"><label>动作安排</label><textarea id="plan-ex" rows="3" placeholder="如：深蹲 4×8；卧推 3×10；划船 3×12">${esc(cur.exercises)}</textarea></div>`,
    `<button class="btn secondary" data-action="close-modal">取消</button>
     <button class="btn" data-action="save-plan" data-i="${i == null ? '' : i}">保存</button>`);
  document.querySelector('[data-action="save-plan"]').addEventListener('click', () => {
    const plan = Store.getPlan(p.id);
    const row = { day: $('#plan-day').value, focus: $('#plan-focus').value.trim(), exercises: $('#plan-ex').value.trim() };
    if (i == null) plan.push(row); else plan[i] = row;
    Store.setPlan(p.id, plan); closeModal(); render();
  });
}

/* ---------------- 饮食弹窗 ---------------- */
function foodModal() {
  const p = Store.getActive();
  const options = FOOD_DB.map(f => `<option value="${f.id}">${esc(f.name)}（${f.state}，${f.kcal} kcal/100g）</option>`).join('');
  openModal('添加饮食', `
    <div class="field"><label>食物</label>
      <select id="food-sel"><option value="">— 选择内置食物 —</option>${options}</select>
    </div>
    <div class="field" style="margin-top:10px">
      <label><input type="checkbox" id="food-custom" /> 自定义食物（按包装标签录入）</label>
    </div>
    <div id="custom-fields" hidden class="form-grid" style="margin-top:10px">
      <div class="field"><label>名称</label><input id="cf-name" /></div>
      <div class="field"><label>kcal/100g</label><input id="cf-kcal" type="number" step="0.1" /></div>
      <div class="field"><label>蛋白 g/100g</label><input id="cf-protein" type="number" step="0.1" /></div>
      <div class="field"><label>脂肪 g/100g</label><input id="cf-fat" type="number" step="0.1" /></div>
      <div class="field"><label>碳水 g/100g</label><input id="cf-carb" type="number" step="0.1" /></div>
    </div>
    <div class="form-grid" style="margin-top:10px">
      <div class="field"><label>克重 g</label><input id="food-grams" type="number" min="1" value="100" /></div>
      <div class="field"><label>餐次</label><select id="food-meal">${MEALS.map(m => `<option>${m}</option>`).join('')}</select></div>
    </div>
    <p class="muted" id="food-preview" style="margin-top:10px"></p>`,
    `<button class="btn secondary" data-action="close-modal">取消</button>
     <button class="btn" data-action="save-food">保存记录</button>`);

  const sel = $('#food-sel'), custom = $('#food-custom'), cf = $('#custom-fields');
  const toggle = () => { cf.hidden = !custom.checked; sel.disabled = custom.checked; };
  custom.addEventListener('change', toggle);

  const preview = () => {
    const grams = Number($('#food-grams').value) || 0;
    let base = null;
    if (custom.checked) {
      base = { name: $('#cf-name').value || '自定义食物', state: '包装',
        kcal: Number($('#cf-kcal').value) || 0, protein: Number($('#cf-protein').value) || 0,
        fat: Number($('#cf-fat').value) || 0, carb: Number($('#cf-carb').value) || 0 };
    } else {
      base = FOOD_DB.find(f => f.id === sel.value) || null;
    }
    if (!base || !grams) { $('#food-preview').textContent = ''; return; }
    const kcal = Calc.scale100(base.kcal, grams);
    const pro = Calc.scale100(base.protein, grams), fat = Calc.scale100(base.fat, grams), carb = Calc.scale100(base.carb, grams);
    $('#food-preview').textContent = `估算：${kcal} kcal｜蛋白 ${pro} / 脂肪 ${fat} / 碳水 ${carb} g`;
  };
  [sel, $('#food-grams'), $('#cf-kcal'), $('#cf-protein'), $('#cf-fat'), $('#cf-carb'), $('#cf-name')].forEach(el => el.addEventListener('input', preview));

  document.querySelector('[data-action="save-food"]').addEventListener('click', () => {
    const grams = Number($('#food-grams').value) || 0;
    let base;
    if (custom.checked) {
      base = { name: ($('#cf-name').value || '自定义食物').trim(), state: '包装',
        kcal: Number($('#cf-kcal').value) || 0, protein: Number($('#cf-protein').value) || 0,
        fat: Number($('#cf-fat').value) || 0, carb: Number($('#cf-carb').value) || 0 };
    } else {
      base = FOOD_DB.find(f => f.id === sel.value);
    }
    if (!base) { toast('请选择食物或填写自定义食物'); return; }
    if (!grams) { toast('请填写克重'); return; }
    Store.addFood(p.id, Calc.todayStr(), {
      id: Calc.uid(), name: base.name, state: base.state, grams,
      kcal: Calc.scale100(base.kcal, grams),
      protein: Calc.scale100(base.protein, grams),
      fat: Calc.scale100(base.fat, grams),
      carb: Calc.scale100(base.carb, grams),
      meal: $('#food-meal').value,
    });
    closeModal(); render();
  });
}

/* ---------------- 运动弹窗 ---------------- */
function exerciseModal() {
  const p = Store.getActive();
  const weight = Number(p.settings.weightKg);
  const groups = ['有氧', '力量', '柔韧'].map(cat => {
    const items = EXERCISE_DB.filter(e => e.category === cat);
    return `<optgroup label="${cat}">${items.map(e => `<option value="${e.id}">${esc(e.name)}（${e.met} MET）</option>`).join('')}</optgroup>`;
  }).join('');

  openModal('添加运动', `
    ${!weight ? '<p class="muted" style="color:var(--warn)">当前档案未填体重，无法估算消耗，请先到「①个人档案」填写。</p>' : ''}
    <div class="field"><label>运动项目</label><select id="ex-sel">${groups}</select></div>
    <div class="form-grid" style="margin-top:10px">
      <div class="field"><label>时长（分钟）</label><input id="ex-min" type="number" min="1" value="30" /></div>
      <div class="field"><label>组数（可选）</label><input id="ex-sets" type="number" min="1" /></div>
      <div class="field"><label>次数（可选）</label><input id="ex-reps" type="number" min="1" /></div>
      <div class="field"><label>负荷 kg（可选）</label><input id="ex-load" type="number" step="0.5" /></div>
      <div class="field"><label>RPE（1–10，可选）</label><input id="ex-rpe" type="number" min="1" max="10" step="0.5" /></div>
    </div>
    <p class="muted" id="ex-preview" style="margin-top:10px"></p>`,
    `<button class="btn secondary" data-action="close-modal">取消</button>
     <button class="btn" data-action="save-exercise">保存记录</button>`);

  const sel = $('#ex-sel');
  const preview = () => {
    const ex = EXERCISE_DB.find(x => x.id === sel.value);
    const min = Number($('#ex-min').value) || 0;
    if (!ex || !min || !weight) { $('#ex-preview').textContent = ''; return; }
    const kcal = Calc.exerciseKcal(ex.met, weight, min);
    $('#ex-preview').textContent = `估算消耗：${kcal} kcal（${ex.met} MET × ${weight} kg × ${min} 分钟）`;
  };
  [sel, $('#ex-min')].forEach(el => el.addEventListener('input', preview));
  preview();

  document.querySelector('[data-action="save-exercise"]').addEventListener('click', () => {
    const ex = EXERCISE_DB.find(x => x.id === sel.value);
    const min = Number($('#ex-min').value) || 0;
    if (!ex) { toast('请选择运动项目'); return; }
    if (!min) { toast('请填写时长'); return; }
    if (!weight) { toast('请先在档案中填写体重'); return; }
    Store.addExercise(p.id, Calc.todayStr(), {
      id: Calc.uid(), name: ex.name, category: ex.category, met: ex.met, minutes: min,
      kcal: Calc.exerciseKcal(ex.met, weight, min),
      sets: $('#ex-sets').value || '', reps: $('#ex-reps').value || '', load: $('#ex-load').value || '',
      rpe: $('#ex-rpe').value || '',
    });
    closeModal(); render();
  });
}

/* ---------------- 弹窗 ---------------- */
function openModal(title, bodyHTML, footerHTML) {
  $('#modal-root').innerHTML = `
    <div class="modal-mask"><div class="modal">
      <h3>${title}</h3>
      <div class="modal-body">${bodyHTML}</div>
      <div class="btn-row">${footerHTML || ''}</div>
    </div></div>`;
}
function closeModal() { $('#modal-root').innerHTML = ''; }

/* 非阻塞轻提示（替代原生 alert，避免弹窗阻塞页面） */
function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.style.cssText = 'position:fixed;top:18px;left:50%;transform:translateX(-50%);background:#1f2937;color:#fff;padding:10px 16px;border-radius:10px;z-index:50;font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.2)';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.remove(), 2200);
}

document.addEventListener('DOMContentLoaded', init);
