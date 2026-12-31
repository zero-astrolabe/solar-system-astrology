'use strict';
const $ = id => document.getElementById(id);
const paths = {
  orbit:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM5 10C-8 26 21 11 22 5q0-2-5 0M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  book:'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm13 14H6a2 2 0 0 0-2 2M9 3v8l3-2 3 2V3',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4.4 2.6q-1.4.6-1.4 2.2M12 17v.2',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6M12 7v.2',
  plus:'M12 4v16M4 12h16', minus:'M4 12h16',down:'m6 9 6 6 6-6',
  close:'M5 5l14 14M19 5 5 19',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
  fit:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5',
  play:'M6 4v16l14-8Z', pause:'M6 4h4v16H6ZM14 4h4v16h-4Z',
  upTrend:'m2 17 7-7 4 4 9-9m-6 0h6v6',downTrend:'m2 7 7 7 4-4 9 9m-6 0h6v-6',
  pin:'M6 3h12v18l-6-4-6 4Z',edit:'m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM14 6l4 4',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  0:'M16 14a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM14 10l7-7',
  60:'M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7',90:'M4 4h16v16H4Z',
  120:'M12 3 2 20h20Z',180:'M11 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM21 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM10 13l4-3'
};
function icon(name){
  return `<svg viewBox="0 0 24 24" fill="${['play','pause'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
const esc = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const short = d=>d.slice(5).replace('-','/');
const pad = n=>String(n).padStart(2,'0');
const timezone = v=>`UTC${v<0?'−':'+'}${pad(Math.floor(Math.abs(v)))}:${pad(Math.abs(v)*60%60)}`;
const topics = Object.entries(FOCUS_MAP).map(([k,v])=>`<option value="${k}">${v.zh}</option>`).join('');
$('topic').innerHTML=topics;
const privateEdition = document.body.hasAttribute('data-duo') || location.hash==='#duo';
if($('source') && location.hostname==='kenx1992-sudo.github.io')$('source').hidden=false;
if(privateEdition){
  document.title='星軌 · 雙人紀錄';
  document.querySelector('.brand span').textContent='雙人紀錄';
}
const dialog=$('dialog');
const localBridge=window.__astrolabeLocal||null;
const legacyOwner=window.__astrolabeOwner?{...window.__astrolabeOwner,owner:true,self:true,relation:'自己'}:null;
let list=[],profile=null,day=0,topic='general',tz=localBridge||legacyOwner?8:-new Date().getTimezoneOffset()/60;
let data,tab='daily',timer,messageTimer,storageOK=true,syncWarned=false;
const scoreCache=new Map();
const formatScore=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(1);
function scoreTier(score){
  if(score>=4)return{symbol:'▲',label:'順勢高位',tone:'mint'};
  if(score>=1.5)return{symbol:'↗',label:'穩步偏順',tone:'mint'};
  if(score>-1)return{symbol:'◆',label:'平衡拉鋸',tone:'gold'};
  return{symbol:'▽',label:'張力偏高',tone:'rose'};
}
const sortProfiles=items=>[...items].sort((a,b)=>Number(Boolean(b.self))-Number(Boolean(a.self)));
function profileDayScore(p,dateStr){
  const k=`${p.date}|${p.time}|${p.tz}|${dateStr}|${tz}`;
  if(scoreCache.has(k))return scoreCache.get(k);
  if(scoreCache.size>500)scoreCache.clear();
  const s=Sky.dayScore(dateStr,p,tz);
  scoreCache.set(k,s);
  return s;
}
function updateLibraryLabel(){
  const el=$('libraryLabel');
  if(el)el.textContent=list.length?`多人名單 (${list.length})`:'多人名單';
}
function notify(msg){
  clearTimeout(messageTimer);$('toast').textContent=msg;
  messageTimer=setTimeout(()=>$('toast').textContent='',4200);
}
function syncDisk(nextList,activeId){
  if(!localBridge?.api||!localBridge?.token)return;
  fetch(localBridge.api,{
    method:'POST',
    headers:{'Content-Type':'application/json','X-Astrolabe-Token':localBridge.token},
    body:JSON.stringify({list:nextList,active:activeId??null})
  }).then(res=>{if(!res.ok)throw Error('sync '+res.status)}).catch(()=>{
    if(!syncWarned){
      syncWarned=true;
      notify('已暫存於瀏覽器；如要永久寫入本機硬碟，請重新啟動星軌工作台。');
    }
  });
}
function load(){
  let localDb={list:[],active:null};
  try{localDb=Records.read()}catch{storageOK=false}
  if(localBridge?.initial&&Array.isArray(localBridge.initial.list)){
    try{
      let diskList=Records.validate(localBridge.initial.list);
      let activeId=localBridge.initial.active||null;
      const extra=localDb.list.filter(item=>!diskList.some(d=>d.id===item.id));
      const merged=extra.length?Records.merge(diskList,extra):diskList;
      if(merged.length!==diskList.length)syncDisk(merged,activeId);
      list=merged;
      if(storageOK)try{Records.save(list,activeId)}catch{storageOK=false}
      profile=list.find(p=>p.id===activeId)||list.find(p=>p.self)||null;
      topic=profile?.topic||'general';
      updateLibraryLabel();
      return;
    }catch{notify('本機名單格式有誤，暫以瀏覽器紀錄載入。')}
  }
  list=localDb.list;
  profile=list.find(p=>p.id===localDb.active)||list.find(p=>p.self)||null;
  if(!profile&&legacyOwner)profile=legacyOwner;
  topic=profile?.topic||'general';
  if(!storageOK&&!localBridge)notify('讀唔到本機紀錄，暫時只可查盤。');
  updateLibraryLabel();
}
function storeList(next,active){
  try{
    if(!storageOK&&!localBridge?.api)throw Error();
    if(storageOK&&!localBridge?.api&&JSON.stringify(Records.read().list)!==JSON.stringify(list)){
      throw Error('changed');
    }
    const checked=storageOK?Records.save(next,active):Records.validate(next);
    list=checked;
    if(localBridge?.api)syncDisk(list,active);
    updateLibraryLabel();
    return true;
  }catch(err){
    const msg=err.message==='changed'?'另一個分頁改過紀錄，請重新整理再試。':'儲存失敗。請檢查瀏覽器儲存設定或容量。';
    if(dialog.open)$('error').textContent=msg;
    else notify(msg);
    return false;
  }
}
function setProfile(next,date){
  profile=next;topic=profile?.topic||'general';
  tab='daily';stop();forecast(date||Sky.today());
  $('reading').scrollTop=0;
  if(mobileView())window.scrollTo({top:0});
}
const mobileView=()=>matchMedia('(max-width:920px)').matches;
function forecast(date,index=0) {
  data=Sky.forecast(date,profile,topic,tz);
  $('topic').value=topic;
  $('length').textContent=data.frames.length+' 日走勢';
  $('slider').max=data.frames.length-1;
  $('slider').disabled=$('play').disabled=data.frames.length<2;
  const scores=data.frames.map(f=>f.score);
  const hi=scores.indexOf(Math.max(...scores)),lo=scores.indexOf(Math.min(...scores));
  const up=scores.findIndex((n,i)=>i&&n>0&&n>=scores[0]+1.5);
  const jumps=[[hi,'高位','mint','upTrend'],[lo,'低位','rose','downTrend']];
  if(up>0 && up!==hi)jumps.splice(1,0,[up,'回升','gold','upTrend']);
  $('jumps').innerHTML=hi===lo?'':jumps.map(([i,label,tone,name])=>
    `<button data-day="${i}" class="${tone}" aria-label="${label} ${data.frames[i].date}">${icon(name)}${label}<span class="jumpDate">${short(data.frames[i].date)}</span></button>`).join('');
  const ticks=Array.from({length:Math.min(scores.length,5)},(_,i)=>Math.round(i*(scores.length-1)/Math.min(4,scores.length-1||1)));
  $('ticks').innerHTML=ticks.map(i=>`<span>${short(data.frames[i].date)}</span>`).join('');
  renderProfiles();setDay(index);
}
function plot(){
  const scores=data.frames.map(f=>f.score);
  const low=Math.min(-1,...scores), high=Math.max(1,...scores),width=$('plot').clientWidth||800;
  const y=s=>8+48*(high-s)/(high-low);
  const points=scores.map((s,i)=>[i*width/Math.max(scores.length-1,1),y(s)]);
  const [x,py]=points[day];
  let path=`M0 ${points[0][1]}`;
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i],m=(a+c)/2;
    path+=` C${m},${b} ${m},${d} ${c},${d}`;
  }
  $('curve').setAttribute('viewBox',`0 0 ${width} 64`);
  $('curve').innerHTML=`<defs><linearGradient id="fade" x2="0" y2="1">
    <stop stop-color="#dcb579" stop-opacity=".26"/><stop offset="1" stop-color="#dcb579" stop-opacity=".01"/>
    </linearGradient></defs><path d="M0 ${y(0)}H${width}" stroke="#ffffff33" stroke-dasharray="3 5"/>
    <path d="${path} V64 H0Z" fill="url(#fade)"/><path d="${path}" fill="none" stroke="#e3c08a" stroke-width="2"/>
    <path d="M${x} 0V64" stroke="#e9c994" stroke-dasharray="3 3"/><circle cx="${x}" cy="${py}" r="9" fill="#eac28233"/>
    <circle cx="${x}" cy="${py}" r="5" stroke="#efe1bb" stroke-width="2" fill="#d69e58"/>`;
}

function renderScoreCard(f){
  const scores=data.frames.map(x=>x.score);
  const maxS=Math.max(...scores),minS=Math.min(...scores);
  const tier=scoreTier(f.score);
  $('scoreCard').className='scoreCard '+tier.tone;
  $('scoreVal').textContent=formatScore(f.score);
  $('scoreBadge').textContent=tier.symbol+' '+tier.label;
  $('scoreBadge').className='scoreBadge '+tier.tone;
  $('scoreRank').textContent=maxS===minS?'28日走勢平穩':
    f.score===maxS?'★ 28日最高位':
    f.score===minS?'▽ 28日最低位':
    `28日區間 ${formatScore(minS)} 至 ${formatScore(maxS)}`;
  $('scoreFormula').textContent=`和諧 ${f.harm}（+${f.harm}） − 拉扯 ${f.tense}（−${f.tense}） ＋ 合相 ${f.conj}（+${(f.conj*0.5).toFixed(1)}） ＝ ${formatScore(f.score)} 分`;
  const close=[...f.aspects].filter(a=>a.orb<=3).sort((p,q)=>p.orb-q.orb);
  const top3=close.slice(0,3);
  const topHarm=top3.filter(a=>a.nature==='harmonious').length;
  const topTense=top3.filter(a=>a.nature==='tense').length;
  let summary;
  if(!close.length){
    summary='今日無 3° 以內嘅緊密相位，外在推動同阻力都較輕，適合按自己節奏推進日常事務。';
  }else if(f.score>=3&&topTense>=2){
    summary=`表層有火花，底盤極穩陣：誤差最細嘅相位偏拉扯，體感未必零摩擦，但整體有 ${f.harm} 個和諧相位托底。只要唔急住硬碰，阻力好容易轉化成實質成果。`;
  }else if(f.score>=2&&topHarm>=topTense){
    summary=`今日順勢窗口明顯，助力多過阻力（${f.harm} 調和對 ${f.tense} 拉扯），適合趁機推進重點決定、整理合作或落地實事。`;
  }else if(f.score<=-2){
    summary=`今日張力偏高（拉扯 ${f.tense} 多於調和 ${f.harm}），容易遇上節奏唔夾或意見分歧。重要拍板宜慢半拍覆核，留返緩衝空間。`;
  }else if(topTense>topHarm&&f.score>=0){
    summary='整體算平穩，但眼前最貼身嘅相位帶點拉鋸，宜先處理小摩擦再推進，避免一時心急放大誤會。';
  }else{
    summary=`助力同拉扯大致抵銷（調和 ${f.harm}、拉扯 ${f.tense}、合相 ${f.conj}），表現取決於取捨——揀最值得集中嘅 1–2 件事做深做實。`;
  }
  $('scoreSummary').textContent=summary;
  const retros=f.planets.filter(p=>p.retro);
  if(retros.length){
    $('retroNote').hidden=false;
    $('retroNote').textContent=`↺ 逆行中：${retros.map(p=>`${p.zh}（${p.sign.name}）`).join('、')} — 宜覆核整理、補漏收口，忌盲目冒進。`;
  }else{
    $('retroNote').hidden=true;
  }
}
function setDay(i){
  day=i;
  const f=data.frames[day],today=f.date===Sky.today();
  $('slider').value=i;$('slider').setAttribute('aria-valuetext',f.date+'，分數 '+formatScore(f.score)+' 分');
  $('fullDate').textContent=f.date.replaceAll('-',' . ');
  $('fullDate').dateTime=f.date;
  $('weekday').textContent=f.weekday.zh;
  $('zone').textContent='12:00  '+timezone(tz);
  $('heading').textContent=profile?(profile.self?'★ ':'')+profile.name:(today?'今日星象':short(f.date)+' 星象');
  $('phase').textContent=f.moon+'  ·  月亮在'+f.planets[1].sign.name;
  $('pin').hidden=!profile?.id;
  $('pin').innerHTML=icon('pin');
  const pinned=!!profile?.pins.includes(f.date);
  $('pin').setAttribute('aria-pressed',pinned);
  $('pin').title=pinned?'取消收藏日期':'收藏日期';
  $('pin').setAttribute('aria-label',$('pin').title);
  $('personal').hidden=!profile;
  if(profile){
    $('personal').textContent=[profile.self?'我':profile.relation||'',profile.owner?'本機私人檔':profile.id?'已儲存':'未儲存','太陽'+data.natal.planets[0].sign.name,
      '月亮'+data.natal.planets[1].sign.name,profile.time?'':'按中午估算',profile.note].filter(Boolean).join(' · ');
  }
  for(const n of ['harm','tense','conj'])$(n).textContent=f[n];
  renderScoreCard(f);
  renderProfiles();
  $('prev').disabled=f.date==='1800-01-01';$('next').disabled=f.date==='2050-12-31';
  Dial.update(f,data.natal,topic);
  plot();renderDetails();
}

const readings=[
 ['表達自己','講清楚自己嘅想法','將最想做嘅一件事講出嚟，睇吓邊個願意一齊做。','分清楚自己想要嘅，同其他人期待你做嘅，先至答應。'],
 ['情緒','聽一聽自己嘅感受','搵個信任嘅人，講一件最近令你安心嘅小事。','如果一句說話令你唔舒服，可以問清楚對方意思先。'],
 ['溝通','將想法講得具體啲','有件事傾咗好耐？試下約實時間，將下一步寫低。','發出重要訊息之前，讀多次，睇吓有冇漏咗前因後果。'],
 ['感情','留意彼此嘅需要','約對方做一件大家都鍾意嘅事，畀大家一段唔趕時間嘅相處。','與其估對方想點，可以直接問一句，佢想你聽，定係想一齊諗辦法？'],
 ['行動','揀一件事落手做','將拖住未開始嘅事拆細，試做十分鐘，睇吓邊一步最順手。','急住回應之前，畀自己停一停，想清楚你想解決邊件事。'],
 ['探索','試一條新路','揀一個一直想了解嘅題目，問一個有經驗嘅人佢點樣開始。','同時想試幾樣新嘢，可以先比較每一樣要用幾多時間。'],
 ['責任','整理手上嘅承諾','將合作入面各自負責嘅部分寫低，大家都容易跟進。','手頭已經排滿，可以同對方商量邊一件事遲啲先做。'],
 ['變化','留返一點彈性','試一次唔同嘅做法，記低邊個細節令件事簡單咗。','如果計劃臨時有變，先搵一樣仲可以跟原定安排做嘅事。'],
 ['想像','分開想像同眼前嘅事','有新靈感，可以畫低或者錄段語音，遲啲再慢慢整理。','將已知嘅事同自己估嘅事分開寫，睇吓邊一點值得問清楚。'],
 ['取捨','睇清楚想保留嘅嘢','揀一個已經唔再合用嘅習慣，試下用更簡單嘅方法代替。','留意自己係咪捉得太緊。邊一部分可以交畀對方決定？']
];
const impactDomains=[
  {key:'career',title:'事業與決策',planets:['Sun','Mercury','Mars','Saturn','Jupiter'],
    posAdvice:'適合定優先次序、盤點進度、傾實際條款並落地執行。',
    negAdvice:'做大決定前先覆核時間同資源上限，避免攬太多或硬碰權威。',
    mixAdvice:'做深唔好做闊：先收口手頭核心事項，有餘力先開新線。',
    focusAdvice:'焦點集中於方向取捨，寫清楚下一步就可以推進。',
    calmAdvice:'今日波動唔大，照原本節奏穩定完成手頭工作即可。'},
  {key:'love',title:'感情與人際',planets:['Venus','Moon','Mars','Sun'],
    posAdvice:'適合主動表達關心、約時間傾計，容易達成共識。',
    negAdvice:'講嘢前停 3 秒，分清想解決問題定想對方即刻順我節奏，免生急躁誤會。',
    mixAdvice:'關係底盤穩，但語氣容易太直；慢半拍講清楚會好快回暖。',
    focusAdvice:'對方同你都比較敏感於彼此態度，宜直接確認需要、少靠估。',
    calmAdvice:'互動氣氛平穩自然，維持正常交流已經足夠。'},
  {key:'wealth',title:'資源與開支',planets:['Venus','Jupiter','Saturn','Pluto'],
    posAdvice:'適合整理帳目、評估長期資源分配，睇得比較清楚。',
    negAdvice:'容易喺「緊縮受限」同「衝動加碼」之間拉鋸，今日忌憑感覺押注或大額消費。',
    mixAdvice:'守住底線同上限，先刪減多餘承諾，唔急住一野推盡。',
    focusAdvice:'資源配置係今日重點議題，宜列清得失再作打算。',
    calmAdvice:'財務與資源面無明顯劇烈牽動，按原計劃管理即可。'},
  {key:'health',title:'情緒與身心',planets:['Moon','Sun','Mars','Saturn','Neptune'],
    posAdvice:'腦袋、行動同感受配合順暢，動手做實事反而令心情更踏實。',
    negAdvice:'容易覺得微躁或能量被拉扯，記得留返空檔透氣、避免連續熬夜。',
    mixAdvice:'整體尚算撐得住，留意係咪有細微煩躁累積，適時起身行下散心。',
    focusAdvice:'今日特別容易察覺自己內在需要，留少少安靜時間俾自己整理。',
    calmAdvice:'身心節奏平穩，保持正常作息同飲水就可以。'}
];
function renderImpactDomains(f){
  let base=f.aspects.filter(a=>a.orb<=3);
  let widened=false;
  if(f.aspects.length&&!base.length){
    base=f.aspects.filter(a=>a.orb<=5);
    widened=true;
  }
  const labelAspect=a=>profile?`行運${a.a.zh}${a.name}本命${a.b.zh} ${a.orb.toFixed(2)}°`:`${a.a.zh}${a.name}${a.b.zh} ${a.orb.toFixed(2)}°`;
  const cards=impactDomains.map(d=>{
    const matched=base.filter(a=>d.planets.includes(a.a.name)||d.planets.includes(a.b.name))
      .sort((p,q)=>p.orb-q.orb);
    const h=matched.filter(a=>a.nature==='harmonious').length;
    const t=matched.filter(a=>a.nature==='tense').length;
    const c=matched.filter(a=>a.nature==='focus').length;
    let badge='— 節奏平穩',tone='neutral',advice=d.calmAdvice;
    if(matched.length){
      if(h>0&&t>0){
        if(t>h){badge='▽ 摩擦考驗位';tone='rose';advice=d.negAdvice;}
        else if(h>=t+2){badge='◈ 順中帶拉扯';tone='gold';advice=d.mixAdvice;}
        else{badge='◈ 助力拉扯並存';tone='gold';advice=d.mixAdvice;}
      }else if(h>0){badge='▲ 助力為主';tone='mint';advice=d.posAdvice;}
      else if(t>0){badge='▽ 摩擦考驗位';tone='rose';advice=d.negAdvice;}
      else if(c>0){badge='● 聚焦主題';tone='gold';advice=d.focusAdvice;}
    }
    const counts=matched.length?`<span class="domainCounts">和${h} · 拉${t}${c?` · 合${c}`:''}</span>`:'';
    const top=matched.slice(0,3);
    const tags=top.length?`<div class="domainTags">${top.map(a=>`<span class="domainTag ${a.nature==='tense'?'rose':a.nature==='harmonious'?'mint':'gold'}">${esc(labelAspect(a))}</span>`).join('')}</div>`:'';
    return `<article class="impactCard ${tone}">
      <div class="impactTop"><b>${d.title}</b><span class="domainBadge ${tone}">${badge}</span></div>
      ${counts}${tags}<p>${advice}</p></article>`;
  }).join('');
  return `<div class="sectionLabel">四大範疇詳細影響${widened?'（放寬至 5°）':''}</div><div class="impactGrid">${cards}</div><div class="sectionLabel">主要相位明細（點擊標示星盤）</div>`;
}
function renderDetails(){
  const f=data.frames[day];
  document.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.panel===tab));
  document.querySelector('.topic').hidden=tab!=='daily';
  Dial.select(null);
  if(tab==='daily'){
    const used=new Set();
    const listHtml=f.aspects.slice(0,10).map(({a,b,nature,name,angle,orb},i)=>{
      const [area,title,soft,hard]=readings[b.i];
      const from=readings[a.i][0];
      const link=a.i===b.i ? `再睇一次「${area}」` :
        nature==='tense' ? `當${from}同${area}有衝突` : `由${from}諗到${area}`;
      let copy=nature==='tense'?hard:soft;
      if(used.has(copy))copy=nature==='tense'?readings[a.i][3]:readings[a.i][2];
      if(used.has(copy)){
        const prompts={
          0:`如果要將「${from}」同「${area}」放埋一齊諗，最近有邊件事令你兩樣都想照顧？`,
          60:`諗一件同「${area}」有關嘅小事。你可以點樣由「${from}」入手，令第一步容易啲？`,
          90:`「${from}」同「${area}」撞埋一齊嗰陣，你通常先顧邊樣？今次試下為另一邊留少少時間。`,
          120:`記起一次「${from}」同「${area}」配合得好嘅經歷。當時邊個細節，今日都用得着？`,
          180:`將「${from}」同「${area}」分開寫低。兩邊各自有咩需要？邊一樣可以同對方再商量？`
        };
        copy=a.i===b.i?`諗返上次遇到同「${area}」有關嘅事。嗰次嘅做法，有邊一部分你想保留？`:prompts[angle];
      }
      const heading=used.has(title)||nature==='focus'?link:title;
      used.add(title);used.add(copy);
      return `<button class="aspect ${nature==='tense'?'rose':nature==='harmonious'?'mint':'gold'}" data-aspect="${i}" aria-pressed="false">
        <span class="pair">${icon(angle)} ${a.zh} ${name} ${profile?'本命':''}${b.zh}<span class="orb">相差 ${orb.toFixed(2)}°</span></span>
        <strong>${heading}</strong><span class="copy">${copy}</span></button>`;
    }).join('')||'<p class="muted">當日未有符合角度範圍嘅主要相位。可查看星體位置，或者揀另一日。</p>';
    $('details').innerHTML=renderImpactDomains(f)+listHtml;
  }else if(tab==='planets'){
    const position=p=>`${p.sign.name} ${p.degree.toFixed(2)}°${p.retro?' · 逆行':''}`;
    $('details').innerHTML=f.planets.map(p=>`<div class="position"><span>${p.symbol}︎</span><div>
      <b>${p.zh}　${position(p)}</b><p>${data.natal?'本命　'+position(data.natal.planets[p.i]):p.role}</p></div></div>`).join('');
  }else{
    $('details').innerHTML='<p class="muted full">沿用原版嘅固定星座對照，未按出生地計上升星座同個人宮位。</p>'+
      SIGNS.map(s=>`<div class="position"><span>${s.symbol}︎</span><div><b>${s.name}　${s.house}</b>
      <p>${s.domain}</p><small>行運　${f.planets.filter(p=>p.sign.id===s.id).map(p=>p.zh).join('、')||'沒有星體'}</small></div></div>`).join('');
  }
}
function stop(){
  clearInterval(timer);timer=null;$('play').innerHTML=icon('play');$('play').setAttribute('aria-label','播放走勢');
}
function step(delta){
  stop();const i=day+delta;
  if(data.frames[i])setDay(i);
  else if(i<0){
    const next=Sky.shift(data.frames[0].date,-1);
    if(Sky.validDate(next))forecast(next);
  }else{
    const next=Sky.shift(data.frames[day].date,1);
    if(Sky.validDate(next))forecast(next);
  }
}
$('play').onclick=()=>{
  if(timer)return stop();
  if(day===data.frames.length-1)setDay(0);
  $('play').innerHTML=icon('pause');$('play').setAttribute('aria-label','暫停走勢');
  timer=setInterval(()=>{setDay(day+1);if(day===data.frames.length-1)stop()},1400);
};
$('slider').oninput=e=>{stop();setDay(+e.target.value)};
$('jumps').onclick=e=>{const b=e.target.closest('button');if(b){stop();setDay(+b.dataset.day)}};
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('today').onclick=()=>{stop();forecast(Sky.today())};
$('home').onclick=()=>{stop();window.scrollTo(0,0);$('reading').scrollTop=0;tab='daily';renderDetails()};
$('topic').onchange=e=>{stop();topic=e.target.value;forecast(data.frames[0].date,day)};
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>{
  stop();tab=b.dataset.panel;renderDetails();$('reading').scrollTop=0;
});
$('details').onclick=e=>{
  const b=e.target.closest('[data-aspect]');if(!b)return;
  stop();
  const select=b.getAttribute('aria-pressed')==='false';
  document.querySelectorAll('[data-aspect]').forEach(btn=>btn.setAttribute('aria-pressed',btn===b&&select));
  Dial.select(select?data.frames[day].aspects[b.dataset.aspect]:null);
  if(select&&mobileView())window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};
new ResizeObserver(()=>{if(data)plot()}).observe($('plot'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function renderProfiles(){
  const dateShown=data?.frames?.[day]?.date||Sky.today();
  const sorted=sortProfiles(list);
  const pills=sorted.map(p=>{
    const s=profileDayScore(p,dateShown);
    const tier=scoreTier(s);
    return `<button class="profilePill" data-id="${p.id}" aria-pressed="${profile?.id===p.id}"><span>${p.self?'★ ':''}${esc(p.name)}</span><span class="scoreChip ${tier.tone}">${tier.symbol} ${formatScore(s)}</span></button>`;
  }).join('');
  const hasSelf=list.some(p=>p.self);
  const selfBtn=!hasSelf?(legacyOwner&&!profile?.id
    ?`<button class="profilePill" id="ownerView" aria-pressed="${Boolean(profile?.owner)}"><span>★ 我</span></button>`
    :`<button data-new-self="1">＋ 設定我</button>`):'';
  const keepBtn=profile&&!profile.id&&!profile.owner?'<button id="keep">儲存呢份星盤</button>':'';
  const pairBtn=privateEdition&&!list.some(p=>p.name==='女朋友')&&!list.some(p=>p.relation==='伴侶')
    ?'<button data-new="女朋友" data-rel="伴侶">＋ 女朋友</button>':'';
  const addBtn='<button data-add="1">＋ 新增</button>';
  const publicBtn=profile?'<button id="publicView" aria-pressed="false">一般星象</button>':'';
  $('profiles').innerHTML=pills+selfBtn+pairBtn+keepBtn+addBtn+publicBtn;
  updateLibraryLabel();
}
load();
setProfile(profile);

function modal(title,html){
  stop();$('dlgTitle').textContent=title;$('error').textContent='';
  $('formBody').innerHTML=html;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
$('close').onclick=()=>dialog.close();
dialog.onclose=()=>{$('formBody').replaceChildren()};
const zones = value=>Array.from({length:105},(_,i)=>i/4-12)
  .map(n=>`<option value="${n}" ${value===n?'selected':''}>${timezone(n)}${n===8?' 香港 / 台北':''}</option>`).join('');
$('dateBtn').onclick=()=>{
  modal('選擇查詢日期',`<form id="dateForm">
    <label>起始日期<input id="start" type="date" value="${data.frames[day].date}" min="1800-01-01" max="2050-12-31" required></label>
    <label>查詢時區<select id="offset">${zones(tz)}</select></label>
    <p>由呢日起，每日當地中午計一次，最多 28 日。星曆推算到 2050 年底。</p>
    <button class="primary">查看走勢</button></form>`);
  $('dateForm').onsubmit=e=>{
    e.preventDefault();const date=$('start').value;
    if(!Sky.validDate(date))return $('error').textContent='請揀有效日期。';
    tz=+$('offset').value;forecast(date);dialog.close();
  };
};
function edit(p=null,preset='',opts={}){
  const defaultSelf=opts.self!==undefined?Boolean(opts.self):Boolean(p?.self);
  const defaultRel=p?.relation||(opts.relation||(defaultSelf?'自己':''));
  const relPresets=['自己','伴侶','家人','朋友','同事'];
  modal(p?.id?'編輯星盤':'建立星盤',`<form id="editForm" autocomplete="off">
    <label>稱呼<input id="name" type="text" maxlength="24" placeholder="我、伴侶，或任何暱稱" value="${esc(p?.name||preset)}"></label>
    <div class="fields"><label>出生日期<input id="birthday" type="date" min="1800-01-01" max="${Sky.today()}" value="${p?.date||''}" required></label>
    <label>出生時間<input id="time" type="time" value="${p?.time||'12:00'}" required></label></div>
    <label class="check"><input id="unknown" type="checkbox" ${p?.time?'':'checked'}>時間不詳，用中午 12 點估算</label>
    <div class="fields">
      <label>出生地當時嘅時區<select id="birthZone">${zones(p?.tz??tz)}</select></label>
      <label>解讀主題<select id="focus">${topics}</select></label>
    </div>
    <label>關係標籤（選填）<input id="relation" type="text" maxlength="12" placeholder="例如：自己、伴侶、家人" value="${esc(defaultRel)}"></label>
    <div class="relChips" id="relChips">${relPresets.map(r=>`<button type="button" class="chipBtn" data-rel="${r}">${r}</button>`).join('')}</div>
    <label class="check"><input id="isSelf" type="checkbox" ${defaultSelf?'checked':''}>設為「我」（開啟星軌時預設顯示）</label>
    <label>想留低嘅問題（選填）<input id="note" maxlength="120" value="${esc(p?.note||'')}" placeholder="例如，最近同伴侶點溝通？"></label>
    <p>${icon('lock')}${localBridge?.api?'資料會儲存在你本機嘅私人檔案中，不會傳送到網絡。':'生日只喺呢部裝置計算。儲存後，同一瀏覽器嘅使用者都睇到。公用裝置建議只查一次。'}</p>
    <div class="dialogBtns"><button type="submit" value="once" class="outline">只查一次</button>
      <button type="submit" value="save" class="primary">${p?.id?'儲存修改':'儲存並查盤'}</button></div>
    </form>`);
  $('focus').value=p?.topic||'general';
  $('time').disabled=$('unknown').checked;
  $('unknown').onchange=()=>{$('time').disabled=$('unknown').checked};
  $('name').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('birthday').focus()}};
  let manualSelf=Boolean(p);
  $('isSelf').onchange=()=>manualSelf=true;
  $('relChips').onclick=e=>{
    const b=e.target.closest('[data-rel]');if(!b)return;
    $('relation').value=b.dataset.rel;
    if(b.dataset.rel==='自己'&&!manualSelf)$('isSelf').checked=true;
  };
  let manual=!!p;
  $('focus').onchange=()=>manual=true;
  $('note').oninput=e=>{
    if(manual)return;
    const matches=[[/愛|感情|拍拖|桃花|伴侶|另一半|結婚|分手|暗戀|人緣/,'love'],
      [/錢|財|投資|股票|人工|加薪|買樓|收入/,'wealth'],[/工|事業|升職|職場|面試|項目|合作/,'career'],
      [/學|考|讀書|進修|論文/,'study'],[/健康|情緒|壓力|瞓|身心|焦慮|攰/,'health'],
      [/決定|適唔適合|揀|應該|好唔好|簽約/,'decision']];
    $('focus').value=matches.find(([re])=>re.test(e.target.value))?.[1]||'general';
  };
  $('editForm').onsubmit=e=>{
    e.preventDefault();
    const save=e.submitter?.value==='save';
    const date=$('birthday').value;
    if(!Sky.validDate(date)||date>Sky.today())return $('error').textContent='請檢查出生日期。';
    const name=$('name').value.trim() || ($('isSelf').checked?'我':'個人星盤');
    const relation=$('relation').value.trim();
    const isSelf=$('isSelf').checked;
    const item={name,date,tz:+$('birthZone').value,time:$('unknown').checked?'':$('time').value,
      note:$('note').value.trim(),topic:$('focus').value,pins:p?.pins||[]};
    if(isSelf)item.self=true;
    if(relation)item.relation=relation;
    if(save){
      if(!p?.id&&list.length>=100)return $('error').textContent='已儲存 100 份紀錄，請先備份並整理。';
      if(!crypto.randomUUID)return $('error').textContent='請用支援安全儲存嘅新版瀏覽器。';
      item.id=p?.id||crypto.randomUUID();
      const base=isSelf?list.map(r=>{if(!r.self)return r;const {self,...rest}=r;return rest;}):list;
      if(!storeList(p?.id?base.map(r=>r.id===item.id?item:r):[...base,item],item.id))return;
    }
    const dateShown=data.frames[day].date;
    dialog.close();setProfile(item,dateShown);
    notify(save?'已儲存到「多人名單」':'只查一次，資料未儲存。');
  };
}
function setSelf(id){
  const next=list.map(r=>{
    if(r.id===id)return{...r,self:true};
    if(!r.self)return r;
    const {self,...rest}=r;
    return rest;
  });
  const activeId=profile?.id||id;
  if(!storeList(next,activeId))return;
  if(profile?.id)profile=list.find(r=>r.id===profile.id)||profile;
  renderProfiles();
  if(dialog.open)library();
  notify('已設為「我」（開啟星軌時會預設顯示）。');
}
function choose(id,date){
  const next=list.find(r=>r.id===id)||null;
  if((storageOK||localBridge?.api)&&!storeList(list,next?.id||null))return;
  if(dialog.open)dialog.close();
  setProfile(next,date||data.frames[day].date);
}
$('profiles').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='ownerView'&&legacyOwner)return setProfile(legacyOwner,data.frames[day].date);
  if(b.id==='publicView')return choose(null);
  if(b.dataset.newSelf)return edit(null,'我',{self:true,relation:'自己'});
  if(b.dataset.add)return edit();
  if(b.dataset.new)return edit(null,b.dataset.new,{relation:b.dataset.rel||''});
  if(b.id==='keep')return edit(profile);
  if(b.dataset.id)choose(b.dataset.id);
};
$('create').onclick=()=>edit();
$('pin').onclick=()=>{
  stop();const date=data.frames[day].date;
  const remove=profile.pins.includes(date);
  if(!remove&&profile.pins.length>=150)return notify('呢份星盤已收藏 150 日。');
  const next={...profile,pins:remove?profile.pins.filter(s=>s!==date):[...profile.pins,date].sort()};
  if(!storeList(list.map(r=>r.id===next.id?next:r),next.id))return;
  profile=next;setDay(day);notify(remove?'已取消收藏':'已收藏日期，到「我的紀錄」重開。');
};
function library(){
  const dateShown=data?.frames?.[day]?.date||Sky.today();
  const sorted=sortProfiles(list);
  const renderRows=(q='')=>{
    const needle=q.trim().toLowerCase();
    const filtered=needle?sorted.filter(p=>p.name.toLowerCase().includes(needle)||(p.relation||'').toLowerCase().includes(needle)):sorted;
    if(!filtered.length&&needle)return'<p class="muted">搵唔到符合條件嘅人物。</p>';
    return filtered.map(p=>{
      const s=profileDayScore(p,dateShown);
      const tier=scoreTier(s);
      return `<div class="record">
      <button class="open" data-open="${p.id}">
        <span class="recordTitle">${p.self?'<span class="selfBadge">★ 我</span>':''}${p.relation&&(!p.self||p.relation!=='自己')?`<span class="relationTag">${esc(p.relation)}</span>`:''}<b>${esc(p.name)}</b><span class="scoreChip ${tier.tone}">${tier.symbol} ${formatScore(s)} 分</span></span>
        <small>${p.date} · ${p.time||'時間不詳'} · ${timezone(p.tz)}</small>
      </button>
      ${p.self?'':`<button class="miniBtn" data-self="${p.id}" title="設為我">設為我</button>`}
      <button class="icon" data-edit="${p.id}" aria-label="編輯 ${esc(p.name)}">${icon('edit')}</button>
      <button class="icon" data-remove="${p.id}" aria-label="刪除 ${esc(p.name)}">${icon('trash')}</button>
      ${p.pins.length?`<div class="bookmarks">${p.pins.map(d=>`<button data-open="${p.id}" data-date="${d}">${icon('pin')}${d}</button>`).join('')}</div>`:''}
      </div>`;
    }).join('');
  };
  const backupNote=localBridge?.api
    ?'紀錄同步儲存於你本機嘅私人檔案中，不會傳送到網絡。重裝或換機前可下載加密備份。'
    :'本機紀錄未加密，清除網站資料會令紀錄消失。可以下載加密檔，再喺另一部機匯入。';
  modal(list.length?`多人名單（${list.length} 人）`:'多人名單',`<p>${list.length?`顯示 ${short(dateShown)} 分數；撳稱呼即可切換星盤，或者揀返收藏日期。`:'儲低你同親友嘅星盤（包括你自己），最多 100 人，下次開返唔使再填生日。'}</p>
    <div class="dialogBtns">
      <button class="primary" id="add">${icon('plus')}新增人物</button>
      ${profile?'<button class="outline" id="viewPublic">一般星象</button>':''}
    </div>
    ${list.length>=4?'<input type="search" id="searchProfiles" class="searchInput" placeholder="搜尋稱呼或關係...">':''}
    <div id="entries">${renderRows()}</div>
    ${!privateEdition&&!list.length?'<button class="outline full duo" id="pairMode">切換到雙人紀錄版</button>':''}
    <h3>備份同換機</h3>
    <p>${backupNote}</p>
    <div class="dialogBtns">
    <button id="export" class="outline" ${list.length?'':'disabled'}>加密備份</button>
    <button id="import" class="outline">匯入備份</button></div>`);
  $('add').onclick=()=>edit(null,'',list.some(p=>p.self)?{}:{self:true,relation:'自己'});
  if($('viewPublic'))$('viewPublic').onclick=()=>choose(null);
  if($('searchProfiles'))$('searchProfiles').oninput=e=>{$('entries').innerHTML=renderRows(e.target.value)};
  if($('pairMode'))$('pairMode').onclick=()=>{location.hash='duo';location.reload()};
  $('export').onclick=()=>backup(false);
  $('import').onclick=()=>backup(true);
  $('entries').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.self)return setSelf(b.dataset.self);
    if(b.dataset.open)return choose(b.dataset.open,b.dataset.date);
    const p=list.find(item=>item.id===(b.dataset.edit||b.dataset.remove));
    if(b.dataset.edit)return edit(p);
    modal('刪除紀錄？',`<p>「${esc(p.name)}」嘅出生資料同收藏日期會喺呢個瀏覽器刪除。未備份嘅資料無法復原。</p>
      <div class="dialogBtns"><button id="cancel">取消</button><button class="danger" id="remove">確認刪除</button></div>`);
    $('cancel').onclick=library;
    $('remove').onclick=()=>{
      const next=list.filter(r=>r.id!==p.id);
      const active=profile?.id===p.id?null:profile;
      if(!storeList(next,active?.id||null))return;
      setProfile(active);library();
    };
  };
}
$('library').onclick=library;

function backup(restore){
  modal(restore?'匯入備份':'加密備份',`<form id="backupForm" autocomplete="off">
    <p>${restore?'匯入時會保留本機紀錄。完全相同嘅紀錄會略過，有差異嘅會另存。':'備份包括全部星盤同收藏日期。請妥善保管密碼，遺失後無法重設。'}</p>
    ${restore?'<label>揀選星盤備份檔<input type="file" id="file" accept=".astra" required></label>':''}
    <label>備份密碼<input type="password" id="pass" minlength="10" maxlength="256" placeholder="最少 10 個字元" required autocomplete="new-password"></label>
    ${restore?'':'<label>再輸入一次密碼<input type="password" id="again" required autocomplete="new-password"></label>'}
    <div class="dialogBtns"><button type="button" id="cancel">返回</button>
      <button class="primary" id="submitBackup">${restore?'解密並匯入':'下載備份'}</button></div></form>`);
  $('cancel').onclick=library;
  $('backupForm').onsubmit=async e=>{
    e.preventDefault();
    const form=e.target,pass=$('pass').value,button=$('submitBackup');
    if(!crypto.subtle)return $('error').textContent='請使用支援網頁加密功能嘅瀏覽器。';
    if(!restore&&(pass.trim().length<10||pass!==$('again').value))return $('error').textContent='請確認兩次密碼相同，而且最少有 10 個字元。';
    button.disabled=true;$('error').textContent='';
    try{
      if(restore){
        const incoming=await Records.unpack($('file').files[0],pass);
        if(!dialog.open||!form.isConnected)return;
        const merged=Records.merge(list,incoming),added=merged.length-list.length;
        const active=profile?.id||merged[0]?.id||null;
        if(!storeList(merged,active))return;
        dialog.close();setProfile(list.find(r=>r.id===active)||null);
        notify('已匯入 '+added+' 份新紀錄。');
      }else{
        const blob=await Records.pack(list,pass);
        if(!dialog.open||!form.isConnected)return;
        const url=URL.createObjectURL(blob),a=document.createElement('a');
        a.href=url;a.download='Astrolabe-'+Sky.today()+'.astra';a.click();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
        dialog.close();notify('已建立加密備份，請確認下載完成。');
      }
    }catch{
      if(form.isConnected)$('error').textContent=restore?'匯入失敗。請檢查密碼、檔案同紀錄數量（最多 100 份）。':'未能建立備份，請再試。';
    }finally{button.disabled=false}
  };
}
$('guide').onclick=()=>modal('使用指南',`
  <h3>第一份個人星盤</h3>
  <p>撳「建立星盤」，輸入出生日期同當地時間。時區要揀出生嗰日嘅偏移，包括當時適用嘅夏令時間。唔知時間可以用中午估算，月亮位置同相位可能有差別。</p>
  <h3>同一日睇兩個人</h3>
  <p>儲存兩份星盤，再撳右邊或圖下方嘅稱呼就可以切換。撳書籤收藏日子，喺「我的紀錄」就可以重開。重新開站會顯示今日同上次揀嘅星盤。</p>
  <h3>睇圖</h3>
  <p>撳日期跳去任何一日，拖動走勢圖睇變化。撳一段解讀，星盤會標示對應嘅兩顆星體。手機可以用兩隻手指放大，再拖移星盤。</p>
  <h3>私隱同備份</h3>
  <p>呢個網頁喺瀏覽器計算，唔會傳送出生資料或問題。儲存後資料會以明文留喺瀏覽器。共用裝置請揀「只查一次」。換機、清除網站資料或更換瀏覽器之前，請先下載加密備份。</p>
  <button class="outline full" id="explain">相位同走勢點計</button>`);
$('method').onclick=()=>modal('相位同走勢點計',`
  <h3>行運同本命</h3>
  <p>一般星象比較當日星體。本命盤就將當日星體同出生一刻嘅位置比較。中央發光圖案係裝飾，太陽實際對應內圈嘅圓點。每條軌道只用嚟分隔星體，距離同大小唔按比例。</p>
  <h3>兩顆星之間嘅角度</h3>
  <p>合相係 0°，六分相同三分相係 60° 同 120°，四分相同對沖相係 90° 同 180°。「相差」表示角度偏離幾多。列表最多顯示十組，主題相關嘅排先，再按偏差由小到大排列。</p>
  <h3>28 日走勢</h3>
  <p>走勢只計相差 3° 以內嘅相位。每組和諧加 1 分，合相加半分，拉扯減 1 分。換主題只改解讀次序。問句用嚟揀主題，解讀由預設文字組成。</p>
  <h3>點樣理解結果</h3>
  <p>星體位置沿用原版近似公式，接近星座分界時結果可能有差異。十二宮採用固定星座對照。分數只係呢套占星規則嘅簡化指標，無法預測現實結果。</p>`);
$('formBody').addEventListener('click',e=>{if(e.target.id==='explain')$('method').click()});
