// Artel • мини-игры: правила прежние, движение и картинка новые.
// Каждый удар, качок и погружение доигрывается до конца, и только потом появляется итог.
(()=>{
const G=Guild,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=cl(x),x*x*(3-2*x)),mix=(a,b,k)=>a+(b-a)*k,calm=()=>reducedMotion.matches,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);
const pic=n=>{const i=new Image();i.src='assets/anim/mg_'+n+'.webp';return i},ok=i=>i.complete&&i.naturalWidth>0,I={};for(const n of['strike','anvil','trough','wheel','tongs','hand'])I[n]=pic(n);
const glow=(v,x,y,rx,ry,c,a)=>{if(a<=0)return;v.save();v.translate(x,y);v.scale(rx,ry);const g=v.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,c);g.addColorStop(.35,c+'aa');g.addColorStop(1,c+'00');v.globalAlpha*=a;v.fillStyle=g;v.beginPath();v.arc(0,0,1,0,7);v.fill();v.restore()};
// ---------- частицы одной мини-игры ----------
const add=(m,p)=>{if(calm())return;(m.bits||=[]).push(Object.assign({age:0,life:.6,vx:0,vy:0,g:0,r:2,k:'spark',c:'#ffd071'},p))};
const sparks=(m,x,y,n,pow=1,dir=-Math.PI/2,spread=1.35,c)=>{for(let i=0;i<n;i++){const a=dir+rnd(-spread,spread),s=rnd(60,230)*pow;add(m,{x:x+rnd(-8,8),y,vx:Math.cos(a)*s*1.2,vy:Math.sin(a)*s,g:420,life:rnd(.22,.62),r:rnd(.8,2),c:c||['#fff6cf','#ffd071','#ff9235'][i%3]})}};
function particles(v,m){const dt=m.dt/1000;if(!m.bits)return;m.bits=m.bits.filter(p=>{p.age+=dt;if(p.age>=p.life)return false;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const f=p.age/p.life;v.save();
  if(p.k==='spark'){v.globalCompositeOperation='screen';v.globalAlpha=1-f*f;v.strokeStyle=p.c;v.lineWidth=p.r;v.lineCap='round';v.beginPath();v.moveTo(p.x,p.y);v.lineTo(p.x-p.vx*.022,p.y-p.vy*.022);v.stroke()}
  else if(p.k==='steam'){const r=p.r*(1+f*2.4);glow(v,p.x+Math.sin(p.age*3+p.r)*4*f,p.y,r,r,p.c,(1-f)*Math.min(1,f*7)*(p.a||.4))}
  else if(p.k==='drop'){v.globalAlpha=1-f*f;v.fillStyle=p.c;v.beginPath();v.ellipse(p.x,p.y,p.r*.75,p.r*1.25,Math.atan2(p.vy,p.vx)+Math.PI/2,0,7);v.fill()}
  else if(p.k==='flake'){v.globalAlpha=1-f;v.fillStyle=p.c;v.translate(p.x,p.y);v.rotate(p.age*9+p.r);v.fillRect(-p.r,-p.r/2,p.r*2,p.r)}
  else if(p.k==='text'){v.globalAlpha=f<.7?1:(1-f)/.3;v.font='700 19px Artel,Podkova,serif';v.textAlign='center';v.lineWidth=4;v.strokeStyle='#1a0b05';const y=p.y-26*ease(f*1.4);v.strokeText(p.t,p.x,y);v.fillStyle=p.c;v.fillText(p.t,p.x,y)}
  v.restore();return true})}
const word=(m,x,y,t,c)=>{if(m.bits)m.bits=m.bits.filter(p=>p.k!=='text');add(m,{k:'text',x,y,t:tx2(t),c,life:.95})};
// ---------- рисунок вещи с нагревом и прогибом ----------
const ink={};function outline(n){if(ink[n])return ink[n];const c=G.art(n),d=c.getContext('2d').getImageData(0,0,512,256).data,top=[],bot=[];for(let u=0;u<64;u++){let a=-1,b=-1;for(let y=0;y<256;y++)if(d[((y*512)+u*8+4)*4+3]>120){if(a<0)a=y;b=y}top[u]=a/8;bot[u]=b/8}const c0=top.findIndex(x=>x>=0),c1=63-[...top].reverse().findIndex(x=>x>=0);return ink[n]={c0,c1,top,bot,low:Math.max(...bot.slice(24,41)),mid:top[32]>=0?top[32]:Math.min(...top.filter(x=>x>=0))}}
let tmp;function thing(v,n,x,y,k,bend=0,paint){ // x — центр, y — линия опоры; paint красит только сам предмет
  const o=outline(n),c=tmp||=document.createElement('canvas');c.width=640;c.height=400;const q=c.getContext('2d'),W=64*k*2,oy=300;q.setTransform(1,0,0,1,0,0);
  for(let i=0;i<64;i++)q.drawImage(G.art(n),i*8,0,8,256,320-W/2+i*k*2,oy-o.low*k*2+bend*2*Math.sin(Math.PI*cl((i-o.c0)/(o.c1-o.c0))),k*2+.6,64*k);
  if(paint){q.globalCompositeOperation='source-atop';paint(q,oy,k);q.globalCompositeOperation='source-over'}
  v.drawImage(c,x-160,y-oy/2,320,200)}
const topAt=(n,y,k,bend)=>{const o=outline(n);return y-(o.low-o.mid)*k+bend};
const heatTint=(q,h)=>{if(h<=.02)return;const g=q.createLinearGradient(0,150,0,310);g.addColorStop(0,'#fff0a8');g.addColorStop(.5,'#ff9a2e');g.addColorStop(1,'#d8380c');q.globalAlpha=cl(h)*.8;q.fillStyle=g;q.fillRect(0,0,640,400);q.globalAlpha=1};
// ---------- общий ход: свои часы, удержание финала ----------
const HOLD={repair:560,quench:950,sharpen:800,horn:850,bargain:1300,archive:1050},endNow=mgEnd;
mgEnd=function(text,good,acc=null){if(!mg||mg.stage==='result'||mg.hold)return;const ms=calm()?0:HOLD[mg.kind]||0;if(!ms)return endNow(text,good,acc);mg.hold={text,good,acc,at:mg.clk||0,ms};M()[mg.flag]=true};
const closeNow=mgClose;mgClose=function(silent){if(mg?.hold){const h=mg.hold;mg.hold=null;endNow(h.text,h.good,h.acc)}const r=closeNow(silent);if(!mg)for(const[n,c]of Object.entries(Cast._clips))if(/\|(face|mg)$/.test(n))c.free();return r};
for(const[k,g]of Object.entries(MGI)){const st=g.step,pr=g.press,sk=g.skip,ky=g.key,pt=g.point,to=g.timeout;
  g.step=function(m,dt){m.dt=dt;m.clk=(m.clk||0)+dt;if(m.hold){m.t-=dt;if(m.clk-m.hold.at>=m.hold.ms){const h=m.hold;m.hold=null;endNow(h.text,h.good,h.acc)}return}st?.call(this,m,dt);tick[k]?.(m,dt)};
  if(pr)g.press=function(m,t){if(m.hold)return;return pr.call(this,m,t)};
  if(sk)g.skip=function(m){if(m.hold)return;return sk.call(this,m)};
  if(ky)g.key=function(m,e){if(m.hold)return true;return ky.call(this,m,e)};
  if(pt)g.point=function(m,...a){if(m.hold)return;return pt.call(this,m,...a)};
  if(to)g.timeout=function(m){if(m.hold)return;return to.call(this,m)}}
const tick={};
// ошибка в рисунке не должна останавливать игру
const game=Guild.game;let warned=false;Guild.game=(v,m,g)=>{try{game(v,m,g)}catch(e){if(!warned){warned=true;console.error('mini-game',e)}}};
// ================= ВЫПРАВКА: молот ложится точно на вещь =================
{const g=MGI.repair,press=g.press,DOWN=52,BASE=150;g.H=212;
const icon=m=>m.r.line!==undefined?'gear_line':recipes[m.r.recipe].icon,size=n=>['sword','knife','spear','dawnblade','gear_line'].includes(n)?4.3:3.05,need=m=>Math.max(0,m.need-m.hits);
g.press=function(m,t){const n=m.tries,h=m.hits,b=m.bend??-need(m)*(size(icon(m))>4?5:2.2);press.call(this,m,t);if(m.tries===n)return;m.sw=m.clk||0;m.good=m.hits>h;m.b0=b;m.landed=false};
tick.repair=m=>land(m);
function land(m){if(m.sw===undefined||m.landed||m.clk-m.sw<DOWN)return;m.landed=true;const n=icon(m),y=topAt(n,BASE,size(n),m.b0*.35);sparks(m,220,y,m.good?26:9,m.good?1:.55);for(let i=0;i<(m.good?5:9);i++)add(m,{k:'flake',x:220+rnd(-20,20),y,vx:rnd(-90,90),vy:rnd(-120,-30),g:420,r:rnd(1.2,2.6),life:rnd(.4,.8),c:'#6d4a35'});word(m,96,74,m.good?['Ровно!','Straight!']:['Мимо','Missed'],m.good?'#ffe7a8':'#ff9b78')}
g.draw=function(v,m){land(m);
  const n=icon(m),k=size(n),z=this.zone(m.t),goal=-need(m)*5,d=m.sw===undefined?1e4:m.clk-m.sw,e=d-DOWN;
  // прогиб: под бойком вещь прижата, потом пружинит к новой форме
  let bend=goal;if(e<0)bend=m.b0??goal;else if(e<70)bend=mix(m.b0,m.b0*.2,ease(e/26));else if(e<620)bend=goal+(m.b0*.2-goal)*Math.exp(-(e-70)/95)*Math.cos((e-70)/34);m.bend=bend;
  const jolt=e>=0&&e<150?(1-e/150)*3.2*Math.sin(e/9):0;v.save();v.translate(0,Math.abs(jolt)*.7);
  if(ok(I.anvil))v.drawImage(I.anvil,-24,BASE-17,400*1.03,114.5*1.03);
  v.fillStyle='#0a040299';v.beginPath();v.ellipse(220,BASE+1,k*30,5,0,0,7);v.fill();
  const X=(z-220)*2+320;thing(v,n,220,BASE,k,bend,(q)=>{const g=q.createLinearGradient(X-74,0,X+74,0);g.addColorStop(0,'#ffd08a00');g.addColorStop(.3,'#ffd88fcc');g.addColorStop(.5,'#fff6d2');g.addColorStop(.7,'#ffd88fcc');g.addColorStop(1,'#ffd08a00');q.globalAlpha=.86;q.fillStyle=g;q.fillRect(X-74,0,148,400);q.globalAlpha=1});
  const o=outline(n);m.dents.forEach((x,i)=>{const u=Math.round((x-220)/k+32);if(o.top[u]<0||u<0||u>63)return;const y=BASE-(o.low-o.top[u])*k+bend*Math.sin(Math.PI*cl((u-o.c0)/(o.c1-o.c0)));v.fillStyle='#1c100bcc';v.beginPath();v.ellipse(x,y+2.2,5,2.6,0,0,Math.PI);v.fill();v.strokeStyle='#ffe0b077';v.lineWidth=.8;v.stroke()});
  v.restore();
  // метка «сюда бьёт молот» и бегущий огонёк под ней
  const on=Math.abs(z-220)<=32&&!m.hold,yt=topAt(n,BASE,k,bend);v.save();v.strokeStyle=on?'#fff0b8':'#e3b05a88';v.lineWidth=on?2.4:1.4;v.lineCap='round';for(const s of[-1,1]){v.beginPath();v.moveTo(220+s*39,yt-17);v.lineTo(220+s*39,yt-9);v.lineTo(220+s*30,yt-9);v.stroke()}v.restore();glow(v,z,BASE-6,36,11,'#ffb84d',.4);
  // рука с молотом: поворот вокруг локтя, боёк приходит в точку 220, yt
  if(ok(I.strike)){const th=-.18,up=.21+.018*Math.sin(m.clk/330);let a;if(d<DOWN){const u=d/DOWN;a=mix(up+.05,0,u*u)}else if(e<62)a=0;else if(e<150)a=.075*Math.sin((e-62)/88*Math.PI);else a=up*ease((e-150)/300);
    const yc=e>=0&&e<62?topAt(n,BASE,k,m.b0*.2):topAt(n,BASE,k,d<DOWN?m.b0*.35:goal),px=460.4,py=yc-136.6,ghost=d<DOWN+16?[.16,.09]:[];
    [...ghost.map((s,i)=>[a+s,.2-.07*i]).reverse(),[a,1]].forEach(([q,al])=>{v.save();v.globalAlpha=al;v.translate(px,py+Math.abs(jolt)*.4);v.rotate(th+q);v.scale(.85,.85);v.drawImage(I.strike,-330,-20,310,132.5);v.restore()});
    if(e>=0&&e<190){const f=e/190;v.save();v.globalCompositeOperation='screen';glow(v,220,yc,60*(1+f),26*(1+f*.5),m.good?'#ffd98a':'#c9875a',(1-f)*(1-f)*.9);v.globalAlpha=(1-f)*.6;v.strokeStyle='#ffd9a0';v.lineWidth=2*(1-f)+.4;v.beginPath();v.ellipse(220,yc+3,24+f*70,5+f*9,0,0,7);v.stroke();v.restore()}}
  particles(v,m);
  const all=m.need;for(let i=0;i<all;i++){const x=20+i*13,hit=i<m.hits;v.fillStyle='#160a05';v.beginPath();v.arc(x,36,5,0,7);v.fill();v.fillStyle=hit?'#f0b54d':'#4b3426';v.beginPath();v.arc(x,36,3.6,0,7);v.fill()}
  mgText(v,['Осталось: '+need(m),'Left: '+need(m)],14,24,'#f0e6d2',15,'left')}}
// ================= ЗАКАЛКА: клещи опускают вещь в воду =================
{const g=MGI.quench,press=g.press;g.H=216;const DIP=260,OUT=330,WY=106;
g.press=function(m,t){const was=!!m.dip,k=this.heat(t);press.call(this,m,t);const now=m.clk||0;if(!was&&(m.dip||m.hold)){m.go=now;m.h0=k;m.fail=m.hold&&!m.dip?(k>.7?'hot':'cold'):'';m.splash=false}else if(was&&m.hold){m.out=now;m.fine=k>=.3&&k<=.7}};
g.draw=function(v,m){const heat=this.heat(m.t),icon=recipes[m.q.recipe].icon,d=m.go===undefined?-1:m.clk-m.go,o=m.out===undefined?-1:m.clk-m.out,down=d<0?0:ease(d/DIP),up=o<0?0:ease(o/OUT),deep=down*(1-up);
  // нагрев на глазах: до воды металл светится по шкале, в воде гаснет
  const hot=d<0?.1+heat*.95:m.fail==='cold'?.05:Math.max(0,m.h0+.1-Math.max(0,d-DIP*.55)/900),sway=d<0?Math.sin(m.clk/420)*1.6:0,y0=66,y=mix(y0,WY+17,deep)+sway,tx=88,ty=92,tw=264,th=79;
  if(d>=DIP*.62&&!m.splash){m.splash=true;for(let i=0;i<26;i++)add(m,{k:'drop',x:220+rnd(-62,62),y:WY-1,vx:rnd(-85,85),vy:rnd(-190,-60),g:520,r:rnd(1,2.6),life:rnd(.35,.7),c:i%3?'#a9dbe6':'#e9fbff'});for(let i=0;i<30;i++)add(m,{k:'steam',x:220+(i-14.5)*4.6+rnd(-5,5),y:WY-3,vx:rnd(-14,14),vy:rnd(-105,-26),r:rnd(7,14),life:rnd(.7,1.8),a:.3,c:'#e6eef0'})}
  if(deep>.6&&Math.random()<m.dt/(60+Math.min(320,d/6))){add(m,{k:'steam',x:220+rnd(-58,58),y:WY-3,vx:rnd(-9,9),vy:rnd(-62,-28),r:rnd(9,15),life:rnd(.8,1.5),a:.34,c:'#dfe9ec'});add(m,{k:'drop',x:220+rnd(-60,60),y:WY,vx:rnd(-14,14),vy:rnd(-52,-22),g:240,r:rnd(.8,1.6),life:.4,c:'#bfe6ee'})}
  if(o>=0&&up<1&&Math.random()<m.dt/14)add(m,{k:'drop',x:220+rnd(-66,66),y:y+5,vx:0,vy:20,g:520,r:rnd(1,1.9),life:.42,c:'#a9dbe6'});
  glow(v,220,y,110,40,'#ff8a2a',hot*.36*(1-deep));
  if(ok(I.trough))v.drawImage(I.trough,tx,ty,tw,th);
  // живая вода
  v.save();v.beginPath();v.ellipse(220,WY-1,112,5.4,0,0,7);v.clip();glow(v,220,WY,90,9,'#ff9a3d',cl(hot)*deep*.9);v.strokeStyle='#bfeaf2';v.lineCap='round';for(let j=0;j<9;j++){const f=(m.clk/2600+j*.37)%1;v.globalAlpha=.5*Math.sin(f*Math.PI);v.lineWidth=1.1;const x=116+j*26+Math.sin(j*9)*8;v.beginPath();v.moveTo(x,WY-3+j%3*2);v.quadraticCurveTo(x+9,WY-4.4+j%3*2,x+18+f*8,WY-3+j%3*2);v.stroke()}
  const sp=Math.max(0,d-DIP*.6);for(let j=0;j<3;j++){const f=cl((sp-j*130)/620);if(sp<=0||f>=1)continue;v.globalAlpha=(1-f)*.8;v.lineWidth=1.5;v.beginPath();v.ellipse(220,WY-1,20+f*95,1+f*5,0,0,7);v.stroke()}v.restore();
  // вещь в клещах; передняя стенка корыта рисуется поверх
  const k=2.35,ln=outline(icon),yb=y+(ln.low-(ln.mid+Math.max(...ln.bot.slice(30,34)))/2)*k;thing(v,icon,220,yb,k,0,(q)=>{heatTint(q,hot);if(o>0){const x=mix(120,520,cl((o-OUT)/420));if(o>OUT&&o<OUT+420){const g=q.createLinearGradient(x-40,0,x+40,60);g.addColorStop(0,'#ffffff00');g.addColorStop(.5,'#ffffff');g.addColorStop(1,'#ffffff00');q.globalAlpha=.85;q.fillStyle=g;q.fillRect(0,0,640,400);q.globalAlpha=1}}if(m.fail==='hot'&&d>DIP){q.strokeStyle='#ffef9a';q.lineWidth=3;q.beginPath();for(const[a,b]of[[300,262],[318,280],[306,296],[338,246],[352,268]])q.lineTo(a,b);q.stroke()}});
  if(ok(I.tongs))v.drawImage(I.tongs,220-51*.6,y+9-311*.6,63,189);
  if(ok(I.trough)){v.save();v.translate(tx,ty);v.scale(.8,.8);v.beginPath();v.moveTo(0,13);v.quadraticCurveTo(12,17,30,18.2);v.quadraticCurveTo(165,23,300,18.2);v.quadraticCurveTo(318,17,330,13);v.lineTo(330,99);v.lineTo(0,99);v.closePath();v.clip();v.drawImage(I.trough,0,0,330,98.5);v.restore()}
  particles(v,m);
  if(m.fine&&o>OUT){const f=cl((o-OUT)/520);v.save();v.globalCompositeOperation='screen';glow(v,220,y,120,46,'#bfe9ff',Math.sin(f*Math.PI)*.5);v.restore()}
  // шкала: бегунок светится цветом металла
  const gx=30,gw=380,gy=182,gr=v.createLinearGradient(gx,0,gx+gw,0);gr.addColorStop(0,'#46606e');gr.addColorStop(.5,'#b9551b');gr.addColorStop(1,'#ffe08a');G.slab(v,gx-2,gy-2,gw+4,16,'#120905','#8d5a2e',4,1);v.fillStyle=gr;v.fillRect(gx,gy,gw,12);const inz=heat>=.3&&heat<=.7&&!m.hold;v.fillStyle=inz?'#93dd84':'#6fae62';v.globalAlpha=.88;v.fillRect(gx+gw*.3,gy,gw*.4,12);v.globalAlpha=1;
  const x=gx+gw*(m.hold&&o<0?m.h0:heat);glow(v,x,gy+6,20,17,inz?'#c8ffb0':'#ffdf9a',.75);G.slab(v,x-3.4,gy-7,6.8,26,'#fff7de','#4a230c',3,1.4);mgText(v,['холодный','cold'],30,212,'#b9a88f',13,'left');mgText(v,['горячий','hot'],410,212,'#b9a88f',13,'right')}}
// ================= ЗАТОЧКА: круг вращается и касается кромки =================
{const g=MGI.sharpen;tick.sharpen=(m,dt)=>{const v=Math.hypot(m.x-(m.lx??m.x),m.y-(m.ly??m.y))/Math.max(1,dt);m.lx=m.x;m.ly=m.y;m.sp=mix(m.sp||0,v,1-Math.exp(-dt/70));m.rot=(m.rot||0)+dt*.0062};
g.draw=function(v,m){const E=edgeY,tan=x=>Math.atan2(E(x+2)-E(x-2),4),blade=new Path2D();blade.moveTo(40,E(40));for(let x=40;x<=400;x+=4)blade.lineTo(x,E(x));blade.lineTo(400,150);blade.lineTo(40,150);blade.closePath();
  v.fillStyle=G.ramp(v,0,60,0,150,'#e9eef0','#9fadb4','#56636b','#2f383e');v.fill(blade);v.save();v.clip(blade);
  v.strokeStyle='#ffffff14';v.lineWidth=1;for(let i=0;i<60;i++){const y=66+i*1.5;v.beginPath();v.moveTo(40,y+Math.sin(i*3)*2);v.lineTo(400,y+Math.cos(i*5)*2);v.stroke()}
  v.strokeStyle='#2c353a';v.lineWidth=26;v.globalAlpha=.32;v.beginPath();for(let x=36;x<=404;x+=4)v.lineTo(x,E(x)+24);v.stroke();v.globalAlpha=1;v.restore();
  v.save();v.lineCap=v.lineJoin='round';v.strokeStyle='#ffd68c40';v.lineWidth=m.tol*2;v.beginPath();for(let x=40;x<=400;x+=4)v.lineTo(x,E(x));v.stroke();v.strokeStyle='#ffd08a';v.lineWidth=1.8;v.setLineDash([7,6]);v.lineDashOffset=-m.clk/40;v.stroke();v.setLineDash([]);
  // пройденная кромка: ровная блестит, кривая краснеет
  for(let i=1;i<m.trace.length;i++){const[a,b]=m.trace[i-1],[c,d]=m.trace[i],off=Math.abs(d-E(c))/Math.hypot(1,Math.tan(tan(c)));v.strokeStyle=off<=m.tol?'#ffffff':'#ff6b2c';v.lineWidth=off<=m.tol?3.4:3;v.beginPath();v.moveTo(a,b);v.lineTo(c,d);v.stroke()}v.restore();
  glow(v,400,E(400),13,13,'#9fdc9a',.8+.2*Math.sin(m.clk/200));G.disc(v,400,E(400),6,'#9fdc9a');
  const R=33,a=tan(m.x),nx=Math.sin(a),ny=-Math.cos(a),cx=m.x+nx*(R+1),cy=m.y+ny*(R+1),run=m.x>41,pow=cl((m.sp||0)*9);
  if(ok(I.wheel)){v.save();v.globalAlpha=m.hold?1-cl((m.clk-m.hold.at)/260):1;v.translate(cx,cy);v.fillStyle='#0009';v.beginPath();v.arc(2,3,R,0,7);v.fill();v.rotate(m.rot*(1+pow*.5));v.drawImage(I.wheel,-R,-R,R*2,R*2);v.restore();
    if(!m.hold){v.save();v.strokeStyle='#ffffff2e';v.lineWidth=2;for(let i=0;i<3;i++){v.beginPath();v.arc(cx,cy,R*(.55+i*.15),m.rot*1.3+i*2,m.rot*1.3+i*2+.9);v.stroke()}v.restore()}}
  if(!m.hold){glow(v,m.x,m.y,13+pow*13,10+pow*8,'#ffb84d',.55+pow*.45);G.disc(v,m.x,m.y,4.6,'#fff3d0');if(run&&pow>.04){const n=Math.min(6,Math.ceil(pow*m.dt/5));for(let i=0;i<n;i++){const q=a+Math.PI+rnd(-.1,.55),s=rnd(110,300);add(m,{x:m.x,y:m.y,vx:Math.cos(q)*s,vy:Math.sin(q)*s-20,g:330,life:rnd(.18,.5),r:rnd(.8,1.8),c:['#fff6cf','#ffd071','#ff9235'][i%3]})}}}
  if(m.hold){const f=(m.clk-m.hold.at)/m.hold.ms,x=mix(30,430,ease(f*1.25)),y=E(Math.min(400,Math.max(40,x)));if(f<.85&&m.hold.good){v.save();v.globalCompositeOperation='screen';glow(v,x,y,46,16,'#eafcff',.95);v.strokeStyle='#ffffff';v.lineWidth=1.6;v.globalAlpha=.9;for(const[p,q]of[[0,17],[17,0]]){v.beginPath();v.moveTo(x-p,y-q);v.lineTo(x+p,y+q);v.stroke()}v.restore()}}
  particles(v,m)}}
// ================= МЕХИ: качок раздувает огонь =================
{const g=MGI.horn,press=g.press;g.H=206;const LIFT=0;
g.press=function(m,t){const h=m.hits,b=m.beat.join();press.call(this,m,t);if(m.beat.join()===b)return;m.pump=m.clk||0;m.good=m.hits>h;const n=m.good?16:5;for(let i=0;i<n;i++)add(m,{x:rnd(66,96),y:rnd(86,100),vx:rnd(-70,10),vy:rnd(-150,-50)*(m.good?1:.5),g:-20,life:rnd(.4,1),r:rnd(.9,2),c:i%2?'#ffca65':'#fff2bd'});if(!m.good)for(let i=0;i<5;i++)add(m,{k:'steam',x:rnd(60,96),y:88,vx:rnd(-10,10),vy:rnd(-50,-24),r:rnd(8,13),life:1,a:.35,c:'#6d625c'});m.boost=m.good?1:-.35;if(m.good)word(m,110,140,['В такт!','On the beat!'],'#ffe7a8')};
tick.horn=(m,dt)=>{m.boost=(m.boost||0)*Math.exp(-dt/520)};
function fire(v,m){const lv=.42+m.hits*.075+Math.max(-.25,m.boost||0)*.42,x0=70,y0=108,t=m.clk;glow(v,x0,y0-26,96*lv+34,78*lv+26,'#ff7a1e',.5);
  // чаша с углями
  v.save();v.globalCompositeOperation='screen';for(let j=0;j<15;j++){const f=((t/(430+j*41))+j*.618)%1,x=x0-34+j*4.9+Math.sin(t/150+j)*4,h=(20+74*f)*lv*(1-Math.abs(j-7)/12),y=y0-f*22*lv;v.globalAlpha=Math.sin(f*Math.PI)*.6;const q=v.createLinearGradient(x,y,x,y-h);q.addColorStop(0,'#ff5a0c');q.addColorStop(.5,'#ffb12e');q.addColorStop(1,'#fff4b8');v.fillStyle=q;v.beginPath();v.moveTo(x-8,y);v.bezierCurveTo(x-14,y-h*.45,x+9,y-h*.65,x+Math.sin(t/170+j)*7,y-h);v.bezierCurveTo(x+18,y-h*.45,x+8,y-h*.3,x+8,y);v.fill()}v.restore();
  for(let j=0;j<11;j++){const x=x0-36+j*7.2,y=y0-2+Math.sin(j*5)*3,p=.5+.5*Math.sin(t/260+j*2);G.oval(v,x,y,6.4,4.4,j%2?'#2b1510':'#3a1a10','#120806',1);glow(v,x,y-1,6,4.4,'#ff6a1a',(.35+.5*p)*cl(lv+.2))}
  G.shape(v,'M22 104L118 104Q112 124 96 128L44 128Q28 124 22 104Z',G.ramp(v,0,104,0,128,'#5a4a42','#2a201c','#15100d'),'#0d0705',1.2);G.line(v,24,105,116,105,2.2,'#a07048')}
g.draw=function(v,m){const B=Cast.clip('m_bellows','mg');fire(v,m);
  if(B){if(!B.pin)B.keep(Cast.span(0,B.n));const d=m.pump===undefined?1e4:m.clk-m.pump,f=d<150?Math.round(ease(d/150)*15):d<620?15+Math.round(ease((d-150)/470)*(B.n-16)):0,im=B.f.get(Math.min(B.n-1,f)),k=.93,w=B.w*k,h=B.h*k;v.fillStyle='#0008';v.beginPath();v.ellipse(232,124,100,6,0,0,7);v.fill();if(im)v.drawImage(im,116,124-h,w,h);
    if(d<330){const a=1-d/330;v.save();v.globalCompositeOperation='screen';v.strokeStyle='#ffe9c4';v.lineCap='round';for(let j=0;j<6;j++){const x=118-d*.16-j*7,y=107+(j-2.5)*3.4;v.globalAlpha=a*.6;v.lineWidth=1.6*a+.4;v.beginPath();v.moveTo(x,y);v.lineTo(x+16,y+(2.5-j)*.8);v.stroke()}v.restore()}}
  // дорожка такта
  const y=161,okb=m.clk-(m.pump??-999)<170;G.slab(v,1,y-22,438,44,'#140c08e6','#ba7438',4);for(let j=0;j<20;j++)G.slab(v,j*23,y-20,1.3,4,'#e1ab64',null);
  m.beat.forEach((b,i)=>{const x=110+(this.at(i)-m.t)*.16/mgSlow();if(x>-20&&x<460){const near=cl(1-Math.abs(x-110)/70),r=11+near*1.6;if(!b){glow(v,x,y,r*2,r*2,'#ff9a3d',.35+near*.4);G.disc(v,x,y,r,'#ff9a3d')}else{const f=cl((m.t-this.at(i))/260);v.save();v.globalAlpha=(1-f)*(b>0?1:.7);if(b>0){v.strokeStyle='#c9ffb8';v.lineWidth=3*(1-f)+.5;v.beginPath();v.arc(110,y,20+f*24,0,7);v.stroke()}else G.disc(v,x,y+f*16,r*(1-f*.4),'#5b4a40');v.restore()}}});
  v.lineWidth=okb?5:3.6;v.strokeStyle=okb?(m.good?'#d8ffc4':'#ff9a80'):'#e3b05a';v.beginPath();v.arc(110,y,20+(okb?2.5:Math.sin(m.clk/600*Math.PI/mgSlow())*.8),0,7);v.stroke();
  m.beat.forEach((b,i)=>G.disc(v,300+i*17,195,5,b>0?'#9fdc9a':b<0?'#ff9a80':'#4b3d33'));particles(v,m)}}
// ================= ПОЛКИ: вещи скользят и садятся на место =================
{const g=MGI.shelf,C=MG_SHELF.c,X=MG_SHELF.x,Y=MG_SHELF.y;
tick.shelf=(m,dt)=>{for(const p of m.items){const on=p===m.drag,s=on?C:g.size(p),[a,b]=on?[m.px-p.w*C/2,m.py-p.h*C/2]:shelfSpot(p),f=calm()?1:1-Math.exp(-dt/(on?18:62));if(p.vx===undefined){p.vx=a;p.vy=b;p.vs=s}p.vx=mix(p.vx,a,f);p.vy=mix(p.vy,b,f);p.vs=mix(p.vs,s,f);p.lift=mix(p.lift||0,on?1:0,1-Math.exp(-dt/60));
  const was=p.set;p.set=p.x!==null;if(p.set&&!was)p.fly=true;if(p.fly&&Math.abs(p.vx-a)+Math.abs(p.vy-b)<2.5){p.fly=false;p.hit=m.clk;for(let i=0;i<8;i++)add(m,{k:'steam',x:a+rnd(4,p.w*C-4),y:b+p.h*C-3,vx:rnd(-24,24),vy:rnd(-14,-3),r:rnd(3,6),life:rnd(.3,.6),a:.45,c:'#c79a6a'})}}};
g.draw=function(v,m){for(let y=0;y<3;y++){for(let x=0;x<4;x++){v.fillStyle=G.ramp(v,0,Y+y*C,0,Y+y*C+C,...(y?['#1c0f08','#3a2214']:['#33200c','#634019']));v.fillRect(X+x*C+1,Y+y*C+1,C-2,C-4)}G.plank(v,X-3,Y+y*C+C-5,C*4+6,6)}for(const x of[X-6,X+C*4+1])G.plank(v,x,Y-4,5,C*3+6);
  mgText(v,['редкое наверх','rare on top'],X+88,22,'#ffc454',14);mgText(v,['крупное вниз','large below'],X+88,188,'#b9a88f',14);
  const box=(p,a,b,z,sel,al=1)=>{const w=p.w*z,h=p.h*z,q=m.clk-(p.hit??-1e4),sq=q<260?Math.sin(q/260*Math.PI)*.09*(1-q/260)*3:0,li=p.lift||0;v.save();v.globalAlpha=al;v.translate(a+w/2,b+h);if(li>.02){v.fillStyle=`rgba(8,3,1,${.4*li})`;v.beginPath();v.ellipse(3,2+li*5,w*.46,5,0,0,7);v.fill()}v.translate(0,-li*5);v.scale(1+sq+li*.05,1-sq+li*.05);G.slab(v,-w/2+2,-h+2,w-4,h-4,G.tint(v,-h,h,p.big?1:2),p.rare?'#ffc454':sel?'#fff3d6':'#1a0d07',3,sel||p.rare?2.4:1.4);G.item(v,recipes[p.id].icon,-w/2+4,-h+4,w-8,h-8);if(p.rare){const f=(m.clk/1900+p.id*.37)%1;if(f<.4){v.save();v.beginPath();v.rect(-w/2+3,-h+3,w-6,h-6);v.clip();v.globalCompositeOperation='screen';const x=mix(-w/2-10,w/2+10,f/.4);v.strokeStyle='#fff2b8aa';v.lineWidth=7;v.beginPath();v.moveTo(x,-h);v.lineTo(x-12,0);v.stroke();v.restore()}}v.restore()};
  m.items.forEach((p,i)=>{if(p!==m.drag)box(p,p.vx??shelfSpot(p)[0],p.vy??shelfSpot(p)[1],p.vs??this.size(p),m.keys&&i===m.sel)});const p=m.items[m.sel];
  if(m.keys&&!m.drag&&p&&p.x===null)box(Object.assign({},p,{hit:undefined,lift:0}),X+m.cx*C,Y+m.cy*C,C,true,.45+.2*Math.sin(m.clk/190));
  if(m.drag){const q=m.drag,a=Math.round((m.px-X)/C-q.w/2),b=Math.round((m.py-Y)/C-q.h/2);if(m.px<200&&!shelfHit(m,q,a,b)){v.save();v.strokeStyle='#ffe0a0';v.lineWidth=2;v.setLineDash([6,5]);v.lineDashOffset=-m.clk/30;v.strokeRect(X+a*C+3,Y+b*C+3,q.w*C-6,q.h*C-6);v.restore()}box(q,q.vx??m.px-q.w*C/2,q.vy??m.py-q.h*C/2,C,true)}
  particles(v,m)}}
// ================= РАЗГОВОР О ЧАЕВЫХ: покупатель слушает и отвечает лицом =================
{const g=MGI.bargain,html=g.html,say=mgSay,REACT={peasant:{yes:[66,134],no:[48,72]},merchant:{yes:[8,60],no:[72,104]},captain:{yes:[104,144],no:[12,60]},citizen:{yes:[70,140],no:[4,40]},guild:{yes:[86,138],no:[8,50]},chief:{yes:[120,144],no:[66,126]},envoy:{yes:[104,144],no:[10,60]},guard:{yes:[112,144],no:[4,26]}};
let face=null;const who=()=>{const k=mgWho||s.customer?.kind||'Торговец';return artelVisitorAsset(k)};
g.html=m=>`<div class="mgTalk"><canvas class="mgFace" width="300" height="300" aria-hidden="true"></canvas><div>${html(m)}</div></div>`;
mgSay=function(i){const m=mg,r=m?.round,y=REPLIES[i]?.[0]!=='quality'||m?.best;if(m?.hold)return;say(i);if(m?.kind==='bargain'&&m.round!==r){m.re={at:performance.now(),k:y?'yes':'no'}}if(m?.hold)mgRender()};
g.step=function(m,dt){m.dt=dt;m.clk=(m.clk||0)+dt;if(m.hold){m.t-=dt;if(m.clk-m.hold.at>=m.hold.ms){const h=m.hold;m.hold=null;endNow(h.text,h.good,h.acc);return}}
  const c=$('#mg .mgFace');if(!c)return;const n=who(),C=Cast.clip(`v_${n}_talk`,'face');if(!C)return;if(!face||face.n!==n)face={n,a:new Cast.Actor()};const t=performance.now(),R=REACT[n]||REACT.peasant,q=m.re?R[m.re.k]:null,i=q?q[0]+Math.floor((t-m.re.at)*.024):0;const f=calm()||!q||i>=q[1]?0:i;
  C.ask([f,...(f?Cast.span(f+1,Math.min(q[1],f+7)):R.yes.slice(0,1).concat(R.no[0]))]);const im=C.f.get(f)||C.f.get(0);if(!im)return;const v=c.getContext('2d'),e=C.e,br=f||calm()?0:Math.sin(t/640)*.6;v.clearRect(0,0,300,300);const bg=ARTEL_01.assets.background?.image;if(bg)v.drawImage(bg,205,430,180,180,0,0,300,300);v.fillStyle='#1006036b';v.fillRect(0,0,300,300);const z=300/172,top=C.h>230?-4:C.h>210?0:10;v.drawImage(im,(C.w/2-86)*e,0,172*e,Math.min(im.height,172*e),0,(top-br)*z,300,Math.min(C.h,172)*z)};
}
// ================= ВЕРСТАК РЕМОНТА: та же рука, тот же молот =================
let soft=null;const armSoft=()=>{if(soft||!ok(I.strike))return soft;const c=document.createElement('canvas');c.width=620;c.height=265;const v=c.getContext('2d');v.drawImage(I.strike,0,0,620,265);v.globalCompositeOperation='destination-in';const g=v.createLinearGradient(470,0,618,0);g.addColorStop(0,'#000');g.addColorStop(1,'#0000');v.fillStyle=g;v.fillRect(0,0,620,265);return soft=c};
const plainHammer=drawHammer;drawHammer=function(v,x,y,a){const im=armSoft();if(!im)return plainHammer(v,x,y,a);const up=-(a+.06)/.62,s=.66;v.save();v.translate(x-up*9+282.8*s,y+up*42-160.7*s);v.rotate(-.18+up*.34);v.scale(s,s);v.drawImage(im,-330,-20,310,132.5);v.restore()};
window.mgPolish=v=>{G.slab(v,-21,-9,42,19,'#2f2018','#140b07',5,1);v.fillStyle=G.ramp(v,0,-9,0,8,'#efe4c8','#cdbf9c','#9d8f6f');v.beginPath();v.roundRect(-19.5,-8,39,14,4);v.fill();v.strokeStyle='#8a7c5c88';v.lineWidth=.8;for(let i=-15;i<18;i+=5){v.beginPath();v.moveTo(i,-6);v.lineTo(i+2,4);v.stroke()}if(ok(I.hand)){v.save();v.rotate(-.1);v.drawImage(I.hand,-36,-34,104,164);v.restore()}};
// ================= АРХИВ: кольца прокручиваются, замок открывается =================
{const turn=mgTurn,g=MGI.archive,html=g.html;mgTurn=function(i,d){if(mg?.hold)return;turn(i,d);const e=$(`#mg [data-ring="${i}"] b`);if(e&&!calm()){e.classList.add(d>0?'rollUp':'rollDown')}};
g.html=m=>html(m).replace('<div class="mgRings">',`<div class="mgLock${m.hold?(m.hold.good?' open':' jam'):m.miss?' jam':''}" aria-hidden="true"><svg viewBox="0 0 80 74"><path class="sh" d="M22 38V22a18 18 0 0 1 36 0v16" fill="none" stroke="#1d0f08" stroke-width="13"/><path class="sh" d="M22 38V22a18 18 0 0 1 36 0v16" fill="none" stroke="#c9b088" stroke-width="8"/><rect x="11" y="34" width="58" height="38" rx="6" fill="url(#mgBrass)" stroke="#1d0f08" stroke-width="2.4"/><circle cx="40" cy="50" r="6" fill="#1d0f08"/><path d="M37 52h6l2 13H35z" fill="#1d0f08"/><defs><linearGradient id="mgBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe29b"/><stop offset=".45" stop-color="#c7893e"/><stop offset="1" stop-color="#6d3512"/></linearGradient></defs></svg></div><div class="mgRings">`);
const pr=g.press;g.press=function(m,t){m.miss=true;pr.call(this,m,t);if(m.hold)mgRender();m.miss=false}}
})();
