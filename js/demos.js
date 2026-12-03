/* =========================================================
   demos.js — 每一頁的互動內容
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const H = Deck.hooks;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let GEN = 0;                         // 換頁時讓舊的動畫停止
  const fresh = () => ++GEN;
  const alive = g => g === GEN;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const sprite = (who, pose, face, cls, extra) =>
    `<canvas class="spr ${cls || ''}" data-who="${who}" data-pose="${pose || 'idle'}" data-face="${face || 'smile'}" ${extra || ''}></canvas>`;
  const hydrate = el => PX.hydrate(el);

  async function typeText(el, text, speed, g) {
    el.textContent = '';
    el.classList.add('typing');
    for (let i = 0; i < text.length; i++) {
      if (g !== undefined && !alive(g)) return false;
      el.textContent += text[i];
      await wait(speed || 28);
    }
    el.classList.remove('typing');
    return true;
  }
  function countUp(el, to, opt) {
    opt = opt || {};
    const dec = opt.dec || 0, pre = opt.pre || '', suf = opt.suf || '', dur = opt.dur || 900;
    const t0 = performance.now();
    function f(t) {
      const p = Math.min(1, (t - t0) / dur);
      const v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = pre + (dec ? v.toFixed(dec) : fmt(v)) + suf;
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }

  /* ========== 角色資料 ========== */
  const HEROES = [
    // 依團隊分工訂定頭銜（順序同分工表）
    { id: 'lele', role: '廣告與活動策略師', alias: '成效獵人', mods: '廣告分析・活動抽獎・卡片製作', say: '廣告、抽獎、圖卡，一手包辦！', sfx: 'ZAP!', bg: 'var(--blue)', jump: 'mon10' },
    { id: 'shaka', role: '品牌視覺總監', alias: '提案統籌', mods: '素材生成・官方網站・提案簡報', say: '素材跟官網，交給我搞定！', sfx: 'WOW!', bg: 'var(--pink-l)', jump: 'card' },
    { id: 'wei', role: '顧客洞察研究員', alias: '回饋偵探', mods: '問卷生成', say: '顧客想要什麼，問卷告訴你！', sfx: 'GO!', bg: 'var(--coral-l)', jump: 'form' },
    { id: 'moli', role: 'AI 社群內容企劃', alias: '多平台指揮官', mods: '排程發文・AI 圖文生成', say: 'AI 寫圖文，三平台一起發！', sfx: 'POW!', bg: 'var(--blue-l)', jump: 'post' },
    { id: 'ada', role: '社群數據分析師', alias: '數據觀測員', mods: '社群數據分析', say: '哪篇貼文最紅，我算給你看！', sfx: 'BAM!', bg: 'var(--pink)', jump: 'data' },
    { id: 'qing', role: 'LINE 顧客關係經理', alias: '訊息守護者', mods: 'LINE 回覆・提案簡報', say: '常見問題，我秒回！', sfx: 'DING!', bg: 'var(--coral-l)', jump: 'line' }
  ];

  /* ========== 03 角色選擇 ========== */
  $$('#stage [data-id="meet"] [data-sel]').forEach(c => c.addEventListener('click', () => {
    $$('#stage [data-id="meet"] [data-sel]').forEach(x => x.classList.toggle('sel', x === c));
  }));
  (function () {
    const el = $('#stage [data-id="meet"]');
    const cards = $$('.sel-card', el).sort((a, b) => a.dataset.step - b.dataset.step);
    let last = 0;
    H.meet = {
      enter() { fresh(); last = 0; },
      async step(e, n) {
        const g = fresh();
        cards.forEach((c, k) => {
          const say = $('.say', c), t = $('.say-t', say);
          say.classList.toggle('cur', k === n - 1);
          c.classList.toggle('talk', k === n - 1);
          if (k < n - 1 || (k === n - 1 && n - last !== 1)) { t.textContent = say.dataset.t; say.classList.add('show'); }
          else if (k >= n) { t.textContent = ''; say.classList.remove('show', 'popin'); }
        });
        const jump = n - last;
        last = n;
        if (jump === 1 && n >= 1 && n <= cards.length) {
          const say = $('.say', cards[n - 1]), t = $('.say-t', say);
          t.textContent = '';
          await wait(350);
          if (!alive(g)) return;
          say.classList.add('show'); say.classList.remove('popin'); void say.offsetWidth; say.classList.add('popin');
          await wait(250);
          if (!alive(g)) return;
          typeText(t, say.dataset.t, 45, g);
        }
      }
    };
  })();

  /* ========== 04 現在的週一 ========== */
  const M1TABS = ['Summary', 'By Campaign', 'F_Raw', 'I_Raw', 'L_Raw', 'G_Raw', '關鍵字'];
  let m1Tab = 0, m1Timer = null;
  function m1Draw() {
    $('#m1Tabs').innerHTML = M1TABS.map((t, i) => `<button class="${i === m1Tab ? 'on' : ''}" data-t="${i}">${t}</button>`).join('');
    const cols = ['日期', '廣告', '曝光', '點擊', 'CTR', '花費', '轉換', 'ROAS'];
    let h = '<table><thead><tr>' + cols.map(c => `<th>${c}</th>`).join('') + '</tr></thead><tbody>';
    for (let r = 0; r < 11; r++) {
      const s = (r + 3) * (m1Tab + 7);
      h += `<tr><td>11/${String(17 + (r % 14)).padStart(2, '0')}</td><td>${['聖誕禮盒預購', '交換禮物', 'SEM_產品字', '紅心芭樂', '再行銷', '芒果限動'][(r + m1Tab) % 6]}_${(s % 9) + 1}</td>` +
        `<td>${fmt(s * 931 % 40000 + 800)}</td><td>${fmt(s * 37 % 900 + 12)}</td><td>${(s % 19 / 10 + .3).toFixed(2)}%</td>` +
        `<td>${fmt(s * 211 % 6000 + 90)}</td><td>${s % 23}</td><td>${(s % 70 / 10).toFixed(2)}</td></tr>`;
    }
    $('#m1Sheet').innerHTML = h + '</tbody></table><div class="more">… 還有 186 列</div>';
  }
  $('#m1Tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { m1Tab = +b.dataset.t; m1Draw(); } });
  m1Draw();
  function m1Stop() { clearInterval(m1Timer); m1Timer = null; }
  H.monday = {
    enter() { m1Tab = 0; m1Draw(); },
    step(el, n) {
      $('#m1Clock').textContent = n >= 1 ? '09:02' : '09:00';
      const an = $('#m1An');
      if (n >= 2 && !m1Timer) {
        let left = 58 * 60;
        m1Timer = setInterval(() => {
          left = Math.max(0, left - 7);
          $('#m1Left').textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
          if (left < 40 * 60) PX.drawSprite(an, { face: 'stress', pose: 'busy' });
          if (!left) m1Stop();
        }, 60);
      } else if (n < 2) { m1Stop(); $('#m1Left').textContent = '58:00'; PX.drawSprite(an, { face: 'shock', pose: 'idle' }); }
    },
    leave: m1Stop
  };


  /* ========== 搜尋頁（新隊友前） ========== */
  ['search'].forEach(sid => {
    const el = $(`#stage [data-id="${sid}"]`);
    if (!el) return;
    let h = '';
    for (let i = 0; i < 40; i++) {
      const x = (i * 137) % 480 + 10, y = (i * 89) % 700 + 10;
      h += `<i style="left:${x}px;top:${y}px;opacity:${0.3 + (i % 4) * 0.2}"></i>`;
    }
    $('.stars', el).innerHTML = h;
    const inc = $('.incoming', el), res = $('.results', el), an = $('.an-search', el), txt = $('.search-txt', el);
    H[sid] = {
      async enter() {
        const g = fresh();
        inc.classList.remove('show'); res.style.visibility = 'hidden';
        PX.drawSprite(an, { face: 'stress', pose: 'idle' });
        await wait(400);
        if (!await typeText(txt, txt.dataset.q, 90, g)) return;
        await wait(300);
        if (!alive(g)) return;
        res.style.visibility = 'visible';
        PX.drawSprite(an, { face: 'shock', pose: 'idle' });
      },
      step(e, n) {
        inc.classList.toggle('show', n >= 1);
        if (n >= 1) { res.style.visibility = 'visible'; txt.textContent = txt.dataset.q; PX.drawSprite(an, { face: 'happy', pose: 'wave' }); }
      }
    };
    $('.result.ad', el).addEventListener('click', () => { if (Deck.step < 1) Deck.next(); else inc.classList.add('show'); });
    $('[data-close-incoming]', el).addEventListener('click', () => inc.classList.remove('show'));
  });

  /* ========== 06 損害 ========== */
  $('#dFlames').innerHTML = ['11/25', '11/26', '11/27', '11/28', '11/29', '11/30'].map(d => `<span><i class="pi" data-i="bolt"></i>${d}</span>`).join('');
  H.damage = {
    enter() {
      ['#dSpendBar', '#dRevBar', '#dCtrA', '#dCtrB'].forEach(s => { $(s).style.width = '0'; });
      $('#dSpend').textContent = 'NT$0'; $('#dRev').textContent = 'NT$0'; $('#dIg').textContent = 'NT$0';
      $('#dHit').classList.remove('on');
      $$('#dFlames span').forEach(f => f.classList.remove('on'));
    },
    async step(el, n) {
      const g = fresh();
      if (n >= 1 && !$('#dHit').classList.contains('on')) {
        countUp($('#dSpend'), 2594, { pre: 'NT$' }); countUp($('#dRev'), 1782, { pre: 'NT$' });
        $('#dSpendBar').style.width = '100%'; $('#dRevBar').style.width = '69%';
        for (const f of $$('#dFlames span')) { await wait(180); if (!alive(g)) return; f.classList.add('on'); }
        $('#dHit').classList.add('on');
      }
      if (n >= 2 && $('#dIg').textContent === 'NT$0') {
        countUp($('#dIg'), 2796, { pre: 'NT$' });
        $('#dCtrA').style.width = '42%'; $('#dCtrB').style.width = '100%';
      }
    }
  };

  /* ========== 07 魔王戰 ========== */
  H.boss = { step(el, n) { PX.drawSprite($('#bfAn'), { face: n >= 3 ? 'dizzy' : 'stress', pose: 'busy' }); } };

  /* ========== 07 六格漫畫 ========== */
  (function () {
    $('#comic').innerHTML = HEROES.map((hh, i) => `
      <div class="panel" style="--c1:${hh.bg}" data-jump-hero="${hh.jump}">
        ${sprite(hh.id, 'hero', 'determined', 'hero')}
        <div class="cap"><div class="role">${hh.role}｜${hh.alias}</div><div class="nm">${PX.CHARS[hh.id].name}</div><div class="mods">負責：${hh.mods}</div></div>
        <div class="say">${hh.say}</div>
        <div class="sfx">${hh.sfx}</div>
      </div>`).join('');
    $$('#comic .panel').forEach(p => p.addEventListener('click', () => {
      p.classList.toggle('flip');
      const cv = $('canvas', p);
      PX.drawSprite(cv, { face: p.classList.contains('flip') ? 'wink' : 'determined', pose: p.classList.contains('flip') ? 'wave' : 'hero' });
    }));
  })();

  /* ========== 12 新隊友加入：從報表到行動的流程 ========== */
  (function () {
    const FLOW = [
      ['plug', '自動同步報表', '代理商表格每天自動進來', 'mon9', null],
      ['clock', '每天 9 點提醒', '一封 Email，只寄新問題', 'mon9', null],
      ['search', '看懂並判斷', '每支廣告：該換、該停、該加', 'mon10', ['lele']],
      ['mail', '一次交代代理商', '文案、素材、UTM 一張單', 'tue', ['lele', 'shaka']],
      ['check', '追蹤到做完', '看板追到上線、變差拉回', 'wedthu', ['lele']],
      ['star', '一頁回報老闆', '週報＋預算建議', 'fri', ['shaka']]
    ];
    $('#flow6').innerHTML = FLOW.map(([ic, t, d, id, who], i) =>
      (i ? `<span class="f-arr">▶</span>` : '') +
      `<button class="f-node rbox${i === 2 ? ' fork' : ''}" data-jump="${id}"><span class="f-n">${i + 1}</span><i class="pi" data-i="${ic}"></i><b>${t}</b><small>${d}</small>` +
      `<span class="f-who">${who ? who.map(w => sprite(w, 'idle', 'smile', 'mini', 'data-nocape="1"')).join('') + `<em>${who.map(w => PX.CHARS[w].name).join('＋')}</em>` : '<img src="assets/logo.png" alt=""><em>小m總管</em>'}</span></button>`).join('');
    $('#brWho').innerHTML = ['moli', 'ada', 'lele', 'qing', 'wei', 'shaka'].map(w => sprite(w, 'wave', 'happy', 'mini', 'data-nocape="1"')).join('');
  })();

  $('#partyLine').innerHTML = sprite('soc', 'idle', 'smile') + sprite('an', 'wave', 'happy', 'an') + sprite('des', 'idle', 'smile') +
    '<img src="assets/logo.png" alt="">' + HEROES.map(h => sprite(h.id, 'idle', 'smile', '', 'data-nocape="1"')).join('').replace(/canvas class="spr "/g, 'canvas class="spr mini"') +
    '<div class="pl-txt">行銷部 3 人＋小m總管<small>6 位專家打造的第四位成員</small></div>';

  /* ========== STAGE 2 共用：一週進度條 ========== */
  const WK = [['MON 09:00', 'mon9'], ['MON 10:00', 'mon10'], ['TUE', 'tue'], ['WED–THU', 'wedthu'], ['FRI', 'fri'], ['+2 週', 'later']];
  $$('.wk-strip').forEach(s => {
    const cur = +s.dataset.wk;
    s.innerHTML = WK.map(([t, id], i) => `<span class="${i < cur ? 'done' : i === cur ? 'cur' : ''}" data-jump="${id}">${t}</span>`).join('');
  });

  /* ========== 13 週一 09:00 ========== */
  const REPORT = '近 7 天（11/24–11/30），全部渠道花了 NT$53,176，帶來 327 筆訂單、營收 NT$283,333，ROAS 5.3，達標。和前 7 天比，花費 +12%、ROAS −5%。最該處理的是「聖誕禮盒預購主視覺（圖框）」：點擊率只有 0.43%，帳戶平均 1.10%。';
  const CHS = [['FB', 22828, 'var(--blue-d)'], ['Google', 14152, 'var(--yellow)'], ['IG', 8240, 'var(--pink-d)'], ['LINE', 7956, 'var(--coral)']];
  function openMail() { $('#mailBody').classList.add('open'); $('#mailRow').classList.remove('unread'); $('#ibN').textContent = '(0)'; }
  $('#mailRow').addEventListener('click', openMail);
  H.mon9 = {
    enter() { fresh(); $('#mailBody').classList.remove('open'); $('#mailRow').classList.add('unread'); $('#ibN').textContent = '(1)'; }
  };
  $('#oneLine').textContent = REPORT;

  /* ========== 14 週一 10:00 廣告判斷 ========== */
  const CHN = { F: 'FB', I: 'IG', L: 'LINE', G: 'Google' };
  const chTag = ch => `<span class="ch ${ch}">${CHN[ch]}</span>`;
  const J = [
    { ch: 'F', a: '261110_軟軟糖_活動_聖誕禮盒預購主視覺(圖框)', sp: 'NT$4,369', ro: '4.6', d: '+84%', v: '換素材', c: 'v-swap', o: '點擊率只有 0.43%，帳戶平均是 1.10%，素材沒抓住人。', r: '素材沒抓住人，或同一批人已經看膩（主視覺、影片開頭 3 秒、標題文案）', k: '換一張主視覺或影片開頭 3 秒，觀察點擊率是否回到帳戶平均', go: 'tue' },
    { ch: 'G', a: 'SEM_產品字', sp: 'NT$3,068', ro: '0.5', d: '+242%', v: '先暫停', c: 'v-stop', o: '花了 NT$3,068，ROAS 只有 0.53（帳戶平均 4.7），低於停損線 1：先暫停或降預算。', r: '受眾或素材不對，持續花錢卻沒有成交', k: '看「Google 關鍵字」：花錢沒成交的字，請代理商降出價或設為排除字' },
    { ch: 'F', a: '261001_軟軟糖_常態_包種青茶軟糖(單圖)', sp: 'NT$2,618', ro: '1.7', d: '-46%', bad: 1, worse: 1, v: '換素材', c: 'v-swap', o: '點擊率只有 0.72%，帳戶平均是 1.10%，素材沒抓住人。', r: '素材沒抓住人，或同一批人已經看膩', k: '換主視覺或標題文案，用上線前後同樣長度的日期比較點擊率', go: 'tue' },
    { ch: 'L', a: '261125_軟軟糖_LINE_紅心芭樂新口味(影片)', sp: 'NT$2,594', ro: '0.69', v: '先暫停', c: 'v-stop', o: '11/25–11/30 花 NT$2,594，只帶回 NT$1,782。', r: '影片吸引觀看，但沒有帶到購買', k: '先降預算或暫停，檢查影片結尾的購買引導與到達頁' },
    { ch: 'I', a: '261122_軟軟糖_IG_交換禮物貼文(輪播)', sp: 'NT$2,796', ro: '1.19', v: '先暫停', c: 'v-stop', o: '11/22–11/30 花 NT$2,796，ROAS 1.19；點擊率約 0.46%。', r: '輪播第一張沒抓住人，滑過就走', k: '先暫停，換第一張圖與標題後再上線，比較上線前後' },
    { ch: 'F', a: '261120_軟軟糖_活動_交換禮物不踩雷(輪播)', sp: '—', ro: '—', v: '價格／結帳', c: 'v-price', o: '有人加購卻沒買完：購買率 6.6%，標準 10%。', r: '運費、總價或付款方式讓人在結帳前離開', k: '檢查結帳頁的運費門檻與付款方式，比較改動前後的購買率' },
    { ch: 'L', a: '再行銷_好友加購(圖文)', sp: '—', ro: '約 8', v: '加碼', c: 'v-up', o: 'ROAS 約 8，再行銷類表現最好。', r: '對已經認識品牌的人，提醒加購很有效', k: '小幅加預算，觀察 ROAS 是否維持' }
  ];
  const NEED = ['換素材', '先暫停', '檢查到達頁', '價格／結帳'];
  // 分類與數量照真實工作台（共 21 支），表格只示範其中 7 支
  const JCH = [['需要處理', 8, j => NEED.includes(j.v)], ['比上期變差', 3, j => j.worse], ['換素材', 3], ['先暫停', 4], ['檢查到達頁', 0], ['價格／結帳', 1], ['加碼', 7], ['維持', 4], ['觀察中', 2], ['已停止', 0], ['處理追蹤', 1], ['全部', 21, () => true]];
  let jf = 0, ji = 0;
  const jPass = (j, f) => (JCH[f][2] || (x => x.v === JCH[f][0]))(j);
  function drawJ() {
    $('#jFilter').innerHTML = JCH.map((c, i) => `<button class="${i === jf ? 'on' : ''}${i === 0 ? ' need' : ''}" data-f="${i}">${c[0]}<b>${c[1]}</b></button>`).join('');
    const rows = J.map((j, i) => jPass(j, jf)
      ? `<tr class="click${i === ji ? ' sel' : ''}" data-i="${i}"><td><div class="jn">${NEED.includes(j.v) ? '<span class="st-tag">待處理</span>' : ''}${chTag(j.ch)}${j.a}</div><div class="jr">${j.o}</div></td>` +
        `<td class="num">${j.sp}</td><td class="num">${j.ro}${j.d ? ` <small class="${j.bad ? 'dn' : 'up'}">${j.d}</small>` : ''}</td><td><span class="verdict ${j.c}">${j.v}</span>${j.worse ? '<small class="worse">比上期變差</small>' : ''}</td></tr>` : '').join('');
    $('#jTable tbody').innerHTML = rows || '<tr><td colspan="4" class="lbl">示範資料沒有列出這一類的廣告</td></tr>';
    const j = J[ji];
    $('#jDetail').innerHTML = `<div class="jd-h"><span class="verdict ${j.c}">${j.v}</span>${chTag(j.ch)}<b>${j.a}</b></div>
      <div class="jd-r"><i class="pi" data-i="chart"></i><span><b>觀察｜</b>${j.o}</span></div>
      <div class="jd-r"><i class="pi" data-i="search"></i><span><b>可能原因（需驗證）｜</b>${j.r}</span></div>
      <div class="jd-r"><i class="pi" data-i="check"></i><span><b>怎麼驗證｜</b>${j.k}</span></div>
      ${j.go ? '<div style="text-align:right"><button class="btn sm" data-jump="tue">這支交給代理商 → 交付單（模擬）</button></div>' : ''}`;
    hydrate($('#jDetail'));
  }
  $('#jFilter').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    jf = +b.dataset.f; const k = J.findIndex(j => jPass(j, jf)); if (k >= 0) ji = k; drawJ();
  });
  $('#jTable').addEventListener('click', e => { const tr = e.target.closest('tr[data-i]'); if (tr) { ji = +tr.dataset.i; drawJ(); } });
  H.mon10 = { enter() { jf = 0; ji = 0; drawJ(); } };
  drawJ();

  /* ========== 15 週二 交付單 ========== */
  const OPT = ['同事交換禮物抽到這個，絕對全場最搶手！', '外國朋友指定的台灣味，聖誕送禮超有面子！', '年底辛苦了！今年聖誕節對自己好一點吧！'];
  const tue = { copy: null, card: null, sent: false };
  function tueMail() {
    $('#tMail').innerHTML = `<div class="lbl">主旨：【交付單】FB 261110_聖誕禮盒預購主視覺(圖框)・換素材</div>
      <div>文案：${tue.copy === null ? '<span class="miss">（尚未選擇）</span>' : OPT[tue.copy]}</div>
      <div>素材：${tue.card ? tue.card + '.png（1080×1350）✓' : '<span class="miss">（尚未附上）</span>'}</div>
      <div>追蹤網址：已帶入 UTM ✓</div><div>希望上線：12/05</div>
      ${tue.sent ? '<div class="sent">✓ 已寄出（示範）・看板狀態：處理中</div>' : ''}`;
    $('#tAgentSay').textContent = tue.sent ? '收到！需求很完整，12/05 前換上。' : (tue.copy !== null && tue.card ? '看起來很完整，等你寄出～' : '等需求中…');
    PX.drawSprite($('#tAgent'), tue.sent ? { face: 'happy', pose: 'wave' } : { face: 'smile', pose: 'idle' });
  }
  function tueOpts() {
    $('#tOpts').innerHTML = OPT.map((o, i) => `<button class="copy-opt${i === tue.copy ? ' on' : ''}" data-o="${i}">${i + 1}. ${o}</button>`).join('');
  }
  function tueCard(name) {
    tue.card = name || '聖誕快樂';
    $('#tCardOut').innerHTML = `<div class="mini-card"><i class="pi" data-i="gift"></i><b>${tue.card}</b><small>想事情時，嚼一顆。</small></div><span>📎 ${tue.card}.png（1080×1350，從卡片製作下載）已附上 ✓</span>`;
    $('#tCardOut').classList.remove('muted');
    hydrate($('#tCardOut'));
  }
  $('#tAI').addEventListener('click', async () => { $('#tOpts').innerHTML = '<span class="typing">AI 撰寫中</span>'; await wait(600); tueOpts(); });
  $('#tOpts').addEventListener('click', e => {
    const b = e.target.closest('[data-o]'); if (!b) return;
    tue.copy = +b.dataset.o; tueOpts(); tueMail(); Deck.toast('已選用這版文案，還可以再修改');
  });
  $('#tCard').addEventListener('click', () => { window.__fromTue = true; });
  $('#tSend').addEventListener('click', async () => {
    if (tue.copy === null) { Deck.toast('先按「AI 寫 3 版」選一版文案'); return; }
    if (!tue.card) { Deck.toast('先到卡片製作「下載 PNG」再附上'); return; }
    const app = $('#stage [data-id="tue"] .main');
    const m = document.createElement('i');
    m.className = 'pi fly-mail'; m.dataset.i = 'mail'; m.style.cssText = 'left:30%;top:85%;--s:5';
    app.appendChild(m); hydrate(app);
    requestAnimationFrame(() => { m.style.left = '75%'; m.style.top = '10%'; });
    await wait(800); m.remove();
    tue.sent = true; tueMail();
    Deck.toast('已寄給代理商（示範），看板狀態變「處理中」');
  });
  H.tue = {
    enter() {
      if (window.__cardAttached) {
        // 從卡片製作下載 PNG 回來：保留已選的文案，附上素材
        tueCard(window.__cardAttached); window.__cardAttached = null;
      } else {
        tue.copy = null; tue.sent = false; tue.card = null;
        $('#tOpts').innerHTML = '<span class="muted">還沒產生文案</span>';
        $('#tCardOut').className = 'muted'; $('#tCardOut').textContent = '尚未附上素材';
      }
      tueMail();
    }
  };

  /* ========== 看板共用 ========== */
  const LN = ['待處理', '處理中', '觀察成效', '完成'];
  function drawK(sel, arr, click) {
    const box = $(sel);
    box.innerHTML = LN.map((l, c) => `<div class="kcol" data-col="${c}"><h5>${l}<span>${arr.filter(t => t.c === c).length}</span></h5>` +
      arr.filter(t => t.c === c).map(t => `<div class="kcard${t.h ? ' hot' : ''}${t.alert ? ' alert' : ''}" draggable="${click}" data-n="${t.n}">${chTag(t.ch)} ${t.n}${t.s ? `<small class="ks">${t.s}</small>` : ''}${t.tag ? `<span class="ktag">${t.tag}</span>` : ''}</div>`).join('') + '</div>').join('');
    if (!click) return;
    $$('.kcard', box).forEach(e => {
      e.addEventListener('click', () => { const t = arr.find(x => x.n === e.dataset.n); t.c = (t.c + 1) % 4; drawK(sel, arr, click); });
      e.addEventListener('dragstart', ev => { ev.dataTransfer.setData('text/plain', e.dataset.n); e.classList.add('dragging'); });
      e.addEventListener('dragend', () => e.classList.remove('dragging'));
    });
    $$('.kcol', box).forEach(col => {
      col.addEventListener('dragover', ev => { ev.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', ev => {
        ev.preventDefault(); col.classList.remove('over');
        const t = arr.find(x => x.n === ev.dataTransfer.getData('text/plain'));
        if (t) { t.c = +col.dataset.col; drawK(sel, arr, click); if (t.c === 3) Deck.toast('完成！系統會在兩週內持續回頭檢查'); }
      });
    });
  }

  /* ========== 16 週三到週四 ========== */
  let K = [];
  H.wedthu = {
    enter() {
      K = [{ ch: 'G', n: 'SEM_產品字', c: 0, s: 'AI 建議「先暫停」・還沒開始追蹤' }, { ch: 'L', n: '261125_軟軟糖_LINE_紅心芭樂新口味(影片)', c: 0, s: 'AI 建議「先暫停」・還沒開始追蹤' }, { ch: 'F', n: '261110_軟軟糖_活動_聖誕禮盒預購主視覺(圖框)', c: 1, h: 1, tag: '已寄交付單' }, { ch: 'F', n: '261120_軟軟糖_活動_交換禮物不踩雷(輪播)', c: 2 }, { ch: 'I', n: '芒果軟糖限動(Story)', c: 3 }];
      drawK('#kb', K, true);
      $('#kMsg').classList.remove('on');
      $('#kAfterV').textContent = '尚未上線';
      $('#kLaunch').disabled = false;
    }
  };
  $('#kLaunch').addEventListener('click', () => {
    const t = K.find(x => x.h); t.c = 2; t.tag = '新素材已上線';
    drawK('#kb', K, true);
    $('#kMsg').classList.add('on');
    $('#kAfterV').textContent = '資料累積中，滿 3 天後比較';
    $('#kLaunch').disabled = true;
  });
  /* ========== 17 週五 ========== */
  const TOT = CHS.reduce((a, b) => a + b[1], 0);
  let B = CHS.map(c => c[1]);
  function drawStack() {
    $('#bStack').innerHTML = CHS.map((c, i) => `<i style="width:${B[i] / TOT * 100}%;background:${c[2]}">${B[i] / TOT > .09 ? c[0] : ''}</i>`).join('');
  }
  function drawB() {
    $('#bSliders').innerHTML = CHS.map((c, i) => `<div class="sl"><span>${c[0]}</span><input type="range" data-i="${i}" min="0" max="${TOT}" step="100" value="${Math.round(B[i])}" aria-label="${c[0]} 預算"><span class="num">NT$${fmt(B[i])}</span><span class="num pct">${Math.round(B[i] / TOT * 100)}%</span></div>`).join('');
    drawStack();
  }
  $('#bSliders').addEventListener('input', e => {
    const r = e.target.closest('input[data-i]'); if (!r) return;
    const i = +r.dataset.i, v = +r.value, rest = TOT - v;
    const others = B.reduce((a, x, j) => j === i ? a : a + x, 0);
    B = B.map((x, j) => j === i ? v : (others ? x / others * rest : rest / 3));
    $$('#bSliders .sl').forEach((row, j) => {
      if (j !== i) $('input', row).value = Math.round(B[j]);
      $$('.num', row)[0].textContent = 'NT$' + fmt(B[j]);
      $$('.num', row)[1].textContent = Math.round(B[j] / TOT * 100) + '%';
    });
    drawStack();
  });
  function bossSay(t, face) { $('#bBossSay').textContent = t; PX.drawSprite($('#bBossSpr'), { face, pose: face === 'happy' ? 'wave' : 'idle' }); }
  $('#bReset').addEventListener('click', () => { B = CHS.map(c => c[1]); drawB(); });
  $('#bBoss').addEventListener('click', () => {
    const t = '軟軟糖 下期預算建議（示範數據）\n總預算 NT$' + fmt(TOT) + '\n' + CHS.map((c, i) => `${c[0]}：NT$${fmt(B[i])}（${Math.round(B[i] / TOT * 100)}%）`).join('\n');
    try { navigator.clipboard && navigator.clipboard.writeText(t).catch(() => {}); } catch (e) { /* 忽略 */ }
    Deck.toast('已複製預算建議給老闆');
    bossSay('很清楚，就照這樣寄給代理商！', 'happy');
  });
  H.fri = { enter() { B = CHS.map(c => c[1]); drawB(); bossSay('嗯…先看看。', 'determined'); } };

  /* ========== 18 兩週後 ========== */
  let K2 = [];
  H.later = {
    enter() {
      K2 = [{ ch: 'G', n: 'SEM_產品字', c: 1 }, { ch: 'F', n: '261110_軟軟糖_活動_聖誕禮盒預購主視覺(圖框)', c: 3 }, { ch: 'F', n: '261120_軟軟糖_活動_交換禮物不踩雷(輪播)', c: 3 }, { ch: 'I', n: '芒果軟糖限動(Story)', c: 3 }];
      drawK('#kb2', K2, false);
      $('#lMail').classList.remove('on'); $('#lTwo').disabled = false;
    }
  };
  $('#lTwo').addEventListener('click', () => {
    const t = K2.find(x => x.ch === 'I'); t.c = 0; t.alert = 1; t.tag = '🔁 又出問題';
    drawK('#kb2', K2, false);
    $('#lMail').classList.add('on'); $('#lTwo').disabled = true;
    Deck.toast('「完成」的廣告又變差 → 自動回到待處理，明早 9 點寄信');
  });

  /* ========== 19 社群工具（左邊選、右邊看畫面） ========== */
  const seg = (arr, on) => `<span class="seg">${arr.map((t, i) => `<i class="${(Array.isArray(on) ? on.includes(i) : i === on) ? 'on' : ''}">${t}</i>`).join('')}</span>`;
  const kv = (k, v) => `<div class="kv"><small>${k}</small><span>${v}</span></div>`;
  const SOC = [
    { k: 'data', ic: 'chart', t: '社群數據', d: '抓粉專所有貼文，看互動與最佳發文時段', who: [['ada', '婷文・社群數據分析師', '哪篇貼文最紅，我算給你看！']],
      html: () => `<div class="sp-bar">${seg(['30 天', '90 天', '180 天'], 1)}<span class="sp"></span><button class="btn sm" data-act>立即同步</button><span class="pill">下載 CSV</span></div>
        <div class="lbl" id="spSync">抓粉專上所有貼文（包含手機、Meta Business Suite 直接發的）・上次同步：2026-12-02 22:07</div>
        <div class="sp-kpis"><div><small>貼文數</small><b>16</b><small>工作台發的 8・其他 8</small></div><div><small>總互動</small><b>28</b><small>心情＋留言＋分享＋收藏</small></div><div><small>平均每篇互動</small><b>2</b><small>發文滿 24 小時的 16 篇</small></div><div><small>互動率</small><b>4.96%</b><small>瀏覽 564 次</small></div></div>
        <div class="sp-adv"><small>分析建議</small><b>接下來可以這樣做</b><ul><li>下午（14–18 點）發文平均互動最高，主力貼文排在這個時段</li><li>有提問或請大家留言的貼文平均互動 3.7，文末記得加一句互動問題</li><li>短文案（60 字內）平均互動 4.4，粉絲偏好一眼看完的內容</li></ul></div>`,
      act: box => { $('#spSync', box).textContent = '抓粉專上所有貼文（包含手機、Meta Business Suite 直接發的）・上次同步：剛剛'; Deck.toast('已同步 FB、IG 貼文成效'); } },
    { k: 'post', ic: 'phone', t: '排程發文', d: '寫好貼文、選平台和時間，時間到自動發佈', who: [['moli', '子庭・AI 社群內容企劃', 'AI 幫你寫好貼文，時間到自動發！']],
      html: () => `<div class="sp-two post">
        <div class="box"><b>新增排程</b>
          <small>發到哪裡</small>${seg(['Facebook', 'Instagram', 'Threads'], 0)}
          <small>發文時間</small><div class="inp">2026/12/05 下午 08:00</div>
          <small>標題（內部辨識用）</small><div class="inp">聖誕禮盒預購開跑</div>
          <div class="inp dd">需要靈感？選一個套用 ▾</div>
          <div class="row"><small>貼文內容</small><span class="sp"></span><span class="pill">AI 潤飾</span><button class="btn sm" data-act>✦ AI 幫我寫</button></div>
          <div class="inp ta" id="spPostTx"><span class="ph">例：想事情時，嚼一顆。台灣芒果軟糖今天上市</span></div></div>
        <div class="box"><div class="row"><b>排程與紀錄</b><span class="sp"></span><span class="pill">更新已發文成效</span></div>
          <div class="rec"><span class="ok">已送出</span>Threads 12/2 下午11:06 <u>看貼文</u><b>節慶檔期｜情人節</b></div>
          <div class="rec"><span class="ok">已送出</span>FB 12/2 下午11:00 <u>看貼文</u><b>開箱試吃</b></div>
          <div class="rec"><span class="ok">已送出</span>IG 12/2 下午02:00 <u>看貼文</u><b>影片｜QQgummy_品牌短影音</b></div></div></div>`,
      act: box => typeText($('#spPostTx', box), '聖誕禮盒預購開跑！芒果、紅心芭樂、包種青茶一次收進禮盒，交換禮物不踩雷。想事情時，嚼一顆。#軟軟糖 #QQgummy', 30, fresh()) },
    { k: 'line', ic: 'line', t: 'LINE 回覆', d: '收件匣集中處理，回覆模板一鍵帶入', who: [['qing', '芷吟・LINE 顧客關係經理', '常見問題用模板，一鍵帶入回覆！']],
      html: () => `<div class="sp-bar">${seg(['收件匣', '自動回覆設定', '回覆模板', '訊息統計'], 0)}<span class="sp"></span><span class="pill">重新整理</span></div>
        <div class="sp-line">
          <div class="box ln-list">${seg(['待處理 1', '已處理 3', '已結案 0', '全部'], 0)}
            <div class="ln-it on"><b>顧客 Mia</b><span class="st" id="spLnSt">待處理</span><small>運費怎麼算？</small></div>
            <div class="ln-it"><b>顧客 阿明</b><span class="st done">已處理</span><small>已回：目前軟軟糖只有線上販售…</small></div></div>
          <div class="box ln-chat" id="spChat"><small>顧客訊息</small><div class="msg">運費怎麼算？</div><small class="r" id="spLnYou"></small>
            <div class="ln-in" id="spLnIn"><span class="ph">輸入回覆內容</span></div><button class="btn sm" data-act="send">送出回覆</button></div>
          <div class="box ln-help"><b>回覆助手</b>${seg(['全部', '問候', '常見問題', '訂單查詢', '售後服務'], 0)}
            <div class="tpl"><span>嗨嗨，歡迎加入軟軟糖家族…</span><i>帶入</i></div>
            <div class="tpl"><span>目前軟軟糖只有線上販售…</span><i>帶入</i></div>
            <div class="tpl hot"><span>訂單滿NT$500即可享免運…</span><button class="btn sm white" data-act="pick">帶入</button></div>
            <div class="tpl"><span>訂單成立後約1-3個工作天…</span><i>帶入</i></div>
            <small>處理狀態</small><div class="inp dd" id="spLnSel">待處理 ▾</div></div>
        </div>`,
      act: (box, btn) => {
        const inp = $('#spLnIn', box);
        if (btn.dataset.act === 'pick') { inp.textContent = '訂單滿NT$500即可享免運喔！'; return; }
        if (!inp.textContent || $('.ph', inp)) { Deck.toast('先從右邊「回覆助手」帶入模板'); return; }
        $('#spLnYou', box).textContent = '你的回覆';
        $('#spLnYou', box).insertAdjacentHTML('afterend', `<div class="msg me">${inp.textContent}</div>`);
        inp.innerHTML = '<span class="ph">輸入回覆內容</span>';
        $('#spLnSt', box).textContent = '已處理'; $('#spLnSt', box).classList.add('done'); $('#spLnSel', box).textContent = '已處理 ▾';
        Deck.toast('已回覆，狀態改成「已處理」');
      } },
    { k: 'lottery', ic: 'gift', t: '活動抽獎', d: '抓留言、設資格、確認名單後再抽', who: [['lele', '筑安・廣告與活動策略師', '先確認名單，公平抽出！']],
      html: () => `<div class="lot-steps"><i class="on">1. 選貼文</i>→<i class="on">2. 設定資格</i>→<i class="on">3. 確認名單</i>→<i id="spLotS4">4. 抽獎</i></div>
        <div class="sp-two">
          <div class="box"><b>1. 選擇活動貼文</b>${seg(['FB', 'IG', 'Threads'], 0)}<span class="pill">載入粉專最近貼文</span>
            <div class="inp">聖誕禮盒留言抽獎貼文</div><span class="pill hot">抓取留言</span>
            <b style="margin-top:6px">3. 符合資格名單</b><div class="sp-big">17 則留言 → <span class="hl-c">13 則符合</span></div></div>
          <div class="box"><b>2. 參加資格</b>${kv('必須包含關鍵字', '想吃,軟軟糖')}${kv('關鍵字條件', '任一個即可')}${kv('至少標記幾位朋友', '1')}${kv('中獎者幾天內要回覆', '3')}
            <div class="tgs"><i>同一人只算一次</i><i>回覆留言不算</i><i>排除粉專自己</i></div></div>
        </div>
        <div class="lot-draw"><b>4. 抽獎</b><small>中獎人數</small><span class="inp">2</span><small>備取人數</small><span class="inp">2</span><button class="btn sm" data-act>確認名單，開始抽獎</button></div>
        <div class="sp-res" id="spLotRes">準備好了就按抽獎</div>`,
      act: box => { $('#spLotRes', box).innerHTML = '中獎：<b>Mia、阿明</b>　備取：Leo、小魚<small>已寫入「抽獎紀錄」</small>'; $('#spLotS4', box).classList.add('on'); Deck.toast('抽獎完成，可以接著到卡片製作做「中獎名單」'); } },
    { k: 'card', ic: 'card', t: '卡片製作', d: '選版型、改文字，下載 PNG 或發成貼文', who: [['lele', '筑安・廣告與活動策略師', '節慶圖卡、優惠券，套版型馬上做好！'], ['shaka', '芷涵・品牌視覺總監', '品牌色自動套用！']],
      html: () => `<div class="sp-bar"><span class="pill">IG 直式 4:5 ▾</span><span class="sp"></span><span class="pill">發成貼文</span><span class="pill">做成 EDM</span><button class="btn sm" data-act>下載 PNG</button></div>
        <div class="tpls">${CARD_TPL.map((t, i) => `<button data-tpl="${i}" class="${i ? '' : 'on'}">${t[0]}</button>`).join('')}</div>
        <div class="sp-card"><div class="pv" id="spCardPv"></div>
          <div class="box sp-cardctl">${seg(['文字', '背景', '裝飾與圖片'], 0)}<span class="pill hot">✦ AI 推薦卡片文字</span>
            <div id="spCardKv"></div></div></div>`,
      act: box => {
        const n = $('#spCardPv b', box).textContent;
        if (window.__fromTue) { window.__fromTue = false; window.__cardAttached = n; Deck.toast(`已下載 ${n}.png，回到交付單附上`); setTimeout(() => Deck.goId('tue'), 700); }
        else Deck.toast(`已下載 ${n}.png（1080×1350）`);
      } },
    { k: 'form', ic: 'form', t: '問卷生成', d: '一鍵建立 Google 表單，回覆存進試算表', who: [['wei', '瑄穗・顧客洞察研究員', '顧客想要什麼，問卷告訴你！']],
      html: () => `<div class="sp-two form">
        <div class="box"><b>題目</b>${kv('問卷名稱', '軟軟糖口味調查')}
          <div class="q"><b>1.</b> 你最喜歡哪個口味？${seg(['單選', '複選', '1–5 分', '簡答'], 0)}<small>芒果／芭樂／烏龍茶</small></div>
          <div class="q"><b>2.</b> 甜度你覺得如何？${seg(['單選', '複選', '1–5 分', '簡答'], 2)}</div>
          <div class="q"><b>3.</b> 還想吃到什麼口味？${seg(['單選', '複選', '1–5 分', '簡答'], 3)}</div>
          <button class="btn sm" data-act>建立 Google 表單</button></div>
        <div class="box"><div class="row"><b>已建立的問卷</b><span class="sp"></span><span class="pill">重新整理</span></div><div id="spFormList" class="lbl">還沒有問卷</div></div></div>`,
      act: box => { $('#spFormList', box).innerHTML = '<div class="rec"><span class="ok">已建立</span><b>軟軟糖口味調查</b>回覆自動存進試算表・<u>開啟表單</u></div>'; Deck.toast('已建立 Google 表單，回覆會自動存進試算表'); } },
    { k: 'market', ic: 'search', t: '市場情報', d: '熱門搜尋與時事，排出行銷優先順序', who: [], tip: '每天整理熱門搜尋與時事，依「跟軟軟糖的關聯」排出優先順序！',
      html: () => `<div class="sp-bar"><b>關鍵字推薦</b><span class="lbl">點一下就複製</span><span class="sp"></span><button class="btn sm white" data-act="ai">✦ 用 AI 推薦</button><button class="btn sm" data-act="fetch">重新抓最新情報</button></div>
        <div class="mk3"><div class="box"><b>跟著趨勢</b><div class="kw">聖誕禮物 軟糖<small>節慶／檔期需求・貼文＋廣告</small></div><div class="kw">交換禮物 軟糖</div><div class="kw">跨年 軟糖</div></div>
          <div class="box"><b>長期經營</b><div class="kw">台灣水果系列<small>品牌商品名・廣告關鍵字</small></div><div class="kw">台灣茶系列</div><div class="kw">台灣伴手禮 軟糖<small>送禮、外國旅客會搜尋</small></div></div>
          <div class="box"><b># Hashtag</b><div class="tags">${['#軟軟糖', '#QQgummy', '#台灣零食', '#軟糖', '#零食推薦', '#伴手禮', '#辦公室零食', '#讀書零食', '#聖誕禮物', '#交換禮物'].map(t => `<i>${t}</i>`).join('')}</div><button class="btn sm white" data-act="copy">全部複製</button></div></div>
        <div class="mk-src"><span><b>今天建議先做</b></span><span><b>台灣熱門搜尋</b><small>Google Trends</small></span><span><b>近期時事</b><small>中央通訊社</small></span></div>`,
      act: (box, btn) => Deck.toast({ ai: 'AI 依品牌檔案推薦關鍵字', fetch: '已重新抓取熱門搜尋與時事', copy: '已複製 10 個 hashtag' }[btn.dataset.act]) },
    { k: 'brand', ic: 'heart', t: '品牌檔案', d: '名稱、配色、語氣，換品牌就換工作台', who: [], tip: '換一份品牌檔案，就是另一個品牌的工作台！',
      html: () => `<div class="sp-bar"><b>從品牌檔案自動填入</b><span class="sp"></span><button class="btn sm" data-act>儲存品牌</button></div>
        <div class="row"><div class="inp grow"><span class="ph">貼上 Google 文件網址</span></div><span class="pill dark">讀取並填入</span></div>
        <div class="sp-two brand">
          <div class="box"><b>基本資料</b>${kv('品牌名稱', '軟軟糖')}${kv('英文名稱', 'QQgummy')}${kv('品牌標語', '想事情時，嚼一顆。')}${kv('目標受眾', '10～40 歲學生與上班族，延伸至想嘗試台灣風味的外國旅客與送禮客群')}${kv('溝通語氣', '俏皮、清爽、親切、有好奇心')}</div>
          <div class="box"><b>品牌配色</b><div class="sw5">${[['主色', '#FF8A73'], ['輔色', '#F7C8D9'], ['強調色', '#BBDCF5'], ['背景色', '#FFF8F5'], ['文字色', '#4A2E2A']].map(([n, c]) => `<span><i style="background:${c}"></i>${n}<small>${c}</small></span>`).join('')}</div>
            <b>卡片字體與裝飾</b>${kv('卡片字體', '思源黑體（預設）')}<div class="row"><span class="pill">＋上傳裝飾</span><span class="pill">＋上傳背景</span></div></div></div>`,
      act: () => Deck.toast('已儲存：工作台的名稱、配色、建議用語和卡片預設值都從這裡來') }
  ];
  const CARD_TPL = [['新品上市', '新品上市', '想事情時，嚼一顆。', 'var(--pink)', 'gummy', '12/1 – 12/20', '立即搶購'], ['優惠券', '冬日優惠券', '滿 NT$500 折 NT$50', 'var(--coral)', 'star', '12/1 – 12/31', '立即使用'], ['節日賀卡', '聖誕快樂', '想事情時，嚼一顆。', 'var(--pink-l)', 'gift', '12/25', '一起過節'], ['抽獎活動', '留言抽軟糖', '留言「想吃」＋標記 1 位朋友', 'var(--blue)', 'gift', '12/1 – 12/7', '馬上留言'], ['中獎名單', '中獎名單', '恭喜 Mia、阿明！', 'var(--yellow)', 'star', '3 天內回覆', '私訊領獎']];
  function cardTpl(box, i) {
    const t = CARD_TPL[i], pv = $('#spCardPv', box);
    pv.style.background = t[3];
    pv.innerHTML = `<small class="brand">軟軟糖</small><i class="pi" data-i="${t[4]}"></i><b>${t[1]}</b><small>${t[2]}</small><span class="dt">${t[5]}</span><span class="cta">${t[6]}</span><div class="ft">@qqgummy</div>`;
    $('#spCardKv', box).innerHTML = kv('標題', t[1]) + kv('副標', t[2]) + kv('日期', t[5]) + kv('按鈕', t[6]);
    $$('[data-tpl]', box).forEach(b => b.classList.toggle('on', +b.dataset.tpl === i));
    hydrate(pv);
  }
  $('#socTiles').innerHTML = SOC.map((s, i) => `<button class="st-tile rbox" data-i="${i}"><i class="pi" data-i="${s.ic}"></i><div><h3>${s.t}</h3><p>${s.d}</p></div>
    <span class="st-who">${s.who.length ? s.who.map(w => sprite(w[0], 'idle', 'smile', '', 'data-nocape="1"')).join('') : '<img src="assets/logo.png" alt="">'}</span></button>`).join('');
  function socMount(box, s) {
    if (s.k === 'card') cardTpl(box, 0);
    hydrate(box);
    $$('[data-act]', box).forEach(b => b.addEventListener('click', () => s.act(box, b)));
    $$('[data-tpl]', box).forEach(b => b.addEventListener('click', () => cardTpl(box, +b.dataset.tpl)));
  }
  /* 各功能重點頁：右邊放同一個真實畫面 */
  $$('#stage .fpv').forEach(box => {
    const s = SOC.find(x => x.k === box.dataset.k);
    box.innerHTML = `<div class="sp-body spk-${s.k}">${s.html()}</div>`;
    socMount(box, s);
  });
  function socShow(i) {
    const s = SOC[i];
    $$('#socTiles .st-tile').forEach((t, j) => t.classList.toggle('on', j === i));
    const tips = s.who.length ? s.who : [[null, '小m總管', s.tip]];
    $('#socPrev').innerHTML = `<div class="crumb">社群經營工具 › ${s.t}</div><div class="sp-body spk-${s.k}">${s.html()}</div>
      <div class="sp-tips">${tips.map(w => `<div class="hero-tip sm">${w[0] ? sprite(w[0], 'wave', 'happy') : '<img class="px-img" src="assets/logo.png" style="width:64px;height:64px;box-shadow:0 0 0 4px var(--ink)" alt="">'}<div class="bubble rbox">${w[2]}<small>— ${w[1]}</small></div></div>`).join('')}</div>`;
    socMount($('#socPrev'), s);
    $$('#stage [data-id="social"] .app .side .si').forEach(si => si.classList.toggle('cur', si.dataset.tab === s.k));
  }
  $('#socTiles').addEventListener('click', e => { const t = e.target.closest('.st-tile'); if (t) socShow(+t.dataset.i); });
  let socWant = 0;
  window.addEventListener('deck:tab', e => { const i = SOC.findIndex(s => s.k === e.detail); if (i >= 0) { socWant = i; setTimeout(() => socShow(i), 260); } });
  H.social = { enter() { socShow(socWant); socWant = 0; } };

  /* ========== 真實帳號運作紀錄 ========== */
  $('#realWho').innerHTML = ['moli', 'ada', 'qing'].map(w => sprite(w, 'wave', 'happy', '', 'data-nocape="1"')).join('') +
    '<span>子庭・婷文・芷吟 實測</span>';
  const realZoom = $('#realZoom');
  $$('#stage [data-id="real"] [data-zoom]').forEach(f => f.addEventListener('click', () => {
    $('img', realZoom).src = $('img', f).src; realZoom.classList.add('on');
  }));
  realZoom.addEventListener('click', () => realZoom.classList.toggle('on', false));
  H.real = { leave() { realZoom.classList.toggle('on', false); } };

  /* ========== 19 導入前後 ========== */
  const BA = [
    ['看報表', '手動整理好幾個分頁', '代理商表格自動同步＋一句話報告'],
    ['發現問題', '等到週會才看到', '每天 9 點 Email，只寄新問題'],
    ['決定做什麼', '靠經驗猜', '每支廣告都有判斷＋可能原因'],
    ['交代代理商', 'LINE、Email 零散交代', '一張交付單：文案、素材、UTM、上線日'],
    ['確認效果', '沒有人追', '看板追到完成，變差自動拉回'],
    ['回報老闆', '每週重做一份', '一頁週報＋預算建議'],
    ['社群日常', '三個平台分別發、留言手動對', '一次排程三平台、抽獎一鍵完成、LINE 自動回']
  ];
  $('#baHelpers').innerHTML = HEROES.map(hh => sprite(hh.id, 'wave', 'happy', '', 'data-nocape="1"')).join('');
  function setBA(after) {
    $$('#baSwitch button').forEach(b => b.classList.toggle('on', (b.dataset.ba === 'after') === after));
    $('#baScene').classList.toggle('after', after);
    PX.drawSprite($('#anBA'), after ? { face: 'happy', pose: 'hold' } : { face: 'stress', pose: 'busy' });
    $('#anBA').classList.toggle('shake', !after);
    const t = $('#baTable');
    t.className = 'ba-table ' + (after ? 'after' : 'before');
    t.innerHTML = BA.map(r => `<tr><td>${r[0]}</td><td class="val">${after ? '✓ ' + r[2] : '✗ ' + r[1]}</td></tr>`).join('');
  }
  $$('#baSwitch button').forEach(b => b.addEventListener('click', () => setBA(b.dataset.ba === 'after')));
  H.after = { step(el, n) { setBA(n >= 1); } };


  /* ========== 21 試用路線 ========== */

  /* ========== 23 結尾 ========== */
  $('#lineup').innerHTML = [
    sprite('ada', 'hero', 'happy'), sprite('moli', 'wave', 'happy'), sprite('qing', 'wave', 'smile'),
    sprite('an', 'hold', 'happy', 'an'),
    sprite('lele', 'hero', 'happy'), sprite('shaka', 'wave', 'wink'), sprite('wei', 'hero', 'happy')
  ].join('');

  /* ========== 解法地圖（原始版） ========== */
  (function () {
    const groups = [
      { g: '廣告成效', items: [['今日總覽', 'mon9', 'lele', 'home'], ['廣告分析', 'mon10', 'lele', 'chart']] },
      { g: '社群經營工具', items: [['社群數據', 'f-data', 'ada', 'chart'], ['排程發文', 'f-post', 'moli', 'phone'], ['LINE 回覆', 'f-line', 'qing', 'line'], ['活動抽獎', 'f-lottery', 'lele', 'gift'], ['卡片製作', 'f-card', 'lele', 'card'], ['問卷生成', 'f-form', 'wei', 'form'], ['市場情報', 'f-market', null, 'search']] },
      { g: '設定', items: [['品牌檔案', 'f-brand', null, 'heart'], ['連線設定', null, null, 'gear']] }
    ];
    $('#modMap').innerHTML = groups.map(gr => `<div class="grp">${gr.g}</div><div class="items">` +
      gr.items.map(([t, id, who, ic]) => `<div class="mod-row${id ? '' : ' off'}"${id ? ` data-jump="${id}"` : ''}><i class="pi" data-i="${ic}"></i>${t}<span class="who">${who ? PX.CHARS[who].name : '小m總管'}</span></div>`).join('') +
      '</div>').join('');
    hydrate($('#modMap'));
  })();

  /* ========== 使用小m總管後：小安的一天 ========== */
  (function () {
    const DAY = [
      { d: '09:00', t: 'Email 提醒先到', p: '一早就收到小m總管的每日 Email：LINE「聖誕禮盒 LAP」花費暴增、「紅心芭樂新口味」ROAS 不到 1。不用自己翻報表，就知道今天先處理什麼。', face: 'shock', pose: 'idle', mods: ['每日 Email', '異常提醒'], go: 'mon9' },
      { d: '09:10', t: '今日總覽 3 分鐘看完', p: '打開今日總覽，一句話報告說明整體狀況，需要處理的廣告已經排好優先順序。', face: 'determined', pose: 'point', mods: ['今日總覽'], go: 'mon9' },
      { d: '10:00', t: '判斷：換、停，還是加碼', p: '廣告分析把 IG「交換禮物貼文」判成「換素材」，附上可能原因和驗證方式，小安不用再自己推理一整個早上。', face: 'determined', pose: 'point', mods: ['廣告分析', '素材判斷'], go: 'mon10' },
      { d: '11:00', t: '交代代理商', p: '卡片製作做好新的聖誕主視覺；交付單「AI 寫 3 版」挑一版文案，UTM 自動帶入，一鍵用 Gmail 寄給代理商。', face: 'smile', pose: 'idle', mods: ['卡片製作', '交付單'], go: 'tue' },
      { d: '14:00', t: '社群一次排好', p: '聖誕禮盒貼文一次排到 FB、IG、Threads，順手開一場留言抽獎，條件設好一鍵完成。', face: 'happy', pose: 'hero', mods: ['排程發文', '活動抽獎'], go: 'f-post' },
      { d: '16:00', t: '追蹤：改了有沒有變好', p: '代理商換上新素材後自動偵測上線，和上線前同樣長度的區間比較，點擊率回升一眼就看到；LINE 常見問題自動回覆。', face: 'happy', pose: 'idle', mods: ['處理看板', 'LINE 回覆'], go: 'wedthu' },
      { d: '17:30', t: '一頁週報給老闆', p: '一頁週報＋下期預算分配建議，「複製給老闆」。老闆要的結論，一頁就交代清楚。', face: 'happy', pose: 'wave', mods: ['一頁週報', '預算分配'], go: 'fri' },
      { d: '18:00', t: '準時下班！', p: '判斷、交代、追蹤都有人顧，小安今天準時下班。已完成的廣告如果又變差，小m總管隔天早上會再提醒。', face: 'wink', pose: 'hero', mods: ['自動回頭檢查'], go: 'later' }
    ];
    let idx = 0;
    $('#questList').innerHTML = DAY.map((w, i) => `<button class="qi" data-w="${i}"><span class="d">${w.d}</span>${w.t}</button>`).join('');
    function draw(i) {
      idx = i;
      $$('#questList .qi').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); });
      const w = DAY[i];
      $('#questDetail').innerHTML = `<div class="kicker">小安的一天・${w.d}</div><h3>${w.t}</h3><p>${w.p}</p>
        <div class="mods">${w.mods.map(m => `<span class="tag coral">${m}</span>`).join('')}</div>
        <div style="margin-top:22px"><button class="btn" data-jump="${w.go}">前往功能 →</button></div>
        ${sprite('an', w.pose, w.face)}`;
      hydrate($('#questDetail'));
    }
    $('#questList').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) draw(+b.dataset.w); });
    const last = DAY.length - 1;
    H.day = { enter(el, st) { draw(Math.min(st, last)); }, step(el, n) { if (n !== idx) draw(Math.min(n, last)); } };
  })();
})();
