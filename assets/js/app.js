/* ============================================================
   本草元境 · 交互层（横屏沉浸版 · 整页星图）
   ============================================================ */
'use strict';

/* ---------- 基础工具 ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2300);
}
function escapeHTML(s) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- 语音（TTS / ASR 演示） ---------- */
function speak(text) {
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = 0.92;
    const v = synth.getVoices().find(x => /^zh/i.test(x.lang));
    if (v) u.voice = v;
    synth.speak(u);
  } catch (e) { toast('当前浏览器不支持语音播报'); }
}
function listenOnce(onResult) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('语音输入将在正式版接入（演示）'); return; }
  try {
    const rec = new SR();
    rec.lang = 'zh-CN';
    rec.interimResults = false;
    rec.onresult = e => onResult(e.results[0][0].transcript);
    rec.onerror = () => toast('未听清，请再说一次');
    rec.start();
  } catch (e) { toast('语音输入启动失败（演示）'); }
}
/* ---------- 古风音效（WebAudio 合成，无需音频文件） ---------- */
const Sfx = {
  ctx: null,
  on: store.get('byj_sound', true),
  ensure() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!this.ctx && AC) this.ctx = new AC();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  play(type) {
    if (!this.on) return;
    try {
      this.ensure();
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination);
      if (type === 'wood') { // 木鱼
        o.type = 'sine'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(440, t + 0.12);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.start(t); o.stop(t + 0.2);
      } else if (type === 'star') { // 清铃
        o.type = 'sine'; o.frequency.setValueAtTime(1318.5, t); o.frequency.exponentialRampToValueAtTime(1760, t + 0.06);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        o.start(t); o.stop(t + 0.55);
      } else if (type === 'like') { // 双音
        o.type = 'triangle'; o.frequency.setValueAtTime(659.25, t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.start(t); o.stop(t + 0.3);
      } else if (type === 'gong') { // 成就钟
        o.type = 'sine'; o.frequency.setValueAtTime(196, t); o.frequency.exponentialRampToValueAtTime(98, t + 1.4);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        o.start(t); o.stop(t + 1.7);
      }
    } catch (e) {}
  }
};

/* ---------- 沉浸氛围：漂浮草药粒子 + 金尘 ---------- */
function buildAtmosphere() {
  const glyphs = ['艾', '竹', '蕲', '叶', '草', '药', '参', '✦', '❀'];
  const colors = ['rgba(212,175,106,', 'rgba(92,183,140,', 'rgba(246,239,221,'];
  const box = $('#particles');
  let html = '';
  for (let i = 0; i < 10; i++) {
    const c = colors[i % 3] + (0.2 + Math.random() * 0.35).toFixed(2) + ')';
    const size = 12 + Math.floor(Math.random() * 12);
    const dur = 16 + Math.floor(Math.random() * 18);
    const sway = (Math.random() * 80 - 40).toFixed(0) + 'px';
    html += `<span style="left:${(Math.random() * 100).toFixed(1)}%;font-size:${size}px;color:${c};--sway:${sway};--po:${(0.25 + Math.random() * 0.35).toFixed(2)};animation-duration:${dur}s;animation-delay:${(-Math.random() * 30).toFixed(1)}s">${glyphs[i % glyphs.length]}</span>`;
  }
  box.innerHTML = html;
  const dust = $('#dust');
  let html2 = '';
  for (let i = 0; i < 12; i++) {
    const size = 2 + Math.floor(Math.random() * 3);
    html2 += `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;width:${size}px;height:${size}px;animation-duration:${(2.5 + Math.random() * 4).toFixed(1)}s;animation-delay:${(Math.random() * 4).toFixed(1)}s"></i>`;
  }
  dust.innerHTML = html2;
}

/* ---------- 状态 ---------- */
let currentTab = 'home';
let journeyMode = 'order';
let currentRealm = null;
let realmNavMode = 'order';
let currentGalleryTab = 'all';
let gallerySort = 'hot';
let currentStyle = 'ink';
let chatOpened = false;
let slideIdx = 0;
let slideTimer = null;
let carouselPaused = false;

const doneRealms = () => store.get('byj_done', []);
const litStars = () => store.get('byj_litstars', {});
function markRealmDone(id) {
  const d = doneRealms();
  if (!d.includes(id)) { d.push(id); store.set('byj_done', d); }
  refreshProgress();
  if (d.length >= REALMS.length && !store.get('byj_ach5')) {
    store.set('byj_ach5', true);
    Sfx.play('gong');
    $('#achMask').classList.add('open');
    $('#achMask').setAttribute('aria-hidden', 'false');
  }
}
function lightStar(realmId, idx) {
  const m = litStars();
  const arr = m[realmId] || [];
  if (!arr.includes(idx)) { arr.push(idx); m[realmId] = arr; store.set('byj_litstars', m); }
}

/* ============================================================
   首页 · 动态海报自动轮播主舞台
   ============================================================ */
/* ---------- 首页 · 曲型展示台（主境居中渐虚，点击主境聚焦） ---------- */
let centerIdx = 0;
let selectedRealmId = null;
let coverEls = [];
let dragX = 0, dragStartX = 0, draggingStage = false;
function buildCovers() {
  const stage = $('#coverStage');
  if (!stage) return;
  stage.innerHTML = REALMS.map(r => `
    <article class="cover ${doneRealms().includes(r.id) ? 'done' : ''}" data-id="${r.id}" role="button" aria-label="${r.step} · ${r.name}">
      <div class="cv-inner">
        <img src="${r.poster}" alt="${r.name}" draggable="false" loading="lazy">
        <video src="${r.video}" poster="${r.poster}" muted loop playsinline preload="none"></video>
        <span class="cv-step">${r.step}</span>
        <span class="cv-done">已点亮 ✦</span>
        <span class="cv-name">${r.name}</span>
      </div>
    </article>`).join('');
  coverEls = $$('.cover', stage);
  coverEls.forEach(c => c.addEventListener('click', e => {
    e.stopPropagation();
    if ($('#homeStage').classList.contains('focus')) return;
    const idx = REALMS.findIndex(r => r.id === Number(c.dataset.id));
    if (idx === centerIdx) openFocus(Number(c.dataset.id));
    else { centerIdx = idx; layoutCovers(true); }
  }));
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('.cover')) return;
    draggingStage = true; dragStartX = e.clientX; dragX = 0;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  });
  stage.addEventListener('pointermove', e => {
    if (!draggingStage) return;
    dragX = e.clientX - dragStartX;
    layoutCovers(false);
  });
  const endDrag = () => {
    if (!draggingStage) return;
    draggingStage = false;
    if (Math.abs(dragX) > 60) centerIdx = ((centerIdx - Math.sign(dragX)) % 5 + 5) % 5;
    dragX = 0;
    layoutCovers(true);
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('wheel', e => {
    if ($('#homeStage').classList.contains('focus')) return;
    e.preventDefault();
    centerIdx = ((centerIdx + (e.deltaY > 0 ? 1 : -1)) % 5 + 5) % 5;
    dragX = 0;
    layoutCovers(true);
  }, { passive: false });
  layoutCovers(false);
}
function layoutCovers(anim) {
  const stage = $('#coverStage');
  if (!stage || !coverEls.length) return;
  const W = stage.clientWidth;
  const mobile = W < 820;
  const spread = mobile ? W * 0.17 : Math.min(W * 0.19, 320);
  coverEls.forEach((c, i) => {
    let rel = ((i - centerIdx) % 5 + 5) % 5;
    if (rel > 2) rel -= 5;
    const far = Math.abs(rel);
    if (!anim) c.style.transition = 'none';
    else c.style.transition = '';
    c.style.pointerEvents = '';
    c.style.zIndex = 10 - far;
    c.style.setProperty('--x', (rel * spread + dragX * 0.6) + 'px');
    c.style.setProperty('--y', (far * far * 14) + 'px');
    c.style.setProperty('--z', (-far * 150) + 'px');
    c.style.setProperty('--ry', (-rel * 16) + 'deg');
    c.style.setProperty('--op', far === 0 ? 1 : (far === 1 ? 0.72 : 0.45));
    c.style.setProperty('--fade', far === 0 ? 0 : (far === 1 ? 0.3 : 0.55));
    c.style.setProperty('--d', (i * 0.65) + 's');
    // 只有主封面播放动态海报，两侧暂停并释放资源
    const v = $('video', c);
    if (v) {
      const allowVideo = true; // 恢复原版：主封面视频无条件自动播放（静音循环）
      if (far === 0 && allowVideo && !(navigator.connection && navigator.connection.saveData)) {
        v.preload = 'auto';
        v.play().catch(() => {});
      } else {
        v.pause();
        v.preload = 'none';
      }
    }
    c.classList.toggle('main', far === 0);
  });
}
function openFocus(id) {
  selectedRealmId = id;
  const r = REALMS.find(x => x.id === id);
  if (!r) return;
  const hs = $('#homeStage');
  hs.classList.add('focus');
  coverEls.forEach(c => c.classList.toggle('main', Number(c.dataset.id) === id));
  $('#heroInfo').innerHTML = `
    <span class="hi-step">${r.step} · ${r.classic}</span>
    <h1>${r.name}</h1>
    <p class="hi-tagline">—— ${r.tagline} ——</p>
    <div class="hi-tags">
      <span class="hi-tag herb">${r.herb === '归一' ? '五境归一' : '蕲春四宝 · ' + r.herb}</span>
      <span class="hi-tag">${r.phase}</span>
    </div>
    <p class="hi-intro">${r.intro}</p>`;
  $('#realmIntro').classList.add('open');
  $('#realmIntro').setAttribute('aria-hidden', 'false');
}
function closeIntro() {
  $('#realmIntro').classList.remove('open');
  $('#realmIntro').setAttribute('aria-hidden', 'true');
  const hs = $('#homeStage');
  if (hs.classList.contains('focus')) {
    hs.classList.remove('focus');
    coverEls.forEach(c => c.classList.remove('main'));
    dragX = 0;
    layoutCovers(true);
  }
}
function pauseCarousel() {}
function resumeCarousel() {}

/* ---------- 五境总览 ---------- */
function overviewCardHTML(r) {
  const done = doneRealms().includes(r.id);
  return `
    <article class="overview-card ${done ? 'done' : ''}" data-realm="${r.id}" role="button">
      <img src="${r.poster}" alt="${r.step} · ${r.name}" loading="lazy">
      <div class="ov-shade"></div>
      <span class="ov-step">${r.step}</span>
      <span class="ov-done">已点亮 ✦</span>
      <div class="ov-info">
        <b>${r.name}</b>
        <span>${r.herb} · ${r.phase}</span>
      </div>
    </article>`;
}
function renderOverview() {
  const home = $('#overview');
  if (home) home.innerHTML = REALMS.map(overviewCardHTML).join('');
  const realmBox = $('#overviewRealm');
  if (realmBox) realmBox.innerHTML = REALMS.map(overviewCardHTML).join('');
  $$('#overview .overview-card, #overviewRealm .overview-card').forEach(card => {
    card.addEventListener('click', () => openRealm(Number(card.dataset.realm), journeyMode));
  });
}

/* ---------- 进度 ---------- */
function refreshProgress() {
  const done = doneRealms();
  const pct = (done.length / REALMS.length) * 100;
  const pb = $('#pbBar2');
  if (pb) pb.style.width = pct + '%';
  const pb2 = $('#pbDone2');
  if (pb2) pb2.textContent = done.length;
  const tn = $('#tnDone');
  if (tn) tn.textContent = done.length + '/5';
  const sr = $('#statRealm');
  if (sr) sr.textContent = done.length + '/5';
  $$('.overview-card').forEach(card => {
    card.classList.toggle('done', done.includes(Number(card.dataset.realm)));
  });
}

/* ---------- Tab 切换 ---------- */
function switchTab(tab) {
  Sfx.play('wood');
  currentTab = tab;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + tab));
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  if (tab === 'gallery') renderGallery();
  if (tab === 'me') renderMeStats();
  if (tab === 'home' || tab === 'realm') refreshProgress();
  window.scrollTo({ top: 0 });
}
$('#tabbar').addEventListener('click', e => {
  const btn = e.target.closest('.tab');
  if (btn) switchTab(btn.dataset.tab);
});
$$('.topnav button[data-tab]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

/* ---------- 模式切换（顺序 / 自由） ---------- */
function setJourneyMode(mode) {
  journeyMode = mode;
  ['#modeSwitch', '#modeSwitch2'].forEach(s => {
    const box = $(s);
    if (box) $$('button', box).forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  });
  toast(mode === 'order' ? '已切换：顺序体验（沿医圣人生轨迹）' : '已切换：自由探索（任选一境进入）');
}
$$('#modeSwitch button, #modeSwitch2 button').forEach(b =>
  b.addEventListener('click', () => setJourneyMode(b.dataset.mode)));

/* ============================================================
   五境体验页 = 整页星图（封面后缩 · 群星浮现 · 光芒相连）
   ============================================================ */
const STAR_META = {
  '成长': { color: '#d9b25f' },
  '本草': { color: '#5cb78c' },
  '典故': { color: '#d06a52' },
  '典籍': { color: '#7fb3d5' }
};
const STAR_SVG = p => `<svg viewBox="0 0 24 24" style="color:${p}"><path d="M12 2 14.7 9.3 22 12 14.7 14.7 12 22 9.3 14.7 2 12 9.3 9.3Z" fill="currentColor"/></svg>`;
const PLAY_SVG = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';

function openRealm(id, navMode, fromHome) {
  Sfx.play('wood');
  currentRealm = id;
  realmNavMode = navMode || 'order';
  markRealmDone(id);
  const r = REALMS.find(x => x.id === id);
  if (!r) return;
  const prev = REALMS.find(x => x.id === id - 1);
  const next = REALMS.find(x => x.id === id + 1);
  const page = $('#realmPage');
  page.innerHTML = `
    <div class="realm-space" id="realmSpace">
      <div class="realm-stars" id="realmStars" aria-hidden="true"></div>
      <div class="realm-clouds" id="realmClouds" aria-hidden="true"></div>
      <div class="realm-top">
        <button class="icon-btn" id="btnRealmBack" aria-label="返回">
          <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <div class="rt-title">
          <h2>${r.name}</h2>
          <p>${r.step} · ${r.phase}</p>
          <p class="rt-tagline">—— ${r.tagline} ——</p>
        </div>
        <div class="rt-actions">
          <button class="top-mini-btn" id="btnRealmPlay">${PLAY_SVG} 动态海报</button>
          <button class="top-mini-btn" id="btnRealmLore">卷宗</button>
        </div>
      </div>
      <svg class="chain-lines" id="chainLines"></svg>
      <div class="chain-cover-big" id="chainCover" title="点击播放动态海报">
        <img src="${r.poster}" alt="${r.name}封面">
        <span>${r.step} · ${r.name}</span>
        <i class="play-badge">${PLAY_SVG}</i>
      </div>
      <p class="realm-hint">✦ 群星浮现 —— 每一颗星，都是李时珍的一段故事，点击星辰聆听 ✦</p>
    </div>
    <div class="realm-nav">
      ${realmNavMode === 'order'
        ? `<button id="btnRealmPrev" ${prev ? '' : 'disabled'}>‹ 上一境</button>
           <button class="solid" id="btnRealmComplete">完成本境 ✓</button>
           <button id="btnRealmNext" ${next ? '' : 'disabled'}>下一境 ›</button>`
        : `<button class="solid" id="btnRealmAll">返回五境总览</button>`}
    </div>`;
  page.classList.add('open');
  page.setAttribute('aria-hidden', 'false');
  pauseCarousel();

  $('#btnRealmBack').addEventListener('click', closeRealm);
  $('#btnRealmPlay').addEventListener('click', () => openVideo(r.video, r.step + ' · ' + r.name + '（动态海报）'));
  $('#chainCover').addEventListener('click', () => openVideo(r.video, r.step + ' · ' + r.name + '（动态海报）'));
  $('#btnRealmLore').addEventListener('click', () => openTextModal(
    r.step + ' · ' + r.name + ' · 卷宗',
    '【题词】' + r.tagline + '\n\n【人生境界】' + r.life + '\n\n【本草故事】' + r.herbStory,
    true
  ));
  const prevBtn = $('#btnRealmPrev'), nextBtn = $('#btnRealmNext');
  if (prevBtn) prevBtn.addEventListener('click', () => openRealm(id - 1, 'order'));
  if (nextBtn) nextBtn.addEventListener('click', () => openRealm(id + 1, 'order'));
  const completeBtn = $('#btnRealmComplete');
  if (completeBtn) completeBtn.addEventListener('click', () => {
    markRealmDone(id);
    toast('本境体验完成，星辰已点亮');
    if (next) openRealm(id + 1, 'order');
  });
  const allBtn = $('#btnRealmAll');
  if (allBtn) allBtn.addEventListener('click', () => { closeRealm(); switchTab('realm'); });

  /* 入场：封面后缩 → 星图展开 */
  const space = $('#realmSpace');
  if (fromHome) space.classList.add('from-home');
  spawnStars(space);
  spawnClouds(space);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    space.classList.add('settled');
    buildConstellation(space, r);
  }));
}
/* 夜空繁星：随机散布的发光星点，各自闪烁 */
function spawnStars(space) {
  const box = $('#realmStars', space);
  if (!box) return;
  const kinds = ['tw-a', 'tw-b', 'tw-c'];
  let html = '';
  for (let i = 0; i < 46; i++) {
    const s = (2 + Math.random() * 2.6).toFixed(1);
    html += `<i class="${kinds[i % 3]}" style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;width:${s}px;height:${s}px;animation-delay:${(Math.random() * 4).toFixed(1)}s"></i>`;
  }
  box.innerHTML = html;
}
/* 宣纸主题流云（右→左漂移） */
function spawnClouds(space) {
  const box = $('#realmClouds', space);
  if (!box) return;
  let html = '';
  for (let i = 0; i < 5; i++) {
    const w = 340 + Math.random() * 260;
    html += `<i style="--cw:${w.toFixed(0)}px;--ch:${(44 + Math.random() * 40).toFixed(0)}px;--ct:${(8 + Math.random() * 78).toFixed(0)}%;--cd:${(36 + Math.random() * 26).toFixed(1)}s;--cdl:${(-Math.random() * 40).toFixed(1)}s;--co:${(0.5 + Math.random() * 0.35).toFixed(2)}"></i>`;
  }
  box.innerHTML = html;
}
function closeRealm() {
  const page = $('#realmPage');
  page.classList.remove('open');
  page.setAttribute('aria-hidden', 'true');
  refreshProgress();
  const hs = $('#homeStage');
  if (hs) {
    hs.classList.remove('entering', 'focus');
    if (currentTab === 'home' && coverEls.length) {
      dragX = 0;
      layoutCovers(true);
    }
  }
  if (currentTab === 'home') resumeCarousel();
}

/* ---- 星图构建：群星相连、光芒汇聚封面 ---- */
let constellationResizeHandler = null;
function buildConstellation(space, realm) {
  const lit = (litStars()[realm.id] || []);
  const build = () => {
    const W = space.clientWidth, H = space.clientHeight;
    if (W < 60 || H < 200) { setTimeout(build, 120); return; }
    const cx = W / 2, cy = H * 0.45;   // 封面中心
    const rx = W * 0.40, ry = H * 0.335;
    const n = realm.stories.length;
    const svg = $('#chainLines');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = [];
    const startA = (-150 * Math.PI) / 180, endA = (75 * Math.PI) / 180;
    realm.stories.forEach((s, i) => {
      const angle = startA + ((endA - startA) * i) / Math.max(1, n - 1);
      const rad = 0.9 + ((i * 37) % 21) / 100;
      let x = cx + Math.cos(angle) * rx * rad;
      let y = cy + Math.sin(angle) * ry * rad;
      x = Math.min(W - 84, Math.max(84, x));
      y = Math.min(H - 150, Math.max(108, y));
      pts.push({ x, y });
    });
    let paths = '';
    // 星与星相连（星链）
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      paths += `<path class="ring" pathLength="1" d="M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2 - 18).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}" style="animation-delay:${(0.35 + i * 0.12).toFixed(2)}s"></path>`;
    }
    // 星与封面相连（光芒汇聚）
    realm.stories.forEach((s, i) => {
      const p = pts[i];
      const isLit = lit.includes(i);
      const mx = (cx + p.x) / 2, my = (cy + p.y) / 2;
      paths += `<path class="${isLit ? 'lit' : ''}" pathLength="1" d="M ${cx.toFixed(1)} ${cy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}" style="animation-delay:${(0.25 + i * 0.14).toFixed(2)}s"></path>`;
    });
    svg.innerHTML = paths;
    let starsHtml = '';
    realm.stories.forEach((s, i) => {
      const p = pts[i];
      const meta = STAR_META[s.type] || STAR_META['成长'];
      const isLit = lit.includes(i);
      starsHtml += `
        <div class="chain-star ${isLit ? 'lit' : ''}" data-star="${i}" role="button"
             style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;--star-color:${meta.color};--star-glow:${meta.color}88;animation-delay:${(0.55 + i * 0.16).toFixed(2)}s">
          <span class="star-core">${STAR_SVG(meta.color)}<i class="star-type" style="background:${meta.color}">${s.type}</i></span>
          <span class="star-label">${s.title}</span>
        </div>`;
    });
    space.insertAdjacentHTML('beforeend', starsHtml);
    $$('.chain-star', space).forEach(star => {
      star.addEventListener('click', () => {
        const s = realm.stories[Number(star.dataset.star)];
        openStarModal(realm, s, Number(star.dataset.star));
      });
    });
  };
  build();
  if (constellationResizeHandler) window.removeEventListener('resize', constellationResizeHandler);
  constellationResizeHandler = () => {
    if (!$('#realmPage').classList.contains('open')) return;
    $('#chainLines').innerHTML = '';
    $$('#realmPage .chain-star').forEach(el => el.remove());
    build();
  };
  window.addEventListener('resize', constellationResizeHandler);
}

/* ---------- 故事星弹窗 ---------- */
function openStarModal(r, s, idx) {
  const meta = STAR_META[s.type] || STAR_META['成长'];
  $('#starType').textContent = r.step + ' · ' + s.type + '故事';
  $('#starType').style.background = meta.color;
  $('#starTitle').textContent = s.title;
  $('#starText').textContent = s.text;
  $('#starMask').classList.add('open');
  $('#starMask').setAttribute('aria-hidden', 'false');
  lightStar(r.id, idx);
  Sfx.play('star');
  const node = $(`#realmPage .chain-star[data-star="${idx}"]`);
  if (node) node.classList.add('lit');
  const paths = $$('#chainLines path');
  const spokeIdx = r.stories.length - 1 + idx; // 先星链后光芒
  if (paths[spokeIdx]) paths[spokeIdx].classList.add('lit');
  if (currentTab === 'me') renderMeStats();
}
function closeStarModal() {
  $('#starMask').classList.remove('open');
  $('#starMask').setAttribute('aria-hidden', 'true');
}
$('#starMask').addEventListener('click', e => { if (e.target === e.currentTarget) closeStarModal(); });
$('#btnStarClose').addEventListener('click', closeStarModal);
$('#btnStarSpeak').addEventListener('click', () => speak($('#starText').textContent));

/* ---------- 视频弹窗 ---------- */
function openVideo(src, caption) {
  const v = $('#modalVideo');
  v.src = src;
  $('#videoCaption').textContent = caption;
  $('#videoMask').classList.add('open');
  $('#videoMask').setAttribute('aria-hidden', 'false');
  v.play().catch(() => {});
  pauseCarousel();
}
function closeVideo() {
  const v = $('#modalVideo');
  v.pause();
  v.removeAttribute('src');
  $('#videoMask').classList.remove('open');
  $('#videoMask').setAttribute('aria-hidden', 'true');
  if (currentTab === 'home' && !$('#realmPage').classList.contains('open')) resumeCarousel();
}
$('#btnVideoClose').addEventListener('click', closeVideo);
$('#videoMask').addEventListener('click', e => { if (e.target === e.currentTarget) closeVideo(); });

/* ============================================================
   AI 李时珍对话
   ============================================================ */
function matchKB(text) {
  // 数字境次归一（"第1境"→"第一境"）
  const t = text.toLowerCase().replace(/第\s*([一二三四五1-5])\s*境/g, (m, n) => {
    const map = { '一': 0, '二': 1, '三': 2, '四': 3, '五': 4, '1': 0, '2': 1, '3': 2, '4': 3, '5': 4 };
    return '第' + '一二三四五'[map[n]] + '境';
  });
  let best = null, bestScore = 0, bestLen = 0;
  for (const entry of KB) {
    let score = 0, mLen = 0;
    for (const k of entry.keys) {
      if (t.includes(k)) { score += k.length >= 3 ? 3 : 1; mLen += k.length; }
    }
    if (score > bestScore || (score === bestScore && mLen > bestLen)) {
      bestScore = score; bestLen = mLen; best = entry;
    }
  }
  return best;
}
function pushMsg(html, cls) {
  const body = $('#chatBody');
  const div = document.createElement('div');
  div.className = 'msg ' + cls;
  div.innerHTML = cls === 'ai'
    ? '<img class="msg-avatar" src="assets/img/li-avatar.jpg" alt="李时珍">' +
      '<div class="msg-body">' + html + '</div>'
    : html;
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
  return div;
}
function aiReplyHTML(entry) {
  let html = escapeHTML(entry.reply);
  if (entry.jump) html += `<span class="jump-card">${entry.jump.label}<button data-jump="${entry.jump.kind}:${entry.jump.id}">前往 ›</button></span>`;
  if (entry.health) html += '<span class="disclaimer-line">※ 内容仅供参考，不构成医疗建议</span>';
  return html;
}
const chatHistory = [];
/* 云端中转（方案B）：Cloudflare Worker + 智谱免费模型。部署后把 Worker 地址填到下面 */
const CLOUD_WORKER_URL = 'https://1564702224-9g45jlmy8h.ap-guangzhou.tencentscf.com';
function askCloud(text) {
  if (!CLOUD_WORKER_URL) return Promise.resolve(null);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  return fetch(CLOUD_WORKER_URL + '/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: text, history: chatHistory }),
    signal: ctrl.signal
  })
    .then(r => r.json())
    .then(d => { clearTimeout(timer); return (d && d.ok && d.reply) ? d.reply : null; })
    .catch(() => { clearTimeout(timer); return null; });
}
function sendChat(text) {
  text = (text || '').trim();
  if (!text) return;
  pushMsg(escapeHTML(text), 'user');
  const typing = pushMsg('<span class="typing"><i></i><i></i><i></i></span>', 'ai');

  /* 三层递进：本地AI服务(配Key) → 免费大模型 → 本地知识库兜底 */
  const localFallback = () => {
    const entry = matchKB(text);
    pushMsg(entry ? aiReplyHTML(entry) : escapeHTML(KB_FALLBACK), 'ai');
    return entry ? entry.reply : KB_FALLBACK;
  };
  const remember = reply => {
    chatHistory.push({ role: 'user', content: text });
    chatHistory.push({ role: 'assistant', content: reply });
  };
  const showReply = (reply, entry) => {
    const div = pushMsg('<span class="tw"></span>', 'ai');
    const tw = div.querySelector('.tw');
    if (!tw) { pushMsg(escapeHTML(reply), 'ai'); return; }
    let i = 0;
    const step = Math.max(1, Math.round(reply.length / 70));
    const timer = setInterval(() => {
      i += step;
      const cb = $('#chatBody');
      if (i >= reply.length) {
        clearInterval(timer);
        tw.textContent = reply;
        tw.classList.add('done');
        const body = div.querySelector('.msg-body');
        if (body) {
          if (entry && entry.jump) body.insertAdjacentHTML('beforeend', jumpCardHTML(entry.jump));
          body.insertAdjacentHTML('beforeend', '<span class="disclaimer-line">※ 内容仅供参考，不构成医疗建议</span>');
        }
      } else {
        tw.textContent = reply.slice(0, i);
      }
      if (cb) cb.scrollTop = cb.scrollHeight;
    }, 24);
  };

  (async () => {
    let reply = null;
    // ① 本地 AI 服务（启动AI服务.bat 且已配 Key 时最优）
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: chatHistory })
      });
      const ct = r.headers.get('Content-Type') || '';
      if (ct.includes('json')) {
        const data = await r.json();
        if (data && data.ok && data.reply) reply = data.reply;
      }
    } catch (err) { /* 无本地服务则跳过 */ }
    // ② 云端中转（Cloudflare Worker + 智谱免费模型，公网零成本）
    if (!reply) reply = await askCloud(text);
    typing.remove();
    if (reply) {
      showReply(reply, matchKB(text));
      remember(reply);
    } else {
      remember(localFallback());
    }
  })();
}
/* 快捷提问：每次打开随机取 4 条展示 */
function renderChatChips() {
  const box = $('#chatChips');
  if (!box || typeof CHAT_CHIPS === 'undefined') return;
  const pool = CHAT_CHIPS.slice();
  let html = '';
  for (let i = 0; i < 4 && pool.length; i++) {
    const j = Math.floor(Math.random() * pool.length);
    html += `<button class="chip">${pool.splice(j, 1)[0]}</button>`;
  }
  box.innerHTML = html;
}
function openChat() {
  Sfx.play('wood');
  $('#chatPanel').classList.add('open');
  $('#chatPanel').setAttribute('aria-hidden', 'false');
  renderChatChips();
  if (!chatOpened) {
    chatOpened = true;
    pushMsg('贫道李时珍，在此候教。本草功效、养生之道、医圣生平，皆可相问。请讲。', 'ai');
  }
  pauseCarousel();
  setTimeout(() => $('#chatInput').focus(), 350);
}
function closeChat() {
  $('#chatPanel').classList.remove('open');
  $('#chatPanel').setAttribute('aria-hidden', 'true');
  if (currentTab === 'home' && !$('#realmPage').classList.contains('open')) resumeCarousel();
}
/* ---------- AI 李时珍 · 桌面宠物（轻点对话 / 长按拖动） ---------- */
(function () {
  const pet = $('#petLi');
  if (!pet) return;
  const saved = store.get('byj_pet_pos', null);
  const PAD = 6;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  if (saved && typeof saved.left === 'number') {
    pet.style.left = clamp(saved.left, PAD, window.innerWidth - 80 - PAD) + 'px';
    pet.style.top = clamp(saved.top, PAD, window.innerHeight - 120 - PAD) + 'px';
  }
  let pressed = false, moved = false, dragging = false;
  let sx = 0, sy = 0, ox = 0, oy = 0;
  pet.addEventListener('pointerdown', e => {
    petAct = Date.now();
    pet.classList.remove('docked-l', 'docked-r');
    pressed = true; moved = false; dragging = false;
    sx = e.clientX; sy = e.clientY;
    const r = pet.getBoundingClientRect();
    ox = r.left; oy = r.top;
    try { pet.setPointerCapture(e.pointerId); } catch (err) {}
  });
  pet.addEventListener('pointermove', e => {
    if (!pressed) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.hypot(dx, dy) > 6) moved = true;
    if (moved) {
      dragging = true;
      pet.classList.add('dragging');
      pet.style.left = clamp(ox + dx, PAD, window.innerWidth - 80 - PAD) + 'px';
      pet.style.top = clamp(oy + dy, PAD, window.innerHeight - 120 - PAD) + 'px';
    }
  });
  function release() {
    if (!pressed) return;
    petAct = Date.now();
    pressed = false;
    if (dragging) {
      dragging = false;
      pet.classList.remove('dragging');
      pet.classList.add('drop');
      setTimeout(() => pet.classList.remove('drop'), 420);
      store.set('byj_pet_pos', { left: parseFloat(pet.style.left), top: parseFloat(pet.style.top) });
      showQuote();
    } else if (!moved) {
      pet.classList.add('happy');
      setTimeout(() => pet.classList.remove('happy'), 700);
      openChat();
    }
  }
  pet.addEventListener('pointerup', release);
  pet.addEventListener('pointercancel', release);
  pet.addEventListener('click', e => e.preventDefault()); // 防 click 重复触发
  pet.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openChat(); }
  });
  /* 随机医者语录气泡 */
  const PET_QUOTES = ['君安否？', '久坐伤身，起身走走', '今日宜饮一盏清茶', '《本草纲目》，草木万千', '养生之道，贵在日常', '有什么想问贫道的？'];
  let qTimer = null;
  const showQuote = () => {
    const q = $('#petQuote');
    if (!q) return;
    q.textContent = PET_QUOTES[Math.floor(Math.random() * PET_QUOTES.length)];
    q.classList.add('show');
    clearTimeout(qTimer);
    qTimer = setTimeout(() => q.classList.remove('show'), 4000);
  };
  setInterval(() => {
    if (!pet.classList.contains('docked-l') && !pet.classList.contains('docked-r') && !pet.classList.contains('dragging')) showQuote();
  }, 45000);
  // 空闲 9 秒自动侧身藏半身，点击再出来
  let petAct = Date.now();
  setInterval(() => {
    const busy = $('#chatPanel').classList.contains('open') || $('#realmPage').classList.contains('open');
    if (busy || pet.classList.contains('dragging')) return;
    if (!pet.classList.contains('docked-l') && !pet.classList.contains('docked-r') &&
        Date.now() - petAct > 9000) {
      const r = pet.getBoundingClientRect();
      pet.classList.add(r.left + r.width / 2 < window.innerWidth / 2 ? 'docked-l' : 'docked-r');
    }
  }, 2000);
  // 横竖屏切换时，把桌宠拉回可视区（防止坐标留在屏幕外）
  const keepVisible = () => {
    const r = pet.getBoundingClientRect();
    pet.style.left = clamp(r.left, PAD, window.innerWidth - pet.offsetWidth - PAD) + 'px';
    pet.style.top = clamp(r.top, PAD, window.innerHeight - pet.offsetHeight - PAD) + 'px';
    pet.style.bottom = 'auto';
  };
  window.addEventListener('resize', keepVisible);
  window.addEventListener('orientationchange', keepVisible);
})();
$('#btnCloseChat').addEventListener('click', closeChat);
$('#btnSend').addEventListener('click', () => {
  const inp = $('#chatInput');
  sendChat(inp.value);
  inp.value = '';
});
$('#chatInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnSend').click(); });
$('#chatChips').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (chip) sendChat(chip.textContent);
});
$('#btnChipRefresh').addEventListener('click', () => {
  renderChatChips();
  Sfx.play('wood');
});
$('#chatBody').addEventListener('click', e => {
  const btn = e.target.closest('[data-jump]');
  if (!btn) return;
  const [kind, id] = btn.dataset.jump.split(':');
  closeChat();
  if (kind === 'realm') openRealm(Number(id), 'order');
  else switchTab(id);
});
$('#btnMicChat').addEventListener('click', () => {
  const btn = $('#btnMicChat');
  btn.classList.add('listening');
  listenOnce(txt => {
    btn.classList.remove('listening');
    $('#chatInput').value = txt;
    sendChat(txt);
  });
  setTimeout(() => btn.classList.remove('listening'), 5000);
});

/* ============================================================
   AI 共创工坊
   ============================================================ */
const STYLE_INFO = {
  ink: { name: '水墨风', img: 'assets/img/posters/jing4.jpg' },
  q: { name: '国潮Q版', img: 'assets/img/comics/comic2.jpg' },
  green: { name: '青绿山水', img: 'assets/img/posters/jing3.jpg' },
  herb: { name: '蕲春四宝', img: 'assets/img/posters/jing5.jpg' }
};
$('#styleChips').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  currentStyle = chip.dataset.style;
  $$('.chip', $('#styleChips')).forEach(c => c.classList.toggle('on', c === chip));
});
$('#btnMicCreate').addEventListener('click', () => {
  const btn = $('#btnMicCreate');
  btn.classList.add('listening');
  listenOnce(txt => {
    btn.classList.remove('listening');
    $('#promptInput').value = txt;
  });
  setTimeout(() => btn.classList.remove('listening'), 5000);
});
function renderMyWorks() {
  const works = store.get('byj_myworks', []);
  const grid = $('#myWorks');
  if (!grid) return;
  if (!works.length) {
    grid.innerHTML = '<p style="grid-column:1/-1;font-size:13px;color:rgba(240,235,220,.45);padding:12px 2px">暂无作品，快去上方生成你的专属李时珍吧</p>';
    return;
  }
  grid.innerHTML = works.map(w => `
    <div class="work">
      <img src="${w.img}" alt="${w.title}">
      <div class="work-info">
        <div class="work-title">${w.title}</div>
        <div class="work-author">我的共创 · ${w.time}</div>
      </div>
    </div>`).join('');
}
/* 本地"本草字画"生成：风格底图 + 立绘 + 印章 + 题字 → 一张可保存的成品 */
function buildScrollArt(styleKey, prompt, cb) {
  const W = 800, H = 1000;
  const info = STYLE_INFO[styleKey];
  const tintMap = { ink: 'rgba(16,26,22,.24)', q: 'rgba(255,205,120,.14)', green: 'rgba(46,120,92,.16)', herb: 'rgba(150,110,50,.14)' };
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const load = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  Promise.all([load(info.img), load('assets/img/pet-lishizhen.png')]).then(([bg, pet]) => {
    if (bg) {
      const s = Math.max(W / bg.width, H / bg.height);
      const w = bg.width * s, h = bg.height * s;
      ctx.drawImage(bg, (W - w) / 2, (H - h) / 2, w, h);
    } else { ctx.fillStyle = '#f6efdd'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = tintMap[styleKey] || 'rgba(0,0,0,.1)';
    ctx.fillRect(0, 0, W, H);
    if (pet) {
      const pw = Math.min(W * 0.55, 440);
      const ph = pet.height ? pw * pet.height / pet.width : pw * 1.2;
      ctx.drawImage(pet, (W - pw) / 2, 70, pw, ph);
    }
    ctx.fillStyle = '#b3402f';
    ctx.fillRect(W - 116, 36, 76, 76);
    ctx.fillStyle = '#f6efdd';
    ctx.font = '46px "Kaiti SC","STKaiti","KaiTi",serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('蕲', W - 78, 76);
    ctx.fillStyle = '#2b2110';
    ctx.font = 'bold 42px "Kaiti SC","STKaiti","KaiTi",serif';
    ctx.fillText('李时珍 · ' + info.name, W / 2, H - 200);
    const text = prompt ? prompt.slice(0, 60) : '寻圣五境 · 本草元境';
    ctx.font = '24px "Kaiti SC","STKaiti","KaiTi",serif';
    ctx.fillStyle = 'rgba(43,33,16,.85)';
    const lines = [];
    let t = '';
    for (const ch of text) {
      if (ctx.measureText(t + ch).width > W - 110) { lines.push(t); t = ch; } else t += ch;
    }
    if (t) lines.push(t);
    lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, W / 2, H - 140 + i * 36));
    cb(cv.toDataURL('image/jpeg', 0.86));
  });
}
$('#btnGenerate').addEventListener('click', () => {
  const prompt = $('#promptInput').value.trim();
  const info = STYLE_INFO[currentStyle];
  const stage = $('#genStage');
  const steps = ['研墨中…', '泼墨挥毫…', '钤印落款…'];
  stage.innerHTML = `<div class="gen-loading"><span class="brush"></span><p>${steps[0]}</p></div>`;
  let i = 1;
  const timer = setInterval(() => { const p = $('p', stage); if (p) p.textContent = steps[i % steps.length]; i++; }, 700);
  setTimeout(() => {
    clearInterval(timer);
    buildScrollArt(currentStyle, prompt, dataUrl => {
      const title = '李时珍 · ' + info.name + '（AI 字画）';
      stage.innerHTML = `
        <div class="gen-result">
          <img src="${dataUrl}" alt="${title}">
          <div class="gr-info">
            <b>${title}</b>
            <p>灵感：${prompt ? escapeHTML(prompt.slice(0, 60)) : '（未填写描述，按「' + info.name + '」风格演绎）'}<br>
            本地生成 · 正式版将接入文生图 API，作品先审后发</p>
          </div>
          <div class="gr-actions">
            <button id="btnGenSave">保存到我的作品</button>
            <button class="solid" id="btnGenSubmit">投稿到展示厅</button>
          </div>
        </div>`;
      $('#btnGenSave').addEventListener('click', () => {
        const works = store.get('byj_myworks', []);
        works.unshift({ img: dataUrl, title: title, time: new Date().toLocaleDateString('zh-CN') });
        store.set('byj_myworks', works.slice(0, 20));
        renderMyWorks(); renderMeStats();
        toast('已保存到我的作品');
      });
      $('#btnGenSubmit').addEventListener('click', () => {
        const ups = store.get('byj_uploads', []);
        ups.unshift({ id: 'u' + Date.now(), type: 'poster', typeTag: 'AI字画', img: dataUrl, title: title, desc: prompt || 'AI 共创字画', author: '寻圣客', extra: 'AI 共创 · 先审后发（演示）', baseLikes: 0, baseVotes: 0 });
        store.set('byj_uploads', ups.slice(0, 12));
        renderGallery(); renderMeStats();
        toast('已投稿到展示厅');
      });
    });
  }, 1900);
});

/* ============================================================
   作品展示厅
   ============================================================ */
function buildWorks() {
  const posterWorks = REALMS.map(r => ({
    id: 'p' + r.id, type: 'poster', typeTag: '海报',
    img: r.poster, title: r.step + ' · ' + r.name + '（静态海报）',
    desc: r.tagline + '。' + r.phase + '，' + r.classic,
    author: '本草元境团队', extra: '元宇宙设计周校级选拔赛 · 三等奖',
    baseLikes: 180 + r.id * 37, baseVotes: 40 + r.id * 9
  }));
  const videoWorks = REALMS.map(r => ({
    id: 'v' + r.id, type: 'video', typeTag: '动态海报',
    img: r.poster, video: r.video,
    title: r.step + ' · ' + r.name + '（动态海报）',
    desc: r.tagline + '。' + r.phase,
    author: '本草元境团队', extra: '五境动态海报 · 点击播放',
    baseLikes: 210 + r.id * 41, baseVotes: 52 + r.id * 11
  }));
  const comicWorks = COMICS.map(c => ({
    id: c.id, type: 'comic', typeTag: '漫画',
    img: c.img, title: c.title, desc: c.desc,
    author: '王绍康 · 汉语言2505班', extra: '《医圣的跨时空救援》· AI健康科普漫画赛道 · ' + c.topic,
    baseLikes: [328, 512, 276, 305, 447][COMICS.indexOf(c)],
    baseVotes: [96, 141, 74, 88, 120][COMICS.indexOf(c)]
  }));
  const docWorks = [{
    id: 'd1', type: 'doc', typeTag: '文档',
    title: '医圣的跨时空救援 · 系列漫画讲解图',
    desc: '《医圣的跨时空救援》系列漫画的完整讲解图（PDF），含五话科普内容。',
    author: '王绍康 · 汉语言2505班',
    pdf: 'assets/docs/医圣的跨时空救援-系列漫画讲解图.pdf',
    baseLikes: 96, baseVotes: 28
  }];
  return [...comicWorks, ...posterWorks, ...videoWorks, ...docWorks, ...store.get('byj_uploads', [])];
}
function workCounts(w) {
  const liked = store.get('byj_likes', {}), voted = store.get('byj_votes', {});
  return {
    likes: w.baseLikes + (liked[w.id] ? 1 : 0),
    votes: w.baseVotes + (voted[w.id] ? 1 : 0),
    liked: !!liked[w.id], voted: !!voted[w.id]
  };
}
function renderRank() {
  const works = buildWorks().filter(w => w.type !== 'doc');
  const sorted = [...works].sort((a, b) => {
    const ca = workCounts(a), cb = workCounts(b);
    return (cb.likes + cb.votes) - (ca.likes + ca.votes);
  }).slice(0, 3);
  const medals = ['🥇', '🥈', '🥉'];
  $('#rankCard').innerHTML = `
    <h3>人气榜单 · 月度</h3>
    <div class="rank-list">
      ${sorted.map((w, i) => `
        <div class="rank-item" data-work="${w.id}">
          <img src="${w.img}" alt="${w.title}">
          <span class="medal">${medals[i]}</span>
          <div class="rk-name">${w.title.split('（')[0]}</div>
          <div class="rk-votes">🔥 ${workCounts(w).likes + workCounts(w).votes}</div>
        </div>`).join('')}
    </div>`;
  $$('.rank-item', $('#rankCard')).forEach(el =>
    el.addEventListener('click', () => openWork(el.dataset.work)));
}
function renderGallery() {
  const tab = currentGalleryTab;
  let works = buildWorks().filter(w => tab === 'all' || w.type === tab);
  works = gallerySort === 'hot'
    ? [...works].sort((a, b) => (workCounts(b).likes + workCounts(b).votes) - (workCounts(a).likes + workCounts(a).votes))
    : [...works].sort((a, b) => (String(a.id).charAt(0) === 'u' ? 0 : 1) - (String(b.id).charAt(0) === 'u' ? 0 : 1));
  const grid = $('#workGrid');
  grid.innerHTML = works.map(w => {
    const c = workCounts(w);
    if (w.type === 'doc') {
      return `
        <div class="work-doc" data-work="${w.id}" role="button">
          <span class="doc-ic">讲解<br>图PDF</span>
          <div style="flex:1;min-width:0">
            <div class="work-title">${w.title}</div>
            <div class="work-author">${w.author}</div>
          </div>
        </div>`;
    }
    return `
      <div class="work">
        <span class="type-tag">${w.typeTag}</span>
        <img src="${w.img}" alt="${w.title}" data-work="${w.id}" loading="lazy">
        <div class="work-info">
          <div class="work-title">${w.title}</div>
          <div class="work-author">${w.author}</div>
          <div class="work-actions">
            <button class="${c.liked ? 'liked' : ''}" data-like="${w.id}">❤ ${c.likes}</button>
            <button class="${c.voted ? 'voted' : ''}" data-vote="${w.id}">🏆 ${c.votes}</button>
          </div>
        </div>
      </div>`;
  }).join('');
  $$('[data-like]', grid).forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    toggleLike(b.dataset.like);
  }));
  $$('[data-vote]', grid).forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    toggleVote(b.dataset.vote);
  }));
  $$('[data-work]', grid).forEach(el => el.addEventListener('click', e => {
    const target = e.target.closest('[data-work]');
    if (target) openWork(target.dataset.work);
  }));
  renderRank();
}
function toggleLike(id) {
  Sfx.play('like');
  const likes = store.get('byj_likes', {});
  likes[id] = !likes[id];
  store.set('byj_likes', likes);
  renderGallery();
  toast(likes[id] ? '已点赞 ❤' : '已取消点赞');
}
function toggleVote(id) {
  Sfx.play('like');
  const votes = store.get('byj_votes', {});
  votes[id] = !votes[id];
  store.set('byj_votes', votes);
  renderGallery();
  toast(votes[id] ? '投票成功 🏆' : '已取消投票');
}
function openWork(id) {
  const w = buildWorks().find(x => x.id === id);
  if (!w) return;
  if (w.type === 'video') { openVideo(w.video, w.title); return; }
  if (w.type === 'doc') { window.open(w.pdf, '_blank'); return; }
  const c = workCounts(w);
  $('#workImg').src = w.img;
  $('#workTitle').textContent = w.title;
  $('#workDesc').textContent = w.desc;
  $('#workMeta').textContent = '作者：' + w.author + '　·　' + w.extra;
  $('#workMask').classList.add('open');
  $('#workMask').setAttribute('aria-hidden', 'false');
  const likeBtn = $('#btnWorkLike'), voteBtn = $('#btnWorkVote');
  likeBtn.textContent = (c.liked ? '❤ 已赞 ' : '❤ 点赞 ') + c.likes;
  voteBtn.textContent = (c.voted ? '🏆 已投 ' : '🏆 投票 ') + c.votes;
  likeBtn.onclick = () => toggleLike(id);
  voteBtn.onclick = () => toggleVote(id);
}
$('#workMask').addEventListener('click', e => {
  if (e.target === e.currentTarget) {
    $('#workMask').classList.remove('open');
    $('#workMask').setAttribute('aria-hidden', 'true');
  }
});
$('#galleryTabs').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  currentGalleryTab = chip.dataset.tab;
  $$('.chip', $('#galleryTabs')).forEach(c => c.classList.toggle('on', c === chip));
  renderGallery();
});
$('#gallerySort').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  gallerySort = chip.dataset.sort;
  $$('.chip', $('#gallerySort')).forEach(c => c.classList.toggle('on', c === chip));
  renderGallery();
});
$('#btnUpload').addEventListener('click', () => {
  $('#uploadMask').classList.add('open');
  $('#uploadMask').setAttribute('aria-hidden', 'false');
});
$('#btnUpCancel').addEventListener('click', () => {
  $('#uploadMask').classList.remove('open');
  $('#uploadMask').setAttribute('aria-hidden', 'true');
});
$('#btnUpSubmit').addEventListener('click', () => {
  const title = $('#upTitle').value.trim();
  const file = $('#upFile').files[0];
  if (!title) { toast('请先填写作品标题'); return; }
  if (!file) { toast('请选择一张图片'); return; }
  const im = new Image();
  const url = URL.createObjectURL(file);
  im.onload = () => {
    const max = 1000;
    const s = Math.min(1, max / Math.max(im.width, im.height));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(im.width * s));
    cv.height = Math.max(1, Math.round(im.height * s));
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(url);
    const data = cv.toDataURL('image/jpeg', 0.82);
    const desc = $('#upDesc').value.trim() || '寻圣客的共创作品';
    const ups = store.get('byj_uploads', []);
    ups.unshift({ id: 'u' + Date.now(), type: 'poster', typeTag: '用户', img: data, title: title, desc: desc, author: '寻圣客', extra: '用户上传 · 先审后发（演示）', baseLikes: 0, baseVotes: 0 });
    store.set('byj_uploads', ups.slice(0, 12));
    const works = store.get('byj_myworks', []);
    works.unshift({ img: data, title: title, time: new Date().toLocaleDateString('zh-CN') });
    store.set('byj_myworks', works.slice(0, 20));
    $('#uploadMask').classList.remove('open');
    $('#uploadMask').setAttribute('aria-hidden', 'true');
    $('#upTitle').value = ''; $('#upDesc').value = ''; $('#upFile').value = '';
    renderGallery(); renderMyWorks(); renderMeStats();
    toast('作品已发布到展示厅');
  };
  im.onerror = () => { URL.revokeObjectURL(url); toast('图片读取失败，请换一张'); };
  im.src = url;
});
$('#uploadMask').addEventListener('click', e => {
  if (e.target === e.currentTarget) {
    $('#uploadMask').classList.remove('open');
    $('#uploadMask').setAttribute('aria-hidden', 'true');
  }
});

/* ============================================================
   个人中心
   ============================================================ */
function renderMeStats() {
  const works = store.get('byj_myworks', []);
  const votes = store.get('byj_votes', {});
  const lit = litStars();
  const starCount = Object.values(lit).reduce((s, a) => s + a.length, 0);
  $('#statStars').textContent = starCount;
  $('#statVotes').textContent = Object.values(votes).filter(Boolean).length;
  $('#statWorks').textContent = works.length;
  const done = doneRealms();
  const dots = $('#meRealmDots');
  if (dots) dots.innerHTML = REALMS.map(r => `<i class="${done.includes(r.id) ? 'on' : ''}" title="${r.name}"></i>`).join('');
  const ach = $('#meAch');
  if (ach) ach.style.display = store.get('byj_ach5') ? 'inline-flex' : 'none';
  refreshProgress();
}
const PRIVACY_TEXT = '一、我们仅在为您提供平台服务所必需的范围内收集信息；二、您共创的作品著作权归您所有，平台仅获非商业展示授权；三、AI 生成内容与用户上传作品均先审后发；四、健康类内容仅供参考，不构成医疗建议。本页面为演示版本，正式版将提供完整《用户协议》与《隐私政策》。';
const ABOUT_TEXT = '本草元境 · 多彩蕲珍：李时珍 IP 数字本草文化元宇宙与文创创新平台。以湖北蕲春李时珍 IP 为核心，用 AI 大模型 + 轻量化交互 + 用户共创，让年轻人体验李时珍人生、学本草知识、共创 IP 形象。AI 李时珍已接入大模型与本草知识库（RAG），支持语音提问与对话科普；五境动态海报获元宇宙设计周校级选拔赛三等奖。';
$('#btnPrivacy').addEventListener('click', () => openTextModal('隐私协议', PRIVACY_TEXT, false));
$('#btnAbout').addEventListener('click', () => openTextModal('关于平台', ABOUT_TEXT, false));
$('#btnAchClose').addEventListener('click', () => {
  $('#achMask').classList.remove('open');
  $('#achMask').setAttribute('aria-hidden', 'true');
});
function openTextModal(title, body, speakable) {
  $('#textTitle').textContent = title;
  $('#textBody').textContent = body;
  $('#btnTextSpeak').style.display = speakable ? 'flex' : 'none';
  $('#textMask').classList.add('open');
  $('#textMask').setAttribute('aria-hidden', 'false');
}
$('#btnTextClose').addEventListener('click', () => {
  $('#textMask').classList.remove('open');
  $('#textMask').setAttribute('aria-hidden', 'true');
});
$('#btnTextSpeak').addEventListener('click', () => speak($('#textBody').textContent));
$('#textMask').addEventListener('click', e => {
  if (e.target === e.currentTarget) {
    $('#textMask').classList.remove('open');
    $('#textMask').setAttribute('aria-hidden', 'true');
  }
});
$$('.menu-item[data-toast]').forEach(m =>
  m.addEventListener('click', () => toast(m.dataset.toast)));

/* ============================================================
   首页快捷入口
   ============================================================ */
$('#btnProfile').addEventListener('click', () => switchTab('me'));
$('#fabCreate').addEventListener('click', () => switchTab('create'));
$('#btnEnterRealm').addEventListener('click', () => {
  if (!selectedRealmId) return;
  const hs = $('#homeStage');
  if (hs) {
    hs.classList.add('entering');
    $('#realmIntro').classList.remove('open');
    $('#realmIntro').setAttribute('aria-hidden', 'true');
  }
  setTimeout(() => openRealm(selectedRealmId, journeyMode, true), 520);
});
$('#btnHeroVideo').addEventListener('click', () => {
  const r = REALMS.find(x => x.id === selectedRealmId);
  if (r) openVideo(r.video, r.step + ' · ' + r.name + '（动态海报）');
});
$('#btnIntroClose').addEventListener('click', closeIntro);
$$('.feature').forEach(f => f.addEventListener('click', () => {
  const goto = f.dataset.goto;
  if (goto === 'chat') openChat();
  else switchTab(goto);
}));

/* ---------- 背景主题切换（宣纸鎏金默认 / 墨色鎏金） ---------- */
let theme = store.get('byj_theme', 'paper');
function applyTheme() {
  document.body.classList.toggle('theme-paper', theme === 'paper');
  document.body.classList.toggle('theme-ink', theme === 'ink');
  const btn = $('#btnTheme');
  if (btn) btn.textContent = theme === 'paper' ? '墨色' : '宣纸';
}
const themeBtn = $('#btnTheme');
if (themeBtn) themeBtn.addEventListener('click', () => {
  theme = theme === 'paper' ? 'ink' : 'paper';
  store.set('byj_theme', theme);
  applyTheme();
});
applyTheme();

/* ---------- 前置封面（纯图片 · 点击进入元境） ---------- */
(function () {
  const splash = $('#splash');
  if (!splash) return;
  let entered = false;
  const enter = () => {
    if (entered) return;
    entered = true;
    try {
      window.__videoOK = true; // 进入平台后启用封面动态视频（此时才加载，首屏不抢带宽）
      if (typeof layoutCovers === 'function') layoutCovers(true);
    } catch (e) {}
    splash.classList.add('hide');
    try { splash.style.opacity = '0'; splash.style.pointerEvents = 'none'; } catch (e) {}
    setTimeout(() => { splash.style.display = 'none'; }, 800);
    setTimeout(() => { if (typeof window.__openGuide === 'function') window.__openGuide(); }, 900);
  };
  splash.addEventListener('pointerdown', enter);
  splash.addEventListener('click', enter);
  splash.addEventListener('touchend', enter);
})();

/* ---------- 新手引导（首次进入 · 三步 · 可跳过） ---------- */
(function () {
  const mask = $('#guideMask');
  if (!mask || store.get('byj_guide')) return;
  const STEPS = [
    { seal: '壹', title: '五境展示台', text: '左右滑动封面自由浏览五境，点击主封面查看简介，一键进入星辰链。' },
    { seal: '贰', title: 'AI 李时珍', text: '左下角的桌宠就是医圣本尊：点击对话、长按拖动，他还偶尔与你搭话。' },
    { seal: '叁', title: '壁纸随心', text: '右上角「壁纸」按钮可切换宣纸鎏金与墨色夜空两种主题。' }
  ];
  let i = 0;
  const render = () => {
    const s = STEPS[i];
    $('#guideSeal').textContent = s.seal;
    $('#guideTitle').textContent = s.title;
    $('#guideText').textContent = s.text;
    $('#guideDots').innerHTML = STEPS.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
    $('#btnGuideNext').textContent = i === STEPS.length - 1 ? '开始体验' : '下一步';
  };
  const close = () => {
    mask.classList.remove('open');
    mask.setAttribute('aria-hidden', 'true');
    store.set('byj_guide', true);
  };
  window.__openGuide = () => {
    if (!mask.classList.contains('open')) {
      render();
      mask.classList.add('open');
      mask.setAttribute('aria-hidden', 'false');
    }
  };
  $('#btnGuideNext').addEventListener('click', () => {
    if (i < STEPS.length - 1) { i++; render(); } else close();
  });
  $('#btnGuideSkip').addEventListener('click', close);
})();

/* ---------- 音效开关 ---------- */
const btnSound = $('#btnSound');
if (btnSound) {
  btnSound.textContent = '音效：' + (Sfx.on ? '开' : '关');
  btnSound.addEventListener('click', () => {
    Sfx.on = !Sfx.on;
    store.set('byj_sound', Sfx.on);
    btnSound.textContent = '音效：' + (Sfx.on ? '开' : '关');
    if (Sfx.on) Sfx.play('wood');
  });
}

/* ---------- 初始化 ---------- */
buildAtmosphere();
buildCovers();
renderOverview();
renderGallery();
renderMyWorks();
renderMeStats();
