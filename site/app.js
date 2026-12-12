'use strict';
const $ = q => document.querySelector(q);
const app = $('#app'), box = $('#box'), search = $('#query');
const icons = {
  out:'<path d="M7 17 18 6M7 6h11v11"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
  history:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h5m4-4v6l3 2"/>',
  folder:'<path d="M2 18V6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM9 13.5h6M12 10.5v6"/>',
  play:'<path fill="currentColor" stroke="none" d="M5 4.25q0-2.4 2.4-1.2l13 7.6q1.9 1.3 0 2.7l-13 7.6Q5 22 5 19.7Z"/>',
  heart:'<path d="M12 21C9 18 2 14 2 8.6 2 3 8.2.8 12 6c3.8-5.2 10-3 10 2.6C22 14 15 18 12 21Z"/>',
  star:'<path d="M12 1Q13 11 23 12 13 13 12 23 11 13 1 12 11 11 12 1Z" fill="currentColor" stroke="none"/>',
  stars:'<path fill="currentColor" stroke="none" d="M9 4Q10.5 12.5 18 14 10.5 15.5 9 24 7.5 15.5 0 14 7.5 12.5 9 4ZM18 0Q19 5 24 6 19 7 18 12 17 7 12 6 17 5 18 0Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-13 5h1m3 0h1m3 0h1"/>',
  next:'<path d="m9 5 7 7-7 7"/>', prev:'<path d="m15 5-7 7 7 7"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  film:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M7 4v16M17 4v16M2 10h5m-5 5h5m10-5h5m-5 5h5"/>',
  bookmark:'<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5Z"/>',
  check:'<path d="m4 13 5 5L20 6"/>',
  arrow:'<path d="M21 12H3m8 8-8-8 8-8"/>',
  subtitles:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M6 12h1m4 0h7m-12 4h7m4 0h1"/>',
  link:'<path d="m10 13 4-4m-6 0-3 3a5 5 0 0 0 7 7l3-3m1-1 3-3a5 5 0 0 0-7-7l-3 3"/>'
};
function icon(name) {
  return `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(x => x.innerHTML=icon(x.dataset.icon));
const escapeText = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const ALL = [...GUIDE,...FILMS];
const byId = id => ALL.find(it => it.id === id) || privateFilms.get(id);
const privateFilms = new Map();
const genres = ['全部','多频道','UP主投稿','国创','电影','热血','冒险','奇幻','校园','治愈','爱情','喜剧','运动','站内放映'];
const days = ['周一','周二','周三','周四','周五','周六','周日'];
let selectedDay=(new Date().getDay()+6)%7;
const time = seconds => `${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
const still = f => f.id==='frieren'?'assets/frieren.png':f.id==='sintel'||f.private ? 'assets/sintel-hero.png' : `assets/${f.episodes[0][0]}.webp`;
const key = 'banami:watch:v1';
const empty = () => ({follows:[], progress:{}, days:{}});
let db = empty();
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(saved?.follows) && saved?.progress && saved?.days) db=saved;
} catch { /* Private mode still supports session playback. */ }
let tipTimer;
function toast(message) {
  clearTimeout(tipTimer);
  $('#tip').textContent=message;
  $('#tip').classList.add('visible');
  tipTimer=setTimeout(()=>$('#tip').classList.remove('visible'),2400);
}
function save() {
  try { localStorage.setItem(key, JSON.stringify(db)); }
  catch { toast('浏览器未允许存储，本次进度只在当前页面有效。'); }
}
const isFollowing = f => db.follows.includes(f.id);
function follow(f, short=false) {
  const active=isFollowing(f);
  return `<button class="${short?'mini':'btn glass'} follow${active?' on':''}" data-action="follow" data-id="${f.id}" aria-pressed="${active}" aria-label="${active?'取消追番':'加入追番'} ${escapeText(f.title)}">${icon('heart')}${short?'':active?'已追番':'追番'}</button>`;
}
function toggle(f) {
  if(isFollowing(f)) {
    db.follows=db.follows.filter(id=>id!==f.id);
    delete db.days[f.id];
    toast('已取消追番，观看记录仍保留');
  } else {
    db.follows.unshift(f.id);
    toast('已加入我的追番');
  }
  save();
  if ($('#stage')||$('.guide')) {
    $(`.follow[data-id="${f.id}"]`).outerHTML=follow(f);
  } else render();
}
const historyList = () => Object.entries(db.progress).sort((a,b)=>b[1].updated-a[1].updated).map(([id])=>byId(id)).filter(Boolean);
function matches(f,filter) {
  if(filter==='多频道')return f.ext&&f.episodes.some(e=>channels(e).length>1);
  if(filter==='站内放映')return !f.ext;
  return filter==='全部'||(filter==='系列' ? f.episodes.length>1 : f.genres.includes(filter));
}
function cover(f) {
  if(f.ext)return guideCover(f);
  if(f.panel!=null) return `<span class="art painted" style="--x:${f.panel*20}%"></span>`;
  if(f.private) return `<span class="art local-art">${icon('film')}</span>`;
  return `<img class="art ${f.id}" src="${f.id==='sintel'?'assets/sintel-hero.png':still(f)}" alt="">`;
}
function card(f, showProgress=false, plan=false) {
  const p=db.progress[f.id];
  const part=p && f.episodes[p.index];
  const count=f.episodes.length;
  const label=f.ext?(showProgress&&part?(p.ended?'本集看完':'上次打开'):guideBadge(f)):showProgress && part ? (p.ended?'本集看完':`看到 ${time(p.at)}`) : count>1?`收录 ${count} 话`:f.private?'本地':time(f.episodes[0][2]);
  const sub=showProgress && part && count>1 ? part[1] : f.genres.slice(0,2).join(' / ');
  const percent=p?.duration ? Math.min(100,p.at/p.duration*100) : 0;
  return `<article class="tile">
    <a class="poster" href="#play/${f.id}" aria-label="${f.ext?'选集':'播放'} ${escapeText(f.title)}">
      ${cover(f)}<span class="shadow"></span><span class="badge">${label}</span>
      ${p&&!f.ext?`<span class="meter"><i style="width:${percent}%"></i></span>`:''}
      <span class="play-dot">${icon('play')}</span>
    </a>
    ${f.private?'':follow(f,true)}
    <a class="name" href="#play/${f.id}" title="${escapeText(f.title)}">${escapeText(f.title)}</a>
    <p>${escapeText(sub)}</p>
    ${plan?`<button class="plan" data-action="plan" data-id="${f.id}">${icon('calendar')}${days[db.days[f.id]] || '安排追番'}</button>`:''}
  </article>`;
}
function grid(items,progress=false,plan=false) {
  return `<div class="grid">${items.map(f=>card(f,progress,plan)).join('')}</div>`;
}
function filters(values, chosen, action) {
  return `<div class="filters">${values.map(t=>`<button data-action="${action}" data-value="${t}" aria-pressed="${chosen===t}">${t}</button>`).join('')}</div>`;
}
function heading(text, symbol, extra='', link='', more='查看全部') {
  return `<div class="row-title"><h2>${icon(symbol)}${text}</h2>${extra}${link?`<a class="more" href="#${link}">${more}${icon('next')}</a>`:''}</div>`;
}
let feature=0, homeType='全部', libraryType='全部', followType='全部';
function hero() {
  const f=byId(FEATURES[feature]);
  const pic = f.id==='sintel'?'assets/sintel-hero.png':still(f);
  const ep=f.episodes[0];
  const resumed=db.progress[f.id] && !db.progress[f.id].ended;
  const title = f.title;
  return `<section class="hero ${f.id}${f.ext?' sintel':''}" aria-label="本期精选">
    <img class="scene" fetchpriority="high" src="${pic}" alt="">
    <div class="wrap canvas">
      <div class="hero-text">
        <h1 class="${title.length>=5?'compact':''}">${title}</h1>
        <div class="subtitle">${icon('star')}<span>${f.original}</span>${icon('star')}</div>
        <div class="meta"><span>${f.year}</span><i></i><span>${f.ext?'两季 · '+f.episodes.length+' 集':f.episodes.length===1?time(ep[2]):'收录 2 话'}</span><i></i>${f.genres.map(t=>`<span>${t}</span>`).join('')}</div>
        <p>${f.intro}</p>
        <div class="actions"><a href="#play/${f.id}" class="btn primary">${icon('play')}${f.ext?(resumed?'继续选集':'选集观看'):resumed?'继续播放':'立即播放'}</a>${follow(f)}</div>
      </div>
      <div class="carousel">
        <button data-action="prev" class="circle" aria-label="上一部">${icon('prev')}</button>
        ${FEATURES.map((id,n)=>`<button data-action="feature" data-value="${n}" class="thumb ${id}" aria-label="切换至${byId(id).title}" aria-pressed="${feature===n}"><img src="${still(byId(id))}" alt=""></button>`).join('')}
        <button data-action="next" class="circle" aria-label="下一部">${icon('next')}</button>
      </div>
    </div>
  </section>`;
}
function home() {
  const recent=historyList().filter(f=>!db.progress[f.id].ended || db.progress[f.id].index<f.episodes.length-1);
  const picks=GUIDE.filter(f=>f.art!=null);
  const list=FILMS.filter(f=>matches(f,homeType)).slice(0,6);
  return hero()+`<div class="wrap shelves">
    <section>${heading('热门番剧','stars','','library','全部番剧')}${grid(picks)}</section>
    ${recent.length?`<section>${heading('继续观看','history','','history','观看历史')}<div class="wide-list">${recent.slice(0,3).map(f=>wide(f,true)).join('')}</div></section>`:''}
    <section>${heading('站内放映','film',filters(['全部','奇幻','冒险','科幻','治愈'],homeType,'home-filter'),'cinema')}${grid(list)}</section>
    <section>${heading('UP 主动画','play','','library/UP主投稿','全部投稿')}${results(GUIDE.filter(f=>f.uploader))}</section>
  </div>`;
}
function wide(f,recent=false) {
  const p=recent?db.progress[f.id]:null;
  const desc=f.ext?(p.ended?'下一集':f.episodes[p.index][1]):p?(p.ended?'下一话':`上次看到 ${time(p.at)}`):`${f.year}　${f.genres.join(' / ')}`;
  return `<a href="#play/${f.id}" class="land">${f.ext?cover(f):`<img loading="lazy" src="${still(f)}" alt="">`}<span class="land-text"><b>${escapeText(f.title)}</b><small>${escapeText(desc)}</small></span>${icon('play')}</a>`;
}
function blank(title,body,href='#library',label='浏览番剧库') {
  return `<div class="empty">${icon('film')}<h3>${title}</h3><p>${body}</p><a class="btn glass" href="${href}">${label}</a></div>`;
}
function library(q) {
  const simplify=s=>s.toLowerCase().replace(/\s+/g,'');
  const text=simplify(q);
  const items=ALL.filter(f=>matches(f,libraryType)&&simplify([f.title,f.alias,f.original,f.studio,f.director,f.year,f.uploader,...f.genres,...f.episodes.map(e=>e[1]+' '+(e[3]?.name||''))].join(' ')).includes(text));
  return `${heading(text?'搜索结果':'番剧库','film')}<div class="filter-row">${filters(genres,libraryType,'library-filter')}<span>${items.length} 部</span></div>
    ${items.length?results(items):'<p class="dim">当前目录没有匹配的作品，可以更换关键词或筛选条件。</p>'}${text?sitesSearch(q.trim()):''}`;
}
function following() {
  const items = db.follows.map(byId).filter(Boolean);
  const progress = f=>{
    const p=db.progress[f.id];
    return !p?'想看':p.ended&&p.index===f.episodes.length-1?'已看完':'在看';
  };
  const results=items.filter(f=>followType==='全部'||followType===progress(f));
  return heading('我的追番','heart',filters(['全部','想看','在看','已看完'],followType,'follow-filter'))+
    (results.length?grid(results,true,true):blank(items.length?'这里还没有动画':'还没有追番','点击海报右上角的爱心，把想看的动画收在这里。'));
}
function calendar() {
  const today=(new Date().getDay()+6)%7;
  const planned = db.follows.map(byId).filter(Boolean);
  const due=planned.filter(f=>db.days[f.id]===selectedDay);
  const buttons=days.map((d,n)=>{
    const date=new Date(); date.setDate(date.getDate()+n-today);
    const count=planned.filter(f=>db.days[f.id]===n).length;
    return `<button data-action="day" data-value="${n}" aria-pressed="${n===selectedDay}">${today===n?'今天':d}<b>${date.getMonth()+1}/${date.getDate()}</b>${count?`<em>${count}</em>`:''}</button>`;
  });
  return heading('追番日历','calendar','','following','管理追番')+
    `<p class="dim">给收藏的动画选个星期几，每周按自己的节奏看。</p><div class="days">${buttons.join('')}</div>`+
    (due.length?grid(due,true,true):blank(`${days[selectedDay]}还没有安排`,'在「我的追番」里点「安排追番」，选好每周的观影日。','#following','我的追番'));
}

let session=null, hlsPromise;
function credit(f,[id]) {
  const [name, version, source, share]=SOURCES[id];
  const author = share ? 'Morevna Project & David Revoy' : id==='hero'?'Blender Foundation & Daniel Martínez Lara':'Blender Foundation';
  return `<p class="source"><a href="${source}" target="_blank" rel="noopener noreferrer">${name}</a> © ${author}
    <a href="https://creativecommons.org/licenses/by${share?'-sa':''}/${version}/" target="_blank" rel="noopener noreferrer">CC BY${share?'-SA':''} ${version}</a></p>`;
}
function modal(title,body) {
  box.innerHTML=`<div class="box-top"><h2 id="box-title">${title}</h2><button class="circle" data-action="close" aria-label="关闭">${icon('close')}</button></div>${body}`;
  box.showModal();
}
function showCredits(){
  modal('片源与授权',`<p class="dim">站外频道链接到第三方网页，本站无法核实所有来源的授权和可用性。封面含 AI 主题插画，并非官方海报。问题反馈请前往 <a href="https://github.com/zhengads/banami/issues" target="_blank" rel="noopener noreferrer">项目反馈页</a>。</p><p class="dim">站内放映收录下列开放许可动画。影片已转码并保留片尾，片名为本站译名。作品和中文译字幕沿用下方许可。</p>
    ${FILMS.map(f=>f.episodes.map(ep=>credit(f,ep)).join('')).join('')}
    <p class="dim">播放器使用 hls.js · Apache 2.0。标题字体为 Noto Serif SC · OFL 1.1。详细来源、修改及许可见 <a href="CREDITS.md" target="_blank" rel="noopener">制作记录</a>。</p>`);
}
function showImport(){
  modal('添加片源',`<p class="dim">选择本机视频，或输入允许播放的直链。文件不会上传，网址只在本次页面中使用。</p>
    <label class="file-box">${icon('folder')}选择本地视频<input type="file" id="files" multiple accept="video/mp4,video/webm,video/ogg,.m4v,.mov"><small>可多选，按文件名自动排集</small></label>
    <form id="links"><label for="links-area">在线视频地址</label><textarea id="links-area" rows="3" maxlength="20000" required placeholder="每行一个 HTTPS 地址，支持 MP4、WebM 和 HLS (.m3u8)"></textarea>
    <p class="dim">地址会直接向片源服务器请求。HLS 片源需允许跨域读取。</p>
    <button class="btn primary" type="submit">${icon('play')}开始播放</button></form>`);
  $('#files').onchange=e=>{
    const files=Array.from(e.target.files).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
    if(!files.length)return;
    importFilms(files.map(file=>({file,name:file.name,src:URL.createObjectURL(file)})));
  };
  $('#links').onsubmit=e=>{
    e.preventDefault();
    const urls=$('#links-area').value.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    let items;
    try {
      if(!urls.length)throw Error();
      items=urls.map((line,i)=>{
        const url=new URL(line);
        if(url.protocol!=='https:'||url.password||url.username)throw Error();
        return {src:url.href, name:`视频 ${i+1} · ${url.hostname}`, hls:/\.m3u8$/i.test(url.pathname)};
      });
    } catch { $('#links-area').setCustomValidity('请输入有效的 HTTPS 视频直链，每行一个。'); $('#links-area').reportValidity(); return; }
    importFilms(items);
  };
  $('#links-area').oninput=e=>e.target.setCustomValidity('');
}
function importFilms(items){
  // No remote URL or local path is saved to storage. Reopening the same files restores progress.
  const hash=items.map(it=>it.file ? [it.name,it.file.size,it.file.lastModified].join(':') : it.src)
    .join('|').split('').reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261)>>>0;
  const id=`private-${hash}`;
  const prior=privateFilms.get(id);
  if(session?.f.id===id)stop();
  prior?.items.forEach(it=>{ if(it.file) URL.revokeObjectURL(it.src); });
  privateFilms.set(id,{id,private:true,items,title:items.length>1?'我的播放列表':items[0].name,
    genres:[items[0].file?'本机文件':'在线视频'],episodes:items.map((it,i)=>[id+'-'+i,it.name,0])});
  box.close();
  go('play/'+id);
}
function loadHls() {
  if (!hlsPromise) hlsPromise=new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src='vendor/hls.light.min.js';
    s.onload=()=>resolve(window.Hls);
    s.onerror=()=>{hlsPromise=null; reject(Error('组件加载失败'));};
    document.head.append(s);
  });
  return hlsPromise;
}
function record(s) {
  if (s!==session) return;
  const v=s.video;
  if(!Number.isFinite(v.duration)||!v.duration||(!s.started&&!v.ended)) return;
  db.progress[s.f.id]={index:s.index, at:v.currentTime, duration:v.duration, ended:v.ended, updated:Date.now()};
  save();
}
function stop() {
  if(!session)return;
  const s=session;
  record(s);
  session=null;
  s.video.pause();
  s.hls?.destroy();
  s.video.removeAttribute('src');
  s.video.load();
  if(s.caption)URL.revokeObjectURL(s.caption);
}
function subtitles(s,text,label) {
  const v=s.video;
  if(s.caption)URL.revokeObjectURL(s.caption);
  v.querySelector('track')?.remove();
  const track=document.createElement('track');
  track.label=label;
  track.kind='subtitles';
  track.srclang='zh';
  track.default=true;
  s.caption=URL.createObjectURL(new Blob([text],{type:'text/vtt;charset=utf-8'}));
  track.src=s.caption;
  track.onerror=()=>{if(session===s)toast('字幕无法解析，请检查时间轴和编码。');};
  v.append(track);
  track.track.mode='showing';
}
async function readCaptions(file,s) {
  if(!file||session!==s)return;
  if(file.size>4*1024*1024)return toast('请选择小于 4 MB 的字幕。');
  const raw=(await file.text()).trim().replace(/\r\n?/g,'\n');
  if(session!==s)return;
  const vtt=raw.startsWith('WEBVTT')?raw:'WEBVTT\n\n'+raw.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,'$1.$2');
  if(!/\d{2}:\d{2}\.\d{3}\s+-->\s+/.test(vtt))return toast('请选择 UTF-8 编码的 SRT 或 VTT 字幕。');
  subtitles(s,vtt,'导入字幕');
  toast('字幕已导入');
}
function episodeList(f,index,reverse=false) {
  const rows=f.episodes.map(([id,name,len],i)=>`<a href="#play/${f.id}/${i}" ${i===index?'aria-current="true"':''}>${i===index?icon('play'):''}<span>${escapeText(name)}</span><small>${len?time(len):''}</small></a>`);
  return (reverse?rows.reverse():rows).join('');
}
function mountPlayer(f,requested) {
  const p=db.progress[f.id];
  let index=Number.isInteger(requested)?requested:(p?.index||0);
  if(!Number.isInteger(requested)&&p?.ended&&index<f.episodes.length-1)index++;
  if(!f.episodes[index])index=0;
  const [eid,name]=f.episodes[index];
  const resume=p?.index===index&&!p.ended&&p.at>1 ? p.at : 0;
  const more=index+1<f.episodes.length;
  const multi=f.episodes.length>1;
  const online=location.protocol!=='file:';
  const media=f.private?f.items[index]:{hls:online,src:online?`media/${eid}/index.m3u8`:`media/${eid}.mp4`};
  app.innerHTML=`<div class="wrap page watch">
    <a class="back" href="#${backPage}">${icon('arrow')}返回${backName}</a>
    <div class="watch-grid">
      <section>
        <div class="screen"><video id="stage" controls playsinline preload="metadata" ${f.private?'':`poster="assets/${eid}.webp"`} aria-label="${escapeText(name)}"></video>
          <div id="play-error" hidden><p></p><button class="btn glass" data-action="retry">重新加载</button></div>
        </div>
        <div class="controls"><button data-action="sub">${icon('subtitles')}导入字幕</button>
        <input type="file" id="caption-file" accept=".vtt,.srt" hidden>
        <select id="speed" aria-label="播放速度">${[0.5,0.75,1,1.25,1.5,2].map(n=>`<option value="${n}" ${n===1?'selected':''}>${n} 倍速</option>`).join('')}</select>
        ${multi?`<label><input type="checkbox" id="autoplay" ${db.auto!==false?'checked':''}>自动连播</label>`:''}
        ${more?`<a class="next-ep" href="#play/${f.id}/${index+1}">下一话${icon('next')}</a>`:''}</div>
        <div class="watch-title"><h1>${escapeText(f.title)}</h1>${f.private?'':follow(f)}</div>
        ${f.private?`<p class="dim">临时播放列表只在本页保留。重新导入相同文件或地址可继续播放。</p>`:
          `<div class="dim">${f.original}　${f.year}　${f.genres.join(' / ')}　${CAPTIONS[eid]?'简中字幕':'无对白或原声'}</div>
          <p class="synopsis">${f.intro}</p>
          <p class="dim">导演　${f.director}</p>${credit(f,f.episodes[index])}`}
      </section>
      <aside><div class="row-title"><h2>选集 <small>${index+1} / ${f.episodes.length}</small></h2>
      ${multi?'<button data-action="sort">切换倒序</button>':''}</div>
      <div class="episodes">${episodeList(f,index)}</div>
      ${f.private?'':`<h3>接着看</h3>${FILMS.filter(x=>x!==f).sort((a,b)=>Number(b.genres.includes(f.genres[0]))-Number(a.genres.includes(f.genres[0]))).slice(0,3).map(x=>`<a class="recommend" href="#play/${x.id}"><img src="${still(x)}" alt=""><span>${x.title}<small>${x.genres.join(' / ')}</small></span></a>`).join('')}`}
      </aside>
    </div></div>`;
  const video=$('#stage');
  const s=session={f,index,video,started:false,reverse:false,lastWrite:0};
  $('#speed').value=String(db.speed||1);
  $('#speed').onchange=e=>{video.playbackRate=db.speed=Number(e.target.value);save();};
  $('#caption-file').onchange=e=>{readCaptions(e.target.files[0],s).catch(()=>toast('读取字幕失败'));e.target.value='';};
  if(multi)$('#autoplay').onchange=e=>{db.auto=e.target.checked;save();};
  const error=msg=>{
    if(session!==s)return;
    $('#play-error p').textContent=msg; $('#play-error').hidden=false;
  };
  video.onloadedmetadata=()=>{
    if(session!==s)return;
    if(resume&&resume<video.duration-1) {
      video.currentTime=resume;
      toast(`从 ${time(resume)} 继续播放`);
    }
    video.playbackRate=Number(db.speed)||1;
  };
  video.onplaying=()=>{if(session===s){s.started=true;record(s);$('#play-error').hidden=true;}};
  video.ontimeupdate=()=>{
    if(Date.now()-s.lastWrite>2500) {s.lastWrite=Date.now();record(s);}
  };
  video.onpause=video.onseeked=()=>record(s);
  video.onended=()=>{
    if(session!==s)return;
    record(s);
    if(more&&db.auto!==false)go(`play/${f.id}/${index+1}`);
  };
  video.onerror=()=>error(f.private?'浏览器无法播放该地址或文件，请检查片源、格式和访问权限。':'无法读取影片，请检查网络或确认媒体文件完整。');
  const play=()=>{ if(session===s) video.play().catch(()=>{}); };
  if(CAPTIONS[eid])subtitles(s,CAPTIONS[eid],'简体中文');
  if(!media.hls||video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src=media.src; play();
  } else {
    loadHls().then(Hls=>{
      if(session!==s)return;
      if(!Hls.isSupported())return error('此浏览器不支持 HLS，请使用新版 Chrome、Edge 或 Safari。');
      const h=s.hls=new Hls({maxBufferLength:25,backBufferLength:20,enableWorker:true});
      h.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)error(f.private?'无法读取 HLS 片源，请检查链接与跨域权限。':'视频分段加载失败，请检查网络后重试。');});
      h.on(Hls.Events.MANIFEST_PARSED,play);
      h.loadSource(media.src); h.attachMedia(video);
    }).catch(()=>error('播放器未能启动，请重新加载。'));
  }
}

let backPage='home',backName='首页';
const sections={home:'首页',library:'番剧库',cinema:'站内放映',following:'我的追番',week:'追番日历',history:'观看历史'};
function go(hash) {
  if(location.hash==='#'+hash)render();
  else location.hash=hash;
}
function render(resetScroll=false) {
  stop();
  const [path='home',id,num]=location.hash.slice(1).split('/');
  const route=Object.hasOwn(sections,path)||path==='play'?path:'home';
  if(box.open)box.close();
  const sameShow=route==='play' && $('.guide')?.dataset.id===id;
  if(resetScroll && !sameShow)scrollTo(0,0);
  let q='';
  if(route==='library'&&id){try{q=decodeURIComponent(id);}catch{}}
  if(search.value!==q)search.value=q;
  document.body.classList.toggle('home',route==='home');
  document.querySelectorAll('header a').forEach(a=>a.classList.toggle('current',a.hash==='#'+route));
  document.title=`${sections[route]||byId(id)?.title||'放映室'} · 番屿`;
  if(route==='play') {
    const f=byId(id);
    if(f?.ext)guidePage(f,num===undefined?undefined:Number(num));
    else if(f)mountPlayer(f,num===undefined?undefined:Number(num));
    else app.innerHTML=`<div class="wrap page">${blank('未找到片源','本机文件和临时地址需要在本页重新添加。')}<button class="btn glass" data-action="import">添加片源</button></div>`;
    if(f?.ext){
      if(sameShow && matchMedia('(max-width: 760px)').matches){
        const y=$('.channel-board').getBoundingClientRect();
        if(y.bottom>innerHeight || y.top<0)scrollBy(0,Math.min(y.top-10,y.bottom-innerHeight+12));
      }
    }
    return;
  }
  backPage=location.hash.slice(1)||'home';backName=sections[route];
  const history=historyList();
  const pages={
    library:()=>library(q), cinema:()=>heading("站内放映","film")+grid(FILMS), following, week:calendar,
    history:()=>heading('观看历史','history',Object.keys(db.progress).length?'<button class="more" data-action="clear">清空记录</button>':'')+
      (history.length?grid(history,true):blank('还没有观看记录','开始播放后，这里会记下你看到的位置。'))
  };
  app.innerHTML=route==='home'?home():`<div class="wrap page">${pages[route]()}</div>`;
}
function chooseFeature(n){
  feature=(n+FEATURES.length)%FEATURES.length;
  const focused=document.activeElement;
  const retain=focused?.closest('.carousel')?`.carousel [data-action="${focused.dataset.action}"]${focused.dataset.value?`[data-value="${focused.dataset.value}"]`:''}`:null;
  $('.hero').outerHTML=hero();
  if(retain)$(retain)?.focus({preventScroll:true});
}
function plan(f) {
  modal(`安排追番 · ${escapeText(f.title)}`,`<p class="dim">选择每周观看这部动画的日子。</p><div class="plan-days">${[...days,'不安排'].map((day,n)=>`<button data-action="set-day" data-id="${f.id}" data-value="${n}" aria-pressed="${(db.days[f.id]??7)===n}">${day}</button>`).join('')}</div>`);
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(a){
    $('#search').classList.remove('open');
    if(a.hash.startsWith('#library'))libraryType='全部';
    if(a.hash==='#following')followType='全部';
    if(a.hash===location.hash) {e.preventDefault();if(!a.hash.startsWith('#play/'))render(true);}
  }
  const btn=e.target.closest('button[data-action]');
  if(!btn)return;
  const {action,id,value}=btn.dataset;
  switch(action){
    case 'follow':toggle(byId(id));break;
    case 'feature':chooseFeature(+value);break;
    case 'prev':chooseFeature(feature-1);break;
    case 'next':chooseFeature(feature+1);break;
    case 'home-filter':homeType=value;render();break;
    case 'library-filter':libraryType=value;render();break;
    case 'follow-filter':followType=value;render();break;
    case 'day':selectedDay=+value;render();break;
    case 'plan':plan(byId(id));break;
    case 'set-day':
      if(+value===7)delete db.days[id];else db.days[id]=+value;
      save();box.close();render();toast(+value===7?'已移出日历':`已安排到每${days[+value]}`);break;
    case 'clear':modal('清空观看历史？','<p class="dim">将移除本浏览器的所有播放进度，追番和日历会保留。</p><div class="actions"><button class="btn glass" data-action="close">取消</button><button class="btn primary" data-action="confirm-clear">清空记录</button></div>');break;
    case 'confirm-clear':db.progress={};save();box.close();render();break;
    case 'import':showImport();break;
    case 'close':box.close();break;
    case 'sub':$('#caption-file').click();break;
    case 'retry':render();break;
    case 'sort':
      session.reverse=!session.reverse;
      $('.episodes').innerHTML=episodeList(session.f,session.index,session.reverse);
      btn.textContent=session.reverse?'切换正序':'切换倒序';break;
    case 'credits':showCredits();break;
  }
});
box.addEventListener('click',e=>{
  const rect=box.getBoundingClientRect();
  if(e.target===box && (e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))box.close();
});
box.addEventListener('close',()=>{if(!box.open)box.innerHTML='';});
function focusSearch() {
  $('#search').classList.add('open');search.focus();search.select();
}
function runSearch(){
  libraryType='全部';
  const q=search.value.trimStart();
  const target='#library'+(q?'/'+encodeURIComponent(q):'');
  if(location.hash.startsWith('#library')) {
    try {
      history.replaceState(null,'',target);
      render(true);
    } catch {go(target.slice(1));}
  } else go(target.slice(1));
}
$('#search').onsubmit=e=>{
  e.preventDefault();
  if(!search.value.trim()){focusSearch();return;}
  runSearch();search.blur();$('#search').classList.remove('open');
};
search.addEventListener('input',e=>{if(!e.isComposing)runSearch();});
search.addEventListener('compositionend',runSearch);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#search'))$('#search').classList.remove('open');});
document.addEventListener('keydown',e=>{
  if(box.open||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape'){search.blur();$('#search').classList.remove('open');return;}
  if(e.target.closest('input,select,textarea,button,video'))return;
  if(e.key==='/'){e.preventDefault();focusSearch();}
  if(session&&e.code==='Space'){
    e.preventDefault();const v=session.video;
    if(v.paused)v.play().catch(()=>{});else v.pause();
  }
  if($('.hero')&&['ArrowLeft','ArrowRight'].includes(e.key))chooseFeature(feature+(e.key==='ArrowRight'?1:-1));
});
let touch;
app.addEventListener('touchstart',e=>{touch=e.target.closest('.hero')?e.touches[0]:null;},{passive:true});
app.addEventListener('touchend',e=>{
  const end=e.changedTouches[0];if(!touch||!$('.hero'))return;
  const dx=end.clientX-touch.clientX;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(end.clientY-touch.clientY)*2)chooseFeature(feature+(dx<0?1:-1));
  touch=null;
},{passive:true});
window.addEventListener('hashchange',()=>render(true));
window.addEventListener('pagehide',()=>{if(session)record(session);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)record(session);});
render();
