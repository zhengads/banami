'use strict';

// Keep the season boundary even for platforms that number whole runs continuously.
const GUIDE = GUIDE_DATA.map(f => {
  const episodes = f.seasons.flatMap(s => s.items.map(([n, name, links]) => {
    const label = /^\d+(\.\d+)?[上下]?$/.test(n) ? `第 ${n} 集` : n;
    return [n, `${s.title} · ${label}`, 0, {s, name, links, label}];
  }));
  return {...f, episodes, ext:true};
});
function channels([,,, {s,links:l,label}]) {
  const options = [];
  const add=(key,name,url,note)=>options.push({key,name,url,note});
  if(l.b)add('b','哔哩哔哩',`https://www.bilibili.com/bangumi/play/ep${l.b}`,`番剧 / 影视 · ${label}`);
  if(l.u)add('u','B 站 UP 主',`https://www.bilibili.com/video/${l.u}/`,'原投稿页');
  if(l.a)add('a','巴哈姆特动画疯',`https://ani.gamer.com.tw/animeVideo.php?sn=${l.a}`,'部分地区可用');
  if(l.c)add('c','Crunchyroll',`https://www.crunchyroll.com/watch/${l.c}`,'部分地区可用');
  if(l.x)add('x','稀饭动漫',`https://next.xifanacg.com/anime/${s.rice[0]}/play/${l.x}?source=${s.rice[1]}`,`${s.title} · ${label}`);
  if(l.m)add('m','西瓜卡通',`https://cn.xgcartoon.com/user/page_direct?cartoon_id=${s.cartoon}&chapter_id=${l.m}`,`${l.global ? '总第 '+l.global+' 话' : label} · 访问不稳定`);
  return options;
}
const extAttrs = 'target="_blank" rel="noopener noreferrer nofollow"';
function sitesSearch(q) {
  const term = encodeURIComponent(q);
  const sites = [
    ['稀饭动漫','https://next.xifanacg.com/search?q='],
    ['西瓜卡通','https://cn.xgcartoon.com/search?q='],
    ['B 站番剧','https://search.bilibili.com/bangumi?keyword='],
    ['B 站视频','https://search.bilibili.com/video?keyword=']
  ];
  return `<section class="cross"><span>在其他站点搜索「${escapeText(q)}」</span><div>${sites.map(([name,url])=>
    `<a ${extAttrs} href="${url}${term}">${name}${icon('out')}</a>`).join('')}</div></section>`;
}
function guideCover(f){
  if(f.art!=null)return `<span class="art painted series" style="--x:${f.art*20}%"></span>`;
  if(f.id==='frieren')return '<img class="art frieren" src="assets/frieren.png" alt="">';
  const hue = [...f.id].reduce((h,c)=>h*7+c.charCodeAt(0),0)%360;
  return `<span class="art book" style="--h:${hue}"><i></i><b>${escapeText(f.title.split(/[（(～/]/)[0])}</b></span>`;
}
function guideBadge(f) {
  return f.uploader?`${f.episodes.length} 部短片`: f.genres.includes('电影')?'电影':`${f.episodes.length} 集`;
}
function results(items) {
  const covers=items.filter(f=>!f.ext || f.art!=null || f.id==='frieren');
  const rest=items.filter(f=>!covers.includes(f));
  return (covers.length ? grid(covers) : '')+(rest.length?`<div class="directory">
    ${rest.map(f=>`<article><a href="#play/${f.id}"><strong>${escapeText(f.title)}</strong>
      <small>${f.uploader?'UP 主 · '+escapeText(f.uploader):escapeText(f.genres.join(' / '))}　·　${guideBadge(f)}</small></a>${follow(f,true)}</article>`).join('')}
    </div>`:'');
}
function guidePage(f,requested) {
  const p=db.progress[f.id], last=p?.index||0;
  const chosen=Number.isInteger(requested)?requested:last+(p?.ended && last<f.episodes.length-1 ? 1 : 0);
  const i=f.episodes[chosen]?chosen:0;
  const ep=f.episodes[i], {s, name, label}=ep[3];
  const route=n=>`#play/${f.id}/${n}`;
  const targets=channels(ep);
  const seasons=f.seasons.map(part=>{
    const first=f.episodes.findIndex(e=>e[3].s===part);
    return `<a href="${route(first)}" ${part===s?'aria-current="true"':''}>${escapeText(part.title)}</a>`;
  });
  const tabs=f.episodes.map(([n,,,{s:part,name:title,label:text}],idx)=>part!==s?'':`<a href="${route(idx)}"
    ${i===idx?'aria-current="true"':''} title="${escapeText(text+' '+title)}" aria-label="${escapeText(text+' '+title)}">${escapeText(f.uploader?title:n)}</a>`);
  const active=p?.index===i && p.ended;
  const saved=p && f.episodes[p.index];
  app.innerHTML=`<div class="wrap page guide" data-id="${f.id}">
    <a class="back" href="#${backPage}">${icon('arrow')}返回${backName}</a>
    <div class="guide-head"><div class="portrait">${guideCover(f)}</div>
      <div><h1>${escapeText(f.title)}</h1>
        <p class="dim">${f.uploader?'UP 主 · '+escapeText(f.uploader):`${f.genres.join(' / ')}　·　${guideBadge(f)}`}</p>
        <div class="actions">${follow(f)}${saved?`<a class="last" href="${route(p.index)}">${p.ended?'已看完':'上次打开'} ${escapeText(saved[1])}</a>`:''}</div>
      </div>
    </div>
    <div class="guide-layout">
      <section class="chooser">
        <div class="row-title"><h2>选集</h2><small>${s.items.length} ${f.genres.includes('电影')?'个版本':'集'}</small>
          ${s.items.length>1?'<button class="more" data-action="reverse">倒序排列</button>':''}</div>
        ${seasons.length>1?`<div class="seasons">${seasons.join('')}</div>`:''}
        <div class="numbers ${f.uploader?'uploads':''}">${tabs.join('')}</div>
      </section>
      <section class="channel-board">
        <h2>${icon('link')}选择频道 <small>${targets.length} 个入口</small></h2>
        <p class="now">${s.title} · ${escapeText(label)} ${escapeText(name)}</p>
        ${targets.map(({key,name,url,note})=>`<a class="channel" data-station="${key}" href="${escapeText(url)}" ${extAttrs}>
          <span class="signal">${icon('play')}</span><span><b>${name}</b>${p?.index===i&&p.channel===key?'<span class="visited">上次选择</span>':''}<small>${key==='u'?escapeText(f.uploader)+' · ':''}${escapeText(note)}</small></span>${icon('out')}</a>`).join('')}
        ${ep[3].links.m?`<a class="backup" href="https://cn.xgcartoon.com/detail/${s.detail}" ${extAttrs}>西瓜卡通打不开？查看分集目录 ${icon('out')}</a>`:''}
        <p class="dim">新标签页打开所选单集。播放、会员和地区限制由各站决定。</p>
        <div class="step"><a ${i>0?`href="${route(i-1)}"`:'aria-disabled="true"'}>${icon('prev')}上一集</a>
        <button class="mark" aria-pressed="${Boolean(active)}">${icon('check')}${active?'已看完':'标记看完'}</button>
        <a ${i<f.episodes.length-1?`href="${route(i+1)}"`:'aria-disabled="true"'}>下一集${icon('next')}</a></div>
      </section>
    </div>
    ${sitesSearch(f.title.split(' · ')[0])}
    </div>`;
  const update=(ended,channel)=>{
    db.progress[f.id]={index:i,ended,updated:Date.now(),channel};
    save();
    guidePage(f,i);
  };
  $('.mark').onclick=()=>update(!active,p?.index===i?p.channel:undefined);
  for(const link of app.querySelectorAll('.channel')) {
    const opened=e=>{
      if(e.type==='auxclick' && e.button!==1)return;
      // Let the browser follow the original link before updating the current page.
      setTimeout(()=>{if(app.contains(link))update(Boolean(active),link.dataset.station);},0);
    };
    link.onclick=link.onauxclick=opened;
  }
  const reverse=$('[data-action="reverse"]');
  if(reverse){
    const flip=()=>{
      const list=$('.numbers');
      list.append(...[...list.children].reverse());
      reverse.textContent=db.desc?'正序排列':'倒序排列';
    };
    if(db.desc)flip();
    reverse.onclick=()=>{db.desc=!db.desc;save();flip();};
  }
}
