'use strict';
{
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)');
const HOUR=36e5,DAY=24*HOUR,HALF=2.5*HOUR,t0=Date.now(),YOU=0;
const POST=0,VOTE=1,REPLY=2,MOVE=3,CHATS=4,UNVOTE=5,WEIGHT=[4,1.1,2,.35,0,0];
const MAP_POSTS=40,MAP_HIVES=37;            // the map never shows more than this
const num=n=>Math.round(n).toLocaleString('en');
const hash=s=>{let h=7;for(const c of s)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h};

/* ================= pixel art ================= */
const arts={};
function art(name){ // "ridge" or "ridge#4": the number changes the picture
  if(arts[name])return arts[name];
  const kind=name.split('#')[0],r=rng(hash(name)),c=document.createElement('canvas');c.width=c.height=40;
  const g=c.getContext('2d'),px=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x|0,y|0,w,h)};
  if(SPR[kind]){
    const [bg,m]=SPR[kind];px(0,0,40,40,name===kind?bg:`hsl(${r()*360|0} 65% 75%)`);
    m.split('|').forEach((row,y)=>[...row,...[...row].reverse()].forEach((k,x)=>k!=='.'&&px(8+x*2,8+y*2,2,2,COL[k])));
  }else if(kind==='city'){
    px(0,0,40,40,'#141a3c');for(let i=0;i<26;i++)px(r()*40,r()*18,1,1,'#8f9be0');px(8+r()*22,5,5,5,'#ffe9b0');
    for(const [base,f] of [[17,'#26306b'],[23,'#0b0f26']])for(let x=0;x<40;){const w=5+r()*4|0,y=base+r()*7|0;px(x,y,w,40,f);
      for(let yy=y+2;yy<38;yy+=3)for(let xx=x+1;xx<x+w-1;xx+=2)if(r()<.33)px(xx,yy,1,1,'#ffce54');x+=w}
  }else{
    const [sky,sun,ridges]=SCN[kind],water=kind==='sea'||kind==='tide',hor=water?22:34;
    sky.forEach((f,i)=>px(0,Math.floor(i*hor/sky.length),40,40,f));
    const sx=12+r()*14|0,sy=kind==='sea'?7:10;
    px(sx-3,sy-4,7,9,sun);px(sx-4,sy-3,9,7,sun);
    if(water){px(0,hor,40,40,ridges[0]);for(let y=hor+1;y<40;y+=2){const w=2+r()*9|0;px(sx-w/2+r()*3-1,y,w,1,sun)}
      if(kind==='tide'){px(0,33,40,7,'#ecc58a');for(let x=0;x<40;x++)px(x,32+Math.sin(x/4)*1.6,1,2,'#fff')}}
    else ridges.forEach((f,i)=>{let y=19+i*6;for(let x=0;x<40;x++){if(r()<.62)y+=r()<.5?-1:1;y=Math.max(15+i*6,Math.min(24+i*6,y));px(x,y,1,40,f)}});
  }
  return arts[name]=c;
}
const bees={};
function bee(tint,flap,flip,s){
  const k=tint+flap+flip+s;if(bees[k])return bees[k];
  const rows=flap?BEE2:BEE,c=document.createElement('canvas');c.width=11*s;c.height=rows.length*s;const g=c.getContext('2d');
  rows.forEach((row,j)=>{for(let i=0;i<11;i++){const q=row[i];if(q==='.')continue;g.fillStyle=q==='w'||q==='e'?'#fff':q==='k'?tint:'#2b1205';g.fillRect((flip?10-i:i)*s,j*s,s,s)}});
  return bees[k]=c;
}

/* ================= all hives ================= */
const JOINED=['pixelart','sourdough','astronomy','retrogames','typography'];
const HIVES=[];
{const r=rng(99);for(const topic in TOPICS)for(const suf of ['',...SUFFIX]){
  const name=suf?`${topic}-${suf}`:topic,joined=JOINED.includes(name);
  const pop=name==='pixelart'?1:suf?.02+.75*r()**5:.25+.6*r();      // a few are huge, most are small
  HIVES.push({name,topic,joined,pop,phase:name==='pixelart'?0:r()*6.28,i:HIVES.length});
}}
// how many people are in a hive follows its own time of day
const wave=(h,T)=>.3+.7*(.5+.5*Math.cos((T-t0)/DAY*6.283+h.phase));
let busy=false;
const peopleIn=(h,T)=>Math.max(1,Math.round(h.pop*(busy?3100:60)*wave(h,T)));

/* ================= one hive: a log, and state built from it ================= */
const TINT=Object.values(PEOPLE).filter(p=>p[0]!=='You').map(p=>p[1]);
const CREW=['you',...Object.keys(PEOPLE).filter(p=>p!=='you')];
class Store{
  constructor(hive){
    this.hive=hive;this.log=[];this.meta=[];this.replies=[];this.chat=[];this.later=0;this.voted=new Set();this.home={};
    const small=hive.name==='pixelart'&&!busy;this.small=small;
    small?this.seedSmall():this.seedBig();
    // keep the log in time order, and number posts by age
    this.log.sort((a,b)=>a.t-b.t);
    const no=new Map();this.log.forEach(e=>{if(e.k===POST){no.set(e.p,this.meta.length);this.meta.push(e)}});
    for(const e of this.log)if(e.p!=null&&e.p!==-1)e.p=no.get(e.p);
    this.cap=this.meta.length+3000;
    this.log.forEach(e=>this.index(e));
    // hourly snapshots: jumping in time starts from the nearest one
    this.s=this.blank();this.snaps=[];
    for(let h=0;h<24;h++){this.run(t0-DAY+h*HOUR);this.snaps.push(this.copy())}
    this.run(t0);
  }
  name(w){return this.small||w===YOU?PEOPLE[CREW[w]][0]:FIRST[w%FIRST.length]+' '+String.fromCharCode(65+(w*7>>3)%26)+'.'}
  tint(w){return w===YOU?'#ffffff':TINT[(w-1)%TINT.length]}
  index(e){
    if(e.k===REPLY)(this.replies[e.p]||(this.replies[e.p]=[])).push(e);
    if(e.k===CHATS){e.id=this.chat.length;this.chat.push(e)}
    if(e.k===VOTE&&this.small)this.voted.add(e.w+'-'+e.p);
  }
  blank(){const n=this.cap;return{i:0,T:0,n:0,chat:0,last:null,votes:new Int32Array(n),reps:new Int32Array(n),heat:new Float64Array(n),at:new Float64Array(n),mine:new Uint8Array(n),bees:new Int32Array(this.members).fill(-1)}}
  copy(s=this.s){const c={...s};for(const k of ['votes','reps','heat','at','mine','bees'])c[k]=s[k].slice();return c}
  // move state forward to T, one event at a time
  run(T,seen){
    const s=this.s,L=this.log;
    while(s.i<L.length&&L[s.i].t<=T){
      const e=L[s.i++],p=e.p;
      if(e.k===CHATS){s.chat++;s.last=e;continue}
      if(e.k===MOVE)s.bees[e.w]=p;
      if(e.k===POST)s.n++;
      if(p<0)continue;
      if(e.k===UNVOTE){s.votes[p]--;s.mine[p]=0;continue}
      if(e.k===VOTE){s.votes[p]++;if(e.w===YOU)s.mine[p]=1}
      if(e.k===REPLY)s.reps[p]++;
      // heat is one stored number; it halves every 2.5 hours, worked out only when touched
      s.heat[p]=s.heat[p]*2**((s.at[p]-e.t)/HALF)+WEIGHT[e.k];s.at[p]=e.t;
      if(e.k!==MOVE){s.last=e;seen?.add(p)}
    }
    s.T=T;
  }
  seek(T,seen){
    if(T<this.s.T){const k=Math.max(0,Math.min(23,Math.floor((T-t0+DAY)/HOUR)));this.s=this.copy(this.snaps[k])}
    this.run(T,seen);
  }
  heatOf(p){const s=this.s;return s.heat[p]*2**((s.at[p]-s.T)/HALF)}
  add(e){e.t=Math.max(Date.now(),this.log.at(-1).t);if(e.k===POST){e.p=this.meta.length;this.meta.push(e)}this.log.push(e);this.index(e);return e}

  seedSmall(){
    const r=rng(20261),L=this.log,ids=[],id=w=>CREW.indexOf(w);this.members=CREW.length;
    const votes=new Set(),vote=(t,p,w)=>{if(!votes.has(w+'-'+p)){votes.add(w+'-'+p);L.push({t,k:VOTE,p,w})}};
    POSTS.forEach(([h,who,title,pic,text,replies],p)=>{
      const at=t0-h*HOUR,w=id(who);ids.push([p,at]);L.push({t:at,k:POST,p,w,title,art:pic,text});
      replies.forEach((text,k)=>L.push({t:at+(t0-at)*Math.min(.95,(k+1)/(replies.length+.6)*(h>24?.35:.9)),k:REPLY,p,w:1+(p*5+k*3+w)%12,text}));
      if(h>24)for(let v=1;v<=12;v++)if(v!==w&&r()<.4)vote(at+r()*4*HOUR,p,v);
    });
    CHAT.forEach(([h,who,text])=>L.push({t:t0-h*HOUR,k:CHATS,w:id(who),text}));
    for(let w=1;w<=12;w++){
      const now=w<=9;
      for(const [s,len] of [[3+r()*13,1.2+r()*1.6],[now?20.8+r()*1.6:17+r()*2,now?9:1.5]]){
        let t=t0-DAY+s*HOUR;const end=t+len*HOUR;
        while(t<Math.min(end,t0)){
          const open=ids.filter(p=>p[1]<t),q=open.map(p=>1/(1+(t-p[1])/HOUR/2.5)+.03);
          let k=r()*q.reduce((a,b)=>a+b,0),j=0;while((k-=q[j])>0&&j<q.length-1)j++;
          const p=open[j][0];L.push({t,k:MOVE,w,p});if(r()<.6&&t+4e4<t0)vote(t+4e4,p,w);
          t+=(4+r()*14)*6e4;
        }
        if(end<t0)L.push({t:end+6e4,k:MOVE,w,p:-1});
      }
    }
  }
  title(r,used){
    const N=TOPICS[this.hive.topic],cap=s=>s[0].toUpperCase()+s.slice(1);let t;
    for(let i=0;i<12;i++){const a=N[r()*5|0],b=N[(N.indexOf(a)+1+(r()*4|0))%5];
      t=TITLES[r()*TITLES.length|0].replace('{A}',cap(a)).replace('{a}',a).replace('{b}',b).replace('{n}',2+(r()*58|0));if(!used.has(t))break}
    used.add(t);return t;
  }
  picture(r){return this.hive.topic==='pixelart'&&r()<.42?[...Object.keys(SCN),'city','city',...Object.keys(SPR)][r()*12|0]+'#'+(r()*7|0):''}
  seedBig(){
    const h=this.hive,r=rng(hash(h.name)+(busy?1:0)),L=this.log,online=peopleIn(h,t0),n=Math.max(14,Math.min(3000,Math.round(online*(busy?1.1:.6))));
    const members=this.members=Math.round(online*2.6)+14,used=this.used=new Set(),when=()=>{for(;;){const t=t0-r()*DAY;if(r()<wave(h,t))return t}};
    const who=()=>1+(r()*(members-1)|0),touch=[];
    for(let p=0;p<n;p++){
      const at=r()<.4?t0-DAY-r()*2*DAY:when(),w=who(),fans=Math.min(members-2,Math.round((busy?5:3)/(r()*.985+.015)**.85));
      L.push({t:at,k:POST,p,w,title:this.title(r,used),art:this.picture(r),text:BODIES[r()*BODIES.length|0]});
      const from=who();
      for(let f=0;f<fans;f++){const t=at-Math.log(1-r())*3.2*HOUR;if(t>t0)continue;
        const v={t,k:VOTE,p,w:1+(from+f)%(members-1)};L.push(v);touch.push(v);         // one vote each
        if(r()<.14)L.push({t:Math.min(t0,t+6e4),k:REPLY,p,w:v.w,text:REPLIES[r()*REPLIES.length|0]});}
    }
    touch.sort((a,b)=>a.t-b.t);
    // people go where others have just been
    const near=t=>{let a=0,b=touch.length;while(a<b){const m=a+b>>1;touch[m].t<t?a=m+1:b=m}return a?touch[Math.max(0,a-1-(r()*Math.min(a,busy?300:12)|0))].p:-1};
    const visit=(w,t,end)=>{while(t<Math.min(end,t0)){L.push({t,k:MOVE,w,p:near(t)});t+=(5+r()*16)*6e4}if(end<t0)L.push({t:end,k:MOVE,w,p:-1})};
    for(let w=1;w<members;w++){
      const here=w<=online;
      if(!here||r()<.4){const s=here?t0-DAY+r()*16*HOUR:when(),len=(.4+r()*1.3)*HOUR;visit(w,s,here?s+len:Math.min(s+len,t0-6e4))}
      if(here)visit(w,t0-(.1+r()*2.6)*HOUR,Infinity);
    }
    for(let i=0,c=busy?420:24;i<c;i++)L.push({t:when(),k:CHATS,w:who(),text:CHATTER[r()*CHATTER.length|0]});
  }
  // members keep living while you watch
  live(){
    const s=this.s,R=Math.random;let w=0;for(let i=0;i<40&&!(w&&s.bees[w]>=0);i++)w=1+(R()*(this.members-1)|0);
    if(s.bees[w]<0)return;
    const at=s.bees[w],q=R();
    if(this.small){
      if(q<.2&&this.later<LATER.length){const [n,text]=LATER[this.later++];return this.add({k:CHATS,w:CREW.indexOf(n),text})}
    }else{
      if(q<.012&&this.meta.length<this.cap-500)return this.add({k:POST,w,title:this.title(R,this.used),art:this.picture(R),text:BODIES[R()*BODIES.length|0]});
      if(q<(busy?.03:.1))return this.add({k:CHATS,w,text:CHATTER[R()*CHATTER.length|0]});
      if(q<.12)return this.add({k:REPLY,p:at,w,text:REPLIES[R()*REPLIES.length|0]});
    }
    if(q<.45&&!this.voted.has(w+'-'+at)){this.voted.add(w+'-'+at);return this.add({k:VOTE,p:at,w})}
    const v=onMap.filter(x=>x!=null);
    return this.add({k:MOVE,w,p:level==='hive'&&v.length&&R()<.75?v[R()**1.6*v.length|0]:R()*s.n|0});
  }
}
const stores=new Map();
function openStore(h){
  const k=h.name+busy;let s=stores.get(k);
  if(!s){s=new Store(h);stores.set(k,s);if(stores.size>4)for(const x of stores.keys())if(x!==k&&x!=='pixelartfalse'){stores.delete(x);break}}
  return s;
}

/* ================= places on the map ================= */
const S3=Math.sqrt(3);let slots=[],tall=null;
function layout(){ // spiral outwards, wider than tall on a wide screen
  const t=innerWidth<innerHeight*.95;if(t===tall)return;tall=t;slots=[];
  for(let q=-14;q<=14;q++)for(let r=-14;r<=14;r++){const x=S3*(q+r/2),y=1.5*r;slots.push({x,y,d:Math.hypot(x/(t?.85:1.45),y)+Math.atan2(y,x)*1e-3})}
  slots=slots.sort((a,b)=>a.d-b.d).slice(0,90);
}
let level='hive',st,T=null,playing=false,cur=null,panel=null,jump=0;
let onMap=[],slotOf=new Map(),heatK=6.5,shown=[],fly=new Map(),crowd={},pulses=new Map(),hover=null,podium=[];
const live=()=>T===null,time=()=>live()?Date.now():T;
const top=(n,count,score)=>{ // the n best, without sorting everything
  const a=[];let low=-1;
  for(let i=0;i<count;i++){const v=score(i);if(a.length===n&&v<=low)continue;let j=a.length;while(j&&a[j-1][1]<v)j--;a.splice(j,0,[i,v]);if(a.length>n)a.pop();low=a.at(-1)[1]}
  return a;
};
// Decide what is on the map. A cell keeps its place for as long as it stays.
function arrange(){
  let want,keepers,limit;
  if(level==='hive'){
    limit=MAP_POSTS;const s=st.s,best=top(limit+14,s.n,p=>st.heatOf(p));
    keepers=[];if(cur!=null&&cur<s.n)keepers.push(cur);
    for(const p of st.mineToo||[])if(p<s.n&&p!==cur&&keepers.length<12)keepers.push(p);
    podium=sort==='Hot'?best.slice(0,3).map(b=>b[0]):top(3,s.n,SORTS[sort]).map(b=>b[0]);
    for(const p of podium)if(!keepers.includes(p))keepers.push(p);
    want=best.map(b=>b[0]);
    const mid=best[Math.min(best.length,limit)>>1];heatK=Math.max(6.5,(mid?mid[1]:0)/.62);
  }else{
    limit=MAP_HIVES;podium=[];const now=time();
    keepers=HIVES.filter(h=>h.joined).map(h=>h.i);
    want=top(limit+8,HIVES.length,i=>HIVES[i].pop*wave(HIVES[i],now)).map(b=>b[0]);
  }
  // a cell already on the map stays until it is clearly outranked
  const next=new Set(keepers);
  for(const p of want)if(next.size<limit&&slotOf.has(p))next.add(p);
  if(want.length)for(const p of want.slice(0,limit))if(!next.has(p)){
    if(next.size>=limit){const out=[...next].filter(x=>!keepers.includes(x)&&want.indexOf(x)>=limit).at(-1);if(out==null)break;next.delete(out)}
    next.add(p);
  }
  onMap.forEach((p,i)=>{if(p!=null&&!next.has(p)){onMap[i]=null;slotOf.delete(p)}});
  const few=level==='hive'&&st.meta.length<=limit;
  for(const p of few?[...next].sort((a,b)=>a-b):next)if(!slotOf.has(p)){
    let i=few?p:0;if(onMap[i]!=null)i=0;while(onMap[i]!=null)i++;
    onMap[i]=p;slotOf.set(p,i);
  }
  if(level==='hive')seatBees();else{crowd={};fly.clear()}
}
// Draw a few bees per cell, and count the rest.
const seat=(p,k,n)=>{const c=slots[slotOf.get(p)],a=-Math.PI/2+(k-(n-1)/2)*Math.min(.62,5.4/n);return[c.x+Math.cos(a)*.8,c.y+Math.sin(a)*.8]};
function seatBees(){
  const B=st.s.bees,pick={};crowd={};let here=0;
  const full=st.members<40?null:new Set(top(12,onMap.length,i=>onMap[i]==null?-1:st.heatOf(onMap[i])).map(b=>onMap[b[0]]));   // groups of bees only on the warmest cells
  const put=w=>{const p=B[w];if(slotOf.has(p)){const a=pick[p]||(pick[p]=[]);if(a.length<(p===cur?7:!full?9:full.has(p)?3:1))a.push(w)}};
  put(YOU);for(const w of fly.keys())if(w!==YOU&&w<B.length)put(w);
  for(let w=0;w<B.length;w++){const p=B[w];if(p<0)continue;here++;crowd[p]=(crowd[p]||0)+1;if(w!==YOU&&!fly.has(w))put(w)}
  st.here=here;
  const keep=new Set();
  for(const p in pick){const a=pick[p];a.forEach((w,k)=>{keep.add(w);const [x,y]=seat(+p,k,a.length);let b=fly.get(w);
    if(!b){const from=st.was?.[w],o=slotOf.has(from)&&from!==+p?slots[slotOf.get(from)]:null,z=o||(st.members<40||w===YOU?{x:w%2?-10:10,y:-8}:{x:x+(w%2?-.9:.9),y:y-.9});fly.set(w,b={x:z.x,y:z.y,vx:1})}
    b.tx=x;b.ty=y;b.gone=false})}
  for(const [w,b] of fly)if(!keep.has(w)){if(st.members<40&&B[w]<0){b.tx=w%2?-11:11;b.ty=-9;if(Math.abs(b.x)>9)fly.delete(w)}else fly.delete(w)}
  st.was=B.slice();
}
const warmth=p=>1-Math.exp(-st.heatOf(p)/heatK);

/* ================= camera ================= */
const cv=$('map'),g=cv.getContext('2d');
let W=0,H=0,headH=62,view={x:0,y:0,z:70,cx:0,cy:0},aim={...view};
function room(){const phone=W<=760;return{w:W-(panel&&!phone?376:0),top:headH,bot:panel&&phone?H*.6:96}}
function centre(){const a=room();aim.cx=a.w/2;aim.cy=a.top+(H-a.top-a.bot)/2}
function fit(){
  const a=room(),p=slots.filter((_,i)=>onMap[i]!=null);if(!p.length)p.push(slots[0]);
  const xs=p.map(q=>q.x),ys=p.map(q=>q.y),x0=Math.min(...xs)-1,x1=Math.max(...xs)+1,y0=Math.min(...ys)-1.15,y1=Math.max(...ys)+1.05;
  aim.x=(x0+x1)/2;aim.y=(y0+y1)/2;aim.z=Math.max(W<=760?64:46,Math.min(130,Math.min(a.w/(x1-x0),(H-a.top-a.bot)/(y1-y0))));centre();
}
function goTo(id){const a=room(),c=slots[slotOf.get(id)];if(!c)return;aim.x=c.x;aim.y=c.y;aim.z=Math.min(a.w,H-a.top-a.bot)*.4;centre()}
function size(){
  const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);
  headH=document.querySelector('header').offsetHeight;document.body.style.setProperty('--top',headH+4+'px');layout();if(st&&(panel===null||panel==='rank')&&panel!==base())show(null,null,false);cur!=null?goTo(cur):fit();
}

/* ================= drawing ================= */
const FONT='"Instrument Sans",sans-serif',STOPS=[[0,[245,176,8]],[.4,[255,132,38]],[.75,[232,62,62]],[1,[205,20,72]]];
function heatCol(h){let i=1;while(i<3&&h>STOPS[i][0])i++;const [a,A]=STOPS[i-1],[b,B]=STOPS[i],k=Math.max(0,Math.min(1,(h-a)/(b-a)));return`rgb(${A.map((v,j)=>v+(B[j]-v)*k|0)})`}
const CORNER=[...Array(6)].map((_,i)=>[Math.cos(Math.PI/3*i-Math.PI/2),Math.sin(Math.PI/3*i-Math.PI/2)]);
function hex(x,y,r){CORNER.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](x+r*a,y+r*b));g.closePath()}
let wrapped=new Map();
function wrap(text,room){
  const key=text+room;let w=wrapped.get(key);if(w)return w;if(wrapped.size>800)wrapped.clear();
  g.font='700 100px '+FONT;const parts=text.split(/(?<=-)| /);
  for(let f=.21;;f-=.01){const max=1.36/f*100,L=[];let l='';
    for(const q of parts){const n=l?l+(l.endsWith('-')?'':' ')+q:q;if(g.measureText(n).width>max&&l){L.push(l);l=q}else l=n}L.push(l);
    if(f<.125||L.length*f*1.15<room&&L.every(s=>g.measureText(s).width<=max)){w={f,L};wrapped.set(key,w);return w}}
}
function label(x,y,text,bg,above){
  g.font='700 13px '+FONT;const w=g.measureText(text).width+10;x=Math.max(w/2+4,Math.min(W-w/2-4,x));
  g.fillStyle=bg;g.fillRect(x-w/2,y-(above?20:0),w,19);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y-(above?10:-10));
}
const item=p=>level==='world'
  ?{title:HIVES[p].name,sub:num(countIn(HIVES[p]))+' here',joined:HIVES[p].joined,h:Math.min(1,HIVES[p].pop*wave(HIVES[p],time())*1.05)}
  :{title:st.meta[p].title,art:st.meta[p].art,h:warmth(p)};
// the hive you are in is counted exactly
const countIn=h=>st&&h===st.hive&&live()?st.here:peopleIn(h,time());
function draw(now,dt){
  const ease=still.matches?1:1-Math.exp(-dt/170);
  for(const k in view)view[k]+=(aim[k]-view[k])*ease;
  const {x:ox,y:oy,z,cx,cy}=view,X=x=>(x-ox)*z+cx,Y=y=>(y-oy)*z+cy;
  g.fillStyle='#ffc61a';g.fillRect(0,0,W,H);
  if(z>14){g.beginPath();
    const r0=Math.floor((oy-cy/z)/1.5)-1,r1=Math.ceil((oy+(H-cy)/z)/1.5)+1;
    for(let r=r0;r<=r1;r++){const q0=Math.floor((ox-cx/z)/S3-r/2)-1,q1=Math.ceil((ox+(W-cx)/z)/S3-r/2)+1;for(let q=q0;q<=q1;q++)hex(X(S3*(q+r/2)),Y(1.5*r),z*.93)}
    g.strokeStyle='#f0b20a';g.lineWidth=Math.max(1.5,z*.025);g.stroke()}
  for(let i=0;i<slots.length;i++){
    const p=onMap[i],d=shown[i]||(shown[i]={s:0,h:0,p:null,it:null});
    if(p==null&&d.p==null)continue;
    if(d.p!==p&&(d.p==null||d.s<.08)){d.p=p;d.s=0;if(p==null)continue;d.h=item(p).h}
    const on=d.p===p;if(on)d.it=item(p);
    d.s+=((on?.74+.2*d.it.h:0)-d.s)*(on?ease:Math.min(1,ease*1.8));if(on)d.h+=(d.it.h-d.h)*ease;
    const x=X(slots[i].x),y=Y(slots[i].y),r=z*d.s,t=d.it;
    if(d.s<.02||x<-r||x>W+r||y<-r||y>H+r)continue;
    g.beginPath();hex(x,y,r);g.fillStyle=heatCol(d.h);g.fill();
    if(t.art){g.save();g.beginPath();hex(x,y,r*(.95-.13*d.h));g.clip();g.imageSmoothingEnabled=false;g.drawImage(art(t.art),x-r,y-r,r*2,r*2);g.restore()}
    else{
      const {f,L}=wrap(t.title,t.sub?.8:1.08),fs=f*r,extra=t.sub?1.1+(t.joined?1:0):0,sf=Math.min(fs,Math.max(11,r*.14));
      if(fs>6){
        g.textAlign='center';g.textBaseline='middle';g.fillStyle=d.h>.72?'#fff':'#2b1205';
        const y0=y-((L.length-1)*fs*1.15+extra*sf*1.2)/2;g.font=`700 ${fs}px ${FONT}`;L.forEach((l,j)=>g.fillText(l,x,y0+j*fs*1.15));
        if(t.sub){g.font=`400 ${sf}px ${FONT}`;const y1=y0+(L.length-1)*fs*1.15+fs*.55+sf*.75;g.fillText(t.sub,x,y1);if(t.joined)g.fillText('Joined',x,y1+sf*1.2)}
      }
    }
    if(level==='hive'&&p===cur&&cur!=null){g.beginPath();hex(x,y,r+4);g.strokeStyle='#2b1205';g.lineWidth=4;g.stroke()}
  }
  for(const [p,t] of pulses){const k=(now-t)/900,i=slotOf.get(p);if(k>1||i==null){pulses.delete(p);continue}
    if(still.matches)continue;g.beginPath();hex(X(slots[i].x),Y(slots[i].y),z*(.9+k*.5));g.strokeStyle=`rgba(216,30,74,${1-k})`;g.lineWidth=5*(1-k)+1;g.stroke()}
  // bees
  const s=Math.max(2,Math.min(5,Math.round(z/(fly.size>60?30:26)))),drawn={};let you=null;
  for(const [w,b] of fly){
    const far=Math.hypot(b.tx-b.x,b.ty-b.y),sp=still.matches?1:1-Math.exp(-dt/(playing?160:420));
    if(Math.abs(b.tx-b.x)>.08)b.vx=b.tx-b.x;b.x+=(b.tx-b.x)*sp;b.y+=(b.ty-b.y)*sp;
    const p=st.s.bees[w];drawn[p]=(drawn[p]||0)+1;
    const lift=still.matches?0:Math.min(far,1)*Math.sin(now/90+w*2)*.12,x=X(b.x),y=Y(b.y+lift)-(still.matches?0:Math.sin(now/420+w*3)*1.5);
    if(x<-60||x>W+60||y<-60||y>H+60)continue;
    const img=bee(st.tint(w),far>.06&&!still.matches&&!!((now/60|0)%2),b.vx<0,s);g.drawImage(img,Math.round(x-img.width/2),Math.round(y-img.height/2));
    if(w===YOU)you=[x,y];else if(cur!=null&&p===cur)label(x,y-s*4-2,st.name(w),'#2b1205',true);
  }
  if(level==='hive')for(const [p,i] of slotOf){const more=(crowd[p]||0)-(drawn[p]||0);if(more>0&&z>30&&(shown[i]?.s||0)>.3)label(X(slots[i].x),Y(slots[i].y)+z*shown[i].s*.72,'+'+num(more),'#2b1205')}
  podium.forEach((p,i)=>{const k=slotOf.get(p);if(k==null||z<30)return;const r=Math.max(11,z*.2),x=X(slots[k].x)-z*.8,y=Y(slots[k].y);
    g.beginPath();hex(x,y,r);g.fillStyle='#2b1205';g.fill();g.fillStyle='#fff';g.font=`700 ${r*1.05}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(i+1,x,y+1)});
  if(you)label(you[0],you[1]-s*4-2,'You','#d81e4a',true);
  if(hover!=null&&slotOf.has(hover)&&hover!==cur){const i=slotOf.get(hover),t=item(hover);g.beginPath();hex(X(slots[i].x),Y(slots[i].y),z*(shown[i]?.s||.8)+5);g.strokeStyle='#2b1205';g.lineWidth=5;g.stroke();label(X(slots[i].x),Y(slots[i].y)-z*.9,level==='world'?`h/${t.title}`:`${t.title}, ${num(crowd[hover]||0)} here`,'#2b1205',true)}
}

/* ================= text around the map ================= */
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const clock=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const plural=(n,w,many=w+'s')=>`${num(n)} ${n===1?w:many}`;
const ago=(t,now)=>{const m=Math.max(0,(now-t)/6e4);return m<1?'just now':m<60?`${m|0} min ago`:m<1440?`${m/60|0} h ago`:plural(m/1440|0,'day')+' ago'};
const names=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const text=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
let sel=new Set(),sigP='',sigC='',sigL='',anchor=null,dragged=false,back=null;
function bars(){
  const n=Array(48).fill(0);
  if(level==='world')for(let i=0;i<48;i++){const t=t0-DAY+(i+.5)*DAY/48;for(const h of HIVES)n[i]+=h.pop*wave(h,t)}
  else for(const e of st.log)if(e.t>t0-DAY&&e.t<=t0)n[Math.min(47,(e.t-t0+DAY)/DAY*48|0)]++;
  const m=Math.max(...n);$('bars').replaceChildren(...n.map(v=>{const i=el('i');i.style.setProperty('--h',6+v/m*94+'%');return i}));
}
function render(){
  const world=level==='world',s=st.s,when=live()?'':' at '+clock(T);
  text('spot',world?'All hives':'h/'+st.hive.name);
  text('here',world?`${num(HIVES.length)} hives, the ${MAP_HIVES} to watch${when}`:s.n>MAP_POSTS?`${num(st.here)} here${when||' now'}, ${MAP_POSTS} warmest of ${num(s.n)} posts`:`${num(st.here)} here${when||' now, you included'}`);
  $('bWorld').hidden=world;$('bChat').hidden=world;$('bBusy').setAttribute('aria-pressed',busy);
  text('clock',live()?'Live':clock(T));text('play',playing?'Pause':live()?'Replay the day':'Continue');
  if(document.activeElement!==$('scrub')||playing||live())$('scrub').value=live()?1000:(T-(t0-DAY))/DAY*1000;
  $('scrub').setAttribute('aria-valuetext',$('clock').textContent);
  const k=live()?48:(T-(t0-DAY))/DAY*48;[...$('bars').children].forEach((b,i)=>b.className=i<k?'on':'');
  const e=s.last;let msg='';
  if(world)msg='Pick a hive to fly in';
  else if(e)msg=`${st.name(e.w)} ${['posted','upvoted','replied to','','said'][e.k]} “${e.k===CHATS?e.text:st.meta[e.p].title}”`;
  text('tick',msg+'  ·  Sample people and posts');
  text('stat',busy&&!world?`${num(st.log.length)} events${jump?`, last time jump took ${jump.toFixed(1)} ms`:''}`:'');
  if(panel==='post')renderPost();
  if(panel==='chat')renderChat();
  renderViews();
}
function renderPost(){
  const s=st.s,p=cur,m=st.meta[p],on=p<s.n,sig=[st.hive.name,busy,p,on,s.votes[p],s.mine[p],s.reps[p],live(),time()/6e4|0].join();
  if(sig===sigP)return;sigP=sig;
  $('replies').replaceChildren();$('pQuotes').replaceChildren();$('pTitle').textContent=m.title;$('pArt').hidden=!m.art||!on;if(m.art)paintArt($('pArt'),m.art);$('vote').hidden=!on;$('fReply').hidden=!live();
  if(!on){$('pMeta').textContent='Not posted yet at '+clock(T);$('pText').textContent='';return}
  $('pMeta').textContent=`${m.credit?names(m.credit.map(w=>st.name(w))):st.name(m.w)}, ${ago(m.t,time())}`;$('pText').textContent=m.text;
  (m.quotes||[]).forEach(q=>{const l=el('p');l.append(el('b',st.name(q.w)+': '),q.text);$('pQuotes').append(l)});
  const v=$('vote');v.disabled=!live();v.setAttribute('aria-pressed',!!s.mine[p]);v.textContent=live()?`${s.mine[p]?'Upvoted':'Upvote'}, ${num(s.votes[p])}`:plural(s.votes[p],'vote')+' at this moment';
  const all=(st.replies[p]||[]).slice(0,s.reps[p]),last=all.slice(-40);
  if(all.length>40)$('replies').append(el('p',`Showing the latest 40 of ${num(all.length)} replies.`,'say'));
  last.forEach(r=>{const d=el('div',null,'say');d.append(el('b',st.name(r.w)),el('time',ago(r.t,time())),el('p',r.text));$('replies').append(d)});
  if(!all.length)$('replies').append(el('p',live()?'No replies yet. Start the conversation.':'No replies yet at this moment.'));
}
const messages=()=>st.chat.slice(Math.max(0,st.s.chat-120),st.s.chat);
function renderChat(){
  const sig=[st.hive.name,busy,st.s.chat,live()].join();if(sig===sigC||anchor!=null)return;sigC=sig;
  const box=$('msgs'),end=box.scrollHeight-box.scrollTop-box.clientHeight<60||!box.children.length,f=document.activeElement?.dataset?.m;
  box.replaceChildren(...messages().map(m=>{const b=el('button');b.dataset.m=m.id;b.append(el('b',st.name(m.w)),m.text);b.disabled=!live();return b}));
  if(f)box.querySelector(`[data-m="${f}"]`)?.focus({preventScroll:true});
  if(end&&!sel.size)box.scrollTop=box.scrollHeight;$('fChat').hidden=!live();picks();
}
/* ---------- ranked posts: the panel beside the map, and the full list view ---------- */
const SORTS={Hot:p=>st.heatOf(p),New:p=>st.meta[p].t,Top:p=>st.s.votes[p]};
let sort='Hot',listOn=innerWidth<=760,order=[],hits=0,most=30,sigO='',orderAt=0;
const query=()=>listOn?$('iFind').value.trim().toLowerCase():'';
function rank(){ // who comes first; the order holds still while someone is reading
  const q=query(),n=st.s.n,sig=[st.hive.name,busy,sort,q,most,listOn].join(),now=performance.now(),box=listOn?$('list'):$('ranked');
  const reading=live()&&(box.scrollTop>40||box.matches(':hover')||box.contains(document.activeElement)&&document.activeElement!==$('iFind'));
  if(sig===sigO&&(reading||now-orderAt<(live()?3000:400)))return;
  sigO=sig;orderAt=now;const f=SORTS[sort],a=[];
  for(let p=0;p<n;p++)if(!q||st.meta[p].title.toLowerCase().includes(q))a.push([p,f(p)]);
  hits=a.length;order=a.sort((x,y)=>y[1]-x[1]||y[0]-x[0]).slice(0,most).map(x=>x[0]);
}
const byline=p=>{const m=st.meta[p];return `${m.credit?names(m.credit.map(w=>st.name(w))):st.name(m.w)}, ${ago(m.t,time())}`};
const facts=p=>`${plural(st.s.votes[p],'vote')}, ${plural(st.s.reps[p],'reply','replies')}`;
function paintArt(c,name){const x=c.getContext('2d');x.clearRect(0,0,40,40);x.drawImage(art(name),0,0);
  const sprite=!!SPR[name.split('#')[0]];c.style.objectFit=sprite?'contain':'';c.style.background=sprite?`rgb(${[...x.getImageData(0,0,1,1).data].slice(0,3)})`:''} // characters are shown whole
function fill(box,key,make,update){ // rebuild when the order changes, otherwise only refresh the numbers
  if(box.dataset.key!==key){box.dataset.key=key;
    const a=document.activeElement,f=box.contains(a)&&a.closest('[data-p]')?.dataset.p,vote=a?.classList.contains('v');
    box.replaceChildren(...order.map(make));
    if(f)(vote?box.querySelector(`[data-p="${f}"] .v`):box.querySelector(`button[data-p="${f}"],[data-p="${f}"] .o`))?.focus({preventScroll:true})}
  order.forEach((p,i)=>update(box.children[i],p,i));
}
const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
function renderRank(){
  rank();
  fill($('ranked'),st.hive.name+busy+order,p=>{const b=el('button');b.dataset.p=p;b.append(el('b'),el('span',st.meta[p].title),el('small'));return b},(b,p,i)=>{
    const h=warmth(p),n=b.children[0];put(n,String(i+1));n.style.background=heatCol(h);n.style.color=h>.72?'#fff':'#2b1205';put(b.children[2],facts(p)+', '+ago(st.meta[p].t,time()))});
}
function renderFeed(){
  rank();$('iFind').placeholder=`Search ${num(st.s.n)} posts`;
  put($('found'),!hits?'Nothing matches. Try a shorter word.':query()?plural(hits,'post')+' found':'');
  fill($('rows'),'f'+st.hive.name+busy+order,p=>{
    const a=el('article'),v=el('button',null,'v'),o=el('button',null,'o'),m=st.meta[p];a.dataset.p=p;o.append(el('small'),el('strong',m.title));
    if(m.art){const c=el('canvas');c.width=c.height=40;paintArt(c,m.art);o.append(c)}
    o.append(el('span',m.text),el('small'));a.append(v,o);return a;
  },(a,p)=>{const [v,o]=a.children;a.className=p===cur?'on':'';put(v,num(st.s.votes[p]));v.setAttribute('aria-pressed',!!st.s.mine[p]);v.setAttribute('aria-label',`Upvote, ${st.s.votes[p]}`);v.disabled=!live();
    put(o.firstChild,byline(p));put(o.lastChild,plural(st.s.reps[p],'reply','replies')+(st.s.bees&&crowd[p]?`, ${num(crowd[p])} reading now`:''))});
}
function renderHives(){
  const q=query(),sig=['w',busy,q,live(),time()/3000|0].join();
  if(sig===sigL)return;sigL=sig;let n=0;$('rows').dataset.key='';
  const best=top(50,HIVES.length,i=>{if(q&&!HIVES[i].name.includes(q))return -2;n++;return HIVES[i].pop*wave(HIVES[i],time())}).filter(b=>b[1]>-2);
  $('iFind').placeholder=`Search ${num(HIVES.length)} hives`;
  put($('found'),!n?'Nothing matches. Try a shorter word.':`${plural(n,'hive')}, busiest first${n>50?'. Showing 50.':''}`);
  const f=document.activeElement?.dataset?.p;
  $('rows').replaceChildren(...best.map(([i])=>{const b=el('button'),bar=el('i');b.dataset.p=i;bar.style.setProperty('--h',item(i).h*100+'%');b.append(el('span','h/'+HIVES[i].name),bar,el('small',`${num(countIn(HIVES[i]))} here${HIVES[i].joined?', joined':''}`));return b}));
  if(f)$('rows').querySelector(`[data-p="${f}"]`)?.focus({preventScroll:true});
}
function renderViews(){
  const world=level==='world';
  $('list').hidden=!listOn;$('zoom').hidden=listOn;cv.style.visibility=listOn?'hidden':'';$('list').classList.toggle('beside',!!panel&&W>760);
  put($('bList'),listOn?'Map':'List');$('tabsL').hidden=world;
  for(const t of ['tabsL','tabsR'])for(const b of $(t).children)b.setAttribute('aria-pressed',b.textContent===sort);
  if(panel==='rank')renderRank();
  if(listOn)world?renderHives():renderFeed();
}
function picks(){
  for(const b of $('msgs').children)b.setAttribute('aria-pressed',sel.has(+b.dataset.m));
  const n=sel.size;$('seal').hidden=!n||!live();$('hint').hidden=!!n;
  $('hint').textContent=live()?'Drag across messages, or tap them, to seal them into a post.':'You’re looking at the past. Go back to live to join in.';
  $('sealN').textContent=`${plural(n,'message')} picked. Everyone gets credit.`;
}

/* ================= actions ================= */
function sync(){st.seek(time());arrange();render()}
// on a wide screen the ranked posts sit beside the map whenever nothing else does
const base=()=>level==='hive'&&!listOn&&W>=1000?'rank':null;
function show(which,id,focus=true){
  which=which||base();
  if(!panel||panel==='rank')back=document.activeElement;
  panel=which;cur=which==='post'?id:null;sigP=sigC='';
  $('post').hidden=which!=='post';$('chat').hidden=which!=='chat';$('rank').hidden=which!=='rank';$('bChat').setAttribute('aria-pressed',which==='chat');
  if(cur!=null&&live()&&st.s.bees[YOU]!==cur)st.add({k:MOVE,w:YOU,p:cur});
  sync();cur!=null&&slotOf.has(cur)?goTo(cur):fit();
  if(which==='chat')$('msgs').scrollTop=1e6;
  if(focus)(which&&which!=='rank'?$(which==='post'?'pTitle':'cTitle'):back?.isConnected&&!back.closest('[hidden]')?back:$('bList')).focus?.({preventScroll:true});
}
function act(e){st.add(e);if(e.k!==MOVE&&e.k!==CHATS)pulses.set(e.p,performance.now());return e}
function setTime(t){
  T=t!==null&&t>=t0-2e3?null:t;if(live())playing=false;else if(sel.size){sel.clear();sigC=''}
  const a=performance.now(),back=time()<st.s.T||time()-st.s.T>HOUR;st.seek(time());if(back)jump=Math.max(.1,performance.now()-a);
}
function enter(h){
  st=openStore(h);level='hive';jump=0;reset();st.seek(time());arrange();
  if(live()&&st.s.bees[YOU]<0){const best=top(1,st.s.n,p=>st.heatOf(p))[0];st.add({k:MOVE,w:YOU,p:best[0]});sync()}
  bars();show(null,null,false);
}
function reset(){onMap=[];slotOf.clear();shown=[];fly.clear();pulses.clear();crowd={};hover=null;cur=null;panel=null;sel.clear();sigP=sigC=sigL=sigO='';most=30;$('list').scrollTop=0;$('post').hidden=$('chat').hidden=$('rank').hidden=true;$('bChat').setAttribute('aria-pressed',false);$('iFind').value=''}
let flying=false;
function flyIn(i){ // zoom into the hive's cell, then the cell opens into its own map
  if(flying)return;flying=true;const c=slots[slotOf.get(i)];
  if(c){aim.x=c.x;aim.y=c.y;aim.z=Math.max(W,H)*.75}
  setTimeout(()=>{enter(HIVES[i]);fit();Object.assign(view,aim,{z:aim.z*.3});flying=false},c&&!still.matches&&!listOn?420:0);
}
function flyOut(){
  if(flying||level==='world')return;flying=true;const from=st.hive.i;aim.z=8;
  setTimeout(()=>{level='world';reset();arrange();bars();render();fit();const c=slots[slotOf.get(from)];Object.assign(view,aim);if(c&&!still.matches)Object.assign(view,{x:c.x,y:c.y,z:aim.z*3});flying=false},still.matches||listOn?0:300);
}
$('play').onclick=()=>{if(playing)playing=false;else{if(live())setTime(t0-DAY);playing=true}sync()};
$('scrub').oninput=e=>{playing=false;setTime(t0-DAY+e.target.value/1000*DAY);sync()};
$('bWorld').onclick=flyOut;
$('bBusy').onclick=()=>{if(flying)return;busy=!busy;if(level==='hive'){const h=st.hive,open=panel==='chat';enter(h);if(open)show('chat',null,false)}else{arrange();bars();render()}};
$('bChat').onclick=()=>show(panel!=='chat'?'chat':null);
$('pClose').onclick=$('cClose').onclick=()=>show(null);
$('bList').onclick=()=>{listOn=!listOn;hover=null;sigL='';const keep=panel==='rank'?null:panel;keep?show(keep,cur,false):show(null,null,false)};
$('iFind').oninput=()=>{$('list').scrollTop=0;most=30;sigL='';renderViews()};
$('rows').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=+b.closest('[data-p]').dataset.p;
  if(level==='world')flyIn(p);else if(b.classList.contains('v')){act({k:st.s.mine[p]?UNVOTE:VOTE,w:YOU,p});sync()}else show('post',p)};
$('ranked').onclick=e=>{const b=e.target.closest('button');if(b){hover=null;show('post',+b.dataset.p)}};
$('ranked').onpointerover=$('ranked').onfocusin=e=>{const b=e.target.closest('button');hover=b?+b.dataset.p:null};
$('ranked').onpointerleave=()=>hover=null;
for(const id of ['list','ranked'])$(id).addEventListener('scroll',e=>{const b=e.target;if(level==='hive'&&hits>most&&b.scrollHeight-b.scrollTop-b.clientHeight<900){most+=30;renderViews()}},{passive:true});
for(const id of ['tabsL','tabsR']){$(id).append(...Object.keys(SORTS).map(s=>el('button',s)));$(id).onclick=e=>{if(e.target.tagName!=='BUTTON')return;sort=e.target.textContent;most=30;sigO='';$('list').scrollTop=$('ranked').scrollTop=0;sync()}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&(panel==='post'||panel==='chat'))show(null)});
$('vote').onclick=()=>{act({k:st.s.mine[cur]?UNVOTE:VOTE,w:YOU,p:cur});sync()};
$('fReply').onsubmit=e=>{e.preventDefault();const text=$('iReply').value.trim();if(!text)return;act({k:REPLY,w:YOU,p:cur,text});$('iReply').value='';sync();$('replies').lastChild.scrollIntoView({block:'nearest'})};
$('fChat').onsubmit=e=>{e.preventDefault();const text=$('iChat').value.trim();if(!text)return;act({k:CHATS,w:YOU,text});$('iChat').value='';sync();$('msgs').scrollTop=1e6};
$('seal').onsubmit=e=>{
  e.preventDefault();const title=$('iSeal').value.trim();if(!title){$('iSeal').focus();return}
  const q=[...sel].sort((a,b)=>a-b).map(i=>st.chat[i]),credit=[...new Set(q.map(m=>m.w))];
  const p=act({k:POST,w:YOU,title,art:'',text:'Sealed from the live chat.',credit,quotes:q.map(m=>({w:m.w,text:m.text}))}).p;
  (st.mineToo||(st.mineToo=[])).unshift(p);                       // your own posts stay on your map
  credit.filter(w=>w!==YOU&&st.s.bees[w]>=0).forEach(w=>act({k:MOVE,w,p}));
  sel.clear();$('iSeal').value='';show('post',p);
};
const msgAt=e=>e.target.closest?.('[data-m]');
$('msgs').onpointerdown=e=>{const b=msgAt(e);dragged=false;anchor=b&&e.pointerType==='mouse'?+b.dataset.m:null};
$('msgs').onpointerover=e=>{const b=msgAt(e);if(!b||anchor==null||!(e.buttons&1)||(+b.dataset.m===anchor&&!dragged))return;dragged=true;const j=+b.dataset.m;sel=new Set();for(let i=Math.min(anchor,j);i<=Math.max(anchor,j);i++)sel.add(i);picks()};
addEventListener('pointerup',()=>anchor=null);addEventListener('pointercancel',()=>anchor=null);
$('msgs').onclick=e=>{const b=msgAt(e);if(!b||dragged&&e.detail){dragged=false;return}const m=+b.dataset.m;sel.has(m)?sel.delete(m):sel.add(m);picks()};

/* ================= map input ================= */
const hit=(x,y)=>{const wx=(x-view.cx)/view.z+view.x,wy=(y-view.cy)/view.z+view.y;for(const [p,i] of slotOf)if(Math.hypot(wx-slots[i].x,wy-slots[i].y)<.8)return p;return null};
const pick=p=>level==='world'?flyIn(p):show('post',p);
function zoomAt(k,x=aim.cx,y=aim.cy){
  if(flying)return;
  if(level==='hive'&&k<1&&aim.z*k<32)return flyOut();
  if(level==='world'&&k>1&&aim.z*k>260){const p=hit(x,y);if(p!=null)return flyIn(p)}
  const z=Math.max(32,Math.min(420,aim.z*k)),wx=(x-aim.cx)/aim.z+aim.x,wy=(y-aim.cy)/aim.z+aim.y;aim.z=z;aim.x=wx-(x-aim.cx)/z;aim.y=wy-(y-aim.cy)/z;limit();
}
function limit(){aim.x=Math.max(-10,Math.min(10,aim.x));aim.y=Math.max(-9,Math.min(9,aim.y))}
const pts=new Map();let moved=0,gap=0;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);moved=pts.size===1?0:99;gap=0};
cv.onpointermove=e=>{
  const o=pts.get(e.pointerId);if(!o){hover=e.pointerType==='mouse'?hit(e.clientX,e.clientY):null;cv.className=hover!=null?'over':'';return}
  const dx=e.clientX-o[0],dy=e.clientY-o[1];pts.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoomAt(d/gap,(a[0]+b[0])/2,(a[1]+b[1])/2);gap=d}
  else if(moved>5&&!flying){hover=null;cv.className='drag';aim.x-=dx/aim.z;aim.y-=dy/aim.z;limit();view.x=aim.x;view.y=aim.y}
};
cv.onpointerup=e=>{pts.delete(e.pointerId);gap=0;cv.className='';if(moved<=5&&!flying){const p=hit(e.clientX,e.clientY);if(p!=null)pick(p);else if(panel==='post')show(null)}};
cv.onpointercancel=e=>{pts.delete(e.pointerId);gap=0};
cv.onpointerleave=()=>hover=null;
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))/500),e.clientX,e.clientY)},{passive:false});
$('zIn').onclick=()=>zoomAt(1.35);$('zOut').onclick=()=>zoomAt(1/1.35);$('zFit').onclick=()=>panel==='post'?show(null,null,false):fit();
addEventListener('resize',size);

/* ================= the loop ================= */
let prev=0,uiAt=0,nextAct=0;
function frame(now){
  const dt=Math.min(100,now-prev);prev=now;const seen=new Set();
  if(playing){T+=dt/20000*DAY;if(T>=t0-2e3){T=null;playing=false}}
  if(live()&&now>nextAct){
    if(nextAct)for(let i=busy&&level==='hive'?6:1;i--;)st.live();
    nextAct=now+(busy?250:1400+Math.random()*2200);                // busy: updates go out in groups, four times a second
  }
  st.seek(time(),seen);
  for(const p of seen)if(pulses.size<(busy?8:20)&&slotOf.has(p)&&!pulses.has(p))pulses.set(p,now);
  if(now-uiAt>(playing?100:200)){uiAt=now;arrange();render()}
  if(!listOn)draw(now,dt);requestAnimationFrame(frame);
}
W=innerWidth;H=innerHeight;layout();enter(HIVES[0]);size();
Object.assign(view,aim);
document.fonts?.load('700 20px "Instrument Sans"').then(()=>wrapped.clear(),()=>{});
requestAnimationFrame(t=>{prev=t;frame(t)});
}
