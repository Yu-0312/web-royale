/* =====================================================================
   WEB ROYALE — prep.js
   ① 備戰熱身（前導關卡）：開打前的訓練場，四個定點 + 四句關鍵詞
   ② 關鍵詞指令列：拿取 / 跳 / 蹲 / 傳送 —— 站到定點說（或打）出來才會觸發
   Exports: window.PREP = { open, close, setHint, submit }, PHASES.warmup
   ===================================================================== */
'use strict';
(function(){

  // ========== 0. 共用常數 ==========
  const P_FLOOR = 660;
  const P_KW = { take:'拿取', jump:'跳', crouch:'蹲', teleport:'傳送', dodge:'躲避', eat:'吃', swing:'揮', throw:'丟', block:'格檔' };
  const P_ORDER = ['take', 'jump', 'crouch', 'teleport', 'dodge', 'eat', 'swing', 'throw', 'block'];
  const P_NUM = ['①', '②', '③', '④'];
  // 每個動作用在哪裡（滑到按鈕上會顯示）
  const P_TIP = {
    take:'隨時喊都算：撿最近的一件東西', jump:'隨時喊都算：地上跳、空中再接一次＝二段跳', crouch:'隨時喊都算：平台上一樣會往下穿', teleport:'隨時喊都算：傳到最近的傳送門',
    dodge:'隨時都能喊：隨機往上一閃、或往下一鑽',
    eat:'吃掉身上的補血食物，血滿就轉成護盾', swing:'揮出手上的武器', throw:'把手上的東西丟出去（決戰時砸人）',
    block:'舉起武器格檔，傷害剩三成',
  };
  // 同義詞（順序 = 優先序）：先判斷傳送，避免「跳頁」被當成「跳」
  // 同義詞（順序 = 優先序）：長的、不會撞的放前面；英文也收（jump / crouch / block …）
  const P_SYN = [
    ['teleport', ['傳送門', '傳送', '進入', '進門', '進去', '跳頁', '換頁', '換下一頁', '下一頁', '過去', '出發', 'teleport']],
    ['take',     ['拿取', '拿去', '拿走', '拿起', '拿東西', '拿', '撿起', '撿取', '撿東西', '撿', '拾取', '取走', '收下', 'pickup', 'take', 'grab']],
    ['eat',      ['吃掉', '吃', '喝掉', '喝', '服用', '嗑', '咬', '啃', '飲', 'eat', 'drink']],
    ['swing',    ['揮舞', '揮砍', '揮', '砍', '攻擊', '揍', '敲', '打', 'attack']],
    ['throw',    ['丟出去', '丟掉', '丟出', '扔出去', '扔', '砸', '投擲', '丟', 'throw']],
    ['dodge',    ['躲避', '閃避', '躲開', '閃開', '閃掉', '回避', '避開', '躲', '閃', 'dodge']],
    ['block',    ['格檔', '格擋', '擋下', '擋住', '防禦', '舉盾', '舉起', '擋', 'block']],
    ['crouch',   ['蹲下來', '蹲下', '下蹲', '蹲低', '往下', '下去', '下來', '蹲', 'crouch', 'duck']],
    ['jump',     ['跳起來', '跳一下', '跳躍', '起跳', '往上', '上去', '跳', '蹦', '躍', 'jump']],
  ];
  // 語音辨識偶爾吐簡體，先轉成繁體再比對
  const P_S2T = { '传':'傳','门':'門','进':'進','页':'頁','换':'換','跃':'躍','击':'擊','挡':'擋','挥':'揮',
    '丢':'丟','闪':'閃','捡':'撿','开':'開','关':'關','动':'動','护':'護','备':'備','战':'戰','场':'場',
    '声':'聲','说':'說','过':'過','来':'來','这':'這','御':'禦','术':'術','点':'點','敌':'敵','对':'對',
    '头':'頭','后':'後','里':'裡','么':'麼','备':'備','击':'擊','跃':'躍','挡':'擋','闪':'閃' };
  const P_TRIM = '，。、！？!?,.;:：；「」『』（）()[]【】〈〉~～…—－-＿_*“”‘’';

  function P_norm(v){
    let out = '';
    for(const ch of String(v == null ? '' : v)){
      if(ch.trim() === '') continue;
      if(P_TRIM.indexOf(ch) >= 0) continue;
      out += (P_S2T[ch] || ch);
    }
    return out.toLowerCase();
  }
  function P_match(raw){
    const s = P_norm(raw); if(!s) return '';
    for(const pair of P_SYN){ const key = pair[0]; for(const wd of pair[1]) if(s.indexOf(wd) >= 0) return key; }
    return '';
  }

  // ========== 1. 指令列 DOM ==========
  const css = `
  .wr-cmd{position:absolute;left:1052px;top:568px;width:216px;display:none;flex-wrap:wrap;align-items:center;gap:7px;font-family:${FONT};box-sizing:border-box;z-index:5}
  .wr-cmd.wr-on{display:flex}
  .wr-chips{order:3;flex:1 1 100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .wr-chip{height:32px;padding:0 4px;border-radius:9px;border:1.5px solid #2f3a5c;background:#1a2238;color:#e8ecf8;font:900 14px ${FONT};cursor:pointer;line-height:1;white-space:nowrap;overflow:hidden;transition:background .12s,box-shadow .12s,transform .08s}
  .wr-chip:hover{background:#243052;border-color:#3d4b78}
  .wr-chip:active{transform:translateY(1px)}
  .wr-chip:focus-visible{outline:2px solid #3ad0ff;outline-offset:1px}
  .wr-chip.hot{background:#ffd23f;border-color:#ffd23f;color:#141824;box-shadow:0 0 0 3px rgba(255,210,63,.35),0 0 14px rgba(255,210,63,.45)}
  .wr-cin{order:1;flex:1 1 120px;min-width:0;height:34px;border-radius:10px;border:1.5px solid #2f3a5c;background:#141a2a;color:#fff;font:700 14px ${FONT};padding:0 10px;outline:none;box-sizing:border-box}
  .wr-cin::placeholder{color:#7d89a8;font-weight:700;font-size:12.5px}
  .wr-cin:focus{border-color:#ff8a3d;box-shadow:0 0 0 3px rgba(255,138,61,.28)}
  .wr-mic{order:2;flex:none;width:38px;height:34px;border-radius:10px;border:1.5px solid #2f3a5c;background:#1a2238;cursor:pointer;font-size:15px;line-height:1;display:grid;place-items:center;padding:0}
  .wr-mic.on{background:#1f5c3d;border-color:#3ddc84;box-shadow:0 0 0 3px rgba(61,220,132,.25)}
  .wr-mic:focus-visible,.wr-cin:focus-visible{outline:2px solid #3ad0ff;outline-offset:1px}
  .wr-cmd.wr-ok{animation:wr-flash-ok .34s ease-out}
  .wr-cmd.wr-bad{animation:wr-flash-bad .34s ease-out}
  @keyframes wr-flash-ok{0%{filter:none}30%{filter:drop-shadow(0 0 9px #3ddc84)}100%{filter:none}}
  @keyframes wr-flash-bad{0%,100%{transform:none}20%{transform:translateX(-5px)}40%{transform:translateX(4px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
  `;
  const P_css = document.createElement('style'); P_css.textContent = css; document.head.appendChild(P_css);

  const P_root = document.getElementById('ui');
  const P_bar = document.createElement('div');
  P_bar.className = 'wr-cmd';
  P_bar.setAttribute('role', 'group');
  P_bar.setAttribute('aria-label', '關鍵詞指令列');
  const P_chipWrap = document.createElement('div'); P_chipWrap.className = 'wr-chips';
  const P_chips = {};
  let P_chipKeys = [];
  // 指令列只顯示「現在真的能做的事」（滑過去也有說明）
  function P_buildChips(keys){
    P_chipKeys = (keys || []).slice(0, 6);
    P_chipWrap.textContent = '';
    for(const k in P_chips) delete P_chips[k];
    for(const k of P_chipKeys){
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'wr-chip'; b.textContent = P_KW[k] || k;
      b.title = (P_TIP[k] ? P_TIP[k] + '：' : '') + '說「' + (P_KW[k] || k) + '」';
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => { try{ SFX.ensure(); }catch(e){} P_commit(k); });
      P_chipWrap.appendChild(b); P_chips[k] = b;
    }
  }
  function P_setChips(list){
    const keys = (list && list.length ? list : P_ORDER).slice(0, 6);
    if(keys.join(',') === P_chipKeys.join(',')) return;
    P_buildChips(keys);
    P_paint();
  }
  P_buildChips(P_ORDER.slice(0, 4));
  const P_input = document.createElement('input');
  P_input.className = 'wr-cin'; P_input.type = 'text'; P_input.maxLength = 24;
  P_input.autocomplete = 'off'; P_input.spellcheck = false;
  P_input.placeholder = '🎙️ 直接說關鍵詞（或打字 + Enter）';
  const P_mic = document.createElement('button');
  P_mic.type = 'button'; P_mic.className = 'wr-mic'; P_mic.textContent = '🎤';
  P_mic.title = '語音輸入（需要麥克風權限）';
  P_bar.appendChild(P_chipWrap); P_bar.appendChild(P_input); P_bar.appendChild(P_mic);
  if(P_root) P_root.appendChild(P_bar);

  // ========== 2. 狀態 ==========
  let P_handler = null, P_active = false, P_hint = '', P_flashT = 0;

  function P_paint(){
    for(const k of P_ORDER){ if(P_chips[k]) P_chips[k].classList.toggle('hot', k === P_hint); }
    const ph = P_hint ? '現在說：「' + P_KW[P_hint] + '」'
      : P_voiceOn() ? '直接說，或打字 + Enter'
                    : 'Enter 打字 · 🎤 開語音';
    if(P_input.placeholder !== ph) P_input.placeholder = ph;
  }
  function P_flash(kind){
    P_bar.classList.remove('wr-ok', 'wr-bad');
    void P_bar.offsetWidth;
    P_bar.classList.add(kind === 'ok' ? 'wr-ok' : 'wr-bad');
    clearTimeout(P_flashT);
    P_flashT = setTimeout(() => P_bar.classList.remove('wr-ok', 'wr-bad'), 380);
  }
  function P_ok(msg){ if(msg) toast('✔ ' + msg, C.grn); P_flash('ok'); }
  function P_fail(msg){ try{ SFX.play('hurt'); }catch(e){} toast('✘ ' + msg, C.org); P_flash('bad'); }

  function P_commit(key, silent){
    if(!P_active || !P_handler) return;
    if(window.__WR_PAUSED){ if(!silent) P_fail('遊戲暫停中，先按 Esc 繼續'); return; }
    let res = null;
    try{ res = P_handler(key); }catch(e){ console.error('[prep] handler', e); }
    if(!res) res = { ok:false, msg:'現在不能' + (P_KW[key] || '這樣做') };
    if(res.ok) P_ok(res.msg); else P_fail(res.msg || '現在不能' + P_KW[key]);
  }
  function P_submit(raw){
    if(!P_active) return;
    const text = String(raw == null ? '' : raw).trim();
    if(!text) return;
    const key = P_match(text);
    if(!key){ P_fail('「' + text.slice(0, 8) + '」聽不懂。只能說：拿取、跳、蹲、傳送'); return; }
    P_commit(key);
  }

  function P_open(handler, opts){
    opts = opts || {};
    P_handler = handler || null;
    P_active = !!P_handler;
    P_hint = ''; P_paint();
    P_bar.classList.toggle('wr-on', P_active);
    if(opts.chips) P_setChips(opts.chips);
    if(P_active){
      if(opts.focus === false){ try{ P_input.blur(); }catch(e){} }   // 決戰階段保留鍵盤操作
      else setTimeout(() => { try{ if(P_active && document.activeElement !== P_input) P_input.focus({ preventScroll:true }); }catch(e){} }, 40);
      P_syncMic();
      setTimeout(P_armRec, 150);      // 一進場就把語音打開聽
    } else P_stopRec();
  }
  function P_close(){
    P_handler = null; P_active = false; P_hint = '';
    P_bar.classList.remove('wr-on', 'wr-ok', 'wr-bad');
    P_input.value = '';
    try{ P_input.blur(); }catch(e){}
    P_stopRec();     // 收麥克風，但記住使用者的選擇（下個階段會自己再開）
  }
  function P_setHint(key){ key = key || ''; if(key === P_hint) return; P_hint = key; P_paint(); }

  // ========== 2b. 通用動作：吃／揮／丟／格檔 ==========
  // 備戰、搜刮用這一版；決戰階段由 battle.js 換成會真的打到人的版本。
  const ACT = {
    eat(me){
      if(!me || !me.alive) return { ok:false, msg:'現在動不了' };
      if(!me.heals.length) return { ok:false, msg:'身上沒有吃的：先對補血的道具說「拿取」' };
      if(me.hp >= 100 && me.armor >= 100) return { ok:false, msg:'血量和護盾都滿了，先留著' };
      const h = me.heals[0];
      if(me.hp < 100){
        if(!useHeal(me)) return { ok:false, msg:'還吃不下（補血冷卻中）' };
        return { ok:true, msg:'吃掉 ' + h.emoji + h.name + '，補血 +' + h.amount };
      }
      me.heals.shift();
      const sh = Math.max(6, Math.round(h.amount * 0.6));
      me.armor = Math.min(100, me.armor + sh);
      addFloat(me.space, me.x, me.y - 66, '護盾 +' + sh, C.armor, 16);
      return { ok:true, msg:'血量滿了：' + h.emoji + h.name + ' 轉成護盾 +' + sh };
    },
    swing(me){
      if(!me || !me.alive) return { ok:false, msg:'現在動不了' };
      if(me.atkCd > 0) return { ok:false, msg:'剛出手，還在冷卻' };
      const w = curWeapon(me);
      me.swingT = 0.24; me.atkCd = 0.25;
      try{ SFX.play('swing'); }catch(e){}
      addFloat(me.space, me.x, me.y - 60, w.emoji, C.yel, 20);
      return { ok:true, msg:'揮出 ' + w.emoji + w.name + (S.phase === 'battle' ? '！' : '（決戰時這樣就能打人）') };
    },
    throwAway(me){
      if(!me || !me.alive) return { ok:false, msg:'現在動不了' };
      if(me.atkCd > 0) return { ok:false, msg:'剛出手，還在冷卻' };
      let it = me.weapons[me.cur] || null, isWeapon = !!it;
      if(!it && me.heals.length) it = me.heals[0];
      if(!it) return { ok:false, msg:'手上沒有東西可以丟（拳頭丟不出去）' };
      me.atkCd = 0.55; me.swingT = 0.18;
      if(isWeapon){ me.weapons.splice(me.cur, 1); if(me.cur >= me.weapons.length) me.cur = Math.max(0, me.weapons.length - 1); }
      else me.heals.shift();
      try{ SFX.play('throw'); }catch(e){}
      addBurst(me.space, me.x + me.face * 22, me.y - 44, '#ffd23f', 10);
      addFloat(me.space, me.x + me.face * 34, me.y - 58, it.emoji, C.yel, 24);
      return { ok:true, msg:'把 ' + it.emoji + it.name + ' 丟出去' + (S.phase === 'battle' ? '！' : '（決戰時可以砸人）') };
    },
    dodge(me){
      if(!me || !me.alive) return { ok:false, msg:'現在動不了' };
      if((me.dodgeCd || 0) > 0) return { ok:false, msg:'剛閃過，喘一下再說' };
      me.dodgeCd = 0.5;
      addBurst(me.space, me.x, me.y - 8, C.cyan, 9);
      const up = Math.random() < 0.5;
      if(up){
        me.vy = -JUMP_V * 0.92; me.grounded = false;
        if(me.jumps !== undefined) me.jumps = Math.max(me.jumps, 1);
        addFloat(me.space, me.x, me.y - 74, '躲避 ↑', C.cyan, 16);
        try{ SFX.play('jump'); }catch(e){}
        return { ok:true, msg:'往上一閃！' };
      }
      me.dropT = 0.3; me.vy = Math.max(me.vy, 560); me.grounded = false; me.squatT = 0.32;
      addFloat(me.space, me.x, me.y - 74, '躲避 ↓', C.cyan, 16);
      try{ SFX.play('jump'); }catch(e){}
      return { ok:true, msg:'往下一鑽！' };
    },
    block(me){
      if(!me || !me.alive) return { ok:false, msg:'現在動不了' };
      if(me.blockT > 0) return { ok:false, msg:'已經在格檔了' };
      me.blockT = 0.75;
      try{ SFX.play('block'); }catch(e){}
      return { ok:true, msg:'舉起 ' + curWeapon(me).emoji + ' 格檔：受到的傷害只剩三成' };
    },
  };
  function ACT_chips(me){
    const out = [];
    if(!me) return out;
    if(me.heals.length) out.push('eat');
    if(me.weapons.length) out.push('swing', 'throw');
    out.push('block');
    return out;
  }
  // 關鍵詞 → 動作（「丟」不是 throwAway 的屬性名，這裡統一對應）
  function ACT_do(key, me){
    const fn = key === 'throw' ? ACT.throwAway : ACT[key];
    return fn ? fn(me) : null;
  }
  window.ACT = ACT; window.ACT_chips = ACT_chips; window.ACT_do = ACT_do;

  // ========== 3. 語音辨識：一直開著聽，聽到關鍵詞就觸發 ==========
  // 「想不想用語音」（P_micWant，會記住）和「現在有沒有在聽」（P_rec）是兩件事。
  const P_SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const P_VOICE_KEY = 'wr_voice_on';
  let P_micWant = true;
  try{ if(localStorage.getItem(P_VOICE_KEY) === '0') P_micWant = false; }catch(e){}
  let P_rec = null, P_recT = 0, P_netErr = 0, P_toldVoice = false, P_blocked = false;

  // 一句話 → 觸發序列：「跳 跳」→['jump','jump']、「跳頁」→['teleport']、「拿取」→['take']
  function P_seq(raw){
    let rest = P_norm(raw); const out = [];
    for(let guard = 0; guard < 8 && rest; guard++){
      let best = null;
      for(const pair of P_SYN){
        for(const wd of pair[1]){
          const i = rest.indexOf(wd);
          if(i < 0) continue;
          if(!best || i < best.i || (i === best.i && wd.length > best.w.length)) best = { key: pair[0], i, w: wd };
        }
      }
      if(!best) break;
      out.push(best.key);
      rest = rest.slice(0, best.i) + rest.slice(best.i + best.w.length);
    }
    return out;
  }

  function P_voiceOn(){ return !!(P_SR && P_micWant && !P_blocked); }
  function P_syncMic(){
    if(!P_mic) return;
    const on = P_voiceOn();
    P_mic.classList.toggle('on', on);
    P_mic.textContent = on ? '🎙️' : '🎤';
    P_mic.title = P_blocked ? '麥克風被擋住了，點一下再試一次'
      : on ? '語音一直開著：說「拿取／跳／蹲／傳送」就會動作（按一下關掉）'
           : '語音關掉了，按一下開啟（也可以直接打字）';
    P_paint();
  }

  function P_stopRec(){
    clearTimeout(P_recT); P_netErr = 0;
    const r = P_rec; P_rec = null;
    if(r){ try{ r.onend = null; r.onerror = null; r.onresult = null; r.onstart = null; r.abort(); }catch(e){} }
  }

  function P_startRec(){
    clearTimeout(P_recT);
    if(!P_voiceOn() || !P_active || P_rec) return;
    let rec = null;
    try{ rec = new P_SR(); }catch(e){ return; }
    P_rec = rec;
    rec.lang = 'zh-TW'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 5;
    const done = {};                       // 每個辨識結果已經觸發到第幾個詞
    rec.onstart = () => {
      P_netErr = 0; P_lastHeard = performance.now(); P_syncMic();
      if(!P_toldVoice){ P_toldVoice = true; toast('🎙️ 語音一直開著：直接說「拿取」「跳」「蹲」「傳送」', C.cyan); }
    };
    rec.onresult = ev => {
      // interim 就先判斷，聽到「跳」立刻跳；同一個結果不會重複觸發
      P_lastHeard = performance.now();
      for(let i = ev.resultIndex; i < ev.results.length; i++){
        const res = ev.results[i];
        let text = '';
        for(let j = 0; j < res.length; j++){
          const t = (res[j] && res[j].transcript || '').trim();
          if(!t || !P_seq(t).length) continue;
          if(!text) text = t;                 // 取第一個聽得懂的解讀
        }
        if(!text) continue;
        const seq = P_seq(text);
        // 一句話裡聽到幾個詞就做幾個（「拿取 然後跳」會照順序做），
        // 同一個結果只做一次，所以 interim 一直更新也不會重複觸發
        const seen = done[i] || 0;
        for(let n = seen; n < seq.length; n++) P_commit(seq[n], true);
        if(seq.length > seen) done[i] = seq.length;
      }
      for(const k in done){ if(+k < ev.resultIndex) delete done[k]; }
    };
    rec.onerror = ev => {
      const er = ev && ev.error;
      if(er === 'no-speech' || er === 'aborted') return;      // 安靜或自己斷線：onend 會自動重開
      if(er === 'not-allowed' || er === 'service-not-allowed'){
        P_stopRec(); P_blocked = true; P_syncMic();
        P_fail('麥克風沒開：點一下 🎤 允許麥克風（打字也通）');
        return;
      }
      if(er === 'network' || er === 'service-not-available' || er === 'audio-capture'){
        P_netErr++;
        if(P_netErr >= 4){ P_stopRec(); toast('🎙️ 語音連線不通，改用輸入框打關鍵詞', C.org); }
      }
    };
    rec.onend = () => {
      if(P_rec === rec) P_rec = null;
      if(P_voiceOn() && P_active) P_recT = setTimeout(P_startRec, 300);   // 一直開著：斷了馬上重聽
    };
    try{ rec.start(); }catch(e){ P_rec = null; }
  }

  // 看門狗：辨識卡住（很久完全沒有結果）就自己重開，避免「有在聽卻都聽不到」
  let P_lastHeard = 0;
  setInterval(() => {
    if(!P_active || !P_voiceOn()) return;
    if(!P_rec){ P_startRec(); return; }
    if(P_lastHeard && performance.now() - P_lastHeard > 12000){ P_stopRec(); P_startRec(); }
  }, 3000);

  // 麥克風要「使用者手勢」才准開：進場先試一次，被擋就在下一次點擊／按鍵時再試
  let P_gestured = false;
  function P_armRec(){
    if(!P_active || !P_SR || !P_micWant) return;
    if(!P_rec && !P_blocked) P_startRec();
    if(P_gestured) return;
    P_gestured = true;
    const kick = () => {
      document.removeEventListener('pointerdown', kick, true);
      document.removeEventListener('keydown', kick, true);
      if(!P_active || !P_micWant || P_rec) return;
      P_blocked = false; P_syncMic();
      setTimeout(() => { if(P_active && P_micWant && !P_rec) P_startRec(); }, 80);
    };
    document.addEventListener('pointerdown', kick, true);
    document.addEventListener('keydown', kick, true);
  }

  P_mic.addEventListener('click', () => {
    if(!P_active) return;
    if(!P_SR){ P_fail('這個瀏覽器沒有語音辨識（建議 Chrome／Edge），先打字也可以'); return; }
    try{ SFX.ensure(); }catch(e){}
    P_micWant = !P_micWant;
    try{ localStorage.setItem(P_VOICE_KEY, P_micWant ? '1' : '0'); }catch(e){}
    if(P_micWant){ P_blocked = false; P_syncMic(); P_startRec(); toast('🎙️ 語音打開：說「拿取」「跳」「蹲」「傳送」', C.cyan); }
    else { P_stopRec(); P_syncMic(); toast('🎤 語音關閉（打字或點按鈕一樣能玩）', C.mut); }
  });

  // ========== 4. 鍵盤橋接 ==========
  const P_MOVE = { ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', ArrowUp:'up', KeyW:'up', Space:'up', ArrowDown:'down', KeyS:'down', KeyE:'use' };
  P_input.addEventListener('focus', () => P_bar.classList.add('wr-focus'));
  P_input.addEventListener('blur', () => {
    P_bar.classList.remove('wr-focus');
    for(const k of ['left','right','up','down','use']) KEY[k] = false;
  });
  P_input.addEventListener('keydown', e => {
    if(e.isComposing || e.keyCode === 229) return;
    if(e.key === 'Enter'){
      e.preventDefault();
      const v = P_input.value.trim();
      if(!v){ P_input.blur(); return; }
      P_input.value = '';
      P_submit(v);
    } else if(e.key === 'Escape'){
      e.preventDefault(); e.stopPropagation();
      P_input.value = ''; P_input.blur();
    }
  });
  addEventListener('keydown', e => {
    if(!P_active) return;
    if(e.isComposing || e.keyCode === 229) return;   // 輸入法組字中，別搶字
    const focused = document.activeElement === P_input;
    if(!focused){
      if(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if(e.code === 'Enter' || e.key === '/'){ e.preventDefault(); try{ P_input.focus({ preventScroll:true }); }catch(err){} }
      return;
    }
    if(P_input.value.length) return;
    const k = P_MOVE[e.code]; if(!k) return;
    e.preventDefault();
    if(window.__WR_KEY) window.__WR_KEY(k); else KEY[k] = true;
  }, true);
  addEventListener('keyup', e => {
    if(document.activeElement !== P_input) return;
    const k = P_MOVE[e.code]; if(!k) return;
    KEY[k] = false;
  }, true);

  window.PREP = {
    open: P_open,
    close: P_close,
    setHint: P_setHint,
    setChips: P_setChips,
    submit: P_submit,
    match: P_match,
    seq: P_seq,
    KW: P_KW,
    get voice(){ return P_voiceOn(); },
    get active(){ return P_active; },
  };

  // ========== 5. 備戰熱身關卡 ==========
  const WU_KEYS = ['take', 'jump', 'crouch', 'teleport'];   // 熱身只教這 4 句
  const WU_PLAT = { x:300, y:520, w:400, h:92 };
  const WU_PLATS = [WU_PLAT];
  const WU_PAD = { x:470 };
  const WU_DOOR = { x:940 };
  const WU_CR = { x:360 };
  const WU = { t:0, endT:-1, taken:false, done:{}, item:null, hintT:-9, hintT2:-9 };

  function WU_reset(){
    WU.t = 0; WU.endT = -1; WU.taken = false;
    WU.done = { take:false, jump:false, crouch:false, teleport:false };
    WU.hintT = -9; WU.hintT2 = -9;
    WU.item = { x:238, y:P_FLOOR - 52, size:46, def:{ name:'訓練木劍', emoji:'🗡️', kind:'melee', power:2 } };
    const me = S.me;
    if(me){ me.x = 112; me.y = P_FLOOR; me.vx = 0; me.vy = 0; me.kbx = 0; me.face = 1; me.grounded = true; me.dropT = 0; me.jumps = 0; }
  }
  const WU_inReach = (e, it) => { const dx = (it.x - e.x) / 78, dy = (it.y - (e.y - ENT_H/2)) / 96; return dx*dx + dy*dy <= 1; };
  const WU_onPad  = e => !!(e && e.grounded && Math.abs(e.y - P_FLOOR) < 3 && Math.abs(e.x - WU_PAD.x) < 50);
  const WU_onPlat = e => !!(e && e.grounded && e.y < P_FLOOR - 4);
  const WU_atDoor = e => !!(e && e.grounded && Math.abs(e.y - P_FLOOR) < 3 && Math.abs(e.x - WU_DOOR.x) < 52);

  function WU_next(){ for(const k of WU_KEYS) if(!WU.done[k]) return k; return ''; }
  function WU_left(){
    const map = { take:'拿取訓練木劍', jump:'在跳躍點往上跳', crouch:'在平台上蹲下' };
    const out = [];
    for(const k of ['take','jump','crouch']) if(!WU.done[k]) out.push(map[k]);
    return out.join('、');
  }

  function WU_cmd(key){
    const me = S.me;
    if(window.__WR_PAUSED) return { ok:false, msg:'遊戲暫停中，先按 Esc 繼續' };
    if(!me) return { ok:false, msg:'還沒準備好' };
    if(WU.endT >= 0) return { ok:false, msg:'備戰完成，正在傳送到搜刮戰場…' };
    if(key === 'take'){
      if(WU.done.take) return { ok:false, msg:'訓練木劍已經拿在手上了' };
      WU.taken = true; WU.done.take = true;
      const res = giveItem(me, WU.item.def) || '近戰武器';
      addBurst('warmup', WU.item.x, WU.item.y - 6, C.yel, 14);
      addFloat('warmup', WU.item.x, WU.item.y - 34, '🗡️ 訓練木劍', C.yel, 16);
      try{ SFX.play('pickup'); }catch(e){}
      addFeed('🗡️ 備戰：拿到訓練木劍', C.yel);
      return { ok:true, msg:'拿到 🗡️ 訓練木劍（' + res + '）' };
    }
    if(key === 'jump'){
      if(me.grounded){
        me.vy = -JUMP_V; me.grounded = false; me.jumps = 1; WU.done.jump = true;
        try{ SFX.play('jump'); }catch(e){}
        return { ok:true, msg:'起跳！空中再喊一次「跳」可以二段跳' };
      }
      if((me.jumps || 0) < 2){
        me.vy = -JUMP_V * 0.9; me.jumps = 2; WU.done.jump = true;
        addBurst('warmup', me.x, me.y - 30, C.cyan, 10);
        try{ SFX.play('jump'); }catch(e){}
        return { ok:true, msg:'二段跳！' };
      }
      return { ok:false, msg:'已經在空中了，落地再喊「跳」' };
    }
    if(key === 'crouch'){
      WU.done.crouch = true;
      if(me.grounded && me.y < P_FLOOR - 4){
        me.dropT = 0.34; me.vy = 60; me.grounded = false;
        try{ SFX.play('jump'); }catch(e){}
        return { ok:true, msg:'往下穿過平台！' };
      }
      me.squatT = 0.32;
      try{ SFX.play('jump'); }catch(e){}
      return { ok:true, msg:'蹲低！站在平台上一樣會往下穿' };
    }
    if(key === 'teleport'){
      const left = WU_left();
      if(left) return { ok:false, msg:'還有一項沒完成：' + left };
      WU.done.teleport = true; WU.endT = 0;
      try{ SFX.play('portal'); }catch(e){}
      addFeed('🚪 備戰完成，傳送到搜刮戰場', C.grn);
      announce('備戰完成！傳送到搜刮戰場。');
      return { ok:true, msg:'備戰完成，傳送到搜刮戰場！' };
    }
    if(key === 'eat' || key === 'swing' || key === 'throw' || key === 'block' || key === 'dodge') return ACT_do(key, me);
    return { ok:false, msg:'未知的關鍵詞' };
  }

  function WU_hintKey(me){
    if(!me || !me.alive || WU.endT >= 0) return '';
    if(!WU.done.take && WU_inReach(me, WU.item)) return 'take';
    if(!me.grounded && me.jumps > 0 && me.jumps < 2) return 'jump';
    if(WU_onPad(me)) return 'jump';
    if(WU_onPlat(me)) return 'crouch';
    if(WU_atDoor(me)) return 'teleport';
    return '';
  }

  // ---------- 畫備戰場景 ----------
  function WU_backdrop(){
    const g = ctx.createLinearGradient(0, TOP, 0, H);
    g.addColorStop(0, '#0a1120'); g.addColorStop(1, '#101a30');
    ctx.fillStyle = g; ctx.fillRect(0, TOP, PW, H - TOP);
    ctx.fillStyle = 'rgba(120,170,255,.07)';
    for(let x = 0; x < PW; x += 40) for(let y = TOP + 12; y < H; y += 40) ctx.fillRect(x, y, 2, 2);
    const gg = ctx.createRadialGradient(820, 330, 10, 820, 330, 210);
    gg.addColorStop(0, 'rgba(58,208,255,.09)'); gg.addColorStop(1, 'rgba(58,208,255,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(820, 330, 210, 0, 7); ctx.fill();
    drawEmoji('🥷', 820, 340, 190, -0.06, 0.06);
  }
  function WU_hero(){
    const hy = TOP + 44, hh = 148;
    const g = ctx.createLinearGradient(0, hy, PW, hy + hh);
    g.addColorStop(0, '#123049'); g.addColorStop(.55, '#1b2a55'); g.addColorStop(1, '#2b2158');
    ctx.fillStyle = g; ctx.fillRect(0, hy, PW, hh);
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    for(let i = 0; i < 4; i++){ ctx.beginPath(); ctx.arc(760 + i * 84, hy + hh - 14, 52 + i * 16, 0, 7); ctx.fill(); }
    drawEmoji('🎯', 928, hy + 62, 92, -0.08, 0.16);
    txt('備戰熱身', 40, hy + 56, 40, '#fff', 900);
    txt('站到發光定點，說出關鍵詞，動作才會發生', 42, hy + 90, 17, 'rgba(255,255,255,.86)', 600);
    let px = 42;
    WU_KEYS.forEach((k, i) => {
      const s = P_NUM[i] + ' ' + P_KW[k];
      const w = Math.round(txtW(s, 14, 900)) + 26;
      rr(px, hy + 106, w, 28, 14);
      ctx.fillStyle = WU.done[k] ? 'rgba(61,220,132,.94)' : 'rgba(255,255,255,.17)'; ctx.fill();
      txt(s, px + w/2, hy + 125, 14, WU.done[k] ? '#0c2418' : '#fff', 900, 'center');
      px += w + 8;
    });
  }
  function WU_badge(x, y, label, done, active, title){
    const t = S.time, bob = active ? Math.sin(t * 4) * 3 : 0, sc = active ? 1 + 0.06 * Math.sin(t * 8) : 1;
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7);
    ctx.fillStyle = done ? C.grn : active ? C.yel : 'rgba(255,255,255,.2)'; ctx.fill();
    ctx.strokeStyle = 'rgba(8,12,22,.6)'; ctx.lineWidth = 2; ctx.stroke();
    txt(label, 0, 5, 13, done ? '#0c2418' : active ? '#141824' : '#c3cde4', 900, 'center');
    ctx.restore();
    if(title){
      const w = Math.round(txtW(title, 11, 800)) + 16;
      rr(x - w/2, y - 30, w, 17, 8); ctx.fillStyle = 'rgba(8,12,22,.75)'; ctx.fill();
      txt(title, x, y - 18, 11, done ? C.grn : active ? C.yel : '#aab6cd', 800, 'center');
    }
  }
  function WU_bubble(text, x, y, col){
    const w = Math.round(txtW(text, 15, 900)) + 34;
    x = clamp(x, w/2 + 8, PW - w/2 - 8);
    const bob = Math.sin(S.time * 6) * 2;
    rr(x - w/2, y - 30 + bob, w, 28, 14); ctx.fillStyle = 'rgba(12,16,28,.93)'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(12,16,28,.93)';
    ctx.beginPath(); ctx.moveTo(x - 6, y - 2 + bob); ctx.lineTo(x + 6, y - 2 + bob); ctx.lineTo(x, y + 6 + bob); ctx.fill();
    txt(text, x, y - 10 + bob, 15, '#fff', 900, 'center');
  }
  function WU_floor(){
    const fy = P_FLOOR;
    ctx.fillStyle = '#080d18'; ctx.fillRect(0, fy, PW, H - fy);
    ctx.fillStyle = C.cyan; ctx.fillRect(0, fy, PW, 3);
    for(let x = -30; x < PW + 30; x += 28){ ctx.fillStyle = 'rgba(58,208,255,.10)'; ctx.fillRect(x, fy + 7, 13, 3); }
    ctx.save(); ctx.setLineDash([10, 10]); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(112, fy + 42); ctx.lineTo(WU_DOOR.x - 48, fy + 42); ctx.stroke(); ctx.restore();
    txt('訓練場 · 依序完成 4 項', 24, TOP + 218, 13, C.mut, 800);
  }
  function WU_platCard(){
    const P = WU_PLAT, bot = P.y + P.h, t = S.time, pulse = 0.5 + 0.5 * Math.sin(t * 3);
    rr(P.x, P.y, P.w, P.h, 12); ctx.fillStyle = '#151d33'; ctx.fill();
    ctx.strokeStyle = 'rgba(58,208,255,.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.cyan; ctx.fillRect(P.x + 2, P.y, P.w - 4, 4);
    // 卡片裡放假的內容，讓它看起來像一張網頁卡片
    ctx.fillStyle = 'rgba(255,255,255,.075)';
    rr(P.x + 24, P.y + 24, P.w - 48, 10, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    rr(P.x + 24, P.y + 42, P.w - 150, 8, 4); ctx.fill();
    rr(P.x + 24, P.y + 56, P.w - 220, 8, 4); ctx.fill();
    txt('平台', P.x + P.w - 22, bot - 6, 11, 'rgba(255,255,255,.26)', 800, 'right');
    // 蹲的定點
    ctx.save(); ctx.setLineDash([7, 6]); ctx.strokeStyle = 'rgba(58,208,255,' + (0.45 + 0.4 * pulse) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(WU_CR.x, P.y - 2, 34, 9, 0, 0, 7); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = '#9be6ff'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(WU_CR.x - 7, P.y - 13); ctx.lineTo(WU_CR.x, P.y - 23); ctx.lineTo(WU_CR.x + 7, P.y - 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(WU_CR.x - 7, P.y - 3); ctx.lineTo(WU_CR.x, P.y - 13); ctx.lineTo(WU_CR.x + 7, P.y - 3); ctx.stroke();
    WU_badge(WU_CR.x, P.y - 52, '③', WU.done.crouch, !WU.done.crouch && WU.done.jump, '蹲下去');
  }
  function WU_pad(){
    const x = WU_PAD.x, y = P_FLOOR, t = S.time, pulse = 0.5 + 0.5 * Math.sin(t * 3);
    const me = S.me, near = me && Math.abs(me.x - x) < 50;
    const g = ctx.createRadialGradient(x, y - 6, 4, x, y - 6, 46);
    g.addColorStop(0, 'rgba(255,210,63,' + (0.28 + 0.2 * pulse) + ')'); g.addColorStop(1, 'rgba(255,210,63,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 6, 46, 22, 0, 0, 7); ctx.fill();
    ctx.fillStyle = near ? '#ffd23f' : 'rgba(255,210,63,.85)';
    ctx.beginPath(); ctx.ellipse(x, y - 5, 30, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,24,36,.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - 14, 11, 0, 7);
    ctx.fillStyle = WU.done.jump ? C.grn : 'rgba(20,24,36,.8)'; ctx.fill();
    txt(WU.done.jump ? '✔' : '②', x, y - 9, 13, WU.done.jump ? '#0c2418' : C.yel, 900, 'center');
    txt('② 跳躍點 · 說「跳」', x, P_FLOOR + 40, 12, WU.done.jump ? C.grn : C.yel, 800, 'center');
  }
  function WU_item(){
    const it = WU.item; if(WU.taken) return;
    const t = S.time, pulse = 0.5 + 0.5 * Math.sin(t * 4);
    const g = ctx.createRadialGradient(it.x, it.y, 2, it.x, it.y, 46);
    g.addColorStop(0, 'rgba(255,224,90,' + (0.34 + 0.28 * pulse) + ')'); g.addColorStop(1, 'rgba(255,224,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(it.x, it.y, 46, 0, 7); ctx.fill();
    drawEmoji(it.def.emoji, it.x, it.y + Math.sin(t * 3) * 2, it.size);
    const nm = it.def.name, w = Math.round(txtW(nm, 11, 800)) + 16;
    rr(it.x - w/2, it.y + 30, w, 17, 8); ctx.fillStyle = 'rgba(20,24,36,.85)'; ctx.fill();
    txt(nm, it.x, it.y + 42, 11, '#ffe680', 800, 'center');
    WU_badge(it.x, it.y - 56, '①', WU.done.take, !WU.done.take, '訓練木劍');
  }
  function WU_door(){
    const x = WU_DOOR.x, h = 86, w = 70, y = P_FLOOR - h, t = S.time;
    ctx.fillStyle = 'rgba(90,169,255,.10)'; ctx.beginPath(); ctx.ellipse(x, P_FLOOR - 8, 74, 26, 0, 0, 7); ctx.fill();
    rr(x - w/2 - 5, y - 5, w + 10, h + 5, [14, 14, 0, 0]); ctx.fillStyle = 'rgba(90,169,255,.28)'; ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, P_FLOOR);
    g.addColorStop(0, 'rgba(120,200,255,.95)'); g.addColorStop(1, 'rgba(40,90,200,.65)');
    rr(x - w/2, y, w, h, [10, 10, 0, 0]); ctx.fillStyle = g; ctx.fill();
    ctx.save(); rr(x - w/2, y, w, h, [10, 10, 0, 0]); ctx.clip();
    for(let k = 0; k < 3; k++){
      const ph = ((t * 0.8 + k/3) % 1);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - ph)) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y + h * 0.5, 4 + ph * 30, 6 + ph * 40, 0, 0, 7); ctx.stroke();
    }
    ctx.restore();
    txt('↗', x, y + h * 0.5 + 8, 22, '#fff', 900, 'center');
    WU_badge(x, y - 44, '④', WU.done.teleport, WU.done.take && WU.done.jump && WU.done.crouch, '傳送門');
    txt('傳送門 → 搜刮戰場', x, P_FLOOR + 40, 12, '#6fc3ff', 800, 'center');
  }
  function WU_prompt(me){
    if(!me || WU.endT >= 0) return;
    if(!WU.done.take && WU_inReach(me, WU.item)){ WU_bubble('說：拿取', WU.item.x, WU.item.y - 62, C.yel); return; }
    if(!me.grounded && me.jumps > 0 && me.jumps < 2){ WU_bubble('空中可再喊：跳', me.x, me.y - 122, C.cyan); return; }
    if(WU_onPad(me)){ WU_bubble('說：跳', me.x, me.y - 128, C.yel); return; }
    if(WU_onPlat(me)){ WU_bubble('說：蹲', me.x, me.y - 128, C.cyan); return; }
    if(WU_atDoor(me)){ WU_bubble('說：傳送', WU_DOOR.x, P_FLOOR - 150, C.grn); return; }
  }

  function WU_sidebar(){
    const x0 = PW, w = W - PW;
    ctx.fillStyle = C.panel; ctx.fillRect(x0, 0, w, H);
    txt('備戰中心', x0 + 16, 30, 17, C.yel, 900);
    txt('WARM-UP · 定點關鍵詞', x0 + 16, 48, 11, C.mut, 800);
    let y = 64;
    txt('備戰清單', x0 + 16, y, 13, '#fff', 800); y += 12;
    const rows = [
      ['take', '拿取', '走近訓練木劍'],
      ['jump', '跳', '站上跳躍點起跳'],
      ['crouch', '蹲', '站上平台往下穿'],
      ['teleport', '傳送', '走到傳送門前'],
    ];
    const ni = WU_next();
    rows.forEach((r, i) => {
      const k = r[0], done = WU.done[k], cur = k === ni;
      rr(x0 + 14, y, w - 28, 44, 10);
      ctx.fillStyle = done ? 'rgba(61,220,132,.13)' : cur ? 'rgba(255,210,63,.13)' : '#171e31'; ctx.fill();
      if(cur){ ctx.strokeStyle = C.yel; ctx.lineWidth = 2; ctx.stroke(); }
      txt(done ? '✔' : String(i + 1), x0 + 30, y + 27, 15, done ? C.grn : cur ? C.yel : C.mut, 900, 'center');
      rr(x0 + 44, y + 12, 44, 20, 8); ctx.fillStyle = done ? C.grn : cur ? C.yel : '#2a3450'; ctx.fill();
      txt(r[1], x0 + 66, y + 27, 13, done ? '#0c2418' : cur ? '#141824' : '#c3cde4', 900, 'center');
      txt(r[2], x0 + 98, y + 27, 12, done ? '#9fb4cf' : '#dfe6f5', 700);
      y += 50;
    });
    y += 6;
    txt('關鍵詞用法', x0 + 16, y + 2, 13, '#fff', 800); y += 16;
    const legend = [['拿取', '站在物件旁喊'], ['跳', '站跳躍點才跳'], ['蹲', '站平台往下穿'], ['傳送', '站傳送門前喊'], ['躲避', '隨時喊，隨機上下']];
    legend.forEach(l => {
      rr(x0 + 14, y, w - 28, 26, 8); ctx.fillStyle = '#141b2e'; ctx.fill();
      txt(l[0], x0 + 26, y + 18, 12, C.cyan, 900);
      txt(l[1], x0 + 80, y + 18, 11, C.mut, 600);
      y += 30;
    });
    y += 4;
    for(const ln of wrapText('完成 4 項就會自動傳送到搜刮戰場。到定點沒說關鍵詞，是不會動的；躲避隨時都能喊，拿到東西後還能說 吃、揮、丟、格檔。', w - 40, 11)){
      txt(ln, x0 + 18, y + 4, 11, '#8d9bb8', 600); y += 15;
    }
    if(dockOpen()) drawDock();
    else { const cy = H - 70; ctx.fillStyle = '#0f1424'; ctx.fillRect(x0, cy, w, 70);
      txt('A / D 左右移動', x0 + 16, cy + 26, 12, '#dfe6f5', 700);
      txt('Enter 打字 · 直接說出關鍵詞', x0 + 16, cy + 48, 12, '#dfe6f5', 700); }
  }

  function WU_draw(dt){
    dt = dt || 1/60;
    const me = S.me;
    WU_backdrop();
    // nav
    ctx.fillStyle = '#0e1729'; ctx.fillRect(0, TOP, PW, 44);
    ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(34, TOP + 22, 13, 0, 7); ctx.fill();
    txt('備', 34, TOP + 28, 14, '#0b1220', 900, 'center');
    txt('備戰中心', 56, TOP + 29, 18, '#fff', 900);
    let nx = 620;
    ['訓練場', '關鍵詞', '規則', '關於'].forEach((s, j) => {
      txt(s, nx, TOP + 28, 13, j === 0 ? '#fff' : 'rgba(255,255,255,.62)', j === 0 ? 800 : 600);
      nx += Math.round(txtW(s, 13, 600)) + 26;
    });
    rr(PW - 186, TOP + 10, 170, 24, 12); ctx.fillStyle = 'rgba(58,208,255,.18)'; ctx.fill();
    txt('熱身中 · 4 項任務', PW - 101, TOP + 27, 12, C.cyan, 800, 'center');
    WU_hero();
    WU_floor();
    WU_platCard();
    WU_pad();
    WU_item();
    WU_door();
    if(me && me.alive) drawChar(me, me.x, me.y, { hpBar:false });
    drawFx('warmup', 0, 0);
    WU_prompt(me);
    drawChrome('備戰階段', C.cyan, 'royale://boot-camp/training', 'READY', false);
    drawToasts(dt);
    WU_sidebar();
    if(WU.endT >= 0){
      const u = WU.endT;
      ctx.fillStyle = 'rgba(5,8,16,' + (0.55 * clamp(u / 0.35, 0, 1)) + ')'; ctx.fillRect(0, 0, W, H);
      const sc = lerp(1.5, 1, eback(u / 0.5));
      ctx.save(); ctx.globalAlpha = clamp(u / 0.25, 0, 1); ctx.translate(PW/2, 300); ctx.scale(sc, sc);
      ctx.shadowColor = C.grn; ctx.shadowBlur = 40; txt('備戰完成！', 0, 0, 84, '#fff', 900, 'center'); ctx.restore();
      ctx.save(); ctx.globalAlpha = clamp((u - 0.25) / 0.3, 0, 1);
      txt('傳送到搜刮戰場 —— 記得：拿取、跳、蹲、傳送', PW/2, 380, 22, '#c9f7dd', 800, 'center');
      ctx.restore();
    }
  }

  PHASES.warmup = {
    enter(){
      WU_reset();
      try{ SFX.play('alarm'); }catch(e){}
      toast('備戰開始：站到定點喊出關鍵詞！', C.yel);
      addFeed('🎯 備戰熱身：拿取 → 跳 → 蹲 → 傳送', C.cyan);
      announce('備戰熱身開始。站到定點，說出關鍵詞，動作才會發生。');
      PREP.open(WU_cmd, { chips:['take','jump','crouch','teleport','dodge'] });
    },
    update(dt){
      WU.t += dt;
      const me = S.me;
      if(WU.endT >= 0){
        WU.endT += dt;
        if(WU.endT > 2.0){ PREP.close(); setPhase('loot'); }
        return;
      }
      if(me && me.alive){
        const ax = (KEY.right ? 1 : 0) - (KEY.left ? 1 : 0);
        me.vx = ax * SPEED; if(ax) me.face = ax;
        if(me.grounded) me.jumps = 0;
        tickTimers(me, dt);
        stepPhysics(me, WU_PLATS, P_FLOOR, 0, PW, dt);
        if(me.y < TOP + 6){ me.y = TOP + 6; if(me.vy < 0) me.vy = 0; }
      }
      PREP.setHint(WU_hintKey(me));
    },
    draw: WU_draw,
  };
})();
