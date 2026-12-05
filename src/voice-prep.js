/* =====================================================================
   WEB ROYALE — voice-prep.js
   備戰（熱身）＋搜刮兩個畫面的語音詞表：標準詞、超寬鬆同義詞、開啟／關閉。
   決戰畫面有自己的詞表；voice.js 只留引擎與共用動作。
   Exports: window.VOICE_PREP = { KW, SYN, WORDS, open, close }
   ===================================================================== */
'use strict';
(function(){
  // 畫面上顯示的標準詞（也是「聽不懂」提示裡列出的詞）
  const VP_KW = {
    take:'拿取', jump:'跳', crouch:'蹲', teleport:'傳送', dodge:'躲避',
    eat:'吃', swing:'揮', throw:'丟', block:'格檔',
  };
  // 完整同義詞表：[[key, [詞, 詞, ...]], ...]
  // 比對前會去掉空白與標點、英文轉小寫（voice.js P_norm），所以英文寫小寫即可；
  // 表順序 = PREP.match() 的優先序：「傳送」放最前面，「跳」放最後，
  // 這樣「跳頁」算傳送、「跳」本身才算跳。
  const VP_SYN = [
    ['teleport', ['傳送門','傳送','傳','進門','進入','進去','換頁','跳頁','換下一頁','下一頁','下一個','走過去','過去','出發','傳過去','傳走','teleport','tp','next','portal']],
    ['take',     ['拿取','拿起來','拿東西','拿一下','拿去','拿走','拿起','拿','撿起來','撿起','撿取','撿東西','撿','拾取','取走','收下','take','grab','pick up','pickup','pick','get']],
    ['crouch',   ['蹲下來','蹲下','蹲低','蹲一下','下蹲','低身','蹲','crouch','duck','squat']],
    ['dodge',    ['躲避','閃避','躲開','閃開','躲一下','躲','閃','回避','避開','dodge','evade','dash']],
    ['eat',      ['吃掉','吃東西','吃一口','吃一下','吃','喝掉','喝一口','喝','補充','補血','補','eat','drink','heal']],
    ['swing',    ['揮砍','揮舞','揮','砍','攻擊','打','揍','劈','出手','swing','attack','hit','strike']],
    ['throw',    ['丟出去','扔出去','丟掉','丟出','投擲','丟','扔','砸','射','throw','toss','shoot']],
    ['block',    ['格檔','格擋','擋住','擋下','防禦','防','舉盾','架招','擋','block','parry','guard','defend']],
    ['jump',     ['跳起來','跳起','跳躍','起跳','往上跳','向上跳','跳一下','跳','蹦','躍','jump','hop']],
  ];
  // 「聽不懂」時列出的標準詞
  const VP_WORDS = ['拿取','跳','蹲','傳送','躲避','吃','揮','丟','格檔'];

  // 開啟這個畫面的語音控制；opts 照舊傳（chips / focus / …）
  function open(handler, opts){
    const P = window.PREP;
    if(!P || typeof P.open !== 'function') return false;   // 沒有語音層就安靜失敗
    P.open(handler, Object.assign({ syn: VP_SYN, words: VP_WORDS.slice() }, opts || {}));
    return true;
  }
  function close(){
    const P = window.PREP;
    if(!P || typeof P.close !== 'function') return false;
    P.close();
    return true;
  }

  window.VOICE_PREP = {
    KW: VP_KW,
    SYN: VP_SYN,
    WORDS: VP_WORDS,
    open: open,
    close: close,
  };
})();
