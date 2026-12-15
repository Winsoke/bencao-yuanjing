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

/* ---------- 沉浸氛围：漂浮草药粒子 + 金尘 ---------- */
function buildAtmosphere() {
  const glyphs = ['艾', '竹', '蕲', '叶', '草', '药', '参', '✦', '❀'];
  const colors = ['rgba(212,175,106,', 'rgba(92,183,140,', 'rgba(246,239,221,'];
  const box = $('#particles');
  let html = '';
  for (let i = 0; i < 18; i++) {
    const c = colors[i % 3] + (0.2 + Math.random() * 0.35).toFixed(2) + ')';
    const size = 12 + Math.floor(Math.random() * 12);
    const dur = 16 + Math.floor(Math.random() * 18);
    const sway = (Math.random() * 80 - 40).toFixed(0) + 'px';
    html += `<span style="left:${(Math.random() * 100).toFixed(1)}%;font-size:${size}px;color:${c};--sway:${sway};--po:${(0.25 + Math.random() * 0.35).toFixed(2)};animation-duration:${dur}s;animation-delay:${(-Math.random() * 30).toFixed(1)}s">${glyphs[i % glyphs.length]}</span>`;
  }
  box.innerHTML = html;
  const dust = $('#dust');
  let html2 = '';
  for (let i = 0; i < 26; i++) {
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
}
function lightStar(realmId, idx) {
  const m = litStars();
  const arr = m[realmId] || [];
  if (!arr.includes(idx)) { arr.push(idx); m[realmId] = arr; store.set('byj_litstars', m); }
}

/* ============================================================
   首页 · 动态海报自动轮播主舞台
   ============================================================ */
const SLIDE_MS = 8000;
function buildHeroSlides() {
  $('#heroSlides').innerHTML = REALMS.map((r, i) => `
    <div class="slide ${i === 0 ? 'active' : ''}">
      <video src="${r.video}" poster="${r.poster}" muted loop playsinline preload="metadata"></video>
    </div>`).join('');
  $('#heroDots').innerHTML = REALMS.map((r, i) =>
    `<button data-slide="${i}" ${i === 0 ? 'class="on"' : ''} title="${r.step} · ${r.name}">${'一二三四五'[i]}</button>`).join('');
  $('#heroDots').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) showSlide(Number(b.dataset.slide), true);
  });
}
function showSlide(i, manual) {
  slideIdx = (i + REALMS.length) % REALMS.length;
  const slides = $$('#heroSlides .slide');
  slides.forEach((s, k) => {
    const active = k === slideIdx;
    s.classList.toggle('active', active);
    const v = $('video', s);
    if (!v) return;
    if (active) v.play().catch(() => {});
    else v.pause();
  });
  const r = REALMS[slideIdx];
  $('#heroCaption').textContent = r.step + ' · ' + r.name;
  $('#heroInfo').innerHTML = `
    <span class="hi-step">${r.step} · ${r.classic}</span>
    <h1>${r.name}</h1>
    <p class="hi-tagline">—— ${r.tagline} ——</p>
    <div class="hi-tags">
      <span class="hi-tag herb">${r.herb === '归一' ? '五境归一' : '蕲春四宝 · ' + r.herb}</span>
      <span class="hi-tag">${r.phase}</span>
    </div>
    <p class="hi-intro">${r.intro}</p>`;
  $$('#heroDots button').forEach(b => {
    const on = Number(b.dataset.slide) === slideIdx;
    b.classList.toggle('on', on);
    if (on) { b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
  });
  if (manual) restartSlideTimer();
}
function restartSlideTimer() {
  clearInterval(slideTimer);
  if (carouselPaused) return;
  slideTimer = setInterval(() => showSlide(slideIdx + 1, false), SLIDE_MS);
}
function pauseCarousel() { carouselPaused = true; clearInterval(slideTimer); }
function resumeCarousel() { carouselPaused = false; restartSlideTimer(); }
function initCarousel() {
  buildHeroSlides();
  showSlide(0, false);
  restartSlideTimer();
  const stage = $('#heroStage');
  stage.addEventListener('mouseenter', pauseCarousel);
  stage.addEventListener('mouseleave', resumeCarousel);
  stage.addEventListener('touchstart', pauseCarousel, { passive: true });
  stage.addEventListener('touchend', () => setTimeout(resumeCarousel, 4000), { passive: true });
  document.addEventListener('keydown', e => {
    if (currentTab !== 'home') return;
    if ($('#chatPanel').classList.contains('open') || $('#realmPage').classList.contains('open')) return;
    if (e.key === 'ArrowRight') showSlide(slideIdx + 1, true);
    if (e.key === 'ArrowLeft') showSlide(slideIdx - 1, true);
  });
}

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
  $('#overview').innerHTML = REALMS.map(overviewCardHTML).join('');
  $('#overviewRealm').innerHTML = REALMS.map(overviewCardHTML).join('');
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

function openRealm(id, navMode) {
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
  requestAnimationFrame(() => requestAnimationFrame(() => {
    space.classList.add('settled');
    buildConstellation(space, r);
  }));
}
function closeRealm() {
  const page = $('#realmPage');
  page.classList.remove('open');
  page.setAttribute('aria-hidden', 'true');
  refreshProgress();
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
  const t = text.toLowerCase();
  for (const entry of KB) {
    if (entry.keys.some(k => t.includes(k))) return entry;
  }
  return null;
}
function pushMsg(html, cls) {
  const body = $('#chatBody');
  const div = document.createElement('div');
  div.className = 'msg ' + cls;
  div.innerHTML = html;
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
function sendChat(text) {
  text = (text || '').trim();
  if (!text) return;
  pushMsg(escapeHTML(text), 'user');
  const typing = pushMsg('<span class="typing"><i></i><i></i><i></i></span>', 'ai');
  setTimeout(() => {
    typing.remove();
    const entry = matchKB(text);
    pushMsg(entry ? aiReplyHTML(entry) : escapeHTML(KB_FALLBACK), 'ai');
  }, 750);
}
function openChat() {
  $('#chatPanel').classList.add('open');
  $('#chatPanel').setAttribute('aria-hidden', 'false');
  if (!chatOpened) {
    chatOpened = true;
    pushMsg('贫道李时珍，在此候教。可问本草、养生、医圣生平，或说"带我去第X境"。当前为演示版，由开发助手暂代应答；正式版将接入大模型 + 本草知识库。', 'ai');
  }
  pauseCarousel();
  setTimeout(() => $('#chatInput').focus(), 350);
}
function closeChat() {
  $('#chatPanel').classList.remove('open');
  $('#chatPanel').setAttribute('aria-hidden', 'true');
  if (currentTab === 'home' && !$('#realmPage').classList.contains('open')) resumeCarousel();
}
$('#fabAi').addEventListener('click', openChat);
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
$('#btnGenerate').addEventListener('click', () => {
  const prompt = $('#promptInput').value.trim();
  const stage = $('#genStage');
  const info = STYLE_INFO[currentStyle];
  const steps = ['研墨中…', '泼墨挥毫…', '钤印落款…'];
  stage.innerHTML = `<div class="gen-loading"><span class="brush"></span><p>${steps[0]}</p></div>`;
  let i = 1;
  const timer = setInterval(() => {
    const p = $('p', stage);
    if (p) p.textContent = steps[i % steps.length];
    i++;
  }, 800);
  setTimeout(() => {
    clearInterval(timer);
    const title = '李时珍 · ' + info.name + '（演示示例）';
    stage.innerHTML = `
      <div class="gen-result">
        <img src="${info.img}" alt="${title}">
        <div class="gr-info">
          <b>${title}</b>
          <p>灵感：${prompt ? escapeHTML(prompt.slice(0, 60)) : '（未填写描述，按「' + info.name + '」风格随机演绎）'}<br>
          演示版本 · 正式版将接入文生图 API，作品先审后发</p>
        </div>
        <div class="gr-actions">
          <button id="btnGenSave">保存到我的作品</button>
          <button class="solid" id="btnGenSubmit">投稿到展示厅</button>
        </div>
      </div>`;
    $('#btnGenSave').addEventListener('click', () => {
      const works = store.get('byj_myworks', []);
      works.unshift({ img: info.img, title: title, time: new Date().toLocaleDateString('zh-CN') });
      store.set('byj_myworks', works);
      renderMyWorks();
      toast('已保存到我的作品');
    });
    $('#btnGenSubmit').addEventListener('click', () => toast('已投稿（演示：正式版接入审核流程）'));
  }, 2600);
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
  return [...comicWorks, ...posterWorks, ...videoWorks, ...docWorks];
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
  const works = buildWorks().filter(w => tab === 'all' || w.type === tab);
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
        <img src="${w.img}" alt="${w.title}" data-work="${w.id}">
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
  const likes = store.get('byj_likes', {});
  likes[id] = !likes[id];
  store.set('byj_likes', likes);
  renderGallery();
  toast(likes[id] ? '已点赞 ❤' : '已取消点赞');
}
function toggleVote(id) {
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
  if (!title) { toast('请先填写作品标题'); return; }
  $('#uploadMask').classList.remove('open');
  $('#uploadMask').setAttribute('aria-hidden', 'true');
  $('#upTitle').value = ''; $('#upDesc').value = ''; $('#upFile').value = '';
  toast('已提交审核（演示：正式版接入内容审核）');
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
  refreshProgress();
}
const PRIVACY_TEXT = '一、我们仅在为您提供平台服务所必需的范围内收集信息；二、您共创的作品著作权归您所有，平台仅获非商业展示授权；三、AI 生成内容与用户上传作品均先审后发；四、健康类内容仅供参考，不构成医疗建议。本页面为演示版本，正式版将提供完整《用户协议》与《隐私政策》。';
const ABOUT_TEXT = '本草元境 · 多彩蕲珍：李时珍 IP 数字本草文化元宇宙与文创创新平台（MVP 演示版）。以湖北蕲春李时珍 IP 为核心，用 AI 大模型 + 轻量化交互 + 用户共创，让年轻人体验李时珍人生、学本草知识、共创 IP 形象。五境动态海报获元宇宙设计周校级选拔赛三等奖。当前 AI 问答由开发助手暂代，正式版将接入大模型 + 本草知识库 RAG。';
$('#btnPrivacy').addEventListener('click', () => openTextModal('隐私协议', PRIVACY_TEXT, false));
$('#btnAbout').addEventListener('click', () => openTextModal('关于平台', ABOUT_TEXT, false));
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
$('#btnEnterRealm').addEventListener('click', () => openRealm(REALMS[slideIdx].id, journeyMode));
$('#btnHeroVideo').addEventListener('click', () => {
  const r = REALMS[slideIdx];
  openVideo(r.video, r.step + ' · ' + r.name + '（动态海报）');
});
$$('.feature').forEach(f => f.addEventListener('click', () => {
  const goto = f.dataset.goto;
  if (goto === 'chat') openChat();
  else switchTab(goto);
}));

/* ---------- 初始化 ---------- */
buildAtmosphere();
initCarousel();
renderOverview();
renderGallery();
renderMyWorks();
renderMeStats();
