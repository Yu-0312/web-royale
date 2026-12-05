/* =====================================================================
   WEB ROYALE — lobby.js（畫面：大廳 + 生成中）
   首頁大廳、玩家人數／搜刮時間設定、生成等待畫面、開場。
   Exports: window.UI_LOBBY = { playAgain, toLobby }
   ===================================================================== */
'use strict';
(function(){
  const { root, el, add, btn, prefs, savePrefs, U_now, U_sleep } = window.UI;
  const hideAll = () => { if(window.UI_OVERLAY) window.UI_OVERLAY.hideAll(); };
  // ---------- lobby DOM ----------
  const lobby = el('div','wr-lobby'); lobby.setAttribute('role','main');
  // hero (left)
  const hero = el('div','wr-hero');
  const line = el('p','wr-line'); add(line, '網頁上看到的東西，', el('b',null,'就是你的武器'));
  const kline = el('p','wr-line'); kline.style.marginTop = '8px';
  add(kline, '隨時說出 ', el('b',null,'拿取 · 跳 · 蹲 · 傳送'), ' 就會動；', el('b',null,'躲避'), ' 隨時能喊，拿到東西後說 ', el('b',null,'吃 · 揮 · 丟 · 格檔'), '。');
  const steps = el('div','wr-steps');
  [['1','備戰：學會 4 句關鍵詞'],['2','逛 50 個網頁，喊「拿取」撿武器'],['3','時間到，城區決戰到最後']].forEach(([n,t])=>{ const s=el('div','wr-step'); add(s, el('i',null,n), el('span',null,t)); steps.appendChild(s); });
  const keys = el('div','wr-keys'); add(keys, el('h3',null,'操作方式'));
  const ul = el('ul');
  [[['A','D'],'左右移動'],[['🎤'],'語音常開，直接說'],[['Q','H'],'換武器／補血'],[['吃','丟','格檔'],'食物／投擲／防禦'],[['躲避'],'隨機往上或往下閃'],[['Esc'],'暫停']]
    .forEach(([ks,label])=>{ const li=el('li'); ks.forEach((k,i)=>{ if(i) li.appendChild(document.createTextNode('/')); li.appendChild(el('kbd',null,k)); }); li.appendChild(el('span',null,label)); ul.appendChild(li); });
  keys.appendChild(ul);
  add(hero, el('div','wr-badge','BATTLE ROYALE · 2–10 人'), el('h1','wr-title','WEB ROYALE'), el('p','wr-sub','網頁大逃殺'), line, kline, steps, keys,
    el('p','wr-mvp','MVP：電腦玩家為 bot，線上多人連線開發中'));

  // form (right) — styled as a browser window
  const win = el('form','wr-win'); win.setAttribute('aria-label','開始遊戲設定'); win.addEventListener('submit', e=>{ e.preventDefault(); startPrimary(); });
  const bar = el('div','wr-bar'); ['#ff5f57','#febc2e','#28c840'].forEach(c=>{ const d=el('span'); d.style.background=c; bar.appendChild(d); });
  add(bar, el('div','wr-url','webroyale://大廳'));
  const form = el('div','wr-form');
  // name
  const rowName = el('div','wr-row'); const labName = el('label','wr-lab','玩家名稱'); labName.htmlFor='wr-name';
  const inName = el('input','wr-in'); inName.id='wr-name'; inName.maxLength=12; inName.value=prefs.name; inName.autocomplete='off'; inName.spellcheck=false;
  add(rowName, labName, inName);
  // players
  const rowP = el('div','wr-row'); const labP = el('div','wr-lab','玩家人數'); labP.id='wr-plab';
  const stepper = el('div','wr-step2'); stepper.setAttribute('role','group'); stepper.setAttribute('aria-labelledby','wr-plab');
  const minus = btn('−','wr-sq',()=>setPlayers(prefs.players-1)); minus.setAttribute('aria-label','減少玩家');
  const plus = btn('+','wr-sq',()=>setPlayers(prefs.players+1)); plus.setAttribute('aria-label','增加玩家');
  const num = el('div','wr-num'); num.setAttribute('aria-live','polite');
  const bots = el('div','wr-bots');
  add(stepper, minus, num, plus, bots); add(rowP, labP, stepper);
  function setPlayers(n){
    prefs.players = clamp(n,2,10); num.textContent=''; add(num, String(prefs.players), el('small',null,'人'));
    bots.textContent=''; add(bots, '你 + ', el('b',null,String(prefs.players-1)), ' 個電腦玩家');
    minus.disabled = prefs.players<=2; plus.disabled = prefs.players>=10;
  }
  setPlayers(prefs.players);
  // loot time
  const rowT = el('div','wr-row'); const labT = el('div','wr-lab','搜刮時間'); labT.id='wr-tlab';
  const seg = el('div','wr-seg'); seg.setAttribute('role','group'); seg.setAttribute('aria-labelledby','wr-tlab');
  const segBtns = [45,75,120].map(v=>{ const b=btn(`${v} 秒`, '', ()=>setLoot(v)); b.dataset.v=v; seg.appendChild(b); return b; });
  function setLoot(v){ prefs.loot=v; segBtns.forEach(b=>b.setAttribute('aria-pressed', String(Number(b.dataset.v)===v))); }
  setLoot(prefs.loot);
  add(rowT, labT, seg);
  // theme
  const rowTh = el('div','wr-row'); const labTh = el('label','wr-lab'); labTh.htmlFor='wr-theme'; add(labTh, '戰場主題', el('em',null,'選填'));
  const inTheme = el('input','wr-in'); inTheme.id='wr-theme'; inTheme.maxLength=20; inTheme.placeholder='例如：夜市、太空站、校園'; inTheme.autocomplete='off';
  const hintTh = el('div','wr-hint','讓 AI 依主題生成 50 個網頁，例如：夜市、太空站、校園');
  add(rowTh, labTh, inTheme, hintTh);
  // toggles
  const tg = el('div','wr-tg');
  function sw(label, checked, onChange){ const l=el('label','wr-sw'); const i=el('input'); i.type='checkbox'; i.checked=checked; i.addEventListener('change',()=>onChange(i.checked));
    add(l, el('span',null,label), i); return { l, i }; }
  const swSfx = sw('🔊 音效', prefs.sfx, v=>{ prefs.sfx=v; SFX.enabled=v; if(v){ SFX.ensure(); SFX.play('click'); } savePrefs(); });
  const swTts = sw('🗣 AI 語音播報', prefs.tts, v=>{ prefs.tts=v; S.settings.tts=v; savePrefs(); if(v) try{ window.speakLine('語音播報已開啟'); }catch(e){} });
  swTts.l.classList.add('wr-hide');
  add(tg, swSfx.l, swTts.l);
  // buttons
  const btns = el('div','wr-btns');
  const bAI = btn('✨ AI 生成戰場','wr-btn',()=>start(true)); bAI.disabled = true;
  const bQuick = btn('⚡ 今日戰場（快速開始）','wr-btn wr-alt',()=>start(false));
  const aiNote = el('div','wr-ainote','正在確認 AI 功能…');
  add(btns, bAI, bQuick, aiNote);
  add(form, rowName, rowP, rowT, rowTh, tg, btns);
  add(win, bar, form);
  add(lobby, hero, win);
  root.appendChild(lobby);

  let U_ai = null;   // null = checking
  aiAvailable().then(ok=>{
    U_ai = !!ok; bAI.disabled = !ok;
    if(ok){ aiNote.textContent = '首次使用會詢問是否允許 AI 生成'; }
    else { aiNote.textContent = '此環境無法使用 AI 生成，請用今日戰場（內建 56 種網頁）';
      hintTh.textContent = '今日戰場會優先挑選與主題相關的網頁'; bAI.classList.add('wr-ghost'); bQuick.classList.remove('wr-alt'); }
  }).catch(()=>{ U_ai=false; bAI.disabled=true; aiNote.textContent='此環境無法使用 AI 生成'; });
  ttsAvailable().then(ok=>{ if(ok){ swTts.l.classList.remove('wr-hide'); S.settings.tts = prefs.tts; } else { S.settings.tts = false; } }).catch(()=>{});

  function startPrimary(){ if(U_busy) return; start(U_ai===true); }
  // Enter starts the game (from inputs or when nothing is focused); buttons handle Enter natively
  addEventListener('keydown', e=>{
    if(e.key!=='Enter' || lobby.classList.contains('wr-hide') || S.phase!=='lobby') return;
    const a = document.activeElement;
    if(!a || a===document.body || a.tagName==='INPUT' && a.type!=='checkbox'){ e.preventDefault(); startPrimary(); }
  });

  // ---------- canvas backgrounds ----------
  const U_bgWins = (() => { const r = rng(hashStr('lobby-bg')); const out=[]; for(let i=0;i<24;i++){
    const d = 0.35 + r()*0.65; out.push({ x:r()*W, y:r()*(H+240)-120, w:(90+r()*110)*d, d, sp:(10+r()*16)*d, ph:r()*6.28, th:THEME_LIBRARY[i%THEME_LIBRARY.length], it:Math.floor(r()*4) }); }
    return out.sort((a,b)=>a.d-b.d); })();
  // small browser window with a theme's name + item emoji
  function miniWin(x, y, w, h, th, itemIdx, opts={}){
    const hb = Math.max(10, Math.min(18, h*0.18));
    ctx.save();
    if(opts.glow){ ctx.shadowColor = `hsla(${th.hue},90%,60%,.7)`; ctx.shadowBlur = opts.glow; }
    rr(x,y,w,h,Math.min(10,w*0.08)); ctx.fillStyle='#f3f5fa'; ctx.fill(); ctx.shadowBlur=0;
    ctx.save(); rr(x,y,w,h,Math.min(10,w*0.08)); ctx.clip();
    ctx.fillStyle=`hsl(${th.hue},72%,56%)`; ctx.fillRect(x,y,w,hb);
    for(let j=0;j<3;j++){ ctx.fillStyle='rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x+hb*0.6+j*hb*0.55, y+hb/2, hb*0.16, 0, 7); ctx.fill(); }
    ctx.fillStyle=`hsl(${th.hue},60%,93%)`; ctx.fillRect(x, y+hb, w, (h-hb)*0.5);
    ctx.restore();
    const it = th.items[itemIdx % th.items.length];
    drawEmoji(it ? it.emoji : '❓', x+w/2, y+hb+(h-hb)*0.36, Math.min(w*0.32, (h-hb)*0.46));
    const fs = Math.max(9, Math.min(15, w*0.12));
    let name = th.name; while(name.length>1 && txtW(name, fs, 800) > w-10) name = name.slice(0,-1);
    txt(name, x+w/2, y+h-(h-hb)*0.12, fs, '#1a2034', 800, 'center');
    ctx.restore();
  }
  function navyBg(t){
    const g = ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#070a16'); g.addColorStop(1,'#121a36'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(120,150,220,.07)';
    for(let x=20;x<W;x+=40) for(let y=20;y<H;y+=40) ctx.fillRect(x,y,2,2);
    const gl = ctx.createRadialGradient(260,640,10,260,640,520); gl.addColorStop(0,'rgba(255,138,61,.22)'); gl.addColorStop(1,'rgba(255,138,61,0)');
    ctx.fillStyle=gl; ctx.fillRect(0,0,W,H);
    const g2 = ctx.createRadialGradient(1060,90,10,1060,90,420); g2.addColorStop(0,'rgba(255,210,63,.12)'); g2.addColorStop(1,'rgba(255,210,63,0)');
    ctx.fillStyle=g2; ctx.fillRect(0,0,W,H);
  }
  function lobbyBg(alpha=1){
    const t = U_now()/1000;
    navyBg(t);
    for(const b of U_bgWins){
      const span = H+260; const y = ((b.y - t*b.sp) % span + span) % span - 130;
      const x = b.x + Math.sin(t*0.4+b.ph)*14*b.d;
      ctx.save(); ctx.globalAlpha = (0.12 + 0.42*b.d) * alpha;
      ctx.translate(x, y); ctx.rotate(Math.sin(t*0.3+b.ph)*0.05);
      miniWin(-b.w/2, -b.w*0.38, b.w, b.w*0.76, b.th, b.it + Math.floor((t+b.ph)/4));
      ctx.restore();
    }
    // soften the hero side so the title stays readable
    const vg = ctx.createLinearGradient(0,0,720,0); vg.addColorStop(0,`rgba(7,10,22,${0.55*alpha})`); vg.addColorStop(1,'rgba(7,10,22,0)');
    ctx.fillStyle = vg; ctx.fillRect(0,0,720,H);
    // flying weapons
    for(let k=0;k<5;k++){
      const per = 7, u = ((t + k*per/5) % per)/per; const th = THEME_LIBRARY[(Math.floor((t + k*per/5)/per)*5+k*7) % THEME_LIBRARY.length];
      const it = th.items.find(i=>i.kind!=='armor' && i.kind!=='heal') || th.items[0];
      const x = lerp(-60, W+60, u), y = 560 - Math.sin(u*Math.PI)*(260+k*40) + k*28;
      drawEmoji(it.emoji, x, y, 30, u*14, 0.35*alpha);
    }
  }
  PHASES.lobby = { update(){}, draw(){ lobbyBg(1); } };
  if(!PHASES.result) PHASES.result = { update(){}, draw(){ lobbyBg(0.6); confetti(); } };
  function confetti(){
    if(!(S.result && S.result.winner && S.result.winner===S.me)) return;
    const t = U_now()/1000;
    for(let i=0;i<70;i++){ const r = rng(i*977+3); const sp=60+r()*90, x0=r()*W; const y = ((r()*H + t*sp) % (H+40)) - 20;
      ctx.save(); ctx.translate(x0+Math.sin(t*2+i)*20, y); ctx.rotate(t*3+i); ctx.fillStyle=COLORS[i%COLORS.length]; ctx.fillRect(-5,-3,10,6); ctx.restore(); }
  }

  // ---------- generation screen ----------
  let U_gen = null, U_busy = false;
  const U_TIPS = ['提示：站在黃色跳躍點說「跳」，才會往上跳','提示：站在卡片或平台上說「蹲」，才會往下穿','提示：走近東西說「拿取」，換頁要說「傳送」','提示：語音一直開著，直接說「拿取／跳／蹲／傳送／躲避／吃／丟／格檔」就會動作（🎤 可關）','提示：護甲和補血道具也很重要，別只撿武器',
    '提示：時間到後所有人會被傳送到城區決戰','提示：毒圈會從兩側往中間縮，別待在邊緣'];
  const skip = el('button','wr-skip wr-hide','跳過等待，用已生成的網頁開打'); skip.type='button'; root.appendChild(skip);
  PHASES.gen = {
    update(){},
    draw(){
      const g = U_gen; if(!g){ navyBg(0); return; }
      const now = U_now(), t = now/1000;
      navyBg(t);
      const title = g.done ? '戰場生成完成' : g.ai ? 'AI 正在生成戰場…' : '載入今日戰場…';
      txt(title, W/2, 66, 40, '#fff', 900, 'center');
      const sub = g.theme ? `主題：${g.theme}` : (g.ai ? '50 個全新虛構網頁' : `內建網頁庫 · ${todayKey()}`);
      txt(sub, W/2, 98, 17, '#8d9bb8', 700, 'center');
      // progress bar
      const bw = 560, bx = W/2-bw/2, by = 114, p = g.shown/50;
      rr(bx,by,bw,14,7); ctx.fillStyle='#1a2238'; ctx.fill();
      if(p>0){ rr(bx,by,Math.max(14,bw*p),14,7); const gr=ctx.createLinearGradient(bx,0,bx+bw,0); gr.addColorStop(0,'#ffd23f'); gr.addColorStop(1,'#ff8a3d'); ctx.fillStyle=gr; ctx.fill(); }
      txt(`${g.n} / 50`, bx+bw+16, by+13, 16, '#ffd23f', 900);
      if(!g.done && g.ai){ const secs = Math.floor((now-g.start)/1000); txt(`${secs} 秒`, bx-16, by+13, 14, '#8d9bb8', 700, 'right'); }
      // grid 10 × 5
      const cw=110, ch=92, gap=10, gx=(W-(cw*10+gap*9))/2, gy=150;
      g.shown = 0;
      for(let i=0;i<50;i++){
        const cx = gx + (i%10)*(cw+gap), cy = gy + Math.floor(i/10)*(ch+gap+4);
        const th = g.themes[i], at = g.arrived[i];
        if(th && at!==undefined && now>=at){
          g.shown++;
          const k = eback((now-at)/320);
          ctx.save(); ctx.translate(cx+cw/2, cy+ch/2); ctx.scale(k,k);
          miniWin(-cw/2, -ch/2, cw, ch, th, 0, { glow: now-at<600 ? 18*(1-(now-at)/600) : 0 });
          ctx.restore();
        } else {
          rr(cx,cy,cw,ch,9); ctx.fillStyle='rgba(20,27,48,.9)'; ctx.fill();
          ctx.save(); ctx.setLineDash([5,5]); ctx.strokeStyle='#2b3657'; ctx.lineWidth=1.5; rr(cx+.5,cy+.5,cw-1,ch-1,9); ctx.stroke(); ctx.restore();
          const sh = 0.5+0.5*Math.sin(t*4 - i*0.35);
          ctx.fillStyle=`rgba(80,100,150,${0.12+0.12*sh})`;
          rr(cx+10,cy+12,cw-20,10,5); ctx.fill(); rr(cx+10,cy+32,cw-40,8,4); ctx.fill(); rr(cx+10,cy+48,cw-30,8,4); ctx.fill();
          if(i===g.n && !g.done){ ctx.strokeStyle=C.yel; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(cx+cw/2, cy+ch-22, 9, t*6, t*6+4.2); ctx.stroke(); }
        }
      }
      if(g.note && !g.done) txt(g.note, W/2, 702, 16, C.yel, 700, 'center');
      else if(!g.done){ const tip = U_TIPS[Math.floor(t/3.2) % U_TIPS.length]; ctx.save(); ctx.globalAlpha = 0.55 + 0.45*Math.sin(((t%3.2)/3.2)*Math.PI); txt(tip, W/2, 702, 16, '#c9d3ea', 700, 'center'); ctx.restore(); }
      if(g.done){
        const u = (now-g.doneAt)/1000;
        ctx.fillStyle=`rgba(5,7,14,${0.72*eo(u/0.3)})`; ctx.fillRect(0,0,W,H);
        const s = lerp(1.6,1,eback(u/0.45));
        ctx.save(); ctx.globalAlpha = clamp(u/0.2,0,1); ctx.translate(W/2, H/2); ctx.scale(s,s);
        ctx.shadowColor=C.org; ctx.shadowBlur=40; txt('完成！', 0, 20, 110, C.yel, 900, 'center'); ctx.restore();
        ctx.save(); ctx.globalAlpha = clamp((u-0.2)/0.3,0,1);
        txt(g.srcLabel, W/2, H/2+80, 22, '#fff', 800, 'center');
        if(g.note) txt(g.note, W/2, H/2+116, 17, C.yel, 700, 'center');
        ctx.restore();
      }
    }
  };

  async function start(useAI){
    if(U_busy || S.phase!=='lobby') return;
    if(useAI && U_ai!==true) return;
    U_busy = true;
    SFX.ensure();
    const name = (inName.value.replace(/\s+/g,' ').trim() || '玩家').slice(0,12);
    const theme = inTheme.value.replace(/\s+/g,' ').trim().slice(0,20);
    prefs.name = name; prefs.theme = theme; savePrefs();
    S.settings.name = name; S.settings.players = prefs.players; S.settings.theme = theme; S.settings.lootTime = prefs.loot;
    S.settings.tts = prefs.tts && !swTts.l.classList.contains('wr-hide');
    if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
    lobby.classList.add('wr-hide');
    U_gen = { ai:useAI, theme, n:0, shown:0, themes:[], arrived:[], done:false, doneAt:0, note:'', srcLabel:'', start:U_now() };
    setPhase('gen');
    let lastTick = 0;
    const onProgress = (n, partial) => {
      const g = U_gen; if(!g || g.done) return;
      const now = U_now(), prev = g.n;
      n = clamp(n|0, 0, 50);
      for(let i=0;i<n;i++){ if(partial[i]) g.themes[i] = partial[i]; if(g.arrived[i]===undefined) g.arrived[i] = now + (i-prev)*35; }
      g.n = Math.max(g.n, n);
      if(n>prev && now-lastTick>90){ lastTick=now; SFX.play('tick'); }
    };
    const ctrl = (typeof AbortController!=='undefined') ? new AbortController() : null;
    let skipT = 0;
    if(useAI && ctrl){
      skipT = setTimeout(()=>{ if(U_gen && !U_gen.done) skip.classList.remove('wr-hide'); }, 8000);
      skip.onclick = () => { SFX.play('click'); skip.classList.add('wr-hide'); ctrl.abort(); };
    }
    const res = await generateThemes({ theme, count:50, useAI, onProgress, signal: ctrl ? ctrl.signal : undefined });
    clearTimeout(skipT); skip.classList.add('wr-hide'); skip.onclick = null;
    const g = U_gen;
    const now = U_now();
    res.themes.forEach((th,i)=>{ g.themes[i]=th; if(g.arrived[i]===undefined) g.arrived[i]=now; });
    g.n = res.themes.length; g.note = res.note || '';
    g.srcLabel = res.source==='ai' ? 'AI 生成了 50 個網頁' : res.source==='mixed' ? 'AI 網頁 + 內建網頁' : (theme ? `今日戰場 · 主題「${theme}」` : '今日戰場 · 50 個網頁');
    // let the last cards pop in, then show 完成
    await U_sleep(Math.max(0, (Math.max(...g.arrived.filter(a=>a!==undefined)) - U_now())) + 300);
    g.done = true; g.doneAt = U_now(); SFX.play('pickup');
    await U_sleep(g.note ? 1700 : 1000);
    U_busy = false;
    if(S.phase!=='gen') return;
    const seed = useAI ? (Math.random()*4294967296)>>>0 : hashStr(todayKey()+theme);
    U_lastMatch = { players: prefs.players, lootTime: prefs.loot, name };
    U_launch(res.themes, seed);
  }
  let U_lastMatch = null;
  function U_launch(themes, seed){
    hideAll(); window.__WR_PAUSED = false;
    for(const k in KEY) KEY[k] = false;
    if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
    try{ startMatch({ themes, seed, players:U_lastMatch.players, lootTime:U_lastMatch.lootTime, name:U_lastMatch.name }); }
    catch(e){ console.error('[ui] startMatch failed', e); toLobby(); }
  }
  function playAgain(){
    if(!U_lastMatch || !S.themes || !S.themes.length){ toLobby(); return; }
    U_launch(S.themes, (Math.random()*4294967296)>>>0);
  }
  function toLobby(){
    hideAll(); window.__WR_PAUSED = false; U_busy = false;
    for(const k in KEY) KEY[k] = false;
    setPhase('lobby'); lobby.classList.remove('wr-hide');
    setTimeout(()=>{ try{ (U_ai ? bAI : bQuick).focus({ preventScroll:true }); }catch(e){} }, 0);
  }


  window.UI_LOBBY = { playAgain, toLobby };
})();
