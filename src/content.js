/* =====================================================================
   WEB ROYALE — content.js  (agent C)
   Theme library, AI page generation (sample capability), TTS announcer.
   Exports: THEME_LIBRARY, validateTheme, generateThemes, aiAvailable, ttsAvailable, window.speakLine
   ===================================================================== */
'use strict';

// ---------- theme library ----------
// CT_T(name, slug, hue, headline, tagline, [[emoji, itemName, kind, power] ×4])
function CT_T(name, slug, hue, headline, tagline, items){
  return { name, slug, headline, tagline, hue, items: items.map(([emoji, n, kind, power]) => ({ name:n, emoji, kind, power })) };
}
const THEME_LIBRARY = [
  CT_T('麵包坊','wheat-bakery',30,'今日現烤出爐','每天早上七點準時出爐',[['🥖','法式長棍','melee',4],['🥐','可頌','throw',3],['🍞','厚片吐司','armor',2],['☕','熱拿鐵','heal',2]]),
  CT_T('拉麵店','tonkotsu-ramen',15,'濃厚豚骨拉麵','湯頭熬煮十二小時',[['🥢','免洗筷','throw',2],['🥚','溏心蛋','throw',3],['🍶','清酒瓶','melee',3],['🍜','豚骨拉麵','heal',4]]),
  CT_T('天氣站','storm-weather',205,'颱風動態即時看','明日降雨機率百分之九十',[['☂️','長柄雨傘','melee',3],['⚡','雷擊警報','ranged',4],['🧊','冰雹','throw',3],['🧥','防風外套','armor',3]]),
  CT_T('動漫論壇','anime-forum',290,'本季新番討論串','請勿劇透，違者水桶',[['🗡️','武士刀','melee',4],['📀','藍光光碟','throw',3],['🧸','限定公仔','armor',2],['🍙','飯糰','heal',2]]),
  CT_T('博物館','city-museum',40,'古文明特展開幕','館內請勿觸摸展品',[['🦴','暴龍腿骨','melee',5],['🏺','古董花瓶','throw',4],['🖼️','名畫真跡','throw',2],['🗿','摩艾石像','armor',4]]),
  CT_T('購物網','mega-mall',15,'雙十一全館五折','滿千免運再送折價券',[['🛒','購物車','melee',4],['💳','信用卡','throw',2],['📦','紙箱','armor',3],['🎁','福袋','heal',3]]),
  CT_T('健身房','iron-gym',0,'暑期會員限時優惠','沒有練不起來的肌肉',[['🥊','拳擊手套','melee',4],['🏐','健身球','throw',4],['🎽','運動背心','armor',2],['🥤','高蛋白','heal',3]]),
  CT_T('寵物醫院','paw-clinic',160,'毛孩健康檢查','貓狗疫苗限時優惠中',[['🦴','潔牙骨','melee',3],['💉','疫苗針','ranged',3],['🧶','毛線球','throw',2],['🩹','OK繃','heal',3]]),
  CT_T('新聞台','daily-news',210,'獨家！今日頭條','記者連線現場最新報導',[['🎙️','採訪麥克風','melee',3],['📰','捲起報紙','melee',2],['📸','閃光燈','ranged',3],['🦺','記者背心','armor',2]]),
  CT_T('機場','sky-airport',200,'航班即時資訊','國際線請提前兩小時報到',[['🧳','登機箱','melee',4],['🥜','機上花生','throw',1],['🎫','登機證','throw',2],['🍱','飛機餐','heal',3]]),
  CT_T('咖啡廳','brew-cafe',25,'手沖單品咖啡','插座無線網路不限時',[['🥄','長柄湯匙','melee',2],['🧁','杯子蛋糕','throw',2],['💻','筆電','armor',3],['☕','熱美式','heal',2]]),
  CT_T('電影院','star-cinema',350,'本週強檔上映','爆米花買大送飲料',[['🎬','場記板','melee',3],['🍿','爆米花桶','throw',3],['🕶️','3D眼鏡','armor',1],['🥤','大杯可樂','heal',2]]),
  CT_T('鬼屋','haunted-house',270,'午夜驚魂鬼屋','膽小者請勿入內',[['🕯️','燭台','melee',3],['🎃','南瓜燈','throw',4],['💀','骷髏頭','throw',3],['⚰️','棺材板','armor',4]]),
  CT_T('書店','corner-books',35,'年度暢銷書榜','會員購書一律九折',[['📚','百科全書','melee',5],['📗','漫畫單行本','throw',2],['🔖','金屬書籤','ranged',1],['🍵','抹茶拿鐵','heal',2]]),
  CT_T('花店','bloom-florist',330,'情人節花束預購','當日配送全台',[['🌻','向日葵','melee',3],['🌹','玫瑰花束','melee',2],['🌵','仙人掌','throw',4],['💐','花籃','armor',2]]),
  CT_T('夜市','night-market',45,'夜市美食地圖','排隊名店一次吃透透',[['🍢','烤香腸串','melee',3],['🥤','珍珠奶茶','ranged',3],['🦑','炸花枝','throw',3],['🍗','大雞排','heal',3]]),
  CT_T('3C賣場','tech-store',220,'新款手機開賣','舊機折抵最高一萬元',[['⌨️','機械鍵盤','melee',4],['🔌','充電線','melee',2],['📱','舊手機','throw',3],['🎧','降噪耳機','armor',2]]),
  CT_T('太空站','orbit-station',240,'國際太空站日誌','今日軌道高度四百公里',[['🔧','太空扳手','melee',3],['🚀','小火箭','ranged',5],['🛰️','衛星碎片','throw',3],['🥫','太空食物','heal',3]]),
  CT_T('學校','sunny-school',55,'期中考成績公布','請同學準時繳交作業',[['📐','三角板','melee',3],['🖍️','粉筆','throw',2],['🎒','書包','armor',3],['🍱','營養午餐','heal',3]]),
  CT_T('遊樂園','fun-park',300,'雲霄飛車新登場','一日票暢玩所有設施',[['🍭','棒棒糖','melee',2],['🔫','水槍','ranged',3],['🎈','氣球','throw',1],['🍦','霜淇淋','heal',2]]),
  CT_T('水族館','blue-aquarium',190,'企鵝餵食秀','每天下午三點準時開演',[['🐟','冷凍魚','melee',3],['🐡','河豚','throw',4],['🐚','海螺','throw',2],['🦈','鯊魚抱枕','armor',2]]),
  CT_T('披薩屋','pizza-house',10,'大披薩買一送一','三十分鐘外送到府',[['🧀','起司磚','melee',3],['🍕','披薩切片','throw',3],['🌶️','辣椒粉','ranged',2],['📦','披薩盒','armor',2]]),
  CT_T('魔法學院','magic-academy',265,'新生分院儀式','飛行課請勿遲到',[['🧹','飛天掃帚','melee',4],['🔮','水晶球','throw',4],['📜','火球卷軸','ranged',3],['🧪','治療藥水','heal',4]]),
  CT_T('修車廠','auto-garage',18,'保養工資五折','更換機油送洗車',[['🔧','大扳手','melee',4],['⚙️','齒輪','throw',3],['🔩','螺絲釘','ranged',2],['🛢️','機油桶','armor',3]]),
  CT_T('露營用品','camp-gear',110,'秋季露營祭','帳篷炊具全面八折',[['🍳','平底鍋','melee',4],['🥫','罐頭','throw',2],['⛺','帳篷','armor',4],['🍖','烤肉','heal',3]]),
  CT_T('音樂祭','rock-fest',320,'搖滾音樂祭售票','三天兩夜嗨翻天',[['🎸','電吉他','melee',5],['🥁','鼓棒','throw',2],['📢','大聲公','ranged',3],['🍹','特調飲料','heal',2]]),
  CT_T('動物園','city-zoo',95,'熊貓寶寶一歲了','假日入園請先預約',[['🎋','竹子','melee',3],['🍌','香蕉','throw',2],['🐢','龜殼','armor',3],['🥕','紅蘿蔔','heal',1]]),
  CT_T('體育新聞','sports-daily',140,'冠軍賽今晚開打','完整賽程與即時比分',[['🏒','曲棍球桿','melee',4],['⚾','棒球','throw',3],['🏀','籃球','throw',3],['🥇','金牌','armor',1]]),
  CT_T('甜點店','sweet-dessert',340,'草莓季限定甜點','下午茶套餐買一送一',[['🍴','叉子','melee',2],['🎂','整顆蛋糕','throw',4],['🍮','布丁','throw',2],['🍰','草莓蛋糕','heal',3]]),
  CT_T('海鮮餐廳','harbor-seafood',185,'活跳跳海鮮直送','每日漁港現撈',[['🦞','大龍蝦','melee',4],['🦐','炸蝦','throw',2],['🦪','生蠔','throw',3],['🍲','海鮮鍋','heal',4]]),
  CT_T('古董店','old-antique',35,'百年古物收藏','鑑價免費歡迎詢問',[['⚔️','古劍','melee',5],['🏺','青花瓷','throw',4],['📻','老收音機','throw',3],['🕰️','老座鐘','armor',3]]),
  CT_T('文具店','pen-stationery',50,'開學文具特賣','滿三百送限量貼紙',[['✂️','剪刀','melee',3],['📏','鐵尺','melee',2],['📌','圖釘','ranged',2],['📒','筆記本','armor',1]]),
  CT_T('登山社','hiking-club',125,'百岳攀登招募','週末一起上玉山',[['⛏️','冰斧','melee',4],['🥾','登山鞋','throw',2],['🎒','大背包','armor',3],['🍫','巧克力','heal',2]]),
  CT_T('人力銀行','job-bank',210,'上萬職缺等你','履歷健檢免費諮詢',[['💼','公事包','melee',4],['📄','紙本履歷','throw',1],['📎','迴紋針','ranged',2],['☕','提神咖啡','heal',2]]),
  CT_T('婚禮企劃','dream-wedding',345,'幸福婚禮企劃','夢幻婚紗一站完成',[['💐','捧花','throw',3],['💍','鑽戒','throw',5],['🍾','香檳','ranged',3],['🎂','結婚蛋糕','heal',4]]),
  CT_T('天文台','star-observatory',235,'今晚流星雨','望遠鏡開放線上預約',[['🔭','望遠鏡','melee',4],['☄️','隕石','throw',5],['🛸','飛碟模型','throw',3],['🧣','毛圍巾','armor',2]]),
  CT_T('便利商店','corner-mart',140,'集點送公仔','指定商品第二件六折',[['🌂','雨傘','melee',3],['🥚','茶葉蛋','throw',2],['🧃','鋁箔包','ranged',1],['🍙','御飯糰','heal',2]]),
  CT_T('網咖','lan-netcafe',260,'電競包廂開幕','泡麵飲料無限暢飲',[['⌨️','電競鍵盤','melee',4],['🖱️','滑鼠','melee',2],['🎮','遊戲手把','throw',3],['🍜','泡麵','heal',2]]),
  CT_T('消防局','fire-station',5,'居家防火宣導','一一九全年無休',[['🧯','滅火器','ranged',4],['🚨','警示燈','throw',3],['⛑️','消防頭盔','armor',4],['🧤','隔熱手套','armor',2]]),
  CT_T('食譜網','easy-recipe',20,'十分鐘晚餐食譜','新手也會的家常菜',[['🔪','主廚刀','melee',4],['🍅','番茄','throw',2],['🥚','雞蛋','throw',1],['🥘','燉菜','heal',3]]),
  CT_T('旅遊網','island-travel',195,'海島自由行特價','機加酒五日遊',[['🌂','陽傘','melee',3],['🥥','椰子','throw',3],['🕶️','墨鏡','armor',1],['🍧','芒果剉冰','heal',2]]),
  CT_T('遊戲攻略','game-wiki',280,'新角色抽卡攻略','全成就解鎖指南',[['🗡️','短劍','melee',3],['🏹','長弓','ranged',4],['🛡️','盾牌','armor',4],['🍄','加命蘑菇','heal',3]]),
  CT_T('銀行','coin-bank',150,'數位帳戶開戶禮','外幣匯率即時查詢',[['💰','錢袋','melee',4],['💵','鈔票','ranged',2],['🐷','小豬撲滿','throw',3],['🔐','保險箱','armor',4]]),
  CT_T('診所','family-clinic',175,'門診掛號查詢','流感疫苗開打',[['🩺','聽診器','melee',2],['🧪','試管','throw',2],['😷','口罩','armor',1],['💊','維他命','heal',3]]),
  CT_T('外送平台','food-delivery',330,'午餐外送免運','三十分鐘熱騰騰送達',[['🍟','薯條','ranged',2],['🍩','甜甜圈','throw',2],['🥡','外帶盒','armor',1],['🍔','漢堡','heal',3]]),
  CT_T('玩具店','toy-planet',55,'積木新品上市','集滿十點換玩具',[['🪀','溜溜球','melee',2],['🧱','積木','throw',3],['🎯','飛鏢','ranged',3],['🧸','泰迪熊','armor',2]]),
  CT_T('五金行','hardware-shop',25,'居家修繕特賣','工具出租服務',[['🔨','鐵鎚','melee',5],['🔗','鐵鍊','melee',3],['🧲','大磁鐵','throw',3],['🧰','工具箱','armor',3]]),
  CT_T('廟宇','lucky-temple',0,'光明燈線上登記','平安符免費索取',[['🏮','燈籠','melee',2],['🧨','鞭炮','throw',5],['🧧','紅包','armor',1],['🍊','供品橘子','heal',2]]),
  CT_T('超市','fresh-market',120,'生鮮限時特賣','週三會員日加倍送',[['🥒','小黃瓜','melee',2],['🍉','大西瓜','throw',4],['🧻','衛生紙','armor',2],['🥛','鮮奶','heal',2]]),
  CT_T('卡拉OK','sing-ktv',300,'包廂歡唱優惠','新歌每週更新',[['🎤','麥克風','melee',3],['🔊','大音箱','ranged',4],['🍺','啤酒杯','throw',2],['🍗','炸雞拼盤','heal',3]]),
  CT_T('美妝店','glow-beauty',330,'週年慶滿額贈','專櫃彩妝限時折扣',[['👠','高跟鞋','melee',4],['👜','名牌包','melee',3],['💄','口紅','throw',2],['🧴','保濕乳液','heal',2]]),
  CT_T('農場','happy-farm',90,'有機蔬果直送','週末採草莓體驗',[['🌽','玉米棒','melee',2],['🥔','馬鈴薯','throw',3],['🍓','草莓','throw',1],['🥛','現擠牛奶','heal',3]]),
  CT_T('洗衣店','bubble-laundry',200,'自助洗衣不打烊','烘衣十分鐘十元',[['🧦','臭襪子','throw',3],['🧼','肥皂','throw',2],['🧷','安全別針','ranged',1],['🧺','洗衣籃','armor',2]]),
  CT_T('滑雪場','snow-resort',210,'雪季開放中','雙板教學課程報名',[['🎿','雪板','melee',4],['❄️','雪球','throw',3],['⛄','雪人','armor',3],['☕','熱可可','heal',2]]),
  CT_T('釣具店','lucky-fishing',180,'磯釣用品大特價','新手釣竿組合優惠',[['🎣','釣竿','melee',3],['🐟','活餌魚','throw',2],['🦐','冷凍蝦餌','throw',1],['🥾','防水雨鞋','armor',2]]),
  CT_T('鹹酥雞','crispy-chicken',35,'九層塔多加免費','宵夜首選炸物攤',[['🍢','炸雞串','melee',3],['🌶️','辣椒粉','ranged',3],['🍤','炸蝦捲','throw',2],['🍗','鹹酥雞','heal',3]]),
];

// ---------- validation ----------
const CT_KINDS = ['melee','throw','ranged','armor','heal'];
const CT_WEAPON = { melee:1, throw:1, ranged:1 };
const CT_KIND_ALIAS = { '近戰':'melee','近身':'melee','揮擊':'melee','投擲':'throw','丟':'throw','遠程':'ranged','射擊':'ranged','護甲':'armor','防具':'armor','防禦':'armor','補血':'heal','治療':'heal','回復':'heal',
  shoot:'ranged', gun:'ranged', range:'ranged', thrown:'throw', shield:'armor', defense:'armor', heal:'heal', healing:'heal', potion:'heal', weapon:'melee' };
const CT_SEG = (typeof Intl!=='undefined' && Intl.Segmenter) ? new Intl.Segmenter('zh-Hant', { granularity:'grapheme' }) : null;
function CT_graphemes(s){ s=String(s); if(CT_SEG){ const out=[]; for(const g of CT_SEG.segment(s)) out.push(g.segment); return out; } return Array.from(s); }
// clean text: remove control chars / angle brackets / quotes-ish junk, collapse whitespace, limit to n graphemes
function CT_clean(v, n){
  if(v===null || v===undefined) return '';
  if(typeof v!=='string' && typeof v!=='number') return '';
  let s = String(v).replace(/<[^>]*>/g,' ').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u2028\u2029<>`{}\[\]\\]/g,' ').replace(/\s+/g,' ').trim();
  const g = CT_graphemes(s); if(g.length>n) s = g.slice(0,n).join('').trim();
  return s;
}
function CT_emoji(v){
  if(typeof v!=='string') return '❓';
  const s = v.trim(); if(!s) return '❓';
  const g = CT_graphemes(s)[0] || '';
  if((/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) || /\u20e3/.test(g)) && g.length<=16) return g;
  return '❓';
}
function CT_slug(v, i){
  const s = (typeof v==='string' ? v : '').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,20).replace(/-+$/,'');
  return s || `page-${i}`;
}
function CT_kind(v){
  if(typeof v!=='string') return 'melee';
  const k = v.trim().toLowerCase();
  if(CT_KINDS.includes(k)) return k;
  for(const a in CT_KIND_ALIAS) if(k.includes(a)) return CT_KIND_ALIAS[a];
  return 'melee';
}
function CT_item(raw){
  if(!raw || typeof raw!=='object') return null;
  const name = CT_clean(raw.name ?? raw.n, 6); if(!name) return null;
  let p = Math.round(Number(raw.power ?? raw.p)); if(!isFinite(p)) p = 3;
  return { name, emoji: CT_emoji(raw.emoji ?? raw.e), kind: CT_kind(raw.kind ?? raw.k), power: clamp(p,1,5) };
}
function validateTheme(raw, i=0){
  try{
    if(!raw || typeof raw!=='object' || Array.isArray(raw)) return null;
    const name = CT_clean(raw.name ?? raw.n, 6); if(!name) return null;
    const rawItems = Array.isArray(raw.items) ? raw.items : Array.isArray(raw.i) ? raw.i : [];
    const items = [];
    for(const it of rawItems){ const v = CT_item(it); if(v && !items.some(x=>x.name===v.name)) items.push(v); if(items.length===4) break; }
    if(items.length < 2) return null;    // not a real page — let the library fill in
    // pad from a library theme
    const lib = THEME_LIBRARY[Math.abs(hashStr(name)) % THEME_LIBRARY.length];
    for(const it of lib.items){ if(items.length>=4) break; if(!items.some(x=>x.name===it.name)) items.push({ ...it }); }
    // ensure ≥ 2 weapons: turn non-weapons into weapons (you can throw a latte; you can swing a shield)
    let nW = items.filter(it=>CT_WEAPON[it.kind]).length;
    for(let j=items.length-1; j>=0 && nW<2; j--){ if(!CT_WEAPON[items[j].kind]){ items[j].kind = items[j].kind==='heal' ? 'throw' : 'melee'; nW++; } }
    let hue = Math.round(Number(raw.hue ?? raw.c));
    if(!isFinite(hue)) hue = hashStr(name) % 360;
    hue = ((hue % 360) + 360) % 360;
    const headline = CT_clean(raw.headline ?? raw.h, 14) || `${name}官方網站`.slice(0,14);
    const tagline = CT_clean(raw.tagline ?? raw.t, 22) || '歡迎光臨，所有東西都能撿';
    return { name, slug: CT_slug(raw.slug ?? raw.s, i), headline, tagline, hue, items };
  }catch(e){ return null; }
}

// ---------- capabilities ----------
const CT_capP = {};
let CT_ttsNS = null;
function CT_resolve(name){
  if(CT_capP[name]) return CT_capP[name];
  const c = window.claude;
  if(!c || typeof c.use!=='function') return Promise.resolve(null);   // not memoized: runtime may appear later
  CT_capP[name] = (async () => {
    try{
      const ns = await Promise.race([ Promise.resolve().then(()=>c.use(name)), new Promise(r=>setTimeout(()=>r(null), 10000)) ]);
      return ns || null;
    }catch(e){ return null; }
  })();
  return CT_capP[name];
}
async function aiAvailable(){ return !!(await CT_resolve('sample')); }
async function ttsAvailable(){ const t = await CT_resolve('tts'); if(t) CT_ttsNS = t; return !!t; }

// ---------- TTS announcer ----------
let CT_lastSpeak = 0, CT_pendingLine = null, CT_speakTimer = 0;
function CT_doSpeak(text){
  try{
    const t = CT_ttsNS; if(!t || typeof t.speak!=='function') return;
    CT_lastSpeak = performance.now();
    const p = t.speak(String(text).slice(0, 300)); if(p && p.catch) p.catch(()=>{});
  }catch(e){}
}
window.speakLine = function(text){
  try{
    if(!S.settings || !S.settings.tts || !text) return;
    if(!CT_ttsNS){ ttsAvailable().catch(()=>{}); return; }
    const now = performance.now(), gap = 1200;
    if(now - CT_lastSpeak >= gap && !CT_speakTimer){ CT_doSpeak(text); return; }
    CT_pendingLine = String(text);              // only the newest line survives
    if(!CT_speakTimer){
      CT_speakTimer = setTimeout(() => { CT_speakTimer = 0; const l = CT_pendingLine; CT_pendingLine = null; if(l && S.settings.tts) CT_doSpeak(l); },
        Math.max(50, gap - (now - CT_lastSpeak)));
    }
  }catch(e){}
};

// ---------- streaming JSON object scanner ----------
// Extracts complete top-level {...} objects from a growing text (code fences, prose, truncation tolerated).
function CT_parseLoose(s){
  try{ return JSON.parse(s); }catch(e){}
  try{ return JSON.parse(s.replace(/,\s*([}\]])/g,'$1').replace(/[“”]/g,'"')); }catch(e){}
  return undefined;
}
function CT_makeScanner(onObj){
  let buf='', pos=0, depth=0, inStr=false, esc=false, start=-1;
  function scan(){
    for(; pos<buf.length; pos++){
      const ch = buf[pos];
      if(depth>0 && inStr){ if(esc) esc=false; else if(ch==='\\') esc=true; else if(ch==='"') inStr=false; continue; }
      if(depth>0 && ch==='"'){ inStr=true; continue; }
      if(ch==='{'){ if(depth===0) start=pos; depth++; }
      else if(ch==='}' && depth>0){ depth--; if(depth===0){ const v = CT_parseLoose(buf.slice(start,pos+1)); start=-1; if(v!==undefined) emit(v); } }
    }
  }
  function emit(v){
    if(!v || typeof v!=='object') return;
    if(Array.isArray(v.items) || Array.isArray(v.i) || v.name || v.n){ onObj(v); return; }
    for(const k in v){ if(Array.isArray(v[k])) v[k].forEach(x=>{ if(x && typeof x==='object') onObj(x); }); }   // {"pages":[...]} wrapper
  }
  return { push(chunk){ if(chunk){ buf += chunk; scan(); } }, get text(){ return buf; } };
}

// ---------- generation ----------
const CT_sleep = ms => new Promise(r=>setTimeout(r, ms));
const CT_clone = o => JSON.parse(JSON.stringify(o));
function CT_cleanTheme(theme){ return CT_clean(theme||'', 20).replace(/["'「」]/g,''); }
function CT_cacheKey(theme){ return 'wr-themes:v1:' + todayKey() + ':' + theme; }
function CT_cacheGet(theme){
  try{ const raw = localStorage.getItem(CT_cacheKey(theme)); if(!raw) return null; const o = JSON.parse(raw);
    if(!o || !Array.isArray(o.themes)) return null; return o; }catch(e){ return null; }
}
function CT_cacheSet(theme, obj){
  try{
    // drop stale entries from earlier days
    for(let i=localStorage.length-1;i>=0;i--){ const k=localStorage.key(i); if(k && k.startsWith('wr-themes:') && !k.startsWith('wr-themes:v1:'+todayKey())) localStorage.removeItem(k); }
    localStorage.setItem(CT_cacheKey(theme), JSON.stringify(obj));
  }catch(e){}
}
// library themes in a deterministic (per day + theme) order; themes matching the keyword come first
function CT_libraryOrder(theme, seed){
  const r = rng(seed);
  const list = shuffle(r, THEME_LIBRARY.map(CT_clone));
  if(!theme) return list;
  const chars = CT_graphemes(theme).filter(c=>/\S/.test(c));
  const score = t => { const hay = t.name+t.headline+t.tagline+t.items.map(x=>x.name).join(''); if(hay.includes(theme)) return 10; return chars.filter(c=>hay.includes(c)).length >= Math.min(2, chars.length) ? 1 : 0; };
  return list.map((t,i)=>({ t, s:score(t), i })).sort((a,b)=>b.s-a.s || a.i-b.i).map(o=>o.t);
}
// append library themes to `out` until count, skipping names already used
function CT_fill(out, count, theme, seed){
  const used = new Set(out.map(t=>t.name));
  const lib = CT_libraryOrder(theme, seed);
  for(const t of lib){ if(out.length>=count) break; if(!used.has(t.name)){ used.add(t.name); out.push(t); } }
  const SUF = ['二館','分店','旗艦店','三館','新館','暢貨'];
  for(let round=0; out.length<count && round<SUF.length; round++){
    for(const base of lib){ if(out.length>=count) break; const n = CT_clean(base.name + SUF[round], 6);
      if(used.has(n)) continue; used.add(n); out.push({ ...CT_clone(base), name:n, slug:CT_slug(base.slug+'-'+(round+2), out.length) }); }
  }
  return out;
}
async function CT_stagedReveal(themes, onProgress, ms=1500){
  if(!onProgress) return;
  const steps = 12;
  for(let s=1; s<=steps; s++){
    const n = Math.round(themes.length*s/steps);
    try{ onProgress(n, themes.slice(0,n)); }catch(e){}
    await CT_sleep(ms/steps);
  }
}
function CT_prompt(count, theme){
  const topic = theme
    ? `，全部都圍繞主題「${theme}」（例如這個主題下會出現的各種店家、社群、官方網站、服務；每個都不一樣）`
    : '（類型要多樣：商店、餐廳、論壇、新聞、景點、服務、社群…）';
  return [
    `你是遊戲「網頁大逃殺」的關卡設計師。請虛構 ${count} 個彼此不同、有趣的網站頁面${topic}。`,
    '每個頁面上會展示 4 樣「真的會出現在那個網站上」的東西，玩家可以把它們撿起來當武器或道具，越荒謬好笑越好。',
    '只輸出一個 JSON 陣列，不要任何說明文字、不要 markdown。每個元素一行、緊湊格式：',
    '{"n":"網站名(≤6字)","s":"english-slug","h":"頁面大標(≤14字)","t":"副標(≤22字)","c":色相0到359,"i":[{"n":"物品名(≤6字)","e":"單一emoji","k":"melee|throw|ranged|armor|heal","p":威力1到5}]}',
    '規則：使用繁體中文（台灣用語）；i 剛好 4 個物品，其中至少 2 個是武器（melee 近戰、throw 投擲、ranged 遠程），其餘可以是 armor 護甲或 heal 補血；emoji 用常見的單一 emoji；網站名不可重複；不要真實品牌名。',
    '範例：{"n":"麵包坊","s":"wheat-bakery","h":"今日現烤出爐","t":"每天早上七點準時出爐","c":30,"i":[{"n":"法式長棍","e":"🥖","k":"melee","p":4},{"n":"可頌","e":"🥐","k":"throw","p":3},{"n":"厚片吐司","e":"🍞","k":"armor","p":2},{"n":"熱拿鐵","e":"☕","k":"heal","p":2}]}',
  ].join('\n');
}

async function generateThemes(opts={}){
  const count = clamp(Math.round(Number(opts.count)||50), 1, 200);
  const theme = CT_cleanTheme(opts.theme);
  const onProgress = typeof opts.onProgress==='function' ? (n,a)=>{ try{ opts.onProgress(n,a); }catch(e){} } : null;
  const signal = opts.signal || null;
  const seed = (Number(opts.seed)|0) || hashStr(todayKey() + theme);
  const libraryResult = async (note) => {
    const themes = CT_fill([], count, theme, seed);
    await CT_stagedReveal(themes, onProgress);
    return { themes, source:'library', note: note||'' };
  };
  try{
    return await libraryResult('');   // 這個版本不需要 AI：一律用內建網頁庫（下面的 AI 程式碼保留但不會執行）
    // cache
    const cached = CT_cacheGet(theme);
    if(cached){
      const themes = cached.themes.map((t,i)=>validateTheme(t,i)).filter(Boolean).slice(0,count);
      if(themes.length){ CT_fill(themes, count, theme, seed); await CT_stagedReveal(themes, onProgress, 1200);
        return { themes, source: cached.source||'ai', note:'沿用今天已生成的 AI 戰場' }; }
    }
    const ns = await CT_resolve('sample');
    const sample = typeof ns==='function' ? ns : (ns && typeof ns.sample==='function' ? ns.sample.bind(ns) : null);
    if(!sample) return await libraryResult('目前無法使用 AI，改用內建網頁庫的今日戰場');

    const out = [], names = new Set();
    let finished = false;
    const accept = raw => {
      if(finished || out.length>=count) return;
      const t = validateTheme(raw, out.length);
      if(!t || names.has(t.name)) return;
      names.add(t.name); out.push(t);
      if(onProgress) onProgress(out.length, out.slice());
    };
    let scanner = CT_makeScanner(accept), acc = '';
    const feed = text => {
      if(typeof text!=='string' || finished) return;
      if(text.length >= acc.length && text.startsWith(acc)){ scanner.push(text.slice(acc.length)); acc = text; }   // cumulative
      else { scanner.push(text); acc += text; }                                                                  // delta
    };
    let errCode = null;
    const call = Promise.resolve().then(() => sample(CT_prompt(count, theme), { modelTier:'quick', onText: (ev) => feed(ev && typeof ev==='object' ? ev.text : ev) }))
      .then(res => {
        const full = res && typeof res==='object' ? res.text : (typeof res==='string' ? res : '');
        if(typeof full==='string' && full){
          if(full.startsWith(acc)) feed(full);
          else { const sc2 = CT_makeScanner(accept); sc2.push(full); }   // names de-duplicate
        }
        return 'done';
      }, err => { errCode = (err && err.code) || 'error'; return 'error'; });
    const aborted = new Promise(r => { if(!signal) return; if(signal.aborted) r('abort'); else signal.addEventListener('abort', ()=>r('abort'), { once:true }); });
    const timeout = new Promise(r => setTimeout(()=>r('timeout'), 150000));
    const how = await Promise.race([call, aborted, timeout]);
    finished = true;

    const nAI = out.length;
    let note = '';
    if(how==='error' && !nAI){
      note = errCode==='not_granted' ? '未取得 AI 使用授權，改用內建網頁庫的今日戰場'
           : errCode==='rate_limited' ? 'AI 使用次數暫時達上限，改用內建網頁庫的今日戰場'
           : 'AI 生成失敗，改用內建網頁庫的今日戰場';
      return await libraryResult(note);
    }
    if(!nAI) return await libraryResult(how==='abort' ? '已跳過等待，改用內建網頁庫' : 'AI 沒有回傳可用的網頁，改用內建網頁庫');
    const themes = CT_fill(out.slice(0,count), count, theme, seed);
    const source = nAI >= count ? 'ai' : 'mixed';
    if(source==='mixed') note = `AI 生成了 ${nAI} 個網頁，其餘 ${count-nAI} 個由內建網頁庫補上`;
    if(nAI >= Math.min(10, count)) CT_cacheSet(theme, { themes, source });
    if(onProgress){ // reveal the library fill quickly
      for(let n=nAI+1; n<=count; n+=4){ onProgress(Math.min(n,count), themes.slice(0,Math.min(n,count))); await CT_sleep(40); }
      onProgress(count, themes.slice());
    }
    return { themes, source, note };
  }catch(e){
    try{ return await libraryResult('AI 生成失敗，改用內建網頁庫的今日戰場'); }
    catch(e2){ return { themes: CT_fill([], count, theme, seed), source:'library', note:'' }; }
  }
}
