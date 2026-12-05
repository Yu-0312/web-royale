/* =====================================================================
   WEB ROYALE — voice.js
   語音層：麥克風辨識、同義詞比對（含英文／簡體）、關鍵詞指令列 DOM、
   以及共用的道具動作（吃／喝／揮／丟／格檔／躲避）。
   每個畫面自己決定要聽哪些詞（見 voice-prep.js / voice-battle.js）。
   Exports: window.PREP = { open, close, setHint, setChips, submit, match, seq, KW, voice, active }
            window.ACT / ACT_chips / ACT_do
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
  // 目前這個畫面要聽哪些詞（由各畫面自己決定，見 voice-prep.js / voice-battle.js）
  let P_syn = P_SYN;
  const P_WORDS_DEF = ['拿取', '跳', '蹲', '傳送', '躲避'];
  let P_words = P_WORDS_DEF.slice();
  function P_match(raw){
    const s = P_norm(raw); if(!s) return '';
    for(const pair of P_syn){ const key = pair[0]; for(const wd of pair[1]) if(s.indexOf(wd) >= 0) return key; }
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
    if(!key){ P_fail('「' + text.slice(0, 8) + '」聽不懂。這個畫面可以說：' + P_words.join('、')); return; }
    P_commit(key);
  }

  function P_open(handler, opts){
    opts = opts || {};
    P_syn = opts.syn || P_SYN;                    // 每個畫面自己的關鍵詞表
    P_words = opts.words || P_WORDS_DEF.slice();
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
      for(const pair of P_syn){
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
    SYN: P_SYN,
    words(){ return P_words.slice(); },
    get voice(){ return P_voiceOn(); },
    get active(){ return P_active; },
  };
})();
