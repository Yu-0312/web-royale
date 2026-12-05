/* ===================================================================== */
/*   WEB ROYALE — voice-battle.js                                        */
/*   決戰（戰鬥）階段的語音關鍵詞表：同義詞、可用標準詞、指令列開關。       */
/*   比對、辨識、指令列都還是 voice.js 的 PREP；這裡只決定「決戰要聽什麼」。 */
/*   戰鬥沒有「拿取」：決戰階段喊拿取不算數。                               */
/*   Exports: window.VOICE_BATTLE = { KW, SYN, WORDS, open(handler, opts), close() } */
/* ===================================================================== */
'use strict';
(function(){
  const V = {};

  // 螢幕上顯示的標準詞（跟 voice.js 的 PREP.KW 一致）
  V.KW = { swing:'揮', throw:'丟', block:'格檔', eat:'吃', dodge:'躲避', jump:'跳', crouch:'蹲', teleport:'傳送' };

  // 決戰專用同義詞表：[[key, [詞, ...]], ...]。比對規則在 voice.js（取最左邊、最長的詞），
  // 所以表裡不放大詞的碎片（例：不放單字「擋」以外的「格擋」之外的重疊詞）。
  V.SYN = [
    ['swing',    ['揮', '揮砍', '砍', '砍他', '攻擊', '打', '打他', '揍', '劈', '出手', '開打', 'swing', 'attack', 'hit', 'strike', 'punch']],
    ['throw',    ['丟', '丟出去', '丟東西', '扔', '扔出去', '砸', '射', '投擲', '投', 'throw', 'toss', 'shoot', 'launch']],
    ['block',    ['格檔', '格擋', '擋', '擋住', '擋下', '防禦', '防', '舉盾', '架招', '硬吃', 'block', 'parry', 'guard', 'defend', 'shield']],
    ['eat',      ['吃', '吃掉', '吃東西', '喝', '喝掉', '喝一口', '補血', '回血', '吃補', 'eat', 'drink', 'heal', 'potion']],
    ['dodge',    ['躲避', '閃避', '躲', '躲開', '閃', '閃開', '躲一下', '翻滾', 'dodge', 'evade', 'roll', 'dash']],
    ['jump',     ['跳', '跳起來', '跳一下', '跳躍', '起跳', '往上跳', '向上跳', 'jump', 'hop', 'leap']],
    ['crouch',   ['蹲', '蹲下', '蹲低', '下蹲', '蹲一下', 'crouch', 'duck', 'squat']],
    ['teleport', ['傳送', '瞬移', '閃現', '移形', '消失', 'teleport', 'blink', 'warp']],
  ];

  // 聽不懂時提示裡列出的詞
  V.WORDS = ['揮', '丟', '格檔', '吃', '躲避', '跳', '蹲', '傳送'];

  // 只負責換詞表；指令列本身（DOM、麥克風、比對）都在 voice.js 的 PREP
  V.open = function(handler, opts){
    opts = opts || {};
    if(!window.PREP) return;                       // 沒有語音層就安靜失敗
    try{
      PREP.open(handler, Object.assign({ syn:V.SYN, words:V.WORDS.slice() }, opts));
    }catch(e){ console.error('[voice-battle] open', e); }
  };
  V.close = function(){
    if(!window.PREP) return;
    try{ PREP.close(); }catch(e){ console.error('[voice-battle] close', e); }
  };

  window.VOICE_BATTLE = V;
})();
