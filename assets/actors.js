// Artel • живые персонажи. Каждый кадр нарисован целиком (AVIF с прозрачностью, assets/anim),
// поэтому плечо, рука и молот всегда одно целое, а поворот происходит в объёме.
const Cast=(()=>{
const V=view,M=window.ARTEL_CAST||{},DIR='assets/anim/',cl=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=cl(x),x*x*(3-2*x)),mix=(a,b,k)=>a+(b-a)*k,calm=()=>reducedMotion.matches,mod=(a,b)=>((a%b)+b)%b;
const pic=n=>{const i=new Image();i.src=DIR+n+'.webp';return i},ok=i=>i&&i.complete&&i.naturalWidth>0;
// ---------- Safari/iOS: вместо ImageDecoder — тайловые спрайт-листы WebP ----------
const TILE='ios-',hasDecoder=typeof ImageDecoder==='function';let TM=null;
const tileMan=()=>TM||=(hasDecoder?Promise.resolve(null):fetch('ios-manifest.json').then(r=>{if(!r.ok)throw Error('tile manifest '+r.status);return r.json()}).catch(e=>{console.warn('anim tiles unavailable',String(e));return null}));
// ---------- клипы: держим в памяти только нужные сейчас кадры ----------
const clips={};
class Clip{
  constructor(n){Object.assign(this,M[n]);this.name=n;this.f=new Map();this.busy=new Set();this.want=new Set();this.pin=false;this.tok=0}
  open(){if(this.p)return this.p;const k=++this.tok;return this.p=(async()=>{await this.create();if(k!==this.tok)return;this.ok=true;for(const i of this.want)this.load(i)})().catch(e=>{if(k===this.tok){this.bad=true;console.warn('clip '+this.name,String(e))}})}
  // источник кадров: AVIF+ImageDecoder там, где он есть, иначе спрайт-лист
  async create(){if(this.d||this.src)return;const m=await tileMan();if(m&&!hasDecoder)return this.sheet(m);this.buf||=await(await fetch(DIR+this.name+'.avif')).arrayBuffer();const d=new ImageDecoder({data:this.buf,type:'image/avif'});await d.tracks.ready;if(this.d&&this.d!==d)this.d.close();this.d=d}
  load(i){if(this.src==='sheet'){this.loadTile(i);return}if(!this.d||this.f.has(i)||this.busy.has(i))return;this.busy.add(i);const k=this.tok;
    // ImageBitmap, а не VideoFrame: иначе прозрачные края светятся
    this.d.decode({frameIndex:i}).then(r=>createImageBitmap(r.image).then(b=>{r.image.close();return b})).then(b=>{if(k===this.tok)this.busy.delete(i);if(k===this.tok&&(this.pin||this.want.has(i))&&!this.f.has(i))this.f.set(i,b);else b.close();
      if(this.pin&&this.d&&!this.busy.size&&[...this.want].every(j=>this.f.has(j))){this.d.close();this.d=null}}).catch(()=>{if(k===this.tok)this.busy.delete(i)})}
  ask(a){a=a.filter(i=>i>=0&&i<this.n);this.want=new Set(a);if(!this.pin||a.some(i=>!this.f.has(i)))this.open();if(!this.pin)for(const[i,im]of this.f)if(!this.want.has(i)){im.close();this.f.delete(i)}for(const i of a)this.load(i)}
  keep(a){this.pin=true;this.ask(a)}
  // декодер занимает десятки мегабайт: закрываем его, как только клип отыграл (сжатый файл остаётся)
  drop(){if(!this.p)return;this.tok++;this.want=new Set();this.busy.clear();this.d?.close();this.d=null;this.ok=false;this.p=null;this.src=null;for(const t of (this.ts?this.ts.values():[]))t.img=null;this.ts=null;if(!this.pin){for(const im of this.f.values())im.close();this.f.clear()}}
  free(){this.pin=false;this.p||=1;this.drop()}
}
const clip=(n,who='')=>M[n]?clips[n+'|'+who]||=new Clip(n):null,settled=()=>Object.values(clips).every(c=>!c.p||c.bad||!c.busy.size&&[...c.want].every(i=>c.f.has(i)));
// ---------- фигура на сцене: помнит последний кадр и мягко переходит к новому действию ----------
let mixC=null;
class Actor{
  constructor(){this.c=document.createElement('canvas');this.v=this.c.getContext('2d');this.m=null;this.id='';this.act='';this.old=null;this.cut=-1e9;this.fade=90}
  // act: имя действия; смена имени даёт плавную склейку длиной fade мс
  set(t,act,c,i,next,flip=1,fade=90){
    c.ask([i,...next]);const im=c.f.get(i),id=c.name+i+flip;if(!im)return !!this.m;
    if(act!==this.act&&this.m){[this.c,this.oc]=[this.oc||document.createElement('canvas'),this.c];this.v=this.c.getContext('2d');this.old=this.m;this.cut=t;this.fade=fade;this.id=''}
    this.act=act;
    if(id!==this.id){const w=im.width,h=im.height;if(this.c.width!==w||this.c.height!==h){this.c.width=w;this.c.height=h}else this.v.clearRect(0,0,w,h);this.v.drawImage(im,0,0);this.id=id;this.m={x:flip>0?c.x:-c.x-c.w,y:c.y,w:c.w,h:c.h,flip,sw:c.w*c.e,sh:c.h*c.e,over:c.over}}
    return true}
  put(v,cv,m,ox=0,oy=0,e=1){v.save();v.translate((m.x-ox+m.w/2)*e,(m.y-oy)*e);v.scale(m.flip,1);v.drawImage(cv,0,0,m.sw,m.sh,-m.w/2*e,0,m.w*e,m.h*e);v.restore()}
  // молот поверх заготовки: эта полоска хранится под основным кадром
  front(t){const m=this.m;if(!m?.over)return;const[x,y,w,h]=m.over,e=m.sw/m.w,f=this.old?cl((t-this.cut)/this.fade):1;V.save();V.globalAlpha=ease(f);V.drawImage(this.c,0,m.sh,Math.floor(w*e),this.c.height-m.sh,x,y,w,h);V.restore()}
  draw(t,x=0,y=0,k=1,stretch=0,pin=0){
    const m=this.m;if(!m)return false;const v=V,f=(t-this.cut)/this.fade;v.save();v.translate(x,y);v.scale(k,k);
    if(this.old&&f<1&&f>=0){ // точное смешивание двух поз без просвета
      const o=this.old,X=Math.min(m.x,o.x),Y=Math.min(m.y,o.y),W=Math.max(m.x+m.w,o.x+o.w)-X,H=Math.max(m.y+m.h,o.y+o.h)-Y,e=1.5;mixC||=document.createElement('canvas');const w=Math.ceil(W*e),h=Math.ceil(H*e);if(mixC.width<w||mixC.height<h){mixC.width=Math.max(w,mixC.width);mixC.height=Math.max(h,mixC.height)}
      const q=mixC.getContext('2d'),a=ease(f);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,mixC.width,mixC.height);q.globalCompositeOperation='lighter';q.globalAlpha=1-a;this.put(q,this.oc,o,X,Y,e);q.globalAlpha=a;this.put(q,this.c,m,X,Y,e);v.drawImage(mixC,0,0,w,h,X,Y,w/e,h/e)
    }else{this.old=null;
      if(stretch){ // дыхание: верх тянется, опора (наковальня, прилавок) неподвижна
        const c=this.c,e=m.sh/m.h,cut=Math.round((pin-m.y)*e),q=1+stretch;v.save();v.translate(m.x+m.w/2,0);v.scale(m.flip,1);if(cut<m.sh)v.drawImage(c,0,cut,m.sw,m.sh-cut,-m.w/2,pin,m.w,m.h-(pin-m.y));v.drawImage(c,0,0,m.sw,Math.min(m.sh,cut+1),-m.w/2,pin-(cut/e)*q,m.w,(Math.min(m.sh,cut+1)/e)*q);v.restore()}
      else this.put(v,this.c,m)}
    v.restore();return true}
}
const span=(a,b)=>{const r=[];if(a<=b)for(let i=a;i<b;i++)r.push(i);else for(let i=a;i>b;i--)r.push(i);return r},rnd=s=>{s=Math.sin(s*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const shadow=(x,y,rx,ry,a)=>{V.save();V.translate(x,y);V.scale(rx,ry);const g=V.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(8,3,1,${a})`);g.addColorStop(.6,`rgba(8,3,1,${a*.62})`);g.addColorStop(1,'rgba(8,3,1,0)');V.fillStyle=g;V.beginPath();V.arc(0,0,1,0,7);V.fill();V.restore()};
// ================= КУЗНЕЦЫ =================
const HX=[957,1291,1623],HY=760,HIT=72; // точка касания молота и миг касания после команды
const FACE=[[122,150,54],[122,153,48],[115,144,49]];
const ACT=[{look:[14,92],puff:[89,117],grin:[114,166]},{look:[10,98],puff:[8,52],grin:[96,166]},{look:[10,101],puff:[97,132],grin:[128,168]}];
const WORK=['hit','hit','look','hit','hit','hit','puff','hit','hit','grin','hit','hit','wipe'],IDLE=['rest','look','rest','puff','rest','grin','rest','look','rest','wipe'];
const base=[0,1,2].map(i=>pic(`s${i}_base`)),S=[0,1,2].map(i=>({a:new Actor(),act:'rest',at:0,seq:[],k:i*4+1,seen:-1e9,mood:null,wet:.7,done:0}));
// быстрый удар: молот опускается за 65 мс, лежит на металле, отскакивает и уходит вверх
const FAST=[27,24,25].map(u=>{const a=[[30,12],[45,13],[70,14],[112,15],[150,16],[180,17]];for(let i=u,k=0;i<43;i++,k++)a.push([Math.round(208+k*26+k*k*.35),i]);return a}),FASTEND=FAST.map(a=>a[a.length-1][0]+40);
function smithAct(i,t,name){const o=S[i];o.act=name;o.at=t;o.fired=0;o.seq=name==='hit'?span(0,43):name==='wipe'?span(0,137):name==='rest'?[0]:span(...ACT[i][name]);if(name==='wipe')o.done=0;o.len=name==='rest'?700+rnd(o.k*3.3+i)*1300:o.seq.length/24*1000}
function next(i,t,on){const o=S[i];if(o.mood){const m=o.mood;o.mood=null;return smithAct(i,t,m)}const L=on?WORK:IDLE;let n=L[o.k++%L.length];if(n==='wipe'&&o.wet<.5)n='look';smithAct(i,t,n)}
function sweat(i,t,dx,dy,wet){const F=FACE[i],A=ARTEL_01.manifest['smith'+i],v=V;for(let j=0;j<3;j++){let z=mod(t+j*1470+i*2311,4300)/4300;if(z>.75)continue;z/=.75;const x=A.x+dx+[F[0]-17-z*2,F[1]+17+z*2,(F[0]+F[1])/2+7][j],y=A.y+dy+F[2]-(j===2?19:17)+z*z*(j===2?8:33),r=1.6+z*1.2;v.save();v.globalAlpha=wet*Math.min(1,z*5,(1-z)*5)*.95;v.beginPath();v.moveTo(x,y-r*2.3);v.bezierCurveTo(x+r*.5,y-r,x+r*1.2,y-r*.2,x+r,y+r*.5);v.arc(x,y+r*.5,r,0,Math.PI);v.bezierCurveTo(x-r*1.2,y-r*.2,x-r*.5,y-r,x,y-r*2.3);const g=v.createLinearGradient(x-r,y,x+r,y);g.addColorStop(0,'#f2fbff');g.addColorStop(.5,'#a8d3df');g.addColorStop(1,'#6b9aa9');v.fillStyle=g;v.fill();v.fillStyle='#ffffffcc';v.beginPath();v.arc(x-r*.35,y-r*.1,r*.28,0,7);v.fill();v.restore()}}
function smith(i,t){
  const o=S[i],q=current(i),on=!!(q?.started&&!q.paused),z=swing[i],still=clip(`s${i}_idle`,'still'),idle=clip(`s${i}_idle`),hit=clip(`s${i}_hit`,'fast'),slow=clip(`s${i}_hit`),wipe=clip(`s${i}_wipe`);if(!still||still.bad){artelImage('smith'+i);artelHammer(i,t);return artelMetal(i,t)}
  if(!still.pin)still.keep([0]);if(!hit.pin)hit.keep([...new Set(FAST[i].map(f=>f[1]))]);
  const d=t-z.at,A=o.a;shadow(HX[i]-2,911,96,17,.62);if(ok(base[i]))V.drawImage(base[i],idle.x,777,idle.w,140);
  o.wet=cl(o.wet+(on||d<6000?.00005:-.00003)*Math.min(100,t-(o.t||t)));o.t=t;let dx=0,dy=0,wet=o.wet;
  if(!A.m)artelImage('smith'+i);
  if(calm()){A.set(t,'calm',still,0,[],1,1);A.draw(t)}
  else{
    // новый удар: рукой прерывает всё, автоматический не мешает вытереть лоб
    if(z.at!==o.seen){o.seen=z.at;if(d<500&&!(o.soft&&(o.act==='wipe'||o.act==='grin'))){o.jump=o.act==='fast'||o.act==='wipe'||o.act==='hit'?46:1;o.act='fast';o.n=(o.n||0)+1}}
    if(o.act==='fast'&&d>=FASTEND[i])next(i,t,on);
    if(o.act!=='fast'&&(!o.at||t-o.at>=o.len))next(i,t,on);
    if(o.act==='fast'){let f=FAST[i][0][1];for(const[a,b]of FAST[i])if(d>=a)f=b;A.set(t,'fast'+o.n,hit,f,[],1,o.jump);[dx,dy]=hit.head[f]||[0,0];A.draw(t)}
    else if(o.act==='rest'){A.set(t,'rest',still,0,[],1,70);A.draw(t,0,0,1,.0045*Math.sin(t/620+i*2),752)}
    else{const c=o.act==='hit'?slow:o.act==='wipe'?wipe:idle,p=Math.min(o.seq.length-1,Math.floor((t-o.at)/1000*24)),f=o.seq[p];A.set(t,o.act+o.at,c,f,o.seq.slice(p+1,p+7),1,120);A.draw(t);
      if(c.head)[dx,dy]=c.head[f]||[0,0];
      if(o.act==='wipe'){wet=o.wet*cl(1-(p-34)/14);if(p>60&&!o.done){o.done=1;o.wet=0;wet=0}}
      if(o.act==='hit'&&p>=14&&!o.fired){o.fired=1;o.tap=t;if(on)sparks01(i,11,.62)}}
    const use=o.act==='hit'?slow:o.act==='wipe'?wipe:o.act==='fast'||o.act==='rest'?null:idle;for(const c of[slow,wipe,idle])if(c!==use)c.drop()}
  if(wet>.05&&!calm())sweat(i,t,dx,dy,wet);
  artelMetal(i,t);if(!calm())A.front(t)
}
// лицо отвечает на то, что происходит в игре
function mood(i,m){const o=S[i];if(o)o.mood=m}
function sparks01(i,n,k){const a=ARTEL_01.particles;for(let j=0;j<n;j++){const u=Math.PI*(1.06+Math.random()*.88),s=(70+Math.random()*250)*k;a.push({x:HX[i]+(Math.random()-.5)*26,y:HY+1,vx:Math.cos(u)*s*1.25,vy:Math.sin(u)*s,life:.24+Math.random()*.6,age:0,size:.7+Math.random()*1.8})}}
// вспышка, кольцо окалины и искры ровно из-под бойка
function impact(i,t){const z=swing[i],d=t-z.at-HIT,q=current(i),hot=q?.started&&(q.heat??85)>22,big=Math.abs(z.at-flashAt[i])<400;if(d<0||d>260)return;const k=d/260,v=V,x=HX[i],y=HY+1;v.save();v.globalCompositeOperation='screen';artelGlow(x,y,(big?96:66)*(1+k*.5),(big?48:32)*(1+k*.4),hot?'#ffd27a':'#c9d6dc',(1-k)*(1-k)*(hot?.85:.4));
  if(d<90){const e=1-d/90;v.globalAlpha=e*(hot?.95:.5);v.strokeStyle=hot?'#fff3c4':'#e8f2f6';v.lineCap='round';for(let j=0;j<9;j++){const a=Math.PI*(1.02+j*.12),r=12+d*.45,l=(big?26:16)*(.6+.4*Math.abs(Math.sin(j*7.3)));v.lineWidth=2.4*e+.4;v.beginPath();v.moveTo(x+Math.cos(a)*r*1.5,y+Math.sin(a)*r*.7);v.lineTo(x+Math.cos(a)*(r+l)*1.5,y+Math.sin(a)*(r+l)*.7);v.stroke()}}
  v.globalAlpha=(1-k)*.5;v.lineWidth=2*(1-k)+.4;v.strokeStyle=hot?'#ffb554':'#aebdc4';v.beginPath();v.ellipse(x,y+3,20+k*62,4+k*9,0,0,7);v.stroke();v.restore()}
// ================= ТИМКА =================
const bench=pic('bench'),rack=pic('rack'),logI=pic('log'),kidA=new Actor(),BX=[70,962],PX=[425,925],FX=[511,880],KD=y=>1-(962-y)*.00085,FIRE=[664,652];
let minutes=0,run=null,plan=null;
const kidOn=()=>kidMode()!=='bed'&&KID().st!=='gone';
function kidPlan(){const L=[],W=M.k_walk,C=M.k_carry;let T=0;
  const add=(name,c,seq,pos,o={})=>{const r=(o.rate||1)*24/1000,len=o.len||seq.length/r;L.push({name,c,seq,pos,r,t0:T,len,flip:o.flip||1,fade:o.fade||90});T+=len;return L[L.length-1]};
  const at=p=>()=>p,travel=(m,seq,A,B)=>{let D=[0];for(let i=1;i<seq.length;i++){const a=seq[i-1],b=seq[i];D[i]=D[i-1]+(b===a+1?m.path[b]-m.path[a]:m.path[Math.min(m.n-1,a+1)]-m.path[a])}const S=D[D.length-1];return u=>{const i=Math.min(D.length-1,Math.floor(u)),f=u-i,d=mix(D[i],D[Math.min(D.length-1,i+1)],f)/S;return[mix(A[0],B[0],d),mix(A[1],B[1],d)]}};
  const toPile=span(0,87),carry=[...span(6,14),...span(58,84)],work=(n)=>{for(let j=0;j<n;j++){add('b'+T,'k_bench',span(2,95),at(BX));add('r'+T,'k_bench',[0],at(BX),{len:650})}};
  add('b0','k_bench',[0],at(BX),{len:900});add('stow','k_stow',span(0,50),at(BX));add('turn','k_turn',span(0,26),at(BX),{rate:1.35});add('go','k_walk',toPile,travel(W,toPile,BX,PX));
  add('pick','k_pick',span(8,74),at(PX));add('carry','k_carry',carry,travel(C,carry,PX,FX));const th=add('throw','k_throw',span(2,84),at(FX));
  add('back','k_back',span(0,26),at(FX),{rate:1.35});add('turnL','k_turn',span(0,26),at(FX),{rate:1.35,flip:-1,fade:150});add('home','k_walk',toPile,travel(W,toPile,FX,BX),{flip:-1});add('front','k_back',span(0,26),at(BX),{rate:1.35,flip:-1});add('unstow','k_unstow',span(0,50),at(BX),{fade:150});
  work(2);add('stow2','k_stow',span(0,50),at(BX));add('wave','k_wave',span(0,121),at(BX));add('unstow2','k_unstow',span(0,50),at(BX));work(2);add('end','k_bench',[0],at(BX),{len:Math.max(400,60000-T)});
  const rel=th.t0+(M.k_throw.rel-2)/24*1000;return{L,T,rel,land:rel+430}}
function clock(dt){if(run!==s){run=s;minutes=0;for(const k in guests){delete guests[k];for(const n in clips)if(n.endsWith('|'+k))clips[n].drop()}}if(kidOn())minutes=(minutes+dt)%60000}
function kid(t){
  const v=V;plan||=M.k_walk&&kidPlan();const m=minutes;
  if(plan&&kidOn()){let i=calm()?0:plan.L.findIndex(a=>m<a.t0+a.len);if(i<0)i=plan.L.length-1;const a=plan.L[i],b=plan.L[(i+1)%plan.L.length],u=calm()?0:(m-a.t0)*a.r,p=Math.min(a.seq.length-1,Math.floor(u)),c=clip(a.c,'kid'),nx=a.seq.slice(p+1,p+7),[x,y]=a.pos(Math.min(u,a.seq.length-1)),k=KD(y);
    if(b.c!==a.c&&a.seq.length-p<14)clip(b.c,'kid').ask(b.seq.slice(0,6));else if(b.c===a.c)nx.push(...b.seq.slice(0,Math.max(0,6-nx.length)));
    for(const n of ['k_stow','k_walk','k_pick','k_carry','k_throw','k_turn','k_back','k_unstow','k_wave','k_bench'])if(n!==a.c&&n!==b.c)clips[n+'|kid']?.drop();
    kidA.set(t,a.name,c,a.seq[p],nx,a.flip,a.fade);shadow(x,y+1,58*k,10*k,.55);kidA.draw(t,x,y,k,a.seq.length===1?.004*Math.sin(t/560):0,-100)}
  if(ok(bench))v.drawImage(bench,0,820);shadow(526,936,72,9,.6);if(ok(rack))v.drawImage(rack,471,868,112,112*rack.naturalHeight/rack.naturalWidth);
  if(!plan||!kidOn()||calm())return;
  // полено летит из его рук и падает в угли
  const th=M.k_throw,k=KD(FX[1]),f=(m-plan.rel)/(plan.land-plan.rel);if(f>=0&&f<1&&ok(logI)){const x0=FX[0]+th.log[0]*k,y0=FX[1]+th.log[1]*k,x=mix(x0,FIRE[0],f),y=mix(y0,FIRE[1],f*f*.55+f*.45)-18*Math.sin(Math.PI*f),e=mix(1,.74,f);v.save();v.translate(x,y);v.rotate(f*4.3);v.scale(k*e,k*e);v.drawImage(logI,-th.log[2]/2,-th.log[3]/2,th.log[2],th.log[3]);v.restore()}
  const g=cl((m-plan.land)/120)*cl((plan.land+3000-m)/1700);if(g>0){const d=m-plan.land;v.save();v.globalCompositeOperation='screen';artelGlow(665,640,190+30*Math.sin(d/90),155,'#ff912a',g*.66);artelGlow(690,800,330,60,'#ff9f40',g*.2);
    for(let j=0;j<9;j++){const q=mod(d/(430+j*37)+j*.37,1),x=622+j*10.5+Math.sin(d/120+j)*5,h=(60+90*q)*g,y=682-q*40;v.globalAlpha=Math.sin(q*Math.PI)*.42*g;const gr=v.createLinearGradient(x,y,x,y-h);gr.addColorStop(0,'#ff6a10');gr.addColorStop(.5,'#ffb937');gr.addColorStop(1,'#fff3b0');v.fillStyle=gr;v.beginPath();v.moveTo(x-13,y);v.bezierCurveTo(x-20,y-h*.45,x+14,y-h*.62,x+Math.sin(d/140+j)*10,y-h);v.bezierCurveTo(x+27,y-h*.45,x+13,y-h*.3,x+13,y);v.fill()}
    v.lineCap='round';for(let j=1;j<=34;j++){const w=cl(d/(620+34*j));if(w===1)continue;v.globalAlpha=(1-w)*.95;const x=664+Math.sin(j*12.7)*(16+92*w)+Math.sin(w*9+j)*6,y=656-w*(96+j*5)+w*w*36;v.strokeStyle=j%3?'#ffca65':'#fff2bd';v.lineWidth=1.2+j%3*.6;v.beginPath();v.moveTo(x,y);v.lineTo(x+Math.sin(j)*3,y+6);v.stroke()}v.restore()}
}
// ================= ПОСЕТИТЕЛИ =================
const guests={},GAIT={peasant:1.02,merchant:.94,captain:1.12,citizen:1,guild:.84,chief:.78,envoy:.92,guard:.98};
// куски разговора, которые начинаются и кончаются спокойной позой
const TALK={peasant:[[46,72],[66,134],[10,50]],merchant:[[64,104],[8,64],[100,134]],captain:[[62,108],[12,64],[104,144]],citizen:[[70,140],[4,42],[40,72]],guild:[[86,138],[8,52],[48,90]],chief:[[4,70],[66,132]],envoy:[[104,144],[10,108]],guard:[[62,144],[4,26],[22,58]]};
function guest(key,obj,t,o){
  let g=guests[key];if(!g&&!obj)return;g||=guests[key]={a:new Actor(),ph:'',obj:null};
  if(calm()){if(!obj){g.ph='';return}const n=artelVisitorAsset(obj.kind),c=clip(`v_${n}_talk`,key);g.a.set(t,'calm'+n,c,0,[],1,1);g.a.draw(t,o.x1,o.y,o.k);g.ph='';return}
  if(!g.ph){if(!obj)return;g.obj=obj;g.n=artelVisitorAsset(obj.kind);g.ph='in';g.t0=t;g.a=new Actor()}
  if(g.obj!==obj&&g.ph!=='out'){g.ph='out';g.t0=t;g.from=g.x??o.x1;for(const c of ['in','talk','wipe'])clips[`v_${g.n}_${c}|${key}`]?.drop()}
  const n=g.n,rt=o.rate||1,sp=(o.v||150)*(GAIT[n]||1),IN=clip(`v_${n}_in`,key),OUT=clip(`v_${n}_out`,key),TK=clip(`v_${n}_talk`,key);if(!IN)return;if(IN.bad){V.save();V.translate(o.x1,o.y);V.scale(o.k,o.k);const a=ARTEL_01.assets[n];if(a&&obj)V.drawImage(a.image,-a.w/2,-a.h,a.w,a.h);V.restore();return}let s1=0,x=o.x1;
  if(g.ph==='in'){const N=IN.loop,w=IN.stop-N,D=o.x1-o.x0,dq=sp*w/24+sp*4/24,tl=Math.max(0,(D-dq)/sp),u=(t-g.t0)/1000*rt;let f,nx=[];
    if(u<tl){const b=Math.floor((tl-u)*24);f=N-1-mod(b,N);x=o.x0+sp*u;for(let j=1;j<7;j++)nx.push(b-j>=0?N-1-mod(b-j,N):N-1-(b-j))}
    else{const e=(u-tl)*24,q=Math.min(8,Math.max(0,e-w));f=Math.min(IN.n-1,N+Math.floor(e));x=o.x0+sp*tl+sp/24*(Math.min(e,w)+q-q*q/16);nx=span(f+1,Math.min(IN.n,f+7));if(IN.n-f<10)TK.ask(span(0,6));if(f>=IN.n-1){g.ph='stay';g.t0=t;g.j=0;x=o.x1}}
    if(g.ph==='in')g.a.set(t,'in',IN,f,nx,1,90)}
  if(g.ph==='stay'){x=o.x1;const a=g.do;
    if(!a||t-a.at>=a.len){const seg=TALK[n]||[[0,TK.n]],j=g.j++;g.do=j===0?{seq:span(0,TK.n),at:t}:j%2?{seq:[0],at:t,len:o.key==='fast'?900:1400+rnd(j+t%7)*2200}:{seq:span(...seg[(j>>1)%seg.length]),at:t};g.do.len??=g.do.seq.length/24*1000;g.do.id='t'+j;if(j%2)IN.drop()}
    const b=g.do;if(b.seq.length===1&&key==='forge'&&clientDialogOpen&&t-b.at>250)b.len=0;const p=Math.min(b.seq.length-1,Math.floor((t-b.at)*.024));g.a.set(t,b.id,TK,b.seq[p],b.seq.length===1?[]:b.seq.slice(p+1,p+7),1,120);if(b.seq.length===1)s1=.005*Math.sin(t/640+n.length)}
  if(g.ph==='out'){g.do=null;const u=(t-g.t0)*.024*rt,sk=OUT.skip||0,go=(OUT.go??OUT.turn-5)-sk,e=Math.max(0,u-go),tr=OUT.turn-sk,i=Math.floor(u),F=j=>j<tr?sk+j:OUT.turn+mod(j-tr,OUT.loop),q=Math.min(e,9);x=g.from-sp/24*(q*q/18+Math.max(0,e-9));g.a.set(t,'out',OUT,F(i),span(i+1,i+7).map(F),OUT.skip?1:-1,OUT.skip?110:150);if(x<o.x0-12){OUT.drop();g.ph='';g.obj=null;g.x=undefined;return}}
  g.x=x;g.a.draw(t,x,o.y,o.k,s1,-70)
}
const clipTo=(x,y,w,h,f)=>{V.save();V.beginPath();V.rect(x,y,w,h);V.clip();f();V.restore()};
const VELM={kind:'Аристарх Вельм'};
function visitors(t){clipTo(0,0,1920,642,()=>{guest('chief',chiefHere()?VELM:null,t,{x0:-130,x1:150,y:648,k:1});guest('forge',s.customer,t,{x0:-130,x1:317,y:648,k:1})});leaving=null}
// ================= СКЛАД =================
const sellerA={a:new Actor(),j:0,do:null};
function seller(t){const g=sellerA,TK=clip('v_merchant_talk','seller'),W=clip('v_merchant_wipe','seller');if(!TK)return;let s1=0;
  if(calm())g.a.set(t,'calm',TK,0,[],1,1);
  else{if(!g.do||t-g.do.at>=g.do.len){const n=['rest','talk','rest','wipe','rest','talk'][g.j++%6];g.do={n,c:n==='wipe'?W:TK,seq:n==='rest'?[0]:span(0,n==='wipe'?W.n:TK.n),at:t,id:'s'+g.j};g.do.len=n==='rest'?900+rnd(g.j)*1700:g.do.seq.length/24*1000;(n==='wipe'?TK:W).drop()}
    if(g.do.n==='rest'&&s.buyer&&guests.buyer?.ph==='stay'&&g.last!==s.buyer){g.last=s.buyer;g.do.len=0;g.j=1}
    const b=g.do,p=Math.min(b.seq.length-1,Math.floor((t-b.at)*.024));g.a.set(t,b.id,b.c,b.seq[p],b.seq.slice(p+1,p+7),1,120);if(b.n==='rest')s1=.005*Math.sin(t/640)}
  V.save();V.beginPath();V.rect(470,90,160,124);V.clip();g.a.draw(t,547,217.5,.5,s1,-70);V.restore()}
const buyer=t=>guest('buyer',s.buyer,t,{x0:-52,x1:442,y:283.8,k:.4,v:78,rate:1.25});
// ---------- события игры ----------
// Вельма можно нажать там, где он на самом деле стоит
Object.assign(HOTSPOTS.chief,{r:[22,143,56,72]});
const oldHit=hitNow;hitNow=function(i,soft){S[i].soft=!!soft;return oldHit(i,soft)};
const oldGood=preciseFx;preciseFx=function(i){mood(i,'grin');return oldGood(i)};
const oldBad=defectFx;defectFx=function(i){mood(i,'puff');return oldBad(i)};
// Заготовка лежит на лице наковальни, под бойком сплющивается и сразу отходит
const HEAT=[[0,'#7f8f98','#c6d2d6','#39464d'],[24,'#8e6f69','#cda79a','#4a2f2a'],[38,'#c4412a','#f08a5c','#5e1a10'],[60,'#f2782b','#ffc37a','#8a2a10'],[82,'#ffb545','#fff0b4','#b5481a'],[100,'#ffd777','#fffbe0','#d2691f']];
const hex=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.substr(i,2),16),parseInt(b.substr(i,2),16),k)).toString(16).padStart(2,'0')).join('');
artelMetal=function(i,t){
  const q=current(i),w=s.workers[i];if(!w||!q)return;const v=V,heat=q.started?(q.heat??85):0,d=t-swing[i].at-HIT,k=!calm()&&d>=0&&d<150?1-d/150:0,h=Math.min(100,heat+k*14);
  let a=0;while(a<HEAT.length-2&&h>HEAT[a+1][0])a++;const f=cl((h-HEAT[a][0])/(HEAT[a+1][0]-HEAT[a][0])),[mid,top,low]=[1,2,3].map(j=>hex(HEAT[a][j],HEAT[a+1][j],f)),x=HX[i],y=763,glow=cl((heat-24)/60),type=recipes[q.recipe].icon;
  v.save();v.translate(x,y);
  v.fillStyle='rgba(6,3,2,.5)';v.beginPath();v.ellipse(4,5,72,3.6,0,0,7);v.fill();
  if(glow>0){v.save();v.globalCompositeOperation='screen';const p=calm()?1:.93+.07*Math.sin(t/83+i*2);for(const[rx,ry,al]of[[96,30,.2],[70,13,.3]]){v.save();v.scale(rx,ry);const g=v.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#ff8a2a');g.addColorStop(.45,'#c9480f');g.addColorStop(1,'#00000000');v.globalAlpha=al*glow*p;v.fillStyle=g;v.beginPath();v.arc(0,0,1,0,7);v.fill();v.restore()}v.restore()}
  v.translate(0,4);v.scale(1+.05*k,1-.34*k);v.translate(0,-4);v.lineJoin='round';
  const g=v.createLinearGradient(0,-6,0,5);g.addColorStop(0,top);g.addColorStop(.42,mid);g.addColorStop(1,low);
  const body=(P,side=2.2)=>{v.save();v.translate(0,side);v.fillStyle=low;v.fill(P);v.restore();v.fillStyle=g;v.shadowColor='#ff7219';v.shadowBlur=glow*9;v.fill(P);v.shadowBlur=0},line=(P,c,lw)=>{v.strokeStyle=c;v.lineWidth=lw;v.lineCap='round';v.stroke(new Path2D(P))};
  if(['sword','spear','halberd','dawnblade'].includes(type)){body(new Path2D('M-56-3.6L54-3.4Q70-2.6 80 .4Q70 2.4 54 2.8L-56 3Z'));line('M-50-.6L62-.3',top+'bb',1.1)}
  else if(type==='knife'){body(new Path2D('M-56-3.4L10-3.8Q30-3 38 1Q24 2.8 8 2.8L-56 2.8Z'));line('M-50-.6L18-.6',top+'bb',1)}
  else if(type==='helmet'){body(new Path2D('M-40 2.6L-34-.6Q-30-11 0-12Q30-11 34-.6L40 2.6Q0 6.4-40 2.6Z'),1.4);line('M-33-.4Q0 3 33-.4',low+'cc',1.5);line('M-20-7.4Q0-10.6 20-7.4',top+'dd',1.5)}
  else if(['armor','legs','shield','crown'].includes(type)){body(new Path2D('M-46 2.4L-37-5.4Q0-8.6 37-5.4L46 2.4Q0 5.6-46 2.4Z'),1.8);line('M-31-4.6Q0-7.2 31-4.6',top+'dd',1.3);v.fillStyle=low;for(const a of[-34,34]){v.beginPath();v.ellipse(a,-.6,2.4,1.2,0,0,7);v.fill()}}
  else if(type==='horseshoe'){v.lineCap='round';for(const[c,lw,o]of[[low,7,1.8],[mid,6.4,0],[top,1.6,-1.4]]){v.strokeStyle=c;v.lineWidth=lw;v.beginPath();v.ellipse(0,o-1,27,6.4,0,.35,Math.PI*2-.35);v.stroke()}}
  else{body(new Path2D('M-32-7Q-31-9-29-9L29-9Q31-9 32-7L33 2Q0 4.5-33 2Z'),2.6);line('M-27-6.6L27-6.6',top+'cc',1.4);v.fillStyle='#1b0d07';v.beginPath();v.ellipse(2,-3.6,7,2.6,0,0,7);v.fill()}
  v.restore()};
// звон слышен в тот миг, когда боёк лёг на металл
const ring=playHammer;playHammer=function(r){if(mg||room!=='forge'||calm())return ring(r);setTimeout(()=>ring(r),HIT-30)};
artelEmit=function(i,t,big){sparks01(i,big?40:24,big?1.15:.95)};
const seen={},safe=(n,f)=>(...a)=>{try{return f(...a)}catch(e){if(!seen[n]){seen[n]=1;console.error('cast '+n,e)}}};
return{smith:safe('smith',smith),impact:safe('impact',impact),kid:safe('kid',kid),clock,visitors:safe('visitors',visitors),seller:safe('seller',seller),buyer:safe('buyer',buyer),guest,Actor,clip,span,settled,_clips:clips,mood,S,guests,HX,HY,HIT,DIR,TILE,hasDecoder,tileMan,Clip,get minutes(){return minutes},set minutes(v){minutes=v},get plan(){return plan}}})();

/* ===== Safari/iOS: клипы из тайловых спрайт-листов =====
   Кадровая точность та же, что в ImageDecoder-версии: игра просит конкретный номер
   кадра, мы вырезаем его из тайла. Разрешение не режем — в портрете iPhone кадр
   рисуется примерно 1:1, а тайл 1230x2352 = 2.9 Мп, под лимитом canvas в iOS. */
(() => {
  const { TILE, hasDecoder, Clip } = Cast;
  if (hasDecoder) return;

  Clip.prototype.sheet = async function (m) {
    const c = m && m.clips && m.clips[this.name];
    if (!c) throw Error('нет тайлов для ' + this.name);
    this.av = { n: c.n, cols: c.cols, rows: c.rows, fw: c.fw, fh: c.fh, dir: c.dir || '' };
    this.ts = this.ts || new Map();
    this.src = 'sheet';
  };

  Clip.prototype.loadTile = async function (i) {
    const a = this.av;
    if (!a || this.f.has(i) || this.busy.has(i)) return;
    this.busy.add(i);
    const k = this.tok, per = a.cols * a.rows, t = Math.floor(i / per), ix = i % per;
    try {
      if (!this.ts) this.ts = new Map();
      let T = this.ts.get(t);
      // ГОНКА, из-за которой кузнецы замирали: несколько кадров одного тайла
      // запрашиваются в один тик (ask вызывает load для всего окна). Раньше второй
      // вызов видел запись {img:null}, считал тайл готовым и звал drawImage(null)
      // -> TypeError; кадр не попадал в this.f; Actor.set выходил по !im, и артист
      // навсегда оставался в последней удавшейся позе (s0_hit: 2 кадров из 22).
      // Теперь на тайле одно общее ядро загрузки, и все ждут его.
      if (!T || !T.img) {
        if (!T) { T = { img: null, p: null }; this.ts.set(t, T); }
        if (!T.p) T.p = new Promise((res, rej) => {
          const im = new Image();
          im.onload = () => { T.img = im; res(); };
          // drop() обнуляет this.ts: без проверки здесь ловился неперехваченный
          // TypeError (this.ts null) вне try/catch — колбэк Image живёт в промисе.
          im.onerror = () => { if (this.ts && this.ts.get(t) === T) this.ts.delete(t); rej(Error('tile ' + this.name + '_t' + t)); };
          im.src = (a.dir || '') + '/' + this.name + '_t' + t + '.webp';
        });
        await T.p;
      }
      if (k !== this.tok) { this.busy.delete(i); return; }
      if (!T.img) { this.busy.delete(i); return; }        // растр вытеснили во время ожидания
      if (!this.ts.has(t)) this.ts.set(t, T);             // вернули освобождённый растр
      if (!T.img.naturalWidth) throw Error('tile empty');
      const x = (ix % a.cols) * a.fw, y = Math.floor(ix / a.cols) * a.fh;
      // Кадр = HTMLCanvasElement: годится и для drawImage, и для createImageBitmap.
      // OffscreenCanvas не трогаем: в WKWebView createImageBitmap(offscreen) бросает,
      // а старый фоллбек отдавал Actor.set чужой объект -> drawImage кидался, и Cast.safe
      // навсегда глушил smith/kid/visitors (кузнецы замирали, Тимка исчезал).
      const cv = document.createElement('canvas');
      cv.width = a.fw; cv.height = a.fh;
      cv.getContext('2d').drawImage(T.img, x, y, a.fw, a.fh, 0, 0, a.fw, a.fh);
      let frame = cv;
      if (typeof createImageBitmap === 'function') {
        try { frame = await createImageBitmap(cv); } catch (e) { frame = cv; }
      }
      if (!frame.close) frame.close = function () {};
      if (k !== this.tok) { this.busy.delete(i); frame.close && frame.close(); return; }
      this.busy.delete(i);
      if (!this.pin && !this.want.has(i)) { frame.close && frame.close(); return; }
      if (this.f.has(i)) { const o = this.f.get(i); if (o !== frame) { o.close && o.close(); this.f.set(i, frame); } else frame.close && frame.close(); }
      else this.f.set(i, frame);
      // декодер тайла больше не нужен: освобождаем растр, файл остаётся в HTTP-кэше
      // растр тайла ~(1230x2352) = 11 МБ: отпускаем тайлы, в которых нет нужных сейчас
      // кадров; сам файл остаётся в HTTP-кэше, поэтому повторная загрузка дешёвая.
      for (const [ti, tt] of this.ts) {
        if (!tt.img || tt.p) continue;   // не бросаем тайл, который кто-то сейчас ждёт
        const needed = [...this.want].some((j) => Math.floor(j / per) === ti && !this.f.has(j));
        if (!needed && this.ts.size > 1) { tt.img = null; this.ts.delete(ti); }
      }
    } catch (e) {
      this.busy.delete(i);
      if (k === this.tok) console.warn('tile ' + this.name, String(e));
    }
  };

})();
