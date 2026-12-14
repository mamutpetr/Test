/* =====================================================================
   «Чому бутерброд падає маслом донизу» — сцени.
   3D-кухня: 1 одиниця = 1 см (дядько ≈ 175 см, стіл 75 см).
   ===================================================================== */
const BREAD='#e3b56f',BUTTER='#f7d75a',WOOD='#c99a63',WOOD2='#a8794a',TILE='#f4ede0',WALL='#fbf3e4',CATC='#f2a65a',SAND='#f1d9a8',GREEN='#2e9e4f';
const KF={fog:[900,5000],fogA:.22},DS={fog:[6000,60000],fogA:.5,fogC:'#f7e7c8'};
function makeTR(pos=[0,0,0],yaw=0,pitch=0,roll=0,piv=[0,0,0],sc=1){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const rot=v=>{let[x,y,z]=v;let y1=y*cr-z*sr,z1=y*sr+z*cr;y=y1;z=z1;let x2=x*cp+y*sp,y2=-x*sp+y*cp;x=x2;y=y2;let x3=x*cy+z*sy,z3=-x*sy+z*cy;return[x3,y,z3]};
  return{p:P=>V3.add(V3.add(V3.mul(rot(V3.sub(P,piv)),sc),piv),pos),d:v=>V3.mul(rot(v),sc),n:rot,sc}}
function boxT(TR,x0,y0,z0,x1,y1,z1,o={}){
  const F=[[[x0,y0,z0],[x1-x0,0,0],[0,y1-y0,0],[0,0,-1],'front'],[[x1,y0,z1],[x0-x1,0,0],[0,y1-y0,0],[0,0,1],'back'],
    [[x0,y0,z1],[0,0,z0-z1],[0,y1-y0,0],[-1,0,0],'left'],[[x1,y0,z0],[0,0,z1-z0],[0,y1-y0,0],[1,0,0],'right'],
    [[x0,y1,z0],[x1-x0,0,0],[0,0,z1-z0],[0,1,0],'top'],[[x0,y0,z1],[x1-x0,0,0],[0,0,z0-z1],[0,-1,0],'bottom']];
  const vis=F.map(f=>{const O=TR.p(f[0]),U=TR.d(f[1]),Vv=TR.d(f[2]),n=TR.n(f[3]);return{O,U,V:Vv,n,name:f[4],z:zOf(V3.add(O,V3.mul(V3.add(U,Vv),.5)))}}).sort((a,b)=>b.z-a.z);
  for(const f of vis)face3(f.O,f.U,f.V,f.n,{...o,fill:(o.fills&&o.fills[f.name])||o.fill,key:(o.key||0)+f.name.length*13})}
const orb=(a,r,y,C=[0,0,0])=>[C[0]+Math.sin(a)*r,y,C[2]-Math.cos(a)*r];
const fovP=(f,t,t0,amt=.22,d=.5)=>f*(1-punch(t,t0,amt,d));
const stamp=(t,t0,txt,x,y,size,rot=-.12,c=RED)=>{const a=prog(t,t0,t0+.18);if(a<=0)return;const sc=lerp(2.6,1,easeOut(a));
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(sc,sc);ctx.globalAlpha*=a;ctx.font=`700 ${size}px Hand`;const w=ctx.measureText(txt).width+50;
  shape(rrP(-w/2,-size*.75,w,size*1.5,14),{fill:null,lw:7,stroke:c,key:7});T(txt,0,0,size,{c});ctx.restore()};
const popT=(t,t0,txt,x,y,size,o={})=>{const a=prog(t,t0,t0+.25);if(a<=0)return;T(txt,x,y,size,{...o,sc:back(a),a:Math.min(1,a*3)})};
const boxTxt=(t,t0,txt,x,y,size,o={})=>{const a=back(prog(t,t0,t0+.3));if(a<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(o.rot||0);ctx.scale(a,a);ctx.font=`700 ${size}px Hand`;
  const w=ctx.measureText(txt).width+48;shape(rrP(-w/2,-size*.8,w,size*1.6,14),{fill:o.box||'#fffaf0',lw:3.4,key:o.key||5});T(txt,0,0,size,{c:o.c||'#1c1c1c'});ctx.restore()};
function confetti(t,n=60,seed=3){const R=rng(seed);for(let i=0;i<n;i++){const x=R()*W,sp=150+R()*250,y=((R()*H+t*sp)%(H+100))-50,c=[RED,'#f0c040',BLUE,'#59c27a'][i%4];ctx.save();ctx.translate(x+Math.sin(t*3+i)*30,y);ctx.rotate(t*4+i);ctx.fillStyle=c;ctx.fillRect(-9,-5,18,10);ctx.restore()}}
function speedLines(t,n=30,col,seed=5){const R=rng(seed);for(let i=0;i<n;i++){const y=R()*H,L=200+R()*500,x=((R()*W*2-t*3000*(1+R()))%(W+L*2)+W+L*2)%(W+L*2)-L;withAlpha(.5,()=>line(x,y,x+L,y,{lw:2+R()*3,stroke:col||INK,amp:.3,key:i}))}}
function starsBg(seed=1,n=140){const R=rng(seed);for(let i=0;i<n;i++){const x=R()*W*1.6-W*.3,y=R()*H*1.6-H*.3,r=R()*2.4+.6;withAlpha(.4+.6*Math.abs(Math.sin(TNOW*2+i)),()=>dot(x,y,r,'#e6ebf2'))}}
function bonkStars(x,y,s,t){for(let i=0;i<5;i++){const a=t*4+i/5*TAU;shape(star(x+Math.cos(a)*60*s,y+Math.sin(a)*20*s,16*s,7*s,5,i),{fill:'#f0c040',lw:2.4,key:i})}}

/* ---------- 2D: бутерброд, кіт, предмети ---------- */
function toast2d(x,y,s,ang=0,o={}){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);const lw=LW/s,amp=AMP/s;
  shape(rrP(-60,-11,120,22,8),{fill:BREAD,lw,amp,key:o.key||81});if(!o.nobutter)shape(rrP(-54,-19,108,10,4),{fill:BUTTER,lw:lw*.8,amp,key:(o.key||81)+1});
  if(o.face){dot(-14,1,3.2);dot(14,1,3.2);if(o.face==='o')shape(circP(0,6,3.5,8),{lw:lw*.7,amp:0,key:3});else line(-5,7,5,7,{lw:lw*.7,amp:.2})}ctx.restore()}
function toastTop2d(x,y,s,o={}){ctx.save();ctx.translate(x,y);ctx.rotate(o.rot||0);ctx.scale(s,s);const lw=LW/s,amp=AMP/s;
  shape([[-50,-40],[-56,-56],[-40,-66],[0,-70],[40,-66],[56,-56],[50,-40],[50,40],[-50,40]],{fill:BREAD,lw,amp,key:91});
  if(!o.nobutter)shape([[-40,-34],[-44,-48],[0,-58],[44,-48],[40,-34],[40,30],[-40,30]],{fill:BUTTER,stroke:null,key:92});ctx.restore()}
function cat2d(x,y,s,o={}){ctx.save();ctx.translate(x,y);ctx.scale(s*(o.flip||1),s);if(o.rot)ctx.rotate(o.rot);const lw=LW/s,amp=AMP/s,k=o.key||70,F=o.fill||CATC;
  const tw=Math.sin(TNOW*3+k)*10;const tail=[[-55,-30],[-82,-58+tw],[-86,-96+tw],[-76,-112+tw]];
  shape(tail,{closed:false,lw:lw*7,amp,key:k,stroke:INK,fill:null});shape(tail,{closed:false,lw:lw*4.6,amp,key:k,stroke:F,fill:null});
  if(o.toast){ctx.save();ctx.translate(-8,-70);ctx.rotate(o.toastRot||0);toast2d(0,0,.75,0,{});ctx.restore();for(const tx of[-30,14])shape(rectP(tx,-84,10,40),{fill:'#c9d6e6',lw:lw*.7,amp,key:k+60+tx})}
  shape(ellP(-10,-38,52,28,0,22),{fill:F,lw,amp,key:k+1});
  for(const lx of[-40,-22,14,32]){const up=o.paw&&lx===32?o.paw:0;shape(capsule(lx,-22,lx+up*30,-4-up*40,7.5),{fill:F,lw,amp,key:k+2+lx})}
  for(let i=0;i<3;i++)line(-36+i*16,-62,-30+i*16,-46,{lw:lw*.9,amp,key:k+8+i});
  shape(circP(42,-70,27,18),{fill:F,lw,amp,key:k+3});shape([[22,-86],[24,-114],[42,-96]],{fill:F,lw,amp,key:k+4});shape([[46,-96],[64,-112],[64,-84]],{fill:F,lw,amp,key:k+5});
  if(o.angry){line(26,-84,40,-77,{lw:lw*1.1,amp,key:k+20});line(60,-84,48,-77,{lw:lw*1.1,amp,key:k+21});dot(35,-71,3.6);dot(52,-71,3.6)}
  else if(o.sleepy){line(29,-72,39,-72,{lw:lw,amp});line(47,-72,57,-72,{lw:lw,amp})}else{dot(36,-72,3.6);dot(52,-72,3.6)}
  shape([[41,-63],[49,-63],[45,-58]],{fill:'#e8848a',lw:lw*.6,amp:0,key:k+22});
  if(o.hiss)shape(ellP(45,-52,6,5,0,10),{fill:'#7a2f2f',lw:lw*.7,amp:0,key:k+23});
  for(const d of[-1,1]){line(58,-60,80,-62+d*6,{lw:lw*.6,amp,key:k+30+d});line(32,-60,10,-62+d*6,{lw:lw*.6,amp,key:k+32+d})}ctx.restore()}
function knife2d(x,y,s,ang){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);const lw=LW/s;shape(rrP(-70,-7,60,14,6),{fill:'#7a5a3a',lw,key:1});shape([[-10,-6],[70,-6],[80,0],[-10,6]],{fill:'#dfe6ee',lw,key:2});
  shape(ellP(60,-8,14,6,0,10),{fill:BUTTER,stroke:null,key:3});ctx.restore()}
function trophy2d(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);const lw=LW/s;
  shape(rectP(-50,-26,100,26),{fill:'#7a5a3a',lw,key:1});shape(rectP(-12,-62,24,36),{fill:'#d9a52a',lw,key:2});
  for(const d of[-1,1])shape(arcP(d*48,-122,22,d<0?Math.PI*.5:-Math.PI*.5,d<0?Math.PI*1.5:Math.PI*.5,12),{closed:false,fill:null,lw:lw*1.3,key:4+d});
  shape([[-56,-150],[56,-150],[42,-90],[16,-62],[-16,-62],[-42,-90]],{fill:'#f0c040',lw,key:3});line(-30,-140,-22,-96,{lw:lw*1.4,stroke:'rgba(255,255,255,.75)',key:8});
  ctx.save();ctx.translate(0,-166);ctx.rotate(-.06);toast2d(0,0,.85,0,{face:'calm'});ctx.restore();ctx.restore()}
function plate2d(x,y,s){shape(ellP(x,y,90*s,14*s,0,24),{fill:'#fff',key:5})}

/* ---------- 3D: кухня ---------- */
function room(t,o={}){
  poly3([[-1600,0,-1400],[1600,0,-1400],[1600,0,320],[-1600,0,320]],{fill:TILE,stroke:null});
  for(let x=-1580;x<=1580;x+=40)line3([x,.1,-1400],[x,.1,320],{lw:1.1,stroke:'#e2d6c2',amp:.3,key:x});
  for(let z=-1380;z<=320;z+=40)line3([-1600,.1,z],[1600,.1,z],{lw:1.1,stroke:'#e2d6c2',amp:.3,key:z});
  face3([-1600,0,320],[3200,0,0],[0,900,0],[0,0,-1],{fill:WALL,flat:true,key:3,both:true,stroke:null});
  line3([-1600,0,319],[1600,0,319],{lw:2.4,key:4});
  // вікно
  for(const wx of[60,-640]){const wy=120;poly3([[wx,wy,319],[wx+220,wy,319],[wx+220,wy+150,319],[wx,wy+150,319]],{fill:o.night?'#1c2333':'#cfe6ff',key:5});
  line3([wx+110,wy,318],[wx+110,wy+150,318],{lw:2.4,key:6});line3([wx,wy+75,318],[wx+220,wy+75,318],{lw:2.4,key:7});
  if(!o.night){const p=P3([wx+170,wy+115,330]);if(p)glow(p.x,p.y,60*p.s*3,'rgba(255,230,140,.9)',.6)}}
  // стійка з чайником
  qbox(-700,0,230,-380,90,318,{fill:'#e9e2d6',key:9});qbox(-700,90,226,-376,94,318,{fill:'#d8cfc0',key:10});
  qcyl([-470,94,272],[-470,122,272],15,{fill:'#d9534f',key:11});
  q([-470,140,272],()=>{const p=P3([-470,124,272]);if(p&&o.steam)for(let i=0;i<3;i++){const a=((t*.6+i/3)%1);withAlpha(1-a,()=>shape(scallop(p.x+Math.sin(t*2+i)*10*p.s,p.y-(20+a*90)*p.s,(8+a*14)*p.s,(8+a*14)*p.s,5,.25,i),{fill:'#fff',lw:2,key:i}))}});
}
function table3(o={}){const y=o.y||75,x0=o.x0||-70,x1=o.x1||70,z0=-40,z1=40,lg=o.leg||4;
  qbox(x0,y-4,z0,x1,y,z1,{fill:WOOD,key:21});for(const[x,z]of[[x0+6,z0+6],[x1-6,z0+6],[x0+6,z1-6],[x1-6,z1-6]])qbox(x-lg/2,0,z-lg/2,x+lg/2,y-4,z+lg/2,{fill:WOOD2,key:22+x})}
function toast3(P,ang=0,o={}){const TR=makeTR(P,o.yaw||0,ang,o.roll||0,[0,0,0],o.sc||1);
  q(V3.add(P,[0,0,o.dz||0]),()=>{const gh=o.a!==undefined&&o.a<.5?{stroke:null}:{};if(!gh.stroke&&gh.stroke!==null&&P[1]<72&&P[1]>1.5)shadow3([P[0],0,P[2]],8*(o.sc||1),.2*(1-P[1]/330));const draw=()=>{if(o.plate)poly3(circ3([o.plate[0],75.3,o.plate[2]],11,'y',20),{fill:'#fbfbfb',key:2,lw:1.6});const zb=zOf(TR.p([0,0,0])),zu=zOf(TR.p([0,1,0]));
    const bread=()=>boxT(TR,-6,-.7,-5.5,6,.7,5.5,{...gh,fill:BREAD,key:(o.key||11),fills:{top:'#e9c286',bottom:'#d9a55c'}});const but=()=>{if(!o.nobutter)boxT(TR,-5.2,.7,-4.7,5.2,1.1,4.7,{...gh,fill:BUTTER,key:(o.key||11)+3})};
    if(zu>zb){but();bread()}else{bread();but()}};if(o.a!==undefined)withAlpha(o.a,draw);else draw()})}
function puddle(P,r,t0,t){const a=easeOut(prog(t,t0,t0+.25));if(a<=0)return;poly3(circ3([P[0],P[1]+.15,P[2]],r*a,'y',18),{fill:BUTTER,stroke:null,key:4});
  for(let i=0;i<6;i++){const an=i/6*TAU+.3,d=r*1.6*a;poly3(circ3([P[0]+Math.cos(an)*d,P[1]+.15,P[2]+Math.sin(an)*d],r*.18*a,'y',8),{fill:BUTTER,stroke:null,key:i})}}
// падіння з краю столу: tau — «фізичний» час (с) після відриву
function fallPose(tau,o={}){const Hh=o.H||75,g=980,tf=Math.sqrt(2*(Hh-1)/g),w=(o.turns===undefined?.5:o.turns)*TAU/tf,vx=o.vx===undefined?28:o.vx,x0=(o.edge||70)+4;
  if(tau<=0)return{P:[x0,Hh+.75,0],a:0,land:false,tf};const tc=Math.min(tau,tf);
  return{P:[x0+vx*tc,Math.max(.75,Hh+.75-.5*g*tc*tc),0],a:w*tc,land:tau>=tf,tf}}
function slide(t,t0,t1,xa,xb,y=75.75){const u=sstep(prog(t,t0,t1));return[lerp(xa,xb,u),y,0]}
function man3t(P,s,o){man3(P,s,o)}
function cat3(P,s,o={}){bb(P,(sc)=>cat2d(0,0,sc*s,o),{dz:o.dz||0})}
function ruler3(x,y0,y1,z){line3([x,y0,z],[x,y1,z],{lw:3,stroke:RED,key:1});for(let y=y0;y<=y1;y+=5)line3([x-(y%25?2:5),y,z],[x+(y%25?2:5),y,z],{lw:1.6,stroke:RED,key:y})}
function angleArc(P,ang,R){const pts=[];for(let i=0;i<=24;i++){const a=ang*i/24;pts.push([P[0]+Math.sin(a)*R,P[1]+Math.cos(a)*R,P[2]])}line3s(pts,{lw:3,stroke:RED,key:2})}

/* ---------- 3D: пустеля і ракетні санчата ---------- */
function desert(cx){poly3([[cx-20000,0,-20000],[cx+20000,0,-20000],[cx+20000,0,20000],[cx-20000,0,20000]],{fill:SAND,stroke:null});
  for(let i=0;i<5;i++){const X=cx+(i-2)*9000-((cx/3)%9000);poly3([[X-6000,0,30000],[X,3500+i%2*1500,30000],[X+6000,0,30000]],{fill:'#e6c58f',key:i})}
  groundMarks(9,cx-6000,cx+6000,-4000,6000,60,0,{lw:2,stroke:'#d8b57a',far:20000});
  const s0=Math.floor((cx-6000)/150)*150;for(let x=s0;x<cx+9000;x+=150)line3([x,1,-80],[x,1,80],{lw:2.4,stroke:'#8a6a4a',key:x});
  for(const z of[-60,60])line3([cx-8000,4,z],[cx+12000,4,z],{lw:3,stroke:'#555',key:z})}
function sled3(X,t,o={}){const TR=makeTR([X,8,0]);
  q([X,60,0],()=>{boxT(TR,-120,0,-70,120,40,70,{fill:'#c9d6e6',key:31});boxT(TR,-90,40,-40,-30,140,40,{fill:'#9fb3c8',key:32});
    if(o.rocket!==false){cyl3(TR.p([-130,55,0]),TR.p([-300,55,0]),30,{fill:'#e0e0e0',key:33});
      if(o.flame>0){for(let i=0;i<5;i++){const p=P3(TR.p([-310-i*40*o.flame-Math.random()*0,55,0]));if(p)withAlpha(.85-i*.15,()=>shape(scallop(p.x,p.y,(40-i*5)*p.s*o.flame,(26-i*3)*p.s*o.flame,6,.3,i+Math.floor(t*20)),{fill:i<2?'#fff2a8':'#ff9a3c',stroke:null,key:i}))}}}
    if(o.sensor){for(const[sx,sy]of[[-60,150],[40,60]]){const p=P3(TR.p([sx,sy,-75]));if(p){ctx.save();ctx.translate(p.x,p.y);const s=p.s;shape(rectP(-16*s,-12*s,32*s,24*s),{fill:'#f0c040',lw:2.4,key:sx});
      const ar=o.sensor<0?Math.PI:0;arrowHead(Math.cos(ar)*12*s,0,ar,9*s,{lw:2.4,stroke:RED});line(-Math.cos(ar)*10*s,0,Math.cos(ar)*12*s,0,{lw:2.4,stroke:RED});ctx.restore()}}}})
  uncle3(TR.p([-60,40,0]),.85,{face:o.face||'calm',aL:o.aL===undefined?2.6:o.aL,aR:o.aR===undefined?2.6:o.aR,rot:o.rot||0,headRef:false,dz:-40})}

/* ---------- іконки карток ---------- */
function icon(id,lt,cx,cy){const a=back(prog(lt,.1,.45));
  if(id==='i1'){toast2d(cx,cy+40,1.3,Math.PI,{});line(cx-200,cy+60,cx+200,cy+60,{lw:3});T('маслом',cx-120,cy-80,40);arrowHead(cx+60,cy-30,Math.PI/2,26,{lw:4,stroke:RED});line(cx+60,cy-110,cx+60,cy-30,{lw:4,stroke:RED})}
  if(id==='i2'){T('карма',cx-90,cy-50,56,{c:GREY});line(cx-170,cy-50,cx-10,cy-50,{lw:5,stroke:RED});T('фізика',cx+40,cy+50,64,{c:GREEN,rot:-.05});T('✓',cx+170,cy+40,64,{c:GREEN})}
  if(id==='i3'){T('1995',cx,cy-20,120*a,{c:RED});T('Р. Метьюз, фізик',cx,cy+90,38)}
  if(id==='i4'){shape(arcP(cx,cy+30,110,Math.PI,TAU,20),{closed:false,lw:4,stroke:RED});arrowHead(cx+110,cy+30,Math.PI/2,20,{lw:4,stroke:RED});toast2d(cx-110,cy+30,.7,0);toast2d(cx+110,cy+90,.7,Math.PI);T('½ оберта',cx,cy-110,54)}
  if(id==='i5'){line(cx-60,cy+120,cx-60,cy-130,{lw:4,stroke:RED});for(let i=0;i<=6;i++)line(cx-75,cy+120-i*42,cx-45,cy+120-i*42,{lw:3,stroke:RED,key:i});T('3 м',cx+60,cy,90,{c:RED})}
  if(id==='i6'){shape(circP(cx,cy+20,80,20),{key:3});shape(scallop(cx+20,cy-70,34,22,5,.3,2),{fill:'#f3b0a8',key:4});bonkStars(cx,cy-110,1.2,lt);T('бонк',cx+140,cy+100,48,{c:RED})}
  if(id==='i7'){trophy2d(cx,cy+140,1.05);T('Шнобель',cx+140,cy-100,44,{c:RED,rot:.1})}
  if(id==='i8'){const p=.62*prog(lt,.2,1.2);ctx.save();ctx.beginPath();ctx.moveTo(cx-60,cy);ctx.arc(cx-60,cy,110,-Math.PI/2,-Math.PI/2+p*TAU);ctx.closePath();ctx.fillStyle=BUTTER;ctx.fill();ctx.restore();
    shape(circP(cx-60,cy,110,30),{fill:null,lw:4,key:2});T(Math.round(p*100)+'%',cx+130,cy-20,72,{c:RED});T('маслом ↓',cx+130,cy+50,36)}
  if(id==='i9'){shape(rectP(cx-120,cy-130,240,260),{fill:'#f6e3c4',key:1});T('ЗАКОН',cx,cy-60,56);T('МЕРФІ',cx,cy+10,64,{c:RED});T('1949',cx,cy+90,40,{c:GREY})}
  if(id==='i10'){line(cx-200,cy+80,cx+200,cy+80,{lw:4});shape(rectP(cx-60+lt*20%40,cy+20,120,50),{fill:'#c9d6e6',key:1});shape(scallop(cx-100+lt*20%40,cy+45,40,20,6,.3,Math.floor(lt*10)),{fill:'#ff9a3c',stroke:null,key:2});T('санчата',cx,cy-90,52)}
  if(id==='i11'){gauge(cx,cy+60,150,0,{lw:3});T('0',cx,cy-30,80,{c:RED})}
  if(id==='i12'){shape(rectP(cx-150,cy-110,300,220),{fill:'#fffaf0',key:1});T('«все піде',cx,cy-40,48);T('по пизді»',cx,cy+30,56,{c:RED});T('— офіційно',cx+40,cy+90,32,{c:GREY})}
  if(id==='i13'){cat2d(cx-20,cy+110,1.2,{toast:true});T('∞ кВт',cx+150,cy-90,46,{c:GREEN})}
  if(id==='i14'){toast2d(cx+60,cy-20,1.0,-.2+Math.sin(lt*3)*.05);shape(capsule(cx-200,cy+60,cx-60,cy,22),{fill:'#f6d2b8',key:3});line(cx+150,cy-80,cx+200,cy-120,{lw:4,stroke:RED});arrowHead(cx+200,cy-120,-.7,24,{lw:4,stroke:RED});T('штовхни',cx,cy+110,46)}
  if(id==='i15'){const L=['стіл короткий','ти короткий','масло — знизу'];L.forEach((s,i)=>{if(lt>.3+i*.9){T('✓',cx-170,cy-80+i*80,48,{c:GREEN});T(s,cx+20,cy-80+i*80,44)}})}
}

/* =================== МОНТАЖНИЙ ЛИСТ =================== */
const KITCHEN=(o={})=>(t)=>{room(t,o)};
const UNC=[-110,0,-15];
function kitchenScene(t,fn,o={}){room(t,o);qBegin();table3(o.table);if(fn)fn();qFlush()}
const L1fall=LT.L1+6.6; // відрив бутерброда (за таймінгом «і він уже на підлозі»)
const SLOW1=.12; // уповільнення падіння в першій сцені

SHOTS.push(
 /* ---- L1: ранок ---- */
 {a:0,b:K_.FLOOR-1.25,d3:1,whipOut:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...KF,p:V3.lerp([-420,260,-620],[-90,190,-470],u),tg:V3.lerp([-80,110,60],[-20,100,0],u),fov:52,roll:lerp(-.04,.01,u)}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{const turn=t>LT.L1+4.6;
    uncle3(UNC,1.06,{face:turn?'calm':'smile',flip:turn?-1:1,aR:turn?.3:1.2+.25*Math.sin(t*9),aL:.3,look:turn?-1:1});
    const P=t<LT.L1+5.3?[10,76,-10]:slide(t,LT.L1+5.3,L1fall,10,74,76);P[2]=-10;toast3(P,0,{plate:[10,0,-10],dz:-25,sc:1.3});
    if(!turn){bb([-20,105,-12],(s)=>knife2d(0,0,s*.4,-.4+.25*Math.sin(t*9)),{dz:-30})}
    if(t>LT.L1+4.3){const cj=prog(t,LT.L1+4.3,LT.L1+4.75);cat3([lerp(-60,-12,cj),75*easeOut(cj)+28*Math.sin(Math.PI*cj),24],.32,{paw:prog(t,LT.L1+5.0,LT.L1+5.4)*(1-prog(t,LT.L1+6.0,LT.L1+6.4))})}
  },{steam:true}),
  post:(lt,d,t)=>{popT(t,LT.L1+2.2,'як у рекламі ✨',1250,980,58,{c:'#1c1c1c'});if(t>LT.L1+5.3)popT(t,LT.L1+5.3,'?',1450,600,120,{c:RED})}},
 {a:K_.FLOOR-1.25,b:S_.L2,d3:1,whipIn:[1500,0],whipOut:[0,-1500],shake:(lt,t)=>t>K_.FLOOR?14*Math.exp(-(t-K_.FLOOR)*4):0,
  cam:(lt,d,t)=>{const u=ease(lt/d);return{...KF,p:V3.lerp([220,115,-170],[190,65,-130],u),tg:V3.lerp([88,38,0],[95,5,0],u),fov:fovP(46,t,K_.DOWN,.25,.4),roll:lerp(.08,-.02,u)}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{const tau=(t-(K_.FLOOR-1.25))*.35;const F=fallPose(tau);
    for(let g=1;g<=4;g++){const G=fallPose(tau-g*.035);if(tau-g*.035>0&&!G.land)toast3(G.P,G.a,{a:.18,key:20+g})}
    toast3(F.P,F.a,{});if(F.land)q([120,0,0],()=>puddle([F.P[0],0,0],8,(K_.FLOOR-1.25)+F.tf/.35,t));
    cat3([30,75,15],.45,{sleepy:t>K_.DOWN})}),
  post:(lt,d,t)=>{stamp(t,K_.DOWN,'МАСЛОМ ДОНИЗУ',960,870,84,-.08);popT(t,K_.DOWN+.9,'звісно.',1500,980,58,{c:'#1c1c1c'})}},

 /* ---- L2: карма / фізика ---- */
 {a:S_.L2,b:K_.PHYS-.25,dark:true,whipIn:[0,-1500],cam:(lt,d)=>camPath([[0,K(960,560,.9,-.03)],[1,K(960,600,1.15,.02)]],lt/d),
  draw:(lt,d,t)=>{starsBg(3);const R=rng(9);for(let i=0;i<5;i++){const x=R()*W,y=R()*H;shape(circP(x,y,20+R()*40,18),{fill:['#3a4a7a','#7a3a4a','#4a7a5a'][i%3],key:i})}
    // Всесвіт-галактика з обличчям
    ctx.save();ctx.translate(960,470);ctx.rotate(t*.15);for(let i=0;i<3;i++){const pts=[];for(let k=0;k<40;k++){const a=k/40*4+i*TAU/3,r=40+k*9;pts.push([Math.cos(a)*r,Math.sin(a)*r*.6])}shape(pts,{closed:false,lw:5,stroke:'#b9a6ff',key:i})}ctx.restore();
    glow(960,470,260,'rgba(185,166,255,.5)',.7);const an=t>K_.KARMA?1:0;
    line(900,430,940,445+an*10,{lw:6,stroke:'#e6ebf2'});line(1020,430,980,445+an*10,{lw:6,stroke:'#e6ebf2'});dot(925,465,9,'#e6ebf2');dot(995,465,9,'#e6ebf2');shape(arcP(960,530,40,-2.6,-.55,10),{closed:false,lw:6,stroke:'#e6ebf2'});
    // маленька планетка з дядьком і бутербродом
    shape(circP(960,980,120,30),{fill:'#4a7a5a',key:7});uncle(960,862,.55,{face:'worry',aL:.4,aR:.4});toast2d(1040,858,.25,Math.PI,{});},
  post:(lt,d,t)=>{popT(t,K_.KARMA,'карма?',1350,720,90,{c:'#ffd98a',rot:.08});popT(t,K_.KARMA+1.3,'Всесвіт тебе ненавидить',560,760,56,{c:'#e6ebf2',rot:-.05})}},
 {a:K_.PHYS-.25,b:S_.L3,whipOut:[1500,0],shake:(lt,t)=>t>K_.PHYS?16*Math.exp(-(t-K_.PHYS)*4):0,cam:(lt,d,t)=>{const c=camPath([[0,K(960,600,1.25,.03)],[1,K(960,560,.95,-.02)]],lt/d);c.z*=1+punch(t,K_.PHYS,.15,.4);return c},
  draw:(lt,d,t)=>{shape(rectP(140,330,1640,700),{fill:'#2f4a3a',key:1,lw:6});const F=['h = 75 см','g = 9,8 м/с²','t = √(2h/g)','θ = ω·t','ω ≈ 8 рад/с','θ(t) ≈ π','F = ma','масло ⊥ підлога'];
    F.forEach((s,i)=>{const t0=K_.PHYS-.1+i*.35;const a=prog(t,t0,t0+.25);if(a>0)T(s,300+(i%4)*420,450+Math.floor(i/4)*130+(i%2)*30,54,{c:'#e6f2e6',a,rot:h(i,2)*.06})});
    // діаграма на дошці
    line(450,800,900,800,{lw:4,stroke:'#e6f2e6'});line(880,800,880,980,{lw:3,stroke:'#e6f2e6'});const u=(lt*.5)%1;const x=880+u*90,y=800+u*u*180;
    ctx.save();ctx.translate(x,y);toast2d(0,0,.6,u*Math.PI,{});ctx.restore();shape(arcP(880,800,120,0,u*Math.PI*.8+.01,12),{closed:false,lw:3,stroke:'#ffd98a'});
    uncle(1500,980,1.05,{face:'calm',aR:2.2+.2*Math.sin(t*4),aL:.3,glasses:true})},
  post:(lt,d,t)=>{stamp(t,K_.PHYS,'ФІЗИКА',1180,880,96,-.1);popT(t,K_.PHYS+2.4,'але науково',1500,1020,50,{c:'#1c1c1c'})}},

 /* ---- L3: Метьюз ---- */
 {a:S_.L3,b:K_.TOAST3-.3,whipIn:[1500,0],shake:(lt,t)=>{const s=LT.L3+.4;return t>s?20*Math.exp(-(t-s)*5):0},cam:(lt,d)=>camPath([[0,K(960,520,1.3,-.03)],[.25,K(960,560,1.0,0)],[1,K(1060,600,1.12,.02)]],lt/d),
  draw:(lt,d,t)=>{const a=prog(t,LT.L3+.2,LT.L3+.45);T('1995',960,520,lerp(600,260,easeOut(a)),{c:rgba(RED,.18),a:a});
    uncle(780,900,2.0,{face:'calm',aR:1.2+.4*Math.sin(t*6),aL:.3,glasses:true,mustache:false,tie:false});
    shape(rectP(500,800,920,40),{fill:WOOD,key:1});shape(rectP(540,840,840,240),{fill:'#c99a62',key:13});
    for(let i=0;i<6;i++)toast2d(1150+(i%3)*8,790-i*24,.9,h(i,1)*.05,{});
    shape(rectP(1250,690,130,100),{fill:'#e6e6e6',key:9});for(let i=0;i<9;i++)shape(rectP(1262+(i%3)*38,712+Math.floor(i/3)*24,28,18),{fill:'#fff',lw:2,key:i});
    if(t>K_.DIPL){const p=back(prog(t,K_.DIPL,K_.DIPL+.35));ctx.save();ctx.translate(560,560);ctx.rotate(-.06);ctx.scale(p,p);shape(rectP(-150,-100,300,200),{fill:'#fffaf0',key:11,lw:5});T('ДИПЛОМ',0,-40,48);T('фізик',0,20,36,{c:GREY});shape(circP(90,60,26,14),{fill:RED,key:12});ctx.restore()}},
  post:(lt,d,t)=>{boxTxt(t,LT.L3+1.6,'Роберт Метьюз, фізик',1420,470,50);popT(t,LT.L3+5.6,'дорослий чоловік',1500,1010,52)}},
 {a:K_.TOAST3-.3,b:S_.L4,whipOut:[0,1500],cam:(lt,d)=>camPath([[0,K(1050,800,1.4,.03)],[1,K(1000,760,1.22,-.02)]],lt/d),
  draw:(lt,d,t)=>{const n=Math.floor(Math.pow(prog(t,K_.TOAST3,S_.L4),1.3)*60);
    for(let i=0;i<n;i++){const col=i%8,row=Math.floor(i/8);toast2d(560+col*115+(row%2)*30,1000-row*28,.85,h(i,3)*.08,{key:i})}
    uncle(1500,1000,1.5,{face:'calm',aR:1.8+.5*Math.sin(t*12),aL:.3,glasses:true,mustache:false,tie:false});shape(rectP(1580,780,90,120),{fill:'#fffaf0',key:3});for(let i=0;i<4;i++)line(1595,805+i*24,1655,805+i*24,{lw:2,key:i})},
  post:(lt,d,t)=>{const n=Math.floor(Math.pow(prog(t,K_.TOAST3,S_.L4),1.3)*60);boxTxt(t,K_.TOAST3,'пораховано бутербродів: '+n,1050,470,56,{c:RED})}},

 /* ---- L4: пів оберта ---- */
 {a:S_.L4,b:K_.HALF-2.0,d3:1,whipIn:[0,1500],cam:(lt,d)=>{const u=ease(lt/d);return{...KF,p:V3.lerp([60,110,-210],[85,80,-175],u),tg:V3.lerp([70,80,0],[80,50,0],u),fov:48,roll:0}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{const t0=K_.SLIDE-.2,t1=t0+1.6,slow=.075;const tau=(t-t1)*slow;
    const F=tau<=0?{P:slide(t,t0,t1,20,72),a:prog(t,t1-.5,t1)*.15}:fallPose(tau);
    if(tau>0)for(let g=1;g<=8;g++){const G=fallPose(tau-g*.04);if(tau-g*.04>0)toast3(G.P,G.a,{a:.16,key:30+g})}
    toast3(F.P,F.a,{});q([58,40,-46],()=>ruler3(56,0,75,-46));if(tau>0)q([74,76,0],()=>angleArc([74,76,0],F.a,18))}),
  post:(lt,d,t)=>{boxTxt(t,LT.L4+3.0,'стіл: 75 см',520,560,58,{c:RED});const tau=(t-(K_.SLIDE+1.4))*.075;if(tau>0){const F=fallPose(tau);T('θ = '+Math.round(F.a*180/Math.PI)+'°',1350,560,72,{c:RED})}}},
 {a:K_.HALF-2.0,b:S_.L5,d3:1,whipOut:[1500,0],shake:(lt,t)=>t>K_.ARR?16*Math.exp(-(t-K_.ARR)*4):0,cam:(lt,d,t)=>{const u=ease(lt/d);return{...KF,p:orb(lerp(.3,1.2,u),lerp(170,140,u),lerp(80,55,u),[90,30,0]),tg:[92,35,0],fov:fovP(50,t,K_.HALF,.2,.5),roll:lerp(.05,-.03,u)}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{for(let g=0;g<=6;g++){const G=fallPose(g/6*fallPose(0).tf);toast3(G.P,G.a,{a:g===6?1:.22,key:40+g})}
    const tl=fallPose(1);if(t>K_.ARR-.2)q([90,0,0],()=>puddle([tl.P[0],0,0],8,K_.ARR-.2,t))}),
  post:(lt,d,t)=>{stamp(t,K_.HALF,'½ ОБЕРТА',1250,640,96,-.08);stamp(t,K_.ARR,'ПРИЇХАЛИ',700,900,84,.06)}},

 /* ---- L5: стіл на 3 метри ---- */
 {a:S_.L5,b:K_.TALL-.2,d3:1,whipIn:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...KF,fog:[2000,9000],p:V3.lerp([380,280,-560],[360,240,-500],u),tg:V3.lerp([60,270,0],[70,230,0],u),fov:56,roll:lerp(.05,0,u)}},
  draw:(lt,d,t)=>{room(t);qBegin();table3({y:300,leg:8});const t0=S_.L5+1.4,tau=(t-t0)*.16;const F=fallPose(tau,{H:300,turns:1});
    if(tau>0)for(let g=1;g<=10;g++){const G=fallPose(tau-g*.05,{H:300,turns:1});if(tau-g*.05>0)toast3(G.P,G.a,{a:.16,key:50+g,sc:3})}
    toast3(F.P,F.a,{sc:3});q([-60,150,-41],()=>ruler3(-62,0,300,-41));uncle3([-150,0,10],1.06,{face:'o',look:1,aL:.3,aR:.3});qFlush()},
  post:(lt,d,t)=>{boxTxt(t,LT.L5+1.0,'стіл: 3 метри',560,560,58,{c:RED});const F=fallPose((t-(S_.L5+1.4))*.16,{H:300,turns:1});if(F.land)stamp(t,S_.L5+1.4+F.tf/.16,'МАСЛОМ ДОГОРИ ✓',1250,900,72,-.06,GREEN)}},
 {a:K_.TALL-.2,b:S_.L6,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{...KF,fog:[2000,9000],p:V3.lerp([0,290,-920],[-40,300,-860],u),tg:[10,215,0],fov:58,roll:-.02}},
  draw:(lt,d,t)=>{room(t);qBegin();table3({y:300,leg:8});uncle3([-120,0,20],1.9,{face:'calm',aL:.3,aR:1.4});toast3([20,302,0],0,{sc:2.2});uncle3([150,0,-40],1.06,{face:'o',aL:.3,aR:.3});qFlush()},
  post:(lt,d,t)=>{boxTxt(t,K_.TALL+.6,'людина: 3 метри',1350,470,56,{c:RED})}},

 /* ---- L6: бонк і короткі люди ---- */
 {a:S_.L6,b:K_.SHORT-.3,d3:1,whipIn:[0,1500],shake:(lt,t)=>t>K_.BONK+.5?24*Math.exp(-(t-K_.BONK-.5)*4):0,cam:(lt,d)=>{const u=ease(lt/d);return{...KF,fog:[2000,9000],p:V3.lerp([200,330,-960],[240,230,-860],u),tg:V3.lerp([0,240,0],[40,120,0],u),fov:58,roll:lerp(-.03,.06,u)}},
  draw:(lt,d,t)=>{room(t);qBegin();table3({y:300,leg:8});const f=easeIn(prog(t,LT.L6+.6,K_.BONK+.5));uncle3([-120,0,20],1.9,{face:f>0?'o':'calm',rot:f*1.5,aL:2.6,aR:2.6});qFlush()},
  post:(lt,d,t)=>{if(t>K_.BONK+.5){stamp(t,K_.BONK+.5,'БОНК',1300,600,120,.1);bonkStars(1300,420,1.8,t)}}},
 {a:K_.SHORT-.3,b:S_.L7,dark:true,whipOut:[1500,0],cam:(lt,d)=>camPath([[0,K(960,560,1.0,.02)],[1,K(960,620,1.15,-.02)]],lt/d),
  draw:(lt,d,t)=>{starsBg(5);const sq=easeOut(prog(t,K_.SHORT+.4,K_.SHORT+1.6));
    // рука Всесвіту
    const sy=lerp(1.8,1,sq),headT=1000-230*sy;const hy=lerp(-560,headT-58,easeOut(prog(t,K_.SHORT,K_.SHORT+.4)));shape(rrP(860,hy-500,200,500,40),{fill:'#b9a6ff',key:1});for(let i=0;i<4;i++)shape(capsule(880+i*48,hy-20,880+i*48,hy+40,22),{fill:'#b9a6ff',key:2+i});
    ctx.save();ctx.translate(960,1000);ctx.scale(1,sy);uncle(0,0,1.8,{face:'worry',aL:.6,aR:.6});ctx.restore();
    line(700,1000,1220,1000,{lw:4,stroke:'#e6ebf2'});toast2d(1250,985,.7,Math.PI,{})},
  post:(lt,d,t)=>{stamp(t,K_.SHORT+1.2,'КОРОТКИМИ',1400,700,84,-.08,'#ffd98a');popT(t,K_.SHORT+2.2,'щоб масло падало вниз',600,880,54,{c:'#e6ebf2'})}},

 /* ---- L7: Шнобелівка ---- */
 {a:S_.L7,b:S_.L8,whipIn:[1500,0],cam:(lt,d,t)=>{const c=camPath([[0,K(960,600,1.25,-.03)],[1,K(960,580,.95,.02)]],lt/d);c.z*=1+punch(t,K_.IG,.1,.4);return c},
  draw:(lt,d,t)=>{ctx.fillStyle='#3a1f2a';ctx.fillRect(0,0,W,H);for(let i=0;i<14;i++)shape(rectP(i*140-20,0,110,1080),{fill:i%2?'#6a2232':'#7a2a3c',stroke:null,key:i});
    glow(960,620,520,'rgba(255,240,190,.8)',.55);shape(rectP(300,880,1320,200),{fill:WOOD2,key:3});
    uncle(820,880,1.6,{face:'smile',aR:2.9,aL:.3,glasses:true,mustache:false,tie:false});trophy2d(872,612,.85+.03*Math.sin(t*4));
    for(let i=0;i<10;i++){const x=200+i*170;shape(circP(x,1060,40,14),{fill:'#2a1820',stroke:'#e6ebf2',key:i});line(x-30,1020-Math.abs(Math.sin(t*10+i))*30,x-10,1040,{lw:4,stroke:'#e6ebf2',key:i})}
    confetti(t,70,4)},
  post:(lt,d,t)=>{boxTxt(t,LT.L7+.6,'ШНОБЕЛІВСЬКА ПРЕМІЯ',1250,560,62,{c:RED});popT(t,K_.IG+.9,'є така',1450,980,58,{c:'#ffd98a'})}},

 /* ---- L8: 10 000 бутербродів ---- */
 {a:S_.L8,b:K_.PCT-.3,d3:1,whipOut:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...KF,fog:[2500,12000],p:orb(lerp(-.6,.3,u),lerp(1300,1000,u),lerp(520,380,u),[0,0,200]),tg:[0,100,200],fov:52,roll:.02}},
  draw:(lt,d,t)=>{room(t,{});qBegin();const R=rng(5);for(let i=0;i<20;i++){const x=((i%5)-2)*240+(R()-.5)*30,z=Math.floor(i/5)*190-40+(R()-.5)*30,ph=((t-S_.L8)*.8+R())%1;
      qbox(x-40,71,z-30,x+40,75,z+30,{fill:WOOD,key:i});for(const dx of[-34,34])qbox(x+dx-2,0,z-2,x+dx+2,71,z+2,{fill:WOOD2,key:i+dx});
      man3([x-70,0,z],.62,{face:'smile',aR:1.6,aL:.3,key:i});const F=fallPose(ph*.5,{edge:x+40});toast3([F.P[0],F.P[1],z],F.a,{key:60+i,sc:1.6})}
    qFlush()},
  post:(lt,d,t)=>{const n=Math.min(9821,Math.floor(Math.pow(prog(t,K_.KIDS,K_.PCT-.3),.8)*9821));boxTxt(t,K_.KIDS,'впущено: '+n.toLocaleString('uk-UA'),1350,470,62,{c:RED});popT(t,K_.KIDS+.4,'школярі по всій Британії',620,980,52)}},
 {a:K_.PCT-.3,b:K_.HUNGRY-.3,cam:(lt,d,t)=>{const c=camPath([[0,K(960,600,1.2,.03)],[1,K(960,560,1.0,-.01)]],lt/d);c.z*=1+punch(t,K_.PCT,.1,.4);return c},
  draw:(lt,d,t)=>{const p=.62*easeOut(prog(t,K_.PCT,K_.PCT+1.4));ctx.save();ctx.beginPath();ctx.moveTo(800,640);ctx.arc(800,640,300,-Math.PI/2,-Math.PI/2+p*TAU);ctx.closePath();ctx.fillStyle=BUTTER;ctx.fill();ctx.restore();
    ctx.save();ctx.beginPath();ctx.moveTo(800,640);ctx.arc(800,640,300,-Math.PI/2+p*TAU,-Math.PI/2+TAU);ctx.closePath();ctx.fillStyle='#f3e5cc';ctx.fill();ctx.restore();shape(circP(800,640,300,40),{fill:null,lw:5,key:1});
    T(Math.round(p*100)+'%',1300,560,180,{c:RED});T('маслом донизу',1300,720,64);toast2d(1300,860,1.2,Math.PI,{})},
  post:()=>{}},
 {a:K_.HUNGRY-.3,b:S_.L9,cam:(lt,d)=>camPath([[0,K(960,620,1.0,0)],[1,K(1000,660,1.2,.03)]],lt/d),
  draw:(lt,d,t)=>{for(let i=0;i<70;i++){const c=i%14,r=Math.floor(i/14);toast2d(300+c*90+(r%2)*40,1040-r*34-Math.abs(c-7)*6,.8,Math.PI+h(i,2)*.2,{key:i})}
    for(let i=0;i<5;i++){const x=420+i*270;uncle(x,880-Math.abs(i-2)*10,.9,{face:'worry',aL:.5,aR:.5,mustache:false,tie:false,glasses:false,key:i*7});}},
  post:(lt,d,t)=>{popT(t,K_.HUNGRY+.3,'ніхто не поснідав',960,480,72,{c:RED})}},

 /* ---- L9: закон Мерфі ---- */
 {a:S_.L9,b:K_.MUR-.3,whipIn:[0,1500],cam:(lt,d)=>camPath([[0,K(960,600,.85,-.03)],[1,K(960,620,1.15,.02)]],lt/d),
  draw:(lt,d,t)=>{const op=easeOut(prog(t,LT.L9+.3,LT.L9+1.2));shape(rectP(560,380,800,620),{fill:'#c0392b',key:1,lw:5});
    ctx.save();ctx.translate(960,690);ctx.scale(lerp(1,.05,op),1);shape(rectP(-400,-310,800,620),{fill:'#a33224',key:2,lw:5});if(op<.5){T('ЗАКОН',0,-80,110,{c:'#ffd98a'});T('МЕРФІ',0,60,120,{c:'#ffd98a'})}ctx.restore();
    if(op>.6){shape(rectP(600,410,720,560),{fill:'#fffaf0',key:3});const q='Якщо щось може піти не так —',q2='воно піде не так.';const n=Math.floor(prog(t,K_.LAW,K_.LAW+2.2)*(q.length+q2.length));
      T(q.slice(0,n),960,600,48);if(n>q.length)T(q2.slice(0,n-q.length),960,690,60,{c:RED})}},
  post:()=>{}},
 {a:K_.MUR-.3,b:S_.L10,cam:(lt,d)=>camPath([[0,K(960,560,1.15,.02)],[1,K(960,600,.95,-.02)]],lt/d),
  draw:(lt,d,t)=>{ctx.fillStyle='#f7e7c8';ctx.fillRect(-200,-200,W+400,H+400);shape([[0,800],[300,620],[600,800]],{fill:'#e6c58f',key:1});shape([[500,800],[950,560],[1400,800]],{fill:'#e0bd83',key:2});shape([[1200,800],[1600,640],[2000,800]],{fill:'#e6c58f',key:3});
    shape(rectP(-100,790,2120,400),{fill:SAND,key:4});const CC='#7fb069';shape(capsule(1380,800,1380,600,26),{fill:CC,key:21});shape(capsule(1380,700,1330,700,16),{fill:CC,key:22});shape(capsule(1330,700,1330,640,16),{fill:CC,key:23});shape(capsule(1380,660,1430,660,16),{fill:CC,key:24});shape(capsule(1430,660,1430,610,16),{fill:CC,key:25});
    uncle(860,980,1.8,{face:'calm',cap:true,glasses:false,aR:.3,aL:.3,tie:true,mustache:true});
    T('1949',1500,500,lerp(260,140,easeOut(prog(t,K_.MUR-.3,K_.MUR+.4))),{c:rgba(RED,.85)})},
  post:(lt,d,t)=>{boxTxt(t,K_.MUR,'Едвард Мерфі, інженер',600,520,52)}},

 /* ---- L10: ракетні санчата ---- */
 {a:S_.L10,b:S_.L11,d3:1,whipIn:[1500,0],shake:(lt,t)=>t>K_.STOP?40*Math.exp(-(t-K_.STOP)*3):(t>S_.L10+2?4:0),
  cam:(lt,d,t)=>{const X=sledX(t);const st=t>K_.STOP;return{...DS,p:[X+(st?-200:400)+lerp(600,200,prog(lt,0,2)),st?260:180,-900],tg:[X,110,0],fov:fovP(50,t,K_.STOP,.3,.5),roll:st?.08:-.03}},
  draw:(lt,d,t)=>{const X=sledX(t);desert(X);qBegin();const fl=t>S_.L10+1.4&&t<K_.STOP?1:0;sled3(X,t,{flame:fl,face:t>K_.STOP?'o':(t>S_.L10+1.4?'worry':'calm'),rot:t>K_.STOP?.5*Math.exp(-(t-K_.STOP)*2)*Math.sin((t-K_.STOP)*20):0});
    if(t>K_.STOP){for(let i=0;i<14;i++){const a=(t-K_.STOP)*1.4,R=rng(i);bb([X+150+R()*200*a*3,40+R()*300*a,(R()-.5)*300],(s)=>shape(scallop(0,0,(20+R()*30)*s,(20+R()*30)*s,5,.3,i),{fill:'#cfe6ff',lw:2,key:i}))}}
    qFlush()},
  post:(lt,d,t)=>{if(t<K_.STOP&&t>S_.L10+1.4)speedLines(t,26,'#8a6a4a');const v=t<K_.STOP?Math.round(prog(t,S_.L10+1.4,K_.STOP)*1000):0;
    boxTxt(t,S_.L10+1.5,'швидкість: '+v+' км/год',1350,470,52,{c:RED});stamp(t,K_.STOP,'ГАЛЬМУЄМО',960,880,96,.06)}},

 /* ---- L11: датчики задом наперед ---- */
 {a:S_.L11,b:K_.ZERO-1.2,d3:1,whipOut:[0,1500],cam:(lt,d)=>{const u=ease(lt/d);return{...DS,p:V3.lerp([-200,260,-520],[-80,200,-380],u),tg:[-40,120,-40],fov:48,roll:lerp(-.03,.03,u)}},
  draw:(lt,d,t)=>{desert(0);qBegin();sled3(0,t,{flame:0,sensor:t>K_.WRONG+.5?-1:1,face:'calm',aL:.3,aR:.3,rocket:true});man3([40,0,230],1.06,{cap:true,face:'calm',aR:1.5+.3*Math.sin(t*8),aL:.3});qFlush()},
  post:(lt,d,t)=>{boxTxt(t,LT.L11+.4,'датчики',600,520,56);if(t>K_.WRONG+.5)stamp(t,K_.WRONG+.5,'НЕ ТОЙ БІК',1250,860,80,-.06)}},
 {a:K_.ZERO-1.2,b:S_.L12,whipIn:[0,-1500],shake:(lt,t)=>t<K_.ZERO-.2?14:0,cam:(lt,d,t)=>{const c=camPath([[0,K(960,600,1.0,-.03)],[1,K(960,560,1.2,.02)]],lt/d);c.z*=1+punch(t,K_.ZERO,.12,.4);return c},
  draw:(lt,d,t)=>{gauge(1250,760,300,.0+.01*Math.sin(t*30),{lw:4});T('0',1250,640,120,{c:RED,a:prog(t,K_.ZERO,K_.ZERO+.2)});
    uncle(520,1000,1.6,{face:'o',aL:2.7,aR:2.7,rot:.15*Math.sin(t*3),sweat:t});for(let i=0;i<3;i++){const a=t*5+i*2.1;shape(star(520+Math.cos(a)*90,720+Math.sin(a)*24,16,7,5,i),{fill:'#f0c040',lw:2.4,key:i})}},
  post:(lt,d,t)=>{if(t<K_.ZERO-.2)speedLines(t,22);popT(t,K_.ZERO+.4,'показали нуль',1250,1020,56,{c:'#1c1c1c'})}},

 /* ---- L12: цитата → закон ---- */
 {a:S_.L12,b:K_.COMB-.3,cam:(lt,d)=>camPath([[0,K(900,600,1.15,-.02)],[1,K(960,600,.98,.02)]],lt/d),
  draw:(lt,d,t)=>{ctx.fillStyle='#f7e7c8';ctx.fillRect(-200,-200,W+400,H+400);shape(rectP(-100,860,2120,400),{fill:SAND,key:4});
    uncle(560,1000,1.9,{face:'calm',cap:true,glasses:false,mustache:true,mouth:mouthAt(t),aR:1.4,aL:.3});uncle(1450,1000,1.2,{face:'o',cap:true,glasses:false,mustache:false,tie:false,flip:-1,aL:.2,aR:.2,key:9,headRef:false});
    const a=back(prog(t,K_.QUOTE-.1,K_.QUOTE+.25));if(a>0){ctx.save();ctx.translate(1000,560);ctx.scale(a,a);shape(rectP(-380,-140,760,250),{fill:'#fff',key:5});shape([[-260,105],[-330,190],[-180,105]],{fill:'#fff',key:6});
      T('«Якщо є спосіб зробити неправильно —',0,-60,40);T('цей хлопець його знайде»',0,20,48,{c:RED});ctx.restore()}},
  post:()=>{}},
 {a:K_.COMB-.3,b:K_.PZ-.3,whipIn:[1500,0],cam:(lt,d)=>camPath([[0,K(960,560,1.2,.02)],[1,K(960,600,.95,-.02)]],lt/d),
  draw:(lt,d,t)=>{const c=prog(t,K_.COMB+.6,K_.COMB+2.0),fr=easeOut(prog(t,K_.COMB+2.0,K_.COMB+2.5));
    if(fr<1){withAlpha(1-fr,()=>{shape(rectP(560,420,800,300),{fill:'#fff',key:1});for(let i=0;i<5;i++){const y=470+i*50;line(620,y,1300,y+(1-c)*h(i,1)*30,{lw:3+(1-c)*3,amp:(1-c)*6+.5,key:i})}
      const cx=lerp(500,1400,(t*1.2)%1);if(c>0&&c<1){shape(rectP(cx-20,360,40,400),{fill:'#e8a0a0',key:2});for(let i=0;i<10;i++)line(cx+20,380+i*38,cx+60,380+i*38,{lw:3,key:i})}})}
    if(fr>0){ctx.save();ctx.translate(960,600);ctx.scale(fr,fr);shape(rectP(-420,-250,840,480),{fill:'#c9a46a',key:3,lw:6});shape(rectP(-380,-210,760,400),{fill:'#fffaf0',key:4});
      T('ЗАКОН МЕРФІ',0,-120,80,{c:RED});T('Якщо щось може піти не так —',0,-20,44);T('воно піде не так.',0,50,52);shape(circP(260,140,60,20),{fill:rgba(RED,.85),key:5});T('ОФІЦ.',260,140,28,{c:'#fff'});ctx.restore()}},
  post:(lt,d,t)=>{popT(t,K_.COMB+.6,'причесали',1500,980,58,{c:RED})}},
 {a:K_.PZ-.3,b:S_.L13,whipOut:[1500,0],shake:(lt,t)=>{const s=K_.PZ+1.8;return t>s?22*Math.exp(-(t-s)*3):0},cam:(lt,d)=>camPath([[0,K(960,560,1.0,.02)],[1,K(1060,640,1.15,-.04)]],lt/d),
  draw:(lt,d,t)=>{line(300,900,1700,900,{lw:4});line(300,900,300,300,{lw:4});const u=prog(t,K_.PZ,K_.PZ+1.9);const pts=[];for(let i=0;i<=40;i++){const x=i/40;if(x>u)break;pts.push([300+x*1300,400+x*x*480+Math.sin(x*25)*20*x])}
    if(pts.length>1){shape(pts,{closed:false,lw:8,stroke:RED});const e=pts[pts.length-1];arrowHead(e[0],e[1],.6+u*.4,40,{lw:8,stroke:RED})}
    T('як усе йде',420,330,44,{c:GREY});toast2d(1620,880,1.0,Math.PI,{})},
  post:(lt,d,t)=>{stamp(t,K_.PZ+1.8,'ПО ПИЗДІ',1100,560,110,-.1)}},

 /* ---- L13: кіт-генератор ---- */
 {a:S_.L13,b:K_.SPIN-.3,d3:1,whipIn:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...KF,p:V3.lerp([210,170,-450],[160,130,-370],u),tg:[0,70,-30],fov:50,roll:lerp(.04,-.02,u)}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{const tp=prog(t,K_.CAT+.3,K_.CAT+1.2);cat3([60,0,-85],.5,{toast:tp>0,toastRot:lerp(-1.5,0,easeOut(tp))});
    if(t>K_.CAT&&tp<1)bb([120,60,-85],(s)=>toast2d(0,0,s*.3,t*3,{}))}),
  post:(lt,d,t)=>{boxTxt(t,K_.CAT+.2,'скотч',1300,560,52);popT(t,LT.L13+5.5,'кіт: на лапи',580,860,52);popT(t,LT.L13+7.2,'бутерброд: маслом вниз',1350,980,52,{c:RED})}},
 {a:K_.SPIN-.3,b:K_.CATNO-.5,d3:1,shake:()=>3,cam:(lt,d,t)=>{const u=ease(lt/d);return{...KF,p:orb(lerp(-.6,.6,u),330,120,[40,50,0]),tg:[40,55,0],fov:fovP(50,t,K_.NOBEL,.15,.4),roll:.03*Math.sin(t)}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{const y=50+6*Math.sin(t*2);bb([40,y,0],(s)=>{glow(0,-40*s,140*s,'rgba(120,200,255,.8)',.5);cat2d(0,0,s*.45,{toast:true,rot:t*9,fill:CATC})},{dz:-40});
    for(let i=0;i<4;i++){const a=.35+i*.8+.15*Math.sin(t+i);qcyl([40+Math.cos(a)*170,0,Math.sin(a)*170],[40+Math.cos(a)*170,55,Math.sin(a)*170],3,{fill:'#9b9b9b',key:i});
      bb([40+Math.cos(a)*170,62,Math.sin(a)*170],(s)=>{glow(0,0,30*s,'rgba(255,230,120,.9)',.6);shape(circP(0,0,7*s,12),{fill:'#fff2a8',lw:2,key:i})})}}),
  post:(lt,d,t)=>{boxTxt(t,K_.SPIN+.3,'обертається вічно',600,520,52);T('енергія: '+(t>K_.NOBEL?'∞':Math.round((t-K_.SPIN)*999))+' кВт',1350,980,60,{c:GREEN,a:prog(t,K_.SPIN,K_.SPIN+.3)});
    if(t>K_.NOBEL+1.3)stamp(t,K_.NOBEL+1.3,'НОБЕЛІВКА',1300,700,84,-.08,'#c99a1a')}},
 {a:K_.CATNO-.5,b:S_.L14,whipOut:[1500,0],shake:(lt,t)=>t>K_.CATNO+.5?26*Math.exp(-(t-K_.CATNO-.5)*4):0,cam:(lt,d,t)=>{const c=camPath([[0,K(960,640,1.0,0)],[1,K(960,600,1.5,.04)]],lt/d);return c},
  draw:(lt,d,t)=>{ctx.fillStyle=WALL;ctx.fillRect(-200,-200,W+400,H+400);cat2d(1000,1000,5.2,{toast:true,angry:true,hiss:t>K_.CATNO,paw:t>K_.CATNO+.3?1:0})},
  post:(lt,d,t)=>{if(t>K_.CATNO+.5){const a=prog(t,K_.CATNO+.5,K_.CATNO+.62);for(let i=0;i<4;i++){const x=600+i*120;withAlpha(.9,()=>line(x,200,x+300,200+900*a,{lw:16,stroke:'#7a2f2f',amp:3,key:i}))}}stamp(t,K_.CATNO,'КІТ ПРОТИ',1250,320,84,-.06)}},

 /* ---- L14: штовхни ---- */
 {a:S_.L14,b:K_.OVER-.3,d3:1,whipIn:[1500,0],shake:(lt,t)=>t>K_.PUSH?10*Math.exp(-(t-K_.PUSH)*4):0,cam:(lt,d,t)=>{const u=ease(lt/d);return{...KF,p:V3.lerp([-40,170,-420],[210,90,-240],u),tg:V3.lerp([-40,125,0],[150,30,0],u),fov:fovP(52,t,K_.PUSH,.15,.4),roll:0}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{const tp=K_.PUSH+.1;let P,a=0;
    if(t<tp)P=slide(t,S_.L14+1,tp,10,62);else{const tau=(t-tp)*.45,g=980,vx=320,tf=Math.sqrt(2*74/g);const tc=Math.min(tau,tf);P=[62+vx*tc,Math.max(.75,75.75-.5*g*tc*tc),0];a=.12*tc/tf*TAU*.5;if(tau>tf)a=0}
    toast3(P,a,{sc:1.5,dz:t<K_.PUSH+.1?-25:0});uncle3(UNC,1.06,{face:t>tp?'smile':'calm',aR:t>tp-.2&&t<tp+.3?2.0:.3,aL:.3})}),
  post:(lt,d,t)=>{stamp(t,K_.PUSH,'ШТОВХНИ!',1300,420,90,-.08);const tf=Math.sqrt(2*74/980)/.45;if(t>K_.PUSH+.1+tf)stamp(t,K_.PUSH+.1+tf,'МАСЛОМ ДОГОРИ ✓',900,900,72,.05,GREEN)}},
 {a:K_.OVER-.3,b:S_.L15,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{...KF,p:V3.lerp([-30,180,-420],[0,160,-360],u),tg:[-20,110,20],fov:50,roll:-.02}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{uncle3([-20,0,62],1.06,{face:t>K_.ADULT?'calm':'smile',aR:t>K_.ADULT?.3:2.0+.2*Math.sin(t*8),aL:.3,tie:true,mouth:t<K_.NOBUT?Math.abs(Math.sin(t*9)):undefined});
    toast3([-20,76,-10],0,{nobutter:t>K_.NOBUT,plate:[-20,0,-10],dz:-25,sc:1.3})}),
  post:(lt,d,t)=>{popT(t,K_.OVER,'їж над столом',600,560,56);popT(t,K_.NOBUT,'без масла',1350,560,56);popT(t,K_.ADULT,'як дорослий',1400,960,64,{c:RED})}},

 /* ---- L15: підсумок ---- */
 {a:S_.L15,b:S_.END,d3:1,whipIn:[0,1500],cam:(lt,d)=>{const u=ease(lt/d);return{...KF,p:V3.lerp([260,180,-480],[210,150,-450],u),tg:V3.lerp([40,80,0],[50,85,0],u),fov:52,roll:lerp(.03,-.01,u)}},
  draw:(lt,d,t)=>kitchenScene(t,()=>{toast3([110,.75,0],Math.PI,{});q([110,0,0],()=>puddle([110,0,0],8,S_.L15,t));uncle3([10,0,62],1.06,{face:'calm',aL:.3,aR:.3});cat3([170,0,30],.55,{flip:-1,sleepy:true})}),
  post:(lt,d,t)=>{const L=[['стіл короткий',K_.SUM],['ти короткий',K_.SUM+1.4],['масло — знизу',K_.SUM+2.6],['це фізика',K_.SUM+5.0]];L.forEach(([s,t0],i)=>boxTxt(t,t0,s,330+(i%2)*90,520+i*110,52,{rot:h(i,3)*.05,c:i===3?RED:'#1c1c1c'}));
    stamp(t,K_.BON,'СМАЧНОГО',1500,560,100,-.08)}},
 {a:S_.END,b:DUR+1,cam:()=>K(960,540,1,0),
  draw:(lt,d,t)=>{for(let i=0;i<5;i++)shape(circP(960,1300,500+i*160,60),{fill:null,lw:2,stroke:'#8ab4e8',key:i});T('Чому бутерброд падає маслом донизу?',960,400,84);
    T('(бо фізика)',960,500,46,{c:GREY});ctx.save();ctx.translate(960,800);ctx.rotate(Math.sin(t*2)*.3);toast2d(0,0,2.2,Math.PI+Math.sin(t*1.3)*.2,{face:'calm'});ctx.restore();cat2d(1300,1000,1.3,{flip:-1,sleepy:true})},
  post:()=>{}},
);
function sledX(t){const t0=S_.L10+1.4;if(t<t0)return 0;const tc=Math.min(t,K_.STOP)-t0;let x=.5*6000*tc*tc;if(t>K_.STOP){const v=6000*tc;x+=v*.12*(1-Math.exp(-(t-K_.STOP)*8))}return x}
