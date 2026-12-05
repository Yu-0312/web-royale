/* =====================================================================
   WEB ROYALE — overlay.js（畫面：淘汰／結算／暫停）
   疊在遊戲上的面板與 Esc 暫停。
   Exports: window.UI_OVERLAY = { hideAll }, window.showDeathPanel, window.showResult
   ===================================================================== */
'use strict';
(function(){
  const { root, el, add, btn } = window.UI;
  const playAgain = () => { if(window.UI_LOBBY) window.UI_LOBBY.playAgain(); };
  const toLobby   = () => { if(window.UI_LOBBY) window.UI_LOBBY.toLobby(); };
  // ---------- overlays ----------
  let deathEl = null, resultEl = null, pauseEl = null;
  function hideAll(){ for(const e of [deathEl, resultEl, pauseEl]) if(e) e.remove(); deathEl = resultEl = pauseEl = null; }
  const nameOf = v => !v ? '' : typeof v==='string' ? v : (v.name ? String(v.name) : '');
  const weaponOf = v => !v ? '' : typeof v==='string' ? v : ((v.emoji ? v.emoji+' ' : '') + (v.name||''));

  window.showDeathPanel = function(info={}){
    try{
      if(deathEl) deathEl.remove();
      const d = el('div','wr-death'); d.setAttribute('role','alertdialog'); d.setAttribute('aria-label','你被淘汰了');
      const p = el('p','wr-dt');
      const killer = nameOf(info.killer), weapon = weaponOf(info.weapon);
      if(killer){ add(p, '你被 ', el('b',null,killer)); if(weapon && weapon!==killer) add(p, ' 用 ', el('b',null,weapon)); add(p, ' 淘汰了'); }
      else add(p, weapon ? `你被 ${weapon} 淘汰了` : '你被淘汰了');
      const rank = Math.max(1, Math.round(Number(info.rank) || (S.me && S.me.place) || S.ents.length || 1));
      const r = el('p','wr-dr'); add(r, `第 ${rank} 名`, el('small',null,`/ ${Math.round(Number(info.players)) || S.ents.length} 人`));
      const acts = el('div','wr-acts');
      add(acts, btn('👀 觀戰','wr-btn wr-alt',()=>{ d.remove(); deathEl=null; }), btn('再玩一次','wr-btn',playAgain), btn('回大廳','wr-btn wr-ghost',toLobby));
      add(d, el('div','wr-kick','淘汰'), p, r, acts);
      root.appendChild(d); deathEl = d;
    }catch(e){ console.error('[ui] showDeathPanel', e); }
  };

  window.showResult = function(result){
    try{
      result = result || S.result || {};
      hideAll(); window.__WR_PAUSED = false;
      const o = el('div','wr-ovl'); o.setAttribute('role','dialog'); o.setAttribute('aria-label','比賽結果');
      const card = el('div','wr-card');
      const won = !!(result.winner && result.winner===S.me);
      const total = result.players || S.ents.length;
      if(won){ add(card, el('div','wr-kick','WINNER WINNER'), el('h2','wr-big wr-gold','🏆 最後倖存者！')); }
      else { const h = el('h2','wr-big'); add(h, `第 ${Math.max(1, result.rank|0)} 名`, el('small',null,`/ ${total} 人`)); add(card, el('div','wr-kick','比賽結束'), h); }
      const wl = el('p','wr-winner');
      if(result.winner){ const b = el('b',null, nameOf(result.winner)); b.style.color = result.winner.color || C.yel; add(wl, '優勝者：', b);
        const ws = (result.winner.weapons||[]).map(w=>weaponOf(w)).filter(Boolean); if(ws.length) add(wl, `　武器：${ws.join('、')}`); }
      else add(wl, '沒有人倖存');
      card.appendChild(wl);
      const stats = el('div','wr-stats');
      [['擊殺',result.kills],['造成傷害',result.dmg],['逛過網頁',result.pages],['撿到武器',result.items]].forEach(([l,v])=>{ const s=el('div','wr-stat'); add(s, el('b',null,String(Math.round(Number(v)||0))), el('span',null,l)); stats.appendChild(s); });
      card.appendChild(stats);
      const acts = el('div','wr-acts'); const again = btn('再玩一次','wr-btn',playAgain);
      add(acts, again, btn('回大廳','wr-btn wr-alt',toLobby)); card.appendChild(acts);
      o.appendChild(card); root.appendChild(o); resultEl = o;
      setTimeout(()=>{ if(resultEl===o) try{ again.focus({ preventScroll:true }); }catch(e){} }, 500);
    }catch(e){ console.error('[ui] showResult', e); }
  };

  function setPause(on){
    if(on){
      if(pauseEl) return;
      window.__WR_PAUSED = true;
      for(const k in KEY) KEY[k] = false;
      const o = el('div','wr-ovl wr-pause'); o.setAttribute('role','dialog'); o.setAttribute('aria-label','暫停');
      const card = el('div','wr-card');
      const resume = btn('繼續','wr-btn',()=>setPause(false));
      const acts = el('div','wr-acts'); add(acts, resume, btn('回大廳','wr-btn wr-alt',toLobby));
      add(card, el('h2',null,'暫停'), el('p',null,'按 Esc 繼續遊戲'), acts);
      o.appendChild(card); root.appendChild(o); pauseEl = o;
      setTimeout(()=>{ try{ resume.focus({ preventScroll:true }); }catch(e){} }, 0);
    } else {
      if(pauseEl) pauseEl.remove(); pauseEl = null; window.__WR_PAUSED = false;
      if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
  }
  addEventListener('keydown', e=>{
    if(e.key!=='Escape') return;
    if(!['warmup','loot','battle','timeup'].includes(S.phase)) return;
    const ae = document.activeElement;
    if(ae && /INPUT|TEXTAREA/.test(ae.tagName)) return;   // 正在打關鍵詞
    e.preventDefault(); setPause(!pauseEl);
  });


  window.UI_OVERLAY = { hideAll };

  // ---------- go ----------
  setPhase('lobby');
  window.__WR_PAUSED = false;
})();
