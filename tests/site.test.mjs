import { readFileSync, statSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const file = path => new URL('../site/'+path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const files = ['catalog.js','captions.js','channels.js','posters.js','guide.js'];
const html = read('index.html');
const context = vm.createContext({});
for (const path of files) vm.runInContext(read(path),context,{filename:path});
const {GUIDE, FILMS, POSTERS, SOURCES, CAPTIONS, channels} =
  vm.runInContext('({GUIDE,FILMS,POSTERS,SOURCES,CAPTIONS,channels})',context);

test('all site scripts parse in load order, assets and routes are present',()=>{
  new vm.Script(read('app.js'));
  let i=-1;
  for (const path of [...files,'app.js']) {
    const next=html.indexOf('src="'+path+'"');
    assert.ok(next>i);
    i=next;
  }
  const all=[...GUIDE,...FILMS].map(f=>f.id);
  assert.equal(all.length,new Set(all).size);
  for(const id of all)assert.ok(POSTERS[id],id);
  for(const film of GUIDE) {
    film.seasons.forEach((season,i)=>{
      const key=i===0?film.id:film.id+'-'+(i+1);
      assert.ok(POSTERS[key],key);
    });
    if(film.uploader)assert.ok(POSTERS[film.id+'-2']);
  }
  const headers=read('_headers');
  for(const [id,[src,page,file]] of Object.entries(POSTERS)) {
    const url=new URL(src);
    assert.equal(url.protocol,'https:');
    assert.equal(new URL(page).protocol,'https:');
    assert.ok(headers.split('img-src ')[1].split(';')[0].split(' ').includes(url.origin),url.href);
    assert.ok(file.startsWith(id+'.'));
    assert.match(file,/^[a-z\d-]+\.(?:jpg|webp|png)$/);
  }
  assert.doesNotMatch(read('app.js')+read('style.css')+read('guide.js'),/series\.png|covers\.png|sintel-hero|frieren\.png|\.painted/);
});

test('every selection leads to a distinct public episode page for each listed channel',t=>{
  const hosts={b:'www.bilibili.com',u:'www.bilibili.com',x:'next.xifanacg.com',m:'cn.xgcartoon.com',a:'ani.gamer.com.tw',c:'www.crunchyroll.com'};
  const seen=new Set(), counts={};
  let selections=0,multi=0;
  for(const f of GUIDE) {
    assert.ok(f.episodes.length && f.seasons.length);
    for(const season of f.seasons) {
      const labels=season.items.map(e=>e[0]);
      assert.equal(labels.length,new Set(labels).size,f.title+' / '+season.title);
    }
    for(const ep of f.episodes) {
      selections++;
      const links=channels(ep);
      assert.ok(links.length,f.title+' / '+ep[1]);
      if(links.length>1)multi++;
      for(const {url,key} of links) {
        const u=new URL(url);
        assert.equal(u.protocol,'https:');
        assert.equal(u.host,hosts[key]);
        assert.equal(u.username+u.password,'');
        assert.ok(!seen.has(url),url);
        seen.add(url);
        assert.doesNotMatch(url,/search|\.m3u8|\.mp4|undefined/);
        if(key==='x')assert.match(url,/\/anime\/\d+\/play\/\d+\?source=\w+$/);
        if(key==='m'){
          assert.match(ep[3].s.detail,/^[\w-]+$/);
          assert.match(u.searchParams.get('chapter_id')||'',/^[\w-]+$/);
          assert.equal(ep[3].s.cartoon,u.searchParams.get('cartoon_id'));
        }
        if(key==='b')assert.match(url,/\/bangumi\/play\/ep\d+$/);
        if(key==='u')assert.match(url,/\/video\/(BV\w{10}|av\d+)\/$/);
        counts[key]=(counts[key]||0)+1;
      }
    }
  }
  t.diagnostic(JSON.stringify({titles:GUIDE.length,selections,multi,links:seen.size,counts}));
});

test('episode alignment across seasons, non-contiguous listings and bonus cuts',()=>{
  const ep=(id,index)=>GUIDE.find(f=>f.id===id).episodes[index][3];
  assert.equal(ep('frieren',2).links.b,779777);
  assert.equal(ep('frieren',2).links.x,331);
  assert.equal(ep('frieren',28).links.global,29);
  assert.equal(ep('frieren',28).links.x,47463);
  assert.equal(ep('titan',25).links.x,23411);
  assert.equal(ep('titan',25).links.m,undefined);
  assert.equal(ep('titan',49).links.global,50);
  assert.equal(ep('sins',28).links.x,22269);
  assert.equal(ep('spy',35).links.x,28411);
  assert.equal(ep('natsume',12).links.x,undefined);
  assert.ok(ep('natsume',12).links.b);
  assert.equal(ep('natsume',13).links.x,19476);
});

test('complete VOD playlists include local media, credits and correct durations', t=>{
  const media=FILMS.flatMap(f=>f.episodes);
  let segments=0;
  assert.equal(media.length,readdirSync(file('media')).length);
  for(const [id,,length] of media){
    assert.ok(SOURCES[id]);
    assert.ok(statSync(file('assets/'+id+'.webp')).size>0);
    const manifest=read('media/'+id+'/index.m3u8').trim();
    assert.ok(manifest.startsWith('#EXTM3U'));
    assert.ok(manifest.includes('#EXT-X-MAP:URI="init.mp4"'));
    assert.ok(manifest.endsWith('#EXT-X-ENDLIST'));
    const times=[...manifest.matchAll(/#EXTINF:([\d.]+),/g)].map(m=>Number(m[1]));
    const names=manifest.split(/\r?\n/).filter(s=>!s.startsWith('#'));
    assert.equal(times.length,names.length);
    assert.ok(Math.abs(times.reduce((a,b)=>a+b,0)-length)<2,id);
    for(const n of ['init.mp4',...names]) {
      assert.match(n,/^(?:init\.mp4|\d+\.m4s)$/);
      assert.ok(statSync(file('media/'+id+'/'+n)).size>100);
    }
    segments+=names.length;
  }
  t.diagnostic(media.length+' films / '+segments+' segments');
});

test('Chinese WebVTT cues fit within their film', t=>{
  const stamp=ts=>ts.split(':').reduce((sum,s)=>sum*60+Number(s),0);
  let count=0;
  for(const [id,sub] of Object.entries(CAPTIONS)){
    const limit=FILMS.flatMap(f=>f.episodes).find(e=>e[0]===id)[2];
    assert.ok(sub.startsWith('WEBVTT'));
    const cues=[...sub.matchAll(/([\d:.]+) --> ([\d:.]+)/g)];
    assert.ok(cues.length);
    for (const [,a,b] of cues) {
      assert.ok(stamp(a)<stamp(b) && stamp(b)<=limit+1,id+' '+a);
      count++;
    }
  }
  t.diagnostic(count+' subtitle cues');
});
