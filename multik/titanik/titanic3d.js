/* =====================================================================
   «Чому затонув «Титанік»?» — 3D-світ і монтажний лист.
   Корабель уздовж осі X (ніс у +X), ватерлінія y=0, правий борт (starboard) — -Z.
   ===================================================================== */
const DARKNAVY='#0f1622',BUFF='#e3b866',HULLC='#14161a',REDB='#8e3429',ICE='#e8f1fa',LAMP='#ffd98a';
function nightOn(on){if(on){INK='#e6ebf2';PAPER=DARKNAVY}else{INK='#1c1c1c';PAPER='#ffffff'}}

/* ---------- трансформ групи (корабель, шлюпка) ---------- */
function makeTR(pos=[0,0,0],yaw=0,pitch=0,roll=0,piv=[0,0,0],sc=1){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const rot=v=>{let[x,y,z]=v;// roll навколо X, pitch навколо Z (ніс вниз при pitch>0), yaw навколо Y
    let y1=y*cr-z*sr,z1=y*sr+z*cr;y=y1;z=z1;
    let x2=x*cp+y*sp,y2=-x*sp+y*cp;x=x2;y=y2;
    let x3=x*cy+z*sy,z3=-x*sy+z*cy;return[x3,y,z3]};
  return{p:P=>V3.add(V3.add(V3.mul(rot(V3.sub(P,piv)),sc),piv),pos),d:v=>V3.mul(rot(v),sc),n:rot,sc}}
function boxT(TR,x0,y0,z0,x1,y1,z1,o={}){
  const F=[[[x0,y0,z0],[x1-x0,0,0],[0,y1-y0,0],[0,0,-1],'front'],[[x1,y0,z1],[x0-x1,0,0],[0,y1-y0,0],[0,0,1],'back'],
    [[x0,y0,z1],[0,0,z0-z1],[0,y1-y0,0],[-1,0,0],'left'],[[x1,y0,z0],[0,0,z1-z0],[0,y1-y0,0],[1,0,0],'right'],
    [[x0,y1,z0],[x1-x0,0,0],[0,0,z1-z0],[0,1,0],'top'],[[x0,y0,z1],[x1-x0,0,0],[0,0,z0-z1],[0,-1,0],'bottom']];
  const vis=F.filter(f=>!(o.skip||[]).includes(f[4])).map(f=>{const O=TR.p(f[0]),U=TR.d(f[1]),Vv=TR.d(f[2]),n=TR.n(f[3]);return{O,U,V:Vv,n,name:f[4],z:zOf(V3.add(O,V3.mul(V3.add(U,Vv),.5)))}}).sort((a,b)=>b.z-a.z);
  for(const f of vis)face3(f.O,f.U,f.V,f.n,{...o,key:(o.key||0)+f.name.length*13,deco:o.deco?(m)=>o.deco(f.name,m):null});
}

/* ---------- океан і небо ---------- */
const TW=(()=>{const R=rng(512);
  const stars=Array.from({length:150},()=>{const a=R()*TAU,e=.04+R()*1.2;return[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e),R()*6,3+R()*5]});
  const waves=Array.from({length:700},()=>[R(),R(),R()]);
  const bergs=Array.from({length:14},()=>[(-1+2*R())*60000,8000+R()*50000,.4+R()*.8,R()*9]);
  return{stars,waves,bergs}})();
function sky3(t,o={}){const tt=o.frozen?FREEZE:t;
  for(const[x,y,z,p,s]of TW.stars){const P=P3(V3.add(C3.p,[x*1e5,y*1e5,z*1e5]));if(!P)continue;const a=(o.dawn?.25:1)*(.35+.65*Math.abs(Math.sin(tt*.8+p)));
    withAlpha(a,()=>{line(P.x-s,P.y,P.x+s,P.y,{lw:1.6,amp:.2});line(P.x,P.y-s,P.x,P.y+s,{lw:1.6,amp:.2})})}}
function ocean3(t,o={}){ // o.speed — швидкість хвиль повз камеру (корабель іде в +X), o.y — рівень
  const y=o.y||0,col=o.fill||(INK==='#1c1c1c'?'#eef3f8':'#141d2c');
  poly3([[-200000,y,-200000],[200000,y,-200000],[200000,y,200000],[-200000,y,200000]],{fill:col,stroke:null});
  // лінія горизонту
  const hz=[];for(let i=0;i<=40;i++){const a=i/40*TAU;hz.push(V3.add([C3.p[0],y,C3.p[2]],[Math.cos(a)*150000,0,Math.sin(a)*150000]))}
  line3s(hz,{lw:1.8,key:3,a:.8});
  const sp=o.speed===undefined?1100:o.speed,R=16000,cx=Math.round(C3.p[0]/R)*R,cz=Math.round(C3.p[2]/R)*R;
  for(let i=0;i<TW.waves.length;i++){const[u,v,w]=TW.waves[i];let x=cx-R+((u*2*R-(t*sp))%(2*R)+2*R)%(2*R),z=cz-R+v*2*R;
    const P=[x,y,z];const c=vc(P);if(c[2]<=NEAR||c[2]>26000)continue;const p=pj(c);if(p[0]<-100||p[0]>W+100||p[1]<-100||p[1]>H+100)continue;
    const L=90+w*160;line3([x,y,z],[x+L,y,z],{lw:1.8,amp:.4,key:i,stroke:o.wave||(INK==='#1c1c1c'?'#9fb3c8':'#3f5470')})}
}
function farBergs(){for(const[x,z,s,k]of TW.bergs){const P=[x,0,z];bb(P,(sc)=>{const r=sc*1600*s;shape([[-r,0],[-r*.6,-r*.5],[-r*.2,-r*.45],[0,-r*.8],[r*.3,-r*.4],[r*.7,-r*.35],[r,0]],{fill:'#cdd8e4',lw:1.6,key:k})},{dz:5000})}}

/* ---------- айсберг ---------- */
// айсберг: кілька опуклих брил (зріз основа -> верх), трикутні грані — без артефактів сортування
function frustum(seed,C,r0,r1,hgt,off=[0,0],n=9,o={}){const R=rng(seed),B=[],T=[];const sx=o.sx||1.3,sz=o.sz||1;
  for(let i=0;i<n;i++){const a=(i+.3*R())/n*TAU,k=1+.12*Math.sin(a*2+seed),k2=.8+.4*R();B.push([C[0]+Math.cos(a)*r0*k*sx,C[1],C[2]+Math.sin(a)*r0*k*sz]);
    T.push([C[0]+off[0]+Math.cos(a)*r1*k2*sx,C[1]+hgt*(.85+.3*R()),C[2]+off[1]+Math.sin(a)*r1*k2*sz])}
  const F=[];for(let i=0;i<n;i++){const j=(i+1)%n;if(hgt>0)F.push([B[i],T[j],B[j]],[B[i],T[i],T[j]]);else F.push([B[i],B[j],T[j]],[B[i],T[j],T[i]])}
  const cap=hgt>0?[...T].reverse():T;F.push(cap);if(o.base)F.push(hgt>0?B:[...B].reverse());
  const ctr=V3.add(C,[off[0]*.5,hgt*.5,off[1]*.5]);return{F,ctr}}
const BERGP=[[11,[0,0,0],1500,520,1700,[200,100]],[12,[650,0,-250],950,160,2500,[300,-60]],[13,[-900,0,280],1050,520,950,[-150,80]],[14,[350,0,600],800,250,1300,[60,120]]];
function berg3(C,o={}){const fill=o.fill||ICE;const parts=[];
  if(!o.onlyUnder)for(const[sd,c,r0,r1,hh,off]of BERGP)parts.push(frustum(sd,V3.add(C,c),r0,r1,hh,off));
  if(o.under||o.onlyUnder){parts.push(frustum(21,C,1700,2100,-1300,[0,0],10,{sz:.75}));parts.push(frustum(22,V3.add(C,[0,-1300,0]),2100,700,-1700,[300,0],10,{sz:.75}))}
  parts.sort((a,b)=>zOf(b.ctr)-zOf(a.ctr));
  for(const p of parts){for(const f of p.F){const n=V3.norm(V3.cross(V3.sub(f[1],f[0]),V3.sub(f[2],f[0])));const c=f.reduce((s,v)=>V3.add(s,V3.mul(v,1/f.length)),[0,0,0]);
    if(V3.dot(n,V3.sub(C3.p,c))<=0)continue;const top=n[1]>.75;poly3(f,{fill:top?'#ffffff':shade(fill,n,.45),lw:2,amp:.5,key:Math.round(c[0]+c[1])})}}
  if(o.glow){const p=P3(V3.add(C,[0,700,0]));if(p)glow(p.x,p.y,2800*p.s,'rgba(200,230,255,.22)',1)}
}

/* ---------- «Титанік» ---------- */
const HW=450,DECK=1000,KEEL=-480;
const hw=x=>x>3000?HW*Math.max(0,1-Math.pow((x-3000)/1500,1.5)):x<-3700?HW*Math.sqrt(Math.max(0,1-Math.pow((x+3700)/850,2)))*.85+HW*.15*(x>-4550):HW;
const sheer=x=>DECK+Math.pow(Math.abs(x)/4500,2)*140;
const HX=(()=>{const a=[];for(let x=-4550;x<=4500;x+=150)a.push(x);return a})();
const FUN=[1900,900,-100,-1100];
function hull3(TR,o={}){ // o.under — малювати підводну частину; o.cut — [x0,x1] видимий шматок (для розламу)
  const x0=o.cut?o.cut[0]:-1e9,x1=o.cut?o.cut[1]:1e9;const xs=HX.filter(x=>x>=x0-1&&x<=x1+1);if(o.cut){if(xs[0]>x0)xs.unshift(x0);if(xs[xs.length-1]<x1)xs.push(x1)}
  const yb=o.under?KEEL:0,quads=[];
  for(const side of[-1,1])for(let i=0;i<xs.length-1;i++){const xa=xs[i],xb=xs[i+1],za=side*hw(xa),zb=side*hw(xb);
    const A=TR.p([xa,yb,za]),B=TR.p([xb,yb,zb]),Cc=TR.p([xb,sheer(xb),zb]),D=TR.p([xa,sheer(xa),za]);
    const n=V3.norm(V3.cross(V3.sub(B,A),V3.sub(D,A)));const nn=side>0?V3.mul(n,-1):n;const ctr=V3.mul(V3.add(V3.add(A,B),V3.add(Cc,D)),.25);
    if(V3.dot(nn,V3.sub(C3.p,ctr))>0)quads.push({xa,xb,za,zb,side,n:nn,z:zOf(ctr)})}
  // палуба
  const deck=[];for(const x of xs)deck.push(TR.p([x,sheer(x),hw(x)]));for(const x of[...xs].reverse())deck.push(TR.p([x,sheer(x),-hw(x)]));
  const dn=TR.n([0,1,0]);const deckUp=V3.dot(dn,V3.sub(C3.p,TR.p([0,DECK,0])))>0;const drawDeck=()=>{if(deckUp)poly3(deck,{fill:shade(o.deckC||'#cbbd9c',dn,.2),key:5,lw:2.4})};
  quads.sort((a,b)=>b.z-a.z);
  for(const q of quads){const{xa,xb,za,zb,side}=q;
    if(o.under){const c=shade(REDB,q.n,.3);poly3([TR.p([xa,KEEL,za]),TR.p([xb,KEEL,zb]),TR.p([xb,0,zb]),TR.p([xa,0,za])],{fill:c,stroke:c,lw:2,amp:0})}
    {const c=shade(HULLC,q.n,.2);poly3([TR.p([xa,0,za]),TR.p([xb,0,zb]),TR.p([xb,sheer(xb),zb]),TR.p([xa,sheer(xa),za])],{fill:c,stroke:c,lw:2,amp:0})}
    // білий пояс, ілюмінатори
    line3(TR.p([xa,sheer(xa)-70,za]),TR.p([xb,sheer(xb)-70,zb]),{lw:2,stroke:'#f3f3f3',amp:.3});
    if(o.lights!==0)for(const yy of[720,520,320]){const xm=(xa+xb)/2;const P=TR.p([xm,yy,side*hw(xm)*1.003]);const p=P3(P);if(p&&xm>-3600&&xm<2950&&visY(P)){const r=Math.max(1.2,16*p.s);
      ctx.fillStyle=o.lights===undefined||o.lights>0?LAMP:'#2a2f38';ctx.globalAlpha=(o.lights??1)>0?1:.6;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);ctx.globalAlpha=1;
      if((o.lights??1)>0&&p.s>.15)glow(p.x,p.y,r*5,'rgba(255,217,138,.35)',1)}}}
  drawDeck();
  // контур
  const out=[];for(const x of xs)out.push(TR.p([x,sheer(x),-hw(x)]));line3s(out,{lw:3,key:7});const out2=[];for(const x of xs)out2.push(TR.p([x,sheer(x),hw(x)]));line3s(out2,{lw:3,key:8});
  if(o.under){const k=[];for(const x of xs)k.push(TR.p([x,KEEL,0]));line3s(k,{lw:2.6,key:9})}
  // лінія води на борту
  for(const side of[-1,1]){if(V3.dot(TR.n([0,0,side]),V3.sub(C3.p,TR.p([0,0,side*HW])))<=0)continue;const w=[];for(const x of xs)w.push(TR.p([x,0,side*hw(x)*1.004]));line3s(w,{lw:2.2,key:10+side,stroke:o.under?'#f3f3f3':INK})}
}
function lifeboat3(TR,x,z,o={}){boxT(TR,x-150,DECK+640,z-55,x+150,DECK+720,z+55,{fill:'#f4f4f4',key:x+z,lw:2});
  if(!o.nodavit)for(const dx of[-150,150]){line3(TR.p([x+dx,DECK+600,z*1.2]),TR.p([x+dx,DECK+800,z*1.2]),{lw:2});line3(TR.p([x+dx,DECK+800,z*1.2]),TR.p([x+dx,DECK+800,z]),{lw:2})}}
const BOATX=[2350,2000,1650,1300,-1600,-1950,-2300,-2650];
function ship3(t,o={}){ // o.TR, o.under, o.smoke, o.lights, o.cut, o.noBoats, o.extra(TR)
  const TR=o.TR||makeTR();hull3(TR,o);
  const items=[];const add=(P,fn)=>items.push([zOf(TR.p(P)),fn]);
  const inCut=x=>!o.cut||(x>=o.cut[0]&&x<=o.cut[1]);
  const sup=[[-2700,2900,DECK,DECK+330,380,'#eef0f2'],[-2200,2450,DECK+330,DECK+600,360,'#f4f5f6']];
  for(const[a,b,y0,y1,w,c]of sup){const aa=Math.max(a,o.cut?o.cut[0]:a),bb_=Math.min(b,o.cut?o.cut[1]:b);if(bb_<=aa)continue;
    add([(aa+bb_)/2,y1,0],()=>boxT(TR,aa,y0,-w,bb_,y1,w,{fill:c,key:y0,deco:(f,m)=>{if(f==='front'||f==='back'){const n=Math.round((bb_-aa)/140);for(let i=0;i<n;i++){const P=[m((i+.3)/n,.35),m((i+.7)/n,.35),m((i+.7)/n,.7),m((i+.3)/n,.7)];poly3(P,{fill:(o.lights??1)>0?LAMP:'#9aa3ad',lw:1.2,amp:.2,key:i})}}}}))}
  if(inCut(2950))add([2950,DECK+500,0],()=>boxT(TR,2850,DECK+330,-300,2950,DECK+700,300,{fill:'#f4f5f6',key:77,deco:(f,m)=>{if(f==='right')for(let i=0;i<6;i++)poly3([m(.1+i*.14,.45),m(.18+i*.14,.45),m(.18+i*.14,.8),m(.1+i*.14,.8)],{fill:'#b9c6d3',lw:1.2,key:i})}}));
  (o.funnels||FUN).forEach((fx,i)=>{if(!inCut(fx))return;const A=TR.p([fx,DECK+600,0]),M=TR.p([fx-170,DECK+1500,0]),B=TR.p([fx-230,DECK+1820,0]);
    add([fx,DECK+1300,0],()=>{cyl3(A,M,175,{fill:BUFF,n:18,key:300+i,dark:.3});cyl3(M,B,178,{fill:'#141414',n:18,key:310+i})})});
  if(o.boats!==false)for(const side of[-1,1])BOATX.forEach((bx,i)=>{if(!inCut(bx)||(o.boatsGone&&o.boatsGone(bx,side)))return;add([bx,DECK+700,side*330],()=>lifeboat3(TR,bx,side*330))});
  // щогли і «вороняче гніздо»
  if(inCut(3500))add([3500,DECK+1300,0],()=>{line3(TR.p([3500,DECK,0]),TR.p([3500,DECK+1500,0]),{lw:3.2});line3(TR.p([3500,DECK+1960,0]),TR.p([3500,DECK+2600,0]),{lw:3.2});
    poly3(circ3([3500,DECK+1600,0],125,'y',14).map(P=>TR.p(P)),{fill:'#2a2f38',stroke:null});if(o.nest)o.nest(TR);
    cyl3(TR.p([3500,DECK+1500,0]),TR.p([3500,DECK+1780,0]),125,{fill:'#d9d9d9',n:14,key:41,open:true});line3s([...circ3([3500,DECK+1780,0],125,'y',20),circ3([3500,DECK+1780,0],125,'y',20)[0]].map(P=>TR.p(P)),{lw:2.6,key:42})});
  if(inCut(-3500))add([-3500,DECK+1200,0],()=>line3(TR.p([-3500,DECK,0]),TR.p([-3500,DECK+2300,0]),{lw:3}));
  if(inCut(3500)&&inCut(-3500))add([0,DECK+2400,0],()=>line3s([TR.p([3500,DECK+2550,0]),TR.p([0,DECK+2150,0]),TR.p([-3500,DECK+2250,0])],{lw:1.3}));
  if(o.extra)add(o.extraAt||[0,DECK+300,0],()=>o.extra(TR));
  items.sort((a,b)=>b[0]-a[0]);for(const[,fn]of items)fn();if(o.after)o.after(TR);
  if(o.smoke)(o.funnels||FUN.slice(0,3)).forEach((fx,i)=>{if(!inCut(fx))return;for(let k=0;k<5;k++){const q=((o.smokeT??t)*.35+k/5)%1;const P=TR.p([fx-250-q*1800,DECK+1850+q*700,q*120]);
    bb(P,(s)=>withAlpha((1-q)*.85,()=>shape(scallop(0,0,(120+q*420)*s,(90+q*300)*s,7,.22,k+i*5),{fill:INK==='#1c1c1c'?'#f1f1f1':'#5a6578',lw:2,key:k})),{dz:-50,nofog:true})}});
}
// для черги: корабель як один об'єкт
const qship=(t,o)=>q(V3.add((o.TR||makeTR()).p([0,600,0]),[0,0,0]),()=>ship3(t,o));

/* ---------- відсікання по поверхні води (CLIP={y,keep:+1 над / -1 під}) ---------- */
let CLIP=null;
const _poly3=poly3,_line3s=line3s;
function clipY(pts){const k=CLIP.keep,y0=CLIP.y,ins=p=>k*(p[1]-y0)>=0,out=[];
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],ia=ins(a),ib=ins(b);if(ia)out.push(a);
    if(ia!==ib){const u=(y0-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*u,y0,a[2]+(b[2]-a[2])*u])}}return out}
poly3=function(pts,o={}){if(!CLIP||o.closed===false)return _poly3(pts,o);const c=clipY(pts);if(c.length>=3)_poly3(c,o)};
line3s=function(pts,o={}){if(!CLIP)return _line3s(pts,o);const k=CLIP.keep,y0=CLIP.y,ins=p=>k*(p[1]-y0)>=0;let run=[];
  const fl=()=>{if(run.length>1)_line3s(run,o);run=[]};
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],ia=ins(a),ib=ins(b);
    if(ia&&ib){if(!run.length)run.push(a);run.push(b)}
    else if(ia!==ib){const u=(y0-a[1])/(b[1]-a[1]),m=[a[0]+(b[0]-a[0])*u,y0,a[2]+(b[2]-a[2])*u];if(ia){if(!run.length)run.push(a);run.push(m);fl()}else{fl();run.push(m,b)}}
    else fl()}fl()};
const visY=P=>!CLIP||CLIP.keep*(P[1]-CLIP.y)>=0;

/* ---------- небо з градієнтом до горизонту ---------- */
function skyFill(top,hor,sea){const f=C3.f,L=Math.hypot(f[0],f[2])||1;const P=P3([C3.p[0]+f[0]/L*1e6,0,C3.p[2]+f[2]/L*1e6]);
  const hy=P?P.y:(f[1]>0?H*2:-H);const g=ctx.createLinearGradient(0,hy-900,0,hy);g.addColorStop(0,top);g.addColorStop(1,hor);
  ctx.fillStyle=g;ctx.fillRect(-400,-400,W+800,H+800);if(sea){ctx.fillStyle=sea;ctx.fillRect(-400,hy,W+800,H+800)}}
const NIGHT=()=>skyFill('#05080f','#1d2a44','#0e1522');
const DAY=()=>skyFill('#bcd9ef','#f4f8fb','#dfe9f2');
const DAWN=()=>skyFill('#c9d3e8','#ffd9b8','#e6e2e4');

/* ---------- дрібні 3D-реквізити ---------- */
function chunk(P,r,k,o={}){bb(P,(s,p)=>{if(p.z<550)return;const R=r*s*.7,a=(o.rot||0)+k;const pts=[];for(let i=0;i<6;i++){const b=a+i/6*TAU;pts.push([Math.cos(b)*R*(.7+.3*Math.abs(h(k,i))),Math.sin(b)*R*(.7+.3*Math.abs(h(i,k)))])}shape(pts,{fill:ICE,lw:2,key:k})},{dz:o.dz||0})}
function man3s(P,s,o){man3(P,s,o)}
function person(P,s,k,o={}){bb(P,(sc)=>{const S=sc*s;ctx.save();ctx.scale(S,S);const c=o.c||PAPER;
  shape(capsule(0,-14,0,-60,15),{fill:c,lw:3/S*LWK,amp:.4,key:k});shape(circP(0,-80,13,10),{fill:PAPER,lw:3/S*LWK,amp:.3,key:k+1});
  if(o.arm)line(10,-55,24,-85+5*Math.sin(TNOW*9+k),{lw:3/S,key:k});ctx.restore()},{dz:o.dz||0})}
// людина з навушниками/кашкетом поверх man3
function crew3(P,s,o={}){man3(P,s,{cap:true,...o})}
function rope3(A,B,sag=60,o={}){const pts=[];for(let i=0;i<=10;i++){const u=i/10;const P=V3.lerp(A,B,u);P[1]-=Math.sin(Math.PI*u)*sag;pts.push(P)}line3s(pts,{lw:1.8,...o})}
function paper3(P,k,t,o={}){ // телеграма, що летить
  bb(P,(s,p)=>{if(p.z<(o.near||900))return;const sc=s*(o.sz||1);ctx.save();ctx.rotate(Math.sin(t*3+k)*.8+k);ctx.scale(sc,sc*(.4+.6*Math.abs(Math.cos(t*4+k))));
    shape(rectP(-60,-40,120,80),{fill:o.fill||'#fffaf0',lw:2.4/sc*LWK,amp:.4,key:k,stroke:o.red?RED:'#1c1c1c'});
    if(o.txt)T(o.txt,0,0,o.ts||30,{c:o.red?RED:'#1c1c1c'});else for(let i=0;i<3;i++)line(-42,-18+i*16,30-i*10,-18+i*16,{lw:2/sc*LWK,key:k+i,stroke:'#555'});ctx.restore()},{dz:o.dz||0,nofog:o.nofog})}
function label3(P,txt,size,o={}){sprite(P,o.k||1,0,0,()=>{if(o.box){ctx.font=`700 ${size}px Hand`;const w=ctx.measureText(txt).width+40;shape(rrP(-w/2,-size*.75,w,size*1.5,12),{fill:o.box,lw:3,key:o.key||3,stroke:o.stroke})}T(txt,0,0,size,{c:o.c||INK,rot:o.rot})},{dz:o.dz||-200,nofog:true})}

/* ---------- 1) ХОЛОДНЕ ВІДКРИТТЯ: рух айсберга ---------- */
const bergX=st=>2500+(15-st)*900+Math.pow(Math.max(0,12-st),2)*500;
const BZ=-2050;
const shipYaw=st=>-.11*ease(prog(st,10.6,15.5));
const shipTR=st=>makeTR([0,0,0],shipYaw(st));
const ICECH=(()=>{const R=rng(9);return Array.from({length:26},()=>({t0:14.4+R()*1.6,x:3050+R()*1000,z:-260+R()*480,v:R(),k:Math.floor(R()*99),r:20+R()*38}))})();
function iceChunks(st,TR,frozenOnly){for(const c of ICECH){const u=st-c.t0;if(u<0)continue;const fall=Math.min(u,1.2);
  const P=TR.p([c.x+u*120,DECK+900+c.v*500-fall*fall*900*(1+c.v)+(u>1.2?0:0),c.z+(-1-u)*30]);P[1]=Math.max(P[1],TR.p([c.x,sheer(c.x)+25,0])[1]);chunk(P,c.r,c.k,{rot:u*3})}}
const VENT=[3350,sheer(3350),190];
function vent3(TR,open=1){const A=TR.p(VENT),B=TR.p([VENT[0],VENT[1]+260,VENT[2]]);cyl3(A,B,95,{fill:'#e9e1cf',n:14,key:71});
  const M=TR.p([VENT[0]-70,VENT[1]+340,VENT[2]]);cyl3(B,M,115,{fill:'#e9e1cf',n:14,key:72});bb(M,(s)=>shape(ellP(0,0,110*s,92*s),{fill:'#1c1c1c',lw:2.4,key:73}),{dz:-5})}
function sceneOpen(t,o={}){const st=simTime(t),fr=t>=FREEZE&&t<UNFREEZE;const TR=shipTR(st);
  NIGHT();sky3(t,{frozen:fr});ocean3(fr?FREEZE*1:st,{speed:1100,y:0});
  qBegin();
  const bx=bergX(st);q([bx,500,BZ],()=>berg3([bx,0,BZ],{glow:true}));
  q([0,600,0],()=>ship3(st,{TR,smoke:true,smokeT:st,nest:o.nest,extra:(TR)=>vent3(TR),extraAt:[3350,DECK+200,190],after:(TR)=>{iceChunks(st,TR);if(o.deck)o.deck(TR,st)}}));
  if(o.extra)o.extra(st,TR);
  qFlush();
}
function lookouts(TR,st,hands=1){const P=TR.p([3500,DECK+1650,45]),Q2=TR.p([3500,DECK+1650,-55]);
  const sh=Math.sin(TNOW*30)*.04;crew3(P,.8,{aL:hands?2.7:.3,aR:hands?2.7:.3,rot:sh,face:'worry',key:11});crew3(Q2,.8,{aL:.4,aR:hands>1?2.9:.5,rot:-sh,key:12,face:hands>1?'o':'worry'})}
function nestBell(TR){const P=TR.p([3500,DECK+1950,0]);bb(P,(s)=>{const r=60*s;shape([[-r*.6,-r],[r*.6,-r],[r,r*.6],[-r,r*.6]],{fill:BUFF,lw:2.4,key:5})})}

/* ---------- 2) МІСТОК ---------- */
function bridgeRoom(t,o={}){ // кімната 0..2400 x, 0..700 y, z 0..1600; вікна на z=1600
  NIGHT();
  qBegin();
  qbox(-1200,-20,-200,1200,0,1700,{fill:'#7a5a3a',key:1});
  for(let x=-1200;x<1200;x+=120)q([x,0,600],()=>line3([x,1,-200],[x,1,1700],{lw:1.2,stroke:'#5a4128',key:x}));
  // передня стіна з вікнами
  q([0,350,1700],()=>{face3([-1200,0,1700],[2400,0,0],[0,750,0],[0,0,-1],{fill:'#e9e1cf',both:true,key:3,deco:(m)=>{for(let i=0;i<7;i++){const u0=.04+i*.137;poly3([m(u0,.38),m(u0+.11,.38),m(u0+.11,.88),m(u0,.88)],{fill:'#0b1220',lw:2.4,key:i})}}});
    if(o.berg){const bx=o.berg;const P=[-300+bx*0,330,1700];const p=P3([o.bergX||0,420,1700.5]);if(p)withAlpha(1,()=>{ctx.save();ctx.beginPath();for(let i=0;i<7;i++){const u0=.04+i*.137;const A=P3([-1200+2400*u0,750*.38,1700]),B=P3([-1200+2400*(u0+.11),750*.88,1700]);if(A&&B)ctx.rect(A.x,B.y,B.x-A.x,A.y-B.y)}ctx.clip();
      const r=o.berg*p.s*700;shape([[p.x-r,p.y+r*.3],[p.x-r*.5,p.y-r*.2],[p.x-r*.1,p.y-r*.5],[p.x+r*.3,p.y-r*.25],[p.x+r*.8,p.y+r*.3]],{fill:ICE,lw:3,key:9});ctx.restore()})}});
  q([-1200,350,700],()=>face3([-1200,0,-200],[0,0,1900],[0,750,0],[1,0,0],{fill:'#e3dac6',key:4}));
  // штурвал
  const wA=o.wheel||0;
  q([0,300,700],()=>{cyl3([0,0,700],[0,330,700],40,{fill:'#7a5a3a',n:10,key:5});cyl3([0,330,700],[0,330,640],28,{fill:'#c9a46a',n:10,key:6});
    const rim=[];for(let i=0;i<=24;i++){const a=i/24*TAU+wA;rim.push([Math.cos(a)*170,330+Math.sin(a)*170,640])}line3s(rim,{lw:7,stroke:'#7a5a3a'});
    for(let i=0;i<8;i++){const a=i/8*TAU+wA;line3([0,330,640],[Math.cos(a)*215,330+Math.sin(a)*215,640],{lw:5,stroke:'#7a5a3a',key:i})}});
  // машинний телеграф
  const tel=o.tel||0;
  q([500,300,950],()=>{cyl3([500,0,950],[500,380,950],45,{fill:'#c9a46a',n:12,key:7});cyl3([500,470,990],[500,470,910],95,{fill:'#d8c08a',n:20,key:8,
      deco:(m)=>{}});
    const c=P3([500,470,905]);if(c){const r=90*c.s;shape(circP(c.x,c.y,r*.95,24),{fill:'#fffaf0',lw:2.4,key:9});const L=['ПОВНИЙ','ВПЕРЕД','СТОП','НАЗАД','ПОВНИЙ'];
      for(let i=0;i<5;i++){const a=-Math.PI+i/4*Math.PI;T(L[i],c.x+Math.cos(a)*r*.62,c.y+Math.sin(a)*r*.62,Math.max(8,r*.17),{c:i>2?RED:'#1c1c1c'})}
      const a=lerp(-Math.PI*.95,-Math.PI*.05,tel);line(c.x,c.y,c.x+Math.cos(a)*r*.85,c.y+Math.sin(a)*r*.85,{lw:6,key:2,stroke:RED});dot(c.x,c.y,r*.08)}});
  if(o.extra)o.extra();
  qFlush();
}
/* ---------- 3) РАДІОРУБКА ---------- */
const TGR=(()=>{const R=rng(41);return Array.from({length:70},()=>({x:-900+R()*1800,y:R()*700,z:-200+R()*1500,v:R(),k:Math.floor(R()*999)}))})();
const RICH=['ЗАМОВТЕ СТОЛИК','ЦІЛУЮ, ТІТКА','КУПІТЬ АКЦІЇ','ГОДУЙТЕ ПУДЕЛЯ','ШАМПАНСЬКЕ!','ПРИВІТ З МОРЯ'];
function radioRoom(t,o={}){
  ctx.fillStyle='#2a2116';ctx.fillRect(-400,-400,W+800,H+800);
  qBegin();
  qbox(-1000,-20,-300,1000,0,1500,{fill:'#6a4a2e',key:1});
  q([0,400,1500],()=>face3([-1000,0,1500],[2000,0,0],[0,800,0],[0,0,-1],{fill:'#d8cdb4',both:true,key:2,deco:(m)=>{for(let i=0;i<6;i++)line3(m(0,.15+i*.14),m(1,.15+i*.14),{lw:1.2,stroke:'#b8ab90',key:i})}}));
  q([1000,400,600],()=>face3([1000,0,1500],[0,0,-1800],[0,800,0],[-1,0,0],{fill:'#cfc3a8',key:3}));
  // стіл і апаратура
  qbox(-600,230,700,600,260,1150,{fill:'#7a5a3a',key:4});qbox(-560,0,1100,-520,230,1140,{fill:'#5a4128'});qbox(520,0,1100,560,230,1140,{fill:'#5a4128'});
  qbox(-450,260,1000,-100,560,1400,{fill:'#3b3f46',key:5,deco:(f,m)=>{if(f==='front')for(let i=0;i<4;i++){const P=m(.15+i*.22,.6);bb(P,(s)=>shape(circP(0,0,22*s,10),{fill:'#e8d9a0',lw:2,key:i}))}}});
  qbox(50,260,1050,400,430,1400,{fill:'#4a4f57',key:6,deco:(f,m)=>{if(f==='front'){const P=m(.5,.55);bb(P,(s)=>{shape(circP(0,0,50*s,16),{fill:'#fffaf0',lw:2,key:7});line(0,0,Math.cos(TNOW*5)*40*s,Math.sin(TNOW*5)*40*s,{lw:2.4,stroke:RED})})}}});
  // ключ телеграфа
  const tap=o.tap?Math.abs(Math.sin(t*28))*25:0;
  q([0,280,820],()=>{box3(-80,260,760,80,285,880,{fill:'#c9a46a',key:8});box3(-15,300-tap,780,15,310-tap,880,{fill:'#7a5a3a',key:9})});
  // іскри азбуки Морзе
  if(o.tap)for(let i=0;i<5;i++){const a=(t*2+i/5)%1;bb([-250+a*200,580+a*500,1200],(s)=>withAlpha(1-a,()=>T(i%2?'·':'—',0,0,60*s*(1+a),{c:'#ffd98a'})),{nofog:true})}
  // радист
  const op=o.op||[-150,0,430],OS=1.5;
  man3(op,OS,{cap:false,face:o.face||'calm',aL:o.tap?.9+(tap>12?.15:0):.4,aR:o.tap?1.2:.6,flip:1,dz:0,mouth:o.mouth});
  q(zOf(op)-2,()=>{const c=P3([op[0],OS*130,op[2]]);if(c){const s=c.s*OS;shape(arcP(c.x,c.y,30*s,Math.PI*1.05,Math.PI*1.95,10),{closed:false,lw:5,key:3});shape(circP(c.x-28*s,c.y+4*s,9*s,8),{fill:'#3b3f46',lw:2,key:4});shape(circP(c.x+28*s,c.y+4*s,9*s,8),{fill:'#3b3f46',lw:2,key:5})}});
  // хмара телеграм
  const n=o.storm===undefined?40:o.storm;
  for(let i=0;i<n;i++){const g=TGR[i];const y=(g.y+t*(80+g.v*200))%900;const P=[g.x+Math.sin(t*.7+g.k)*120,y+60,g.z+Math.cos(t*.6+g.k)*100];
    const red=o.warn&&i%7===0;paper3(P,g.k,t,{red,txt:red?'ЛІД!':(i%5===0?RICH[i%6]:null),ts:red?44:18})}
  if(o.extra)o.extra();
  qFlush();
}
/* ---------- 4) РОЗРІЗ КОРПУСУ: 16 відсіків ---------- */
const BH=(()=>{const a=[];for(let i=0;i<=16;i++)a.push(lerp(-4400,4350,i/16));return a})();
const BHTOP=620; // перегородки не до верху
function cutaway(t,o={}){ // o.fill[i] 0..1 рівень води в відсіку (0 корма … 15 ніс), o.TR, o.hi (підсвітити верх)
  const TR=o.TR||makeTR();
  if(o.bg)o.bg();else{ctx.fillStyle=PAPER;ctx.fillRect(-400,-400,W+800,H+800)}
  if(o.sea)ocean3(t,{speed:0,y:0});
  // дальня стінка (внутрішня сторона)
  const xs=HX;
  for(let i=0;i<xs.length-1;i++){const xa=xs[i],xb=xs[i+1];for(const side of[-1,1]){const A=TR.p([xa,KEEL,side*hw(xa)]),B=TR.p([xb,KEEL,side*hw(xb)]),Cc=TR.p([xb,sheer(xb),side*hw(xb)]),D=TR.p([xa,sheer(xa),side*hw(xa)]);
    const n=TR.n([0,0,side]);if(V3.dot(n,V3.sub(C3.p,A))<0){const c=shade(o.wall||'#d9dee6',V3.mul(n,-1),.3);poly3([A,B,Cc,D],{fill:c,stroke:c,lw:2,amp:0})}}}
  // дно
  const kp=[];for(const x of xs)kp.push(TR.p([x,KEEL,-hw(x)*.6]));for(const x of[...xs].reverse())kp.push(TR.p([x,KEEL,hw(x)*.6]));poly3(kp,{fill:'#b8c0cc',key:2});
  qBegin();
  for(let i=0;i<16;i++){const x0=BH[i],x1=BH[i+1],lv=(o.fill||[])[i]||0;if(lv<=0)continue;const ytop=lerp(KEEL,o.over&&o.over[i]?DECK*.9:BHTOP,Math.min(1,lv));
    const w0=Math.min(hw(x0),hw(x1))*.6;if(w0<25)continue;q(TR.p([(x0+x1)/2,ytop,0]),()=>boxT(TR,x0+8,KEEL+10,-w0,x1-8,ytop,w0,{fill:'#5aa9e6',key:i,lw:1.6,stroke:'#2f6f9e'}))}
  for(let i=1;i<16;i++){const x=BH[i],w=hw(x);if(w<30)continue;const hi=o.hi?o.hi(i):0;q(TR.p([x,300,0]),()=>{poly3([TR.p([x,KEEL,-w]),TR.p([x,KEEL,w]),TR.p([x,BHTOP,w]),TR.p([x,BHTOP,-w])],{fill:rgba('#e9edf2',.75),key:i,lw:2.4});
    if(hi>0)line3(TR.p([x,BHTOP,-w]),TR.p([x,BHTOP,w]),{lw:9*hi,stroke:RED,key:i})})}
  if(o.spill)for(const[i,amt]of o.spill){const x=BH[i];const pts=[];for(let k=0;k<6;k++){const u=k/5;pts.push(TR.p([x-u*160,BHTOP+60-u*u*500,0]))}q(TR.p([x,BHTOP,0]),()=>{line3s(pts,{lw:22*amt,stroke:'#5aa9e6',key:i});line3s(pts,{lw:4,stroke:'#2f6f9e',key:i+1})})}
  if(o.nums)for(let i=0;i<16;i++){const x=(BH[i]+BH[i+1])/2;const a=o.nums(i);if(a<=0)continue;const P=TR.p([x,BHTOP+120,0]);bb(P,(s)=>withAlpha(a,()=>T(String(16-i),0,0,Math.max(24,230*s),{c:(o.red&&o.red(i))?RED:INK})),{dz:-400,nofog:true})}
  if(o.extra)o.extra(TR);
  qFlush();
  // ближній контур (лише лінії) + ватерлінія
  for(const side of[-1,1]){const top=[],bot=[],wl=[];for(const x of xs){top.push(TR.p([x,sheer(x),side*hw(x)]));bot.push(TR.p([x,KEEL,side*hw(x)*.6]));wl.push(TR.p([x,0,side*hw(x)]))}
    line3s(top,{lw:3,key:side});line3s(bot,{lw:3,key:side+3});withAlpha(.5,()=>line3s(wl,{lw:2,key:side+5,stroke:BLUE}))}
  for(const x of[xs[0],xs[xs.length-1]])line3(TR.p([x,KEEL,0]),TR.p([x,sheer(x),0]),{lw:3});
}
/* лоток для льоду */
function tray3(t,lv,tilt){const TR=makeTR([0,0,0],0,tilt,0,[0,0,0]);
  boxT(TR,-1500,-120,-420,1500,0,420,{fill:'#9fd0f0',key:1});
  qBegin();
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){const x0=-1500+i*500,z0=-420+j*420;const L=lv[i]||0;
    if(L>0)q(TR.p([x0+250,L*250,z0+210]),()=>boxT(TR,x0+20,1,z0+20,x0+480,lerp(1,245,Math.min(1,L)),z0+400,{fill:'#5aa9e6',stroke:'#2f6f9e',lw:1.5,key:i*2+j,skip:['bottom']}))}
  for(let i=0;i<=6;i++){const x=-1500+i*500;q(TR.p([x,150,0]),()=>poly3([TR.p([x,0,-420]),TR.p([x,0,420]),TR.p([x,260,420]),TR.p([x,260,-420])],{fill:rgba('#d6ecfa',.85),key:i,lw:2.6}))}
  for(const z of[-420,0,420])q(TR.p([0,150,z]),()=>poly3([TR.p([-1500,0,z]),TR.p([1500,0,z]),TR.p([1500,260,z]),TR.p([-1500,260,z])],{fill:z===0?rgba('#d6ecfa',.85):null,key:z,lw:2.6}));
  for(let i=1;i<6;i++){const L=lv[i-1]||0;if(L>1){const x=-1500+i*500;for(const zc of[-210,210]){const pts=[];for(let k=0;k<5;k++){const u=k/4;pts.push(TR.p([x-40+u*140,300-u*u*220,zc]))}
    q(TR.p([x,320,zc]),()=>{line3s(pts,{lw:28*Math.min(1,L-1+.3),stroke:'#5aa9e6',key:i});for(let d=0;d<3;d++){const a=(t*3+d/3)%1;bb(TR.p([x+80+a*60,300-a*240,zc+((d*37)%60)-30]),(s)=>shape(circP(0,0,12*s,6),{fill:'#5aa9e6',lw:1.5,key:d}))}})}}}
  qFlush();return TR}

/* ---------- 5) ПІД ВОДОЮ ---------- */
const RIV=(()=>{const R=rng(5);return Array.from({length:60},()=>({x:1200+R()*3000,y:-120-R()*260,t0:R(),v:R(),k:Math.floor(R()*99)}))})();
function underwater(t,o={}){ // o.gash 0..1 довжина розпору від носа, o.bergX
  const g=ctx.createLinearGradient(0,-200,0,H);g.addColorStop(0,'#2b5d86');g.addColorStop(1,'#071422');ctx.fillStyle=g;ctx.fillRect(-400,-400,W+800,H+800);
  // світлові промені згори
  for(let i=0;i<7;i++){const x=200+i*260+Math.sin(t*.5+i)*60;const gr=ctx.createLinearGradient(0,-100,0,H*.8);gr.addColorStop(0,'rgba(207,232,255,.10)');gr.addColorStop(1,'rgba(207,232,255,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(x,-100);ctx.lineTo(x+120,-100);ctx.lineTo(x+380,H+100);ctx.lineTo(x+180,H+100);ctx.fill()}
  const TR=o.TR||makeTR();CLIP={y:0,keep:-1};
  // поверхня знизу
  poly3([[-60000,0,-60000],[60000,0,-60000],[60000,0,60000],[-60000,0,60000]],{fill:'#3f7aa8',stroke:null});
  qBegin();
  q([0,-250,0],()=>hull3(TR,{under:true,lights:0}));
  if(o.bergX!==undefined){const bx=o.bergX;q([bx,-1000,BZ],()=>berg3([bx,0,BZ],{under:true,onlyUnder:true,fill:'#bfe0f5'}))}
  // розпір: щілина з бульбашками
  const gx0=4300,gx1=lerp(4300,1300,o.gash||0);
  if(o.gash>0){q(TR.p([gx1,-250,-HW]),()=>{const pts=[];for(let x=gx0;x>=gx1;x-=60)pts.push(TR.p([x,-260+30*h(x,1),-hw(x)*1.01]));line3s(pts,{lw:7,stroke:'#000',key:3});line3s(pts,{lw:2,stroke:'#9fe0ff',key:4})});
    for(let i=0;i<40;i++){const x=lerp(gx0,gx1,(i+.5)/40),a=(t*1.3+i*.37)%1;const P=TR.p([x-a*200,-260+a*120,-hw(x)*1.01+a*350]);bb(P,(s)=>withAlpha(1-a,()=>shape(circP(0,0,(8+a*20)*s,8),{fill:null,lw:2,key:i,stroke:'#d8f0ff'})))}
    for(const r of RIV){if(r.x<gx1)continue;const u=((t-r.t0*.6)%1.1+1.1)%1.1;const P=TR.p([r.x+u*80,r.y+u*200,-hw(r.x)-u*700*r.v]);bb(P,(s)=>{shape(circP(0,0,9*s,6),{fill:'#b0b8c0',lw:1.6,key:r.k});withAlpha(.6,()=>line(0,0,-20*s,-10*s,{lw:1.4}))})}}
  // рибки для «навалу»
  for(let i=0;i<14;i++){const P=[((t*300+i*900)%12000)-6000,-900-i*90,-3000+i*200];bb(P,(s)=>{const r=s*60;shape([[-r,0],[0,-r*.4],[r*.6,0],[0,r*.4]],{fill:'#2b5d86',lw:2,key:i});shape([[-r,0],[-r*1.5,-r*.4],[-r*1.5,r*.4]],{fill:'#2b5d86',lw:2,key:i+1})})}
  if(o.extra)o.extra(TR);
  qFlush();CLIP=null;
}
/* ---------- 6) КРЕСЛЕННЯ ЕНДРЮСА ---------- */
function blueprintTable(t,o={}){
  ctx.fillStyle='#3b2f25';ctx.fillRect(-400,-400,W+800,H+800);
  qBegin();
  qbox(-1400,-60,-800,1400,0,800,{fill:'#7a5a3a',key:1});
  q([0,1,0],()=>face3([-1250,1,-650],[2500,0,0],[0,0,1300],[0,1,0],{fill:'#2c5c9a',flat:true,key:2,deco:(m)=>{
    const S=(u,v)=>m(u,v);for(let i=0;i<10;i++)line3(S(0,i/10),S(1,i/10),{lw:1,stroke:'#4a7ab8',key:i});for(let i=0;i<20;i++)line3(S(i/20,0),S(i/20,1),{lw:1,stroke:'#4a7ab8',key:i});
    const prof=[[.06,.55],[.1,.72],[.9,.72],[.96,.42],[.9,.56],[.1,.56]];line3s([...prof.map(([u,v])=>S(u,v)),S(.06,.55)],{lw:3,stroke:'#e9f2ff'});
    for(let i=1;i<16;i++){const u=lerp(.1,.92,i/16);line3(S(u,.56),S(u,.66),{lw:2,stroke:'#e9f2ff',key:i})}
    for(let i=0;i<4;i++){const u=.38+i*.12;line3s([S(u,.56),S(u-.015,.42),S(u+.03,.42),S(u+.04,.56)],{lw:2,stroke:'#e9f2ff',key:i})}
    if(o.dmg>0)for(let i=0;i<5;i++){const u0=lerp(.92,.1,(i+1)/16),u1=lerp(.92,.1,i/16);if(i<o.dmg*5)poly3([S(u0,.56),S(u1,.56),S(u1,.66),S(u0,.66)],{fill:rgba(RED,.6),stroke:null})}
  }}));
  // олівець, лінійка, чашка
  q([700,40,300],()=>{cyl3([500,20,350],[950,30,150],14,{fill:'#f0c040',n:8,key:3});box3(-900,1,200,-300,8,280,{fill:'#e8d9a0',key:4})});
  q([-900,60,-300],()=>{cyl3([-900,0,-300],[-900,120,-300],60,{fill:'#f4f4f4',n:12,key:5})});
  if(o.extra)o.extra();
  qFlush();
}
function clockFace(x,y,r,hrs,o={}){shape(circP(x,y,r,28),{fill:o.fill||'#fffaf0',lw:4,key:61});for(let i=0;i<12;i++){const a=i/12*TAU;line(x+Math.cos(a)*r*.82,y+Math.sin(a)*r*.82,x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95,{lw:3,key:i})}
  if(o.sector){ctx.save();ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r*.78,-Math.PI/2,-Math.PI/2+o.sector*TAU);ctx.closePath();ctx.fillStyle=rgba(o.sc||RED,.35);ctx.fill();ctx.restore()}
  const ha=-Math.PI/2+hrs/12*TAU,ma=-Math.PI/2+(hrs%1)*TAU;line(x,y,x+Math.cos(ha)*r*.5,y+Math.sin(ha)*r*.5,{lw:7,key:1});line(x,y,x+Math.cos(ma)*r*.75,y+Math.sin(ma)*r*.75,{lw:4,key:2});dot(x,y,7)}
/* ---------- 7) ШЛЮПКА НА ТАЛЯХ ---------- */
function boat3(TR,o={}){const L=o.L||420,Wd=o.W||130,Hh=o.H||110;
  const pts=[],top=[];for(let i=0;i<=12;i++){const u=i/12,x=lerp(-L,L,u),w=Wd*Math.sqrt(Math.max(0,1-Math.pow(2*u-1,4)));pts.push([x,w]);}
  const side=(s)=>{const A=[];for(const[x,w]of pts){A.push(TR.p([x,Hh,s*w]))}for(const[x,w]of[...pts].reverse())A.push(TR.p([x,0,s*w*.55]));return A};
  const n0=TR.n([0,0,1]);const fz=V3.dot(n0,V3.sub(C3.p,TR.p([0,0,0])))>0;
  poly3(side(fz?-1:1),{fill:shade(o.fill||'#f4f4f4',V3.mul(n0,fz?1:-1),.3),key:1});
  const rim=[];for(const[x,w]of pts)rim.push(TR.p([x,Hh,w]));for(const[x,w]of[...pts].reverse())rim.push(TR.p([x,Hh,-w]));poly3(rim,{fill:'#c9a46a',key:2});
  for(let i=1;i<5;i++){const x=lerp(-L*.8,L*.8,i/5);line3(TR.p([x,Hh-5,-Wd*.9]),TR.p([x,Hh-5,Wd*.9]),{lw:4,stroke:'#7a5a3a',key:i})}
  if(o.people)o.people(TR,Hh);
  poly3(side(fz?1:-1),{fill:shade(o.fill||'#f4f4f4',V3.mul(n0,fz?-1:1),.15),key:3});
}
/* ---------- 8) «КАЛІФОРНІАН» ---------- */
function californian(t,TR,o={}){ship3(t,{TR,funnels:[0],boats:false,smoke:o.smoke,lights:o.lights??1,under:o.under})}
function rocket(t,t0,P0,k){const u=t-t0;if(u<0||u>3.2)return;if(u<1){const P=V3.add(P0,[0,u*3800,0]);bb(P,(s)=>{glow(0,0,60,'rgba(255,255,255,.9)',1)},{nofog:true});line3(P0,P,{lw:2,stroke:'#ffffff',a:.5})}
  else{const v=u-1,C=V3.add(P0,[0,3800,0]);for(let i=0;i<16;i++){const a=i/16*TAU+k;const P=V3.add(C,[Math.cos(a)*v*900,Math.sin(a)*v*900-v*v*300,0]);bb(P,(s)=>withAlpha(Math.max(0,1-v/2.2),()=>{glow(0,0,40,'rgba(255,255,255,.9)',1)}),{nofog:true})}}}
/* ---------- 9) ЗІРКА-ФЕЄРВЕРК, КОНФЕТІ ---------- */
function confetti(t,n=60,seed=3){const R=rng(seed);for(let i=0;i<n;i++){const x=R()*W,sp=150+R()*250,y=((R()*H+t*sp)%(H+100))-50,c=[RED,'#f0c040',BLUE,'#59c27a'][i%4];ctx.save();ctx.translate(x+Math.sin(t*3+i)*30,y);ctx.rotate(t*4+i);ctx.fillStyle=c;ctx.fillRect(-9,-5,18,10);ctx.restore()}}
/* ---------- 10) КІНЬ ---------- */
function horse(x,y,s,o={}){ctx.save();ctx.translate(x,y);ctx.scale(s,s);const lg=o.leg||0;
  for(const[dx,ph]of[[-55,0],[-35,1.5],[45,3],[65,4.5]])shape(capsule(dx,-10,dx+Math.sin(lg+ph)*22,60,9),{key:dx+50,lw:3/s});
  shape(ellP(0,-20,85,40),{key:1,lw:3/s});shape(capsule(65,-40,105,-110,18),{key:2,lw:3/s});shape(ellP(125,-115,38,20,.35),{key:3,lw:3/s});
  dot(130,-125,4);shape([[100,-130],[94,-150],[110,-134]],{key:4,lw:3/s});for(let i=0;i<5;i++)line(70+i*7,-60-i*12,58+i*7,-50-i*12,{lw:3/s,key:i});
  shape([[-82,-30],[-115,-5],[-110,20]],{closed:false,lw:4/s,key:5});
  if(o.snorkel){line(140,-125,150,-200,{lw:6/s,stroke:'#f0c040'});dot(150,-202,6,'#f0c040')}
  ctx.restore()}

/* =================== ІКОНКИ ДЛЯ КАРТОК =================== */
function shipIcon(x,y,s,k=0,nf=4){ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  shape([[-150,0],[150,0],[175,-45],[-165,-45]],{fill:'#1c1c1c',lw:3/s,key:k});shape(rectP(-110,-70,210,25),{lw:3/s,key:k+1});
  for(let i=0;i<nf;i++)shape([[-60+i*45,-70],[-48+i*45,-70],[-44+i*45,-120],[-62+i*45,-120]],{fill:BUFF,lw:3/s,key:k+2+i});ctx.restore()}
function icon(id,lt,cx,cy){const w=(a)=>Math.sin(lt*a);
  if(id==='unsink'){shipIcon(cx,cy+40,1,1);T('НЕПОТОПЛЮВАНИЙ*',cx,cy-110,40);T('*практично',cx+120,cy+110,32,{c:RED,rot:-.08,a:prog(lt,1.5,2)})}
  if(id==='funnels'){for(let i=0;i<4;i++){const x=cx-150+i*100,fake=i===3;shape([[x-30,cy+90],[x+30,cy+90],[x+38,cy-80],[x-22,cy-80]],{fill:fake?'#fff':BUFF,lw:3,key:i});if(fake)T('фейк',x+4,cy,30,{c:RED,rot:-1.4})}T('4 = 3 + краса',cx,cy+130,36)}
  if(id==='tray'){for(let i=0;i<5;i++){shape(rectP(cx-200+i*80,cy-40,70,100),{lw:3,key:i,fill:i<prog(lt,0,4)*5?'#9fd0f0':'#fff'})}T('вода тече через верх',cx,cy-110,36);arrowHead(cx+140,cy-60,0,24,{lw:4})}
  if(id==='boats'){T('1178',cx-110,cy-30,90);T('<',cx,cy-30,70,{c:RED});T('2200',cx+110,cy-30,90);T('місць       людей',cx,cy+60,34,{c:GREY});T('«закон дозволяв»',cx,cy+120,34,{c:RED})}
  if(id==='telegram'){for(let i=0;i<6;i++)shape(rectP(cx-200+i*12,cy-90+i*10,150,100),{fill:'#fff',lw:3,key:i,stroke:RED});T('ЛІД ×6',cx-120,cy,40,{c:RED});
    for(let i=0;i<4;i++)shape(rectP(cx+40-i*6,cy-60-i*18,170,100),{fill:'#fffaf0',lw:3,key:9+i});T('$$$',cx+120,cy-100,52);T('пріоритет →',cx+120,cy+100,34)}
  if(id==='shutup'){shape(rrP(cx-210,cy-110,420,170,40),{lw:4,key:1});shape([[cx-60,cy+58],[cx-110,cy+130],[cx,cy+58]],{lw:4,key:2});T('SHUT UP!',cx,cy-55,64,{c:RED,rot:-.03+.02*w(20)});T('I am busy',cx,cy+15,44)}
  if(id==='speed'){shape([...arcP(cx,cy+60,170,Math.PI,TAU,30),[cx+170,cy+60]],{lw:4,key:1});const a=Math.PI+.9*Math.PI+.03*w(30);line(cx,cy+60,cx+Math.cos(a)*150,cy+60+Math.sin(a)*150,{lw:7,stroke:RED});T('22 вузли',cx,cy+115,40);T('місяць: ✗',cx-120,cy-130,32,{c:GREY})}
  if(id==='binoc'){for(const dx of[-60,60])shape(circP(cx+dx,cy,50,20),{lw:5,key:dx+100});line(cx-200,cy-120,cx+200,cy+120,{lw:9,stroke:RED});T('бінокль у шафі, ключ — вдома',cx,cy+125,30)}
  if(id==='clock37'){clockFace(cx,cy-10,110,0,{sector:prog(lt,0,4)*37/60});T(String(Math.max(0,37-Math.floor(lt*6))),cx,cy-10,90,{c:RED});T('секунд',cx,cy+135,36)}
  if(id==='math'){T('5 > 4',cx,cy-20,140,{c:RED,sc:1+.05*w(12)});T('математика',cx,cy+110,40)}
  if(id==='hours'){T('прогноз: 1–1,5 год',cx,cy-80,40);T('факт: 2:40',cx,cy+0,58,{c:RED});T('план перевиконано',cx,cy+90,36,{c:GREY})}
  if(id==='half'){shape([[cx-200,cy],[cx+200,cy],[cx+150,cy+70],[cx-150,cy+70]],{lw:4,key:1});for(let i=0;i<10;i++)shape(circP(cx-170+i*38,cy-20,14,10),{lw:3,key:i,fill:i<3?'#1c1c1c':'#fff'});T('12 / 40',cx,cy-100,72,{c:RED})}
  if(id==='rockets'){for(let i=0;i<3;i++){const x=cx-120+i*120;line(x,cy+120,x,cy-40,{lw:3,key:i});for(let k=0;k<8;k++){const a=k/8*TAU;line(x,cy-60,x+Math.cos(a)*40,cy-60+Math.sin(a)*40,{lw:3,key:k})}}T('«святкують»',cx,cy+130,42,{c:RED})}
  if(id==='temp'){shape(rrP(cx-30,cy-130,60,220,30),{lw:4,key:1});shape(circP(cx,cy+110,50,20),{fill:BLUE,lw:4,key:2});ctx.fillStyle=BLUE;ctx.fillRect(cx-12,cy-10,24,100);T('−2°C',cx+150,cy-20,66,{c:BLUE})}
  if(id==='toll'){T('1500+',cx,cy-60,100);T('загинули',cx,cy+10,34,{c:GREY});T('~700 врятовано',cx,cy+90,44)}
  if(id==='rules'){const L=['шлюпки для всіх','радіо 24/7','крижаний патруль'];L.forEach((s,i)=>{const a=prog(lt,i*.8,i*.8+.3);if(a<=0)return;line(cx-200,cy-70+i*70,cx-185,cy-55+i*70,{lw:5,stroke:'#2e9e4f'});line(cx-185,cy-55+i*70,cx-160,cy-95+i*70,{lw:5,stroke:'#2e9e4f'});T(s,cx+20,cy-70+i*70,40,{a})});T('…після',cx,cy+135,30,{c:GREY})}
  if(id==='sum'){T('поспіх',cx-110,cy-90,52);T('+ пиха',cx+90,cy-30,52);T('+ «та нормально»',cx,cy+50,46,{c:RED});T('= класика',cx,cy+120,40,{c:GREY})}
}

/* =================== СЦЕНИ-ОБГОРТКИ =================== */
const orb=(a,r,y,C=[0,0,0])=>[C[0]+Math.sin(a)*r,y,C[2]-Math.cos(a)*r];
const fovP=(f,t,t0,amt=.22,d=.5)=>f*(1-punch(t,t0,amt,d));
const NF={fog:[9000,80000],fogA:.55},DF={fog:[12000,90000],fogA:.45},IF={fog:[2500,9000],fogA:.4};
const UD=[3750,sheer(3750),-130];
function shipScene(t,o={}){const st=o.st===undefined?t:o.st,TR=o.TR||makeTR();
  (o.sky||NIGHT)();if(o.stars!==false&&o.sky!==DAY&&o.sky!==DAWN)sky3(t,{dawn:o.sky===DAWN});
  if(o.mirror){const R=rng(3);for(let i=0;i<120;i++){const P=[(R()-.5)*60000,0,(R()-.2)*60000];const p=P3(P);if(p)withAlpha(.5,()=>line(p.x-6,p.y,p.x+6,p.y,{lw:1.4,amp:.2,stroke:'#cfe0ff'}))}}
  else ocean3(o.waveT===undefined?st:o.waveT,{speed:o.speed===undefined?1100:o.speed});
  if(o.under||o.clip)CLIP={y:0,keep:1};
  qBegin();
  if(o.ship!==false)q(TR.p([0,600,0]),()=>ship3(st,{TR,smoke:o.smoke!==false,smokeT:st,lights:o.lights,nest:o.nest,funnels:o.funnels,boats:o.boats,boatsGone:o.boatsGone,under:o.under,cut:o.cut,extra:o.deck,extraAt:o.deckAt}));
  if(o.TR2)q(o.TR2.p([0,600,0]),()=>ship3(st,{TR:o.TR2,smoke:false,lights:o.lights,under:o.under,cut:o.cut2}));
  if(o.berg)q(o.berg,()=>berg3(o.berg,{glow:INK!=='#1c1c1c'}));
  if(o.extra)o.extra(TR,st);
  qFlush();CLIP=null;
  if(o.post2)o.post2(TR,st);
}
function deckUncle(t,TR,o={}){const P=TR.p(o.P||UD);uncle3(P,o.s||.8,{mouth:mouthAt(t),aL:o.aL===undefined?.25+.25*Math.sin(t*2.1):o.aL,aR:o.aR===undefined?(mouthAt(t)>.3?1.3+.3*Math.sin(t*3):.3):o.aR,look:o.look||0,face:o.face,rot:o.rot||0,flip:o.flip,dz:o.dz||0})}
const frozenTR=()=>shipTR(simTime(FREEZE+.5));
function openDeck(t,o={}){ // палуба біля вентилятора: холодне відкриття / стоп-кадр / фінал
  const st=simTime(t);const TR=shipTR(st);
  sceneOpen(t,{deck:(TR2,st2)=>{if(o.uncle)o.uncle(TR2,st2)}});
}
function uncleOpen(t,TR){ // поява з вентилятора й монолог у стоп-кадрі
  if(t<17.15){if(t>16.8){const p=P3(TR.p([VENT[0]-70,VENT[1]+360,VENT[2]]));if(p)T('бум',p.x+60*Math.sin(t*40),p.y-80,40*p.s*3,{c:'#ffd98a'})}return}
  const M=TR.p([VENT[0]-70,VENT[1]+360,VENT[2]]),E=TR.p(UD);const u=prog(t,17.15,17.85);
  if(u<1){const P=V3.lerp(M,E,u);P[1]+=Math.sin(Math.PI*u)*350;q(P,()=>{const p=P3(P);if(p)uncle(p.x,p.y,p.s*.8,{rot:u*TAU,aL:2.8,aR:2.8,face:'o',headRef:false,shadow:false})});return}
  const land=prog(t,17.85,18.1);deckUncle(t,TR,{aL:t<18.3?lerp(2.6,.3,land):undefined,aR:t<18.3?lerp(2.6,.3,land):undefined,look:t<LT.L1?Math.sin(t*4):0})}
function uncleFinal(t,TR){
  if(t<UNFREEZE){const snap=prog(t,SNAP,SNAP+.3);deckUncle(t,TR,{aR:snap>0?lerp(.3,2.5,snap):undefined,face:t>LT.L19+.2&&t<K_.CLASSIC?'calm':undefined});return}
  const u=t-UNFREEZE;const E=TR.p(UD);
  if(u<.5){deckUncle(t,TR,{rot:-u*1.2,aL:2.5,aR:2.7,face:'o',look:-1});return}
  const v=u-.5,P=V3.add(E,[200*v,-1500*v*v+700*v,-1200*v]);if(P[1]<-50){return}
  q(P,()=>{const p=P3(P);if(p){uncle(p.x,p.y,p.s*.8,{rot:-.6-v*6,aL:2.8,aR:2.8,face:'o',headRef:false,shadow:false});if(v<.8)T('ой!',p.x+90*p.s*3,p.y-260*p.s,Math.max(30,120*p.s),{c:'#ffd98a'})}})}
function splash(t,t0,P){const u=t-t0;if(u<0||u>1.4)return;const p=P3(P);if(!p)return;for(let i=0;i<14;i++){const a=-Math.PI*(.1+.8*i/13);const r=u*500*p.s*(1+.4*h(i,2));withAlpha(1-u/1.4,()=>shape(circP(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r+u*u*300*p.s,(10+20*(1-u))*p.s*3,18),{fill:'#cfe8ff',lw:2,key:i}))}}
const ripple=(t)=>{if(t>=FREEZE&&t<FREEZE+.9){const qq=prog(t,FREEZE,FREEZE+.9);withAlpha(1-qq,()=>{shape(circP(960,540,80+qq*1400,48),{fill:null,lw:6,amp:2,key:1,stroke:'#e6ebf2'});shape(circP(960,540,40+qq*1100,48),{fill:null,lw:2.5,amp:2,key:2,stroke:'#e6ebf2'})})}};
const subjD=(t)=>frozenTR().p([UD[0],UD[1]+130,UD[2]]);

/* =================== МОНТАЖНИЙ ЛИСТ =================== */
const NEST3=[3500,DECK+1750,0];
const shotsOpen=[
 {a:0,b:3.0,lb:1,dark:true,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([-14000,9000,-17000],[-7000,2400,-8200],u),tg:V3.lerp([0,2500,0],[1200,1100,0],u),fov:48,roll:lerp(.08,0,u)}},
  draw:(lt,d,t)=>sceneOpen(t)},
 {a:3.0,b:5.3,lb:1,dark:true,d3:1,whipOut:[-1500,0],cam:(lt,d)=>{const x=lerp(-4200,1800,lt/d);return{...NF,p:[x,380,-1350],tg:[x+2600,750,-150],fov:62,roll:-.04}},
  draw:(lt,d,t)=>sceneOpen(t)},
 {a:5.3,b:7.4,lb:1,dark:true,d3:1,whipIn:[-1500,0],subj3:()=>NEST3,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:orb(lerp(-1.1,-.2,u),lerp(1100,800,u),DECK+lerp(2300,1950,u),NEST3),tg:V3.add(NEST3,[0,80,0]),fov:50,roll:lerp(-.06,.04,u)}},
  draw:(lt,d,t)=>sceneOpen(t,{nest:(TR)=>lookouts(TR,simTime(t),1)}),
  post:(lt,d,t)=>{for(let i=0;i<3;i++){const a=(t*1.2+i/3)%1;const p=P3(V3.add(NEST3,[60,180+a*120,-80]));if(p)withAlpha(.5*(1-a),()=>shape(scallop(p.x,p.y,30+a*60,20+a*40,5,.2,i),{fill:null,lw:2,key:i,stroke:'#e6ebf2'}))}}},
 {a:7.4,b:8.7,lb:1,dark:true,d3:1,cam:(lt,d,t)=>{const u=easeIn(lt/d);return{...NF,fog:[20000,90000],p:[3650,DECK+1850,-60],tg:[bergX(t),500,BZ],fov:lerp(46,14,u)}},
  draw:(lt,d,t)=>sceneOpen(t)},
 {a:8.7,b:10.3,lb:1,dark:true,d3:1,shake:(lt)=>[.2,.6,1.0].some(x=>lt>x&&lt<x+.15)?18:3,subj3:()=>NEST3,
  cam:(lt,d,t)=>({...NF,p:V3.add(NEST3,[-760,lerp(60,140,lt/d),-620]),tg:V3.add(NEST3,[0,170,0]),fov:fovP(46,t,8.9,.15,.25)}),
  draw:(lt,d,t)=>sceneOpen(t,{nest:(TR)=>{lookouts(TR,simTime(t),2);nestBell(TR)}}),
  post:(lt)=>{[.2,.6,1.0].forEach((x,i)=>{const a=prog(lt,x,x+.5);if(a>0&&a<1)T('ДЗИНЬ!',760+i*200,300+i*70,90*(1+a*.4),{c:'#ffd98a',a:1-a,rot:-.1+i*.1})})}},
 {a:10.3,b:12.0,lb:1,dark:true,d3:1,whipIn:[1500,0],shake:(lt)=>lt>.25&&lt<.7?14:2,
  cam:(lt,d,t)=>{const u=easeOut(lt/d);return{...IF,p:V3.lerp([900,700,100],[640,560,560],u),tg:V3.lerp([300,400,900],[500,470,950],u),fov:fovP(54,t,10.6,.2,.4),roll:lerp(.1,-.03,u)}},
  draw:(lt,d,t)=>bridgeRoom(t,{tel:easeOut(prog(lt,.2,.45)),wheel:-lt*lt*6,berg:.4,bergX:0,extra:()=>crew3([-250,0,500],1.4,{aL:2.2,aR:1.6,face:'o',key:21})})},
 {a:12.0,b:14.2,lb:1,dark:true,d3:1,cam:(lt,d,t)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([12000,9000,-9000],[9000,4200,-7600],u),tg:[2500,0,-900],fov:44,roll:.05}},
  draw:(lt,d,t)=>sceneOpen(t)},
 {a:14.2,b:15.4,lb:1,dark:true,d3:1,shake:()=>14,cam:(lt,d,t)=>{const x=lerp(3600,2200,lt/d);return{fog:[2000,12000],fogA:.6,fogC:'#0b2033',p:[x+4600,-650,-2900],tg:[x,-330,-470],fov:56,roll:.06}},
  draw:(lt,d,t)=>underwater(t,{gash:lerp(.2,.7,lt/1.2),bergX:bergX(t),TR:shipTR(t)})},
 {a:15.4,b:LT.L2,lb:t=>1-prog(t,17.7,18.5),dark:true,d3:1,subj3:t=>t<17.2?shipTR(simTime(t)).p([VENT[0],DECK+300,VENT[2]]):subjD(t),
  shake:(lt,t)=>t<FREEZE?12:0,
  cam:(lt,d,t)=>{const TR=shipTR(simTime(t));if(t<FREEZE){const u=prog(t,15.4,FREEZE);return{...NF,p:TR.p([lerp(4250,4150,u),DECK+lerp(250,330,u),lerp(450,600,u)]),tg:TR.p([3300,DECK+450,-350]),fov:60,roll:.05}}
    const p=ease(prog(t,FREEZE,18.0)),C=TR.p([3500,DECK+350,0]);const P1=TR.p([lerp(4300,4150,p),DECK+lerp(380,300,p),lerp(650,-1000,p)]);
    const qq=ease(prog(t,18.0,LT.L2)),P2=TR.p([UD[0]+620,UD[1]+230,UD[2]+380]);return{...NF,p:V3.lerp(P1,P2,qq),tg:V3.lerp(C,TR.p([UD[0],UD[1]+110,UD[2]]),qq),fov:52,roll:Math.sin(Math.PI*p)*.07}},
  draw:(lt,d,t)=>openDeck(t,{uncle:(TR)=>uncleOpen(t,TR)}),post:(lt,d,t)=>{ripple(t);freezeTint(t)}},
 {a:LT.L2,b:S_.FLY,dark:true,d3:1,whipOut:[-1500,0],subj3:subjD,
  cam:(lt,d,t)=>{const TR=frozenTR(),u=ease(lt/d);return{...NF,p:TR.p([UD[0]+lerp(520,380,u),UD[1]+lerp(220,170,u),UD[2]+lerp(320,-300,u)]),tg:TR.p([UD[0],UD[1]+110,UD[2]]),fov:fovP(50,t,LT.L2+.3,.1,.5),roll:lerp(-.04,.03,u)}},
  draw:(lt,d,t)=>openDeck(t,{uncle:(TR)=>uncleOpen(t,TR)}),post:(lt,d,t)=>freezeTint(t)},
];

/* =================== СЦЕНИ ПОЯСНЕННЯ =================== */
const stamp=(t,t0,txt,x,y,size,rot=-.12,c=RED)=>{if(y<500&&x>500&&x<1400)y=y<250?820:860;const a=prog(t,t0,t0+.18);if(a<=0)return;const sc=lerp(2.6,1,easeOut(a));
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(sc,sc);ctx.globalAlpha*=a;ctx.font=`700 ${size}px Hand`;const w=ctx.measureText(txt).width+50;
  shape(rrP(-w/2,-size*.75,w,size*1.5,14),{fill:null,lw:7,stroke:c,key:7});T(txt,0,0,size,{c});ctx.restore()};
const popT=(t,t0,txt,x,y,size,o={})=>{if(y<500&&x>700&&x<1300)y=y<200?835:910;const a=prog(t,t0,t0+.25);if(a<=0)return;T(txt,x,y,size,{...o,sc:back(a),a:Math.min(1,a*3)})};
function newspapers(t,n=26,c=[0,1800,0]){for(let i=0;i<n;i++){const ph=(i*0.137)%1;const x=c[0]+((i*1700-t*1300)%14000+14000)%14000-7000,y=c[1]+((i*577)%2400)+Math.sin(t+i)*200,z=c[2]+((i*911)%9000)-4500;
  paper3([x,y,z],i,t,{sz:3.2,txt:i%3===0?'1912':(i%3===1?'НЕПОТОПЛЮВАНИЙ':null),ts:i%3===1?14:34})}}
const BANNER=[300,DECK+3200,0];
function flyDay(t,o={}){shipScene(t,{sky:DAY,lights:-1,speed:900,funnels:o.funnels,extra:(TR)=>{newspapers(t,o.np===undefined?26:o.np);if(o.extra)o.extra(TR)}})}
function funnelUncle(t){const B=[-1330,DECK+1825,0];q(V3.add(B,[0,0,1]),()=>{const p=P3(B);if(!p)return;const s=p.s*1.7;ctx.save();ctx.beginPath();ctx.rect(p.x-400*s,p.y-500*s,800*s,500*s+4*s);ctx.clip();
  const up=back(prog(t,LT.L4+1.6,LT.L4+2.1));uncle(p.x,p.y+lerp(200,40,up)*s,s,{mouth:mouthAt(t),aR:2.4+.4*Math.sin(t*9),aL:.3,headRef:true,shadow:false});ctx.restore()})}
const PEOPLE=(()=>{const R=rng(17),a=[];for(let i=0;i<340;i++){const r=Math.sqrt(R()),ang=R()*TAU;a.push({x:Math.cos(ang)*r*2600,z:Math.sin(ang)*r*420,hh:(1-r)*1400,k:i})}return a})();
function heap(t,amt){for(const p of PEOPLE){if(p.k/PEOPLE.length>amt)continue;const drop=Math.max(0,1-(amt-p.k/PEOPLE.length)*8);person([p.x,DECK+(Math.abs(p.x)<2200&&Math.abs(p.z)<350?600:15)+p.hh+drop*1500,p.z],1.25,p.k,{arm:p.k%4===0,c:['#fff','#f0c040','#9fd0f0','#e8a0a0'][p.k%4]})}}
function sparkles(t,C,n=10,R0=900){for(let i=0;i<n;i++){const a=(t*1.5+i/n)%1;const P=V3.add(C,[Math.cos(i*2.4)*R0,Math.sin(i*1.7)*300+200,Math.sin(i*2.4)*R0*.4]);bb(P,(s)=>withAlpha(Math.sin(Math.PI*a),()=>shape(star(0,0,60*s,18*s,4,0),{fill:'#f0c040',lw:2,key:i})),{dz:-100})}}
function iceFloes(seed,n,C,R0,o={}){const R=rng(seed);for(let i=0;i<n;i++){const x=C[0]+(R()-.5)*R0*2,z=C[2]+(R()-.5)*R0*2,r=150+R()*500;const pts=[];for(let k=0;k<7;k++){const a=k/7*TAU;pts.push([x+Math.cos(a)*r*(.7+.4*R()),3,z+Math.sin(a)*r*(.7+.4*R())])}poly3(pts,{fill:o.fill||'#dfe9f2',lw:1.8,key:i})}}
function morseArcs(t,A,B){for(let i=0;i<6;i++){const u=(t*.6+i/6)%1;const P=V3.lerp(A,B,u);P[1]+=Math.sin(Math.PI*u)*2500;bb(P,(s)=>withAlpha(Math.sin(Math.PI*u),()=>{shape(arcP(0,0,180*s,-.8,.8,10),{closed:false,lw:4,stroke:'#ffd98a',key:i});shape(arcP(0,0,300*s,-.8,.8,12),{closed:false,lw:3,stroke:'#ffd98a',key:i+1})}),{nofog:true})}}
function speedLines(t,n=40){const R=rng(8);for(let i=0;i<n;i++){const y=R()*H,sp=2000+R()*2000,x=W-((t*sp+R()*W*2)%(W*2));withAlpha(.35,()=>line(x,y,x+200+R()*300,y,{lw:2,stroke:'#cfe0ff',key:i}))}}
function lockerPanel(t){ // шафка з замком + «думка» про офіцера вдома
  sprite([3330,DECK+1820,-150],2.2,0,0,()=>{shape(rectP(-70,-90,140,180),{fill:'#7a5a3a',lw:4,key:1});line(0,-90,0,90,{lw:3});shape(arcP(0,-5,22,Math.PI,TAU,8),{closed:false,lw:6,key:2,stroke:'#c9a46a'});shape(rectP(-26,-5,52,44),{fill:'#f0c040',lw:4,key:3});T('бінокль',0,-120,40,{c:'#e6ebf2'})},{dz:-50});
}
function officerHome(x,y,s,t){ctx.save();ctx.translate(x,y);ctx.scale(s,s);shape(rrP(-260,-200,520,400,40),{fill:'#fffaf0',lw:4,key:1});for(let i=0;i<3;i++)shape(circP(-180-i*40,230+i*40,18-i*5,10),{fill:'#fffaf0',lw:3,key:i});
  shape(rrP(-140,0,200,140,20),{fill:'#9c4a3a',lw:3,key:2});shape(rrP(-160,-80,60,200,20),{fill:'#9c4a3a',lw:3,key:3});
  man(-40,110,1.1,{cap:true,face:'smile',aL:.4,aR:.8,noLegs:true,shadow:false,key:30});
  const sw=Math.sin(t*4)*.4;ctx.save();ctx.translate(20,40);ctx.rotate(sw);line(0,0,0,50,{lw:3});shape(circP(0,62,12,8),{fill:'#f0c040',lw:3,key:5});line(0,74,0,110,{lw:5,stroke:'#f0c040'});line(0,100,12,100,{lw:4,stroke:'#f0c040'});ctx.restore();
  T('ключ — у кишені, вдома',0,-150,40,{c:RED});ctx.restore()}
function snail(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);shape(ellP(0,0,120,30),{fill:'#e8d9a0',lw:4,key:1});shape(circP(-20,-60,60,20),{fill:'#c9a46a',lw:4,key:2});
  shape(arcP(-20,-60,35,0,TAU*.8,14),{closed:false,lw:3,key:3});line(90,-20,110,-80,{lw:3});line(105,-20,135,-75,{lw:3});dot(110,-82,6);dot(136,-77,6);ctx.restore()}
function medal(x,y,s,t){ctx.save();ctx.translate(x,y);ctx.scale(s*(.35+.65*Math.abs(Math.cos(t*3))),s);shape([[-60,-260],[0,-120],[60,-260]],{fill:RED,lw:4,key:1});shape(circP(0,0,130,30),{fill:'#f0c040',lw:5,key:2});
  T('ПЛАН',0,-35,56);T('177%',0,30,62,{c:RED});ctx.restore()}
function partyHat(P,s){bb(P,(sc)=>{const r=sc*s;shape([[-40*r,0],[0,-110*r],[40*r,0]],{fill:'#e8a0a0',lw:2.4,key:3});dot(0,-112*r,12*r,'#f0c040')},{dz:-20})}

const CUTC=[0,200,0];
const fillAt=(t,t0,idx,dt=.3,dur=.8,mx=1)=>{const f=[];for(const i of idx)f[i]=prog(t,t0+(15-i)*dt-(15-idx[idx.length-1])*dt,t0+(15-i)*dt-(15-idx[idx.length-1])*dt+dur)*mx;return f};
const presenter=(t,P,s,o={})=>uncle3(P,s,{mouth:mouthAt(t),aR:o.aR===undefined?(mouthAt(t)>.3?1.4+.3*Math.sin(t*3):.6):o.aR,aL:o.aL||.2,look:o.look||0,face:o.face,dz:o.dz||0,flip:o.flip});
const shotsExplain=[
 /* ---- FLY: квітень 1912, «непотоплюваний» ---- */
 {a:S_.FLY,b:S_.FLY+4,d3:1,whipIn:[-1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([-15000,7000,-15000],[-4200,2300,-5200],u),tg:V3.lerp([0,1500,0],[1500,1600,0],u),fov:46,roll:lerp(-.08,.02,u)}},
  draw:(lt,d,t)=>flyDay(t),post:(lt)=>popT(lt,.4,'квітень 1912',960,900,90,{c:'#1c1c1c'})},
 {a:S_.FLY+4,b:K_.SPOIL-.25,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([-3200,500,3000],[1800,900,3200],u),tg:V3.lerp([-500,1800,0],[300,2600,0],u),fov:56,roll:lerp(.05,-.03,u)}},
  draw:(lt,d,t)=>flyDay(t,{extra:()=>label3(BANNER,'«ПРАКТИЧНО НЕПОТОПЛЮВАНИЙ»',60,{box:'#fffaf0',k:5})})},
 {a:K_.SPOIL-.25,b:LT.L4,d3:1,whipOut:[0,-1300],shake:(lt,t)=>t>K_.SPOIL?20*Math.exp(-(t-K_.SPOIL)*3):0,
  cam:(lt,d,t)=>{const u=easeOut(lt/d);return{...DF,p:V3.lerp([1800,1300,3600],[900,DECK+2900,1500],u),tg:BANNER,fov:fovP(52,t,K_.SPOIL,.25,.4),roll:-.04}},
  draw:(lt,d,t)=>flyDay(t,{extra:()=>{label3(BANNER,'«ПРАКТИЧНО НЕПОТОПЛЮВАНИЙ»',60,{box:'#fffaf0',k:5})}}),post:(lt,d,t)=>stamp(t,K_.SPOIL,'СПОЙЛЕР: НІ',960,560,110)},
 /* ---- FUN: 4 труби ---- */
 {a:LT.L4,b:LT.L4+2.4,d3:1,whipIn:[0,-1300],cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([-2600,DECK+300,2200],[1600,DECK+1700,2600],u),tg:V3.lerp([-200,DECK+1100,0],[400,DECK+1500,0],u),fov:58,roll:lerp(.06,-.02,u)}},
  draw:(lt,d,t)=>flyDay(t,{np:8,extra:()=>FUN.forEach((fx,i)=>{if(lt>.2+i*.3)label3([fx-200,DECK+2050,0],String(i+1),100,{k:3,c:i===3?RED:'#1c1c1c'})})})},
 {a:LT.L4+2.4,b:K_.POOR-.2,d3:1,subj3:()=>[-1330,DECK+1900,0],cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([-400,DECK+2900,1300],[-900,DECK+2350,700],u),tg:[-1330,DECK+1900,0],fov:50,roll:lerp(-.05,.03,u)}},
  draw:(lt,d,t)=>flyDay(t,{np:8,extra:()=>{funnelUncle(t);label3([-1330,DECK+2500,-200],'ФАЛЬШИВА',70,{k:2.2,c:RED,box:'#fffaf0',stroke:RED})}})},
 {a:K_.POOR-.2,b:S_.CUT,d3:1,whipOut:[1500,0],shake:(lt,t)=>t>K_.POOR?10*Math.exp(-(t-K_.POOR)*3):0,
  cam:(lt,d,t)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([-1500,DECK+900,5200],[-800,DECK+1200,4300],u),tg:[0,DECK+900,0],fov:fovP(50,t,K_.POOR,.2,.4)}},
  draw:(lt,d,t)=>flyDay(t,{np:0,funnels:[1900,900,-100]}),post:(lt,d,t)=>{popT(t,K_.POOR,'3 труби = бідно',960,180,90,{c:'#1c1c1c'});withAlpha(.18,()=>{ctx.fillStyle='#808080';ctx.fillRect(0,0,W,H)})}},
 /* ---- CUT: 16 відсіків ---- */
 {a:S_.CUT,b:S_.CUT+3.6,d3:1,whipIn:[1500,0],subj3:()=>[-5200,400,-900],cam:(lt,d)=>{const u=ease(lt/d);return{fog:[30000,60000],fogA:0,p:orb(lerp(-.9,-.4,u),lerp(10500,9000,u),lerp(3800,2200,u),CUTC),tg:[lerp(-1500,-500,u),-100,0],fov:50,roll:lerp(.05,0,u)}},
  draw:(lt,d,t)=>cutaway(t,{nums:i=>prog(lt,.3+(15-i)*.13,.5+(15-i)*.13),extra:()=>presenter(t,[-5600,KEEL-40,-900],3.4)}),post:(lt)=>popT(lt,2.4,'16 відсіків',960,150,84)},
 {a:S_.CUT+3.6,b:K_.TRAY-.35,d3:1,subj3:()=>[2500,300,0],cam:(lt,d)=>{const u=ease(lt/d);return{fog:[30000,60000],fogA:0,p:orb(lerp(-.35,.25,u),lerp(9000,7000,u),lerp(2600,3000,u),[1200,200,0]),tg:[lerp(0,1500,u),200,0],fov:52,roll:lerp(0,-.04,u)}},
  draw:(lt,d,t)=>{const TR=makeTR([0,lerp(0,-120,prog(lt,0,1.6)),0],0,lerp(0,.02,prog(lt,0,1.6)));cutaway(t,{TR,sea:false,fill:fillAt(lt,0,[12,13,14,15],.25,.6,.85),hi:i=>prog(lt,2.4,2.8)*(1+.3*Math.sin(t*10)),nums:()=>1,red:i=>i>=12})},
  post:(lt)=>{popT(lt,1.6,'затопиш 4 — пливеш',960,150,76,{c:'#2e9e4f'});popT(lt,2.6,'але стінки — не до верху!',960,950,70,{c:RED})}},
 {a:K_.TRAY-.35,b:S_.BOATS-1.5,d3:1,shake:(lt,t)=>t>K_.TRAY?8*Math.exp(-(t-K_.TRAY)*3):0,cam:(lt,d,t)=>{const u=ease(lt/d);return{fog:[30000,60000],fogA:0,p:orb(lerp(-.7,-.2,u),lerp(3400,2900,u),lerp(1900,1500,u),[0,0,0]),tg:[lerp(-300,300,u),80,0],fov:fovP(50,t,K_.TRAY,.25,.4),roll:lerp(.06,-.03,u)}},
  draw:(lt,d,t)=>{ctx.fillStyle='#fff';ctx.fillRect(-400,-400,W+800,H+800);tray3(t,[0,1,2,3,4,5].map(i=>Math.max(0,Math.min(1.6,lt*1.9-i*.7))),.16);
    const P=[-1350,900,-210];line3([-1350,700,-210],[-1350,1400,-210],{lw:26,stroke:'#5aa9e6'});cyl3([-1350,1400,-210],[-1200,1450,-210],50,{fill:'#c0c6ce',n:10})},
  post:(lt)=>popT(lt,.3,'лоток для льоду',960,140,90)},
 {a:S_.BOATS-1.5,b:S_.BOATS,d3:1,whipOut:[-1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{fog:[30000,60000],fogA:0,p:orb(lerp(.1,.35,u),lerp(8500,7600,u),lerp(1600,1900,u),[1200,0,0]),tg:[1600,0,0],fov:52,roll:.03}},
  draw:(lt,d,t)=>{const TR=makeTR([0,-160-lt*60,0],0,.03+lt*.01);const lv=[];for(let i=0;i<16;i++)lv[i]=i>=12?1:Math.max(0,Math.min(1,lt*1.6-(11-i)*.7));const ov=[];for(let i=0;i<16;i++)ov[i]=1;
    cutaway(t,{TR,fill:lv,hi:()=>1,spill:[[12,1],[11,prog(lt,.4,.6)],[10,prog(lt,.9,1.1)]].filter(x=>x[1]>0),nums:()=>1,red:i=>lv[i]>0})}},
 /* ---- BOATS ---- */
 {a:S_.BOATS,b:S_.BOATS+3.6,d3:1,whipIn:[-1500,0],cam:(lt,d)=>{const x=lerp(-3600,-2400,ease(lt/d));return{...DF,p:[x,DECK+1600,1050],tg:[x+1500,DECK+640,200],fov:58,roll:-.03}},
  draw:(lt,d,t)=>shipScene(t,{sky:DAY,lights:-1,speed:600,extra:()=>{}}),post:(lt)=>{const B=(w,x,y,a,c,i)=>{if(a<=0)return;const size=64*a;ctx.save();ctx.translate(x,y);ctx.rotate(i?.03:-.03);ctx.font=`700 ${size}px Hand`;const w2=ctx.measureText(w).width+48;shape(rrP(-w2/2,-size*.8,w2,size*1.6,14),{fill:'#fffaf0',lw:3.4,key:i});T(w,0,0,size,{c});ctx.restore()};B('20 шлюпок',1250,560,back(prog(lt,.3,.6)),'#1c1c1c',0);B('= 1178 місць',1300,720,back(prog(lt,1.4,1.7)),'#2e9e4f',1)}},
 {a:S_.BOATS+3.6,b:K_.TIDY-.3,d3:1,shake:(lt)=>lt>.5?4:0,cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([0,9000,5200],[300,6200,4200],u),tg:[0,DECK+300,0],fov:50,roll:lerp(.08,.02,u)}},
  draw:(lt,d,t)=>shipScene(t,{sky:DAY,lights:-1,speed:600,extra:()=>heap(t,prog(lt,0,2.4))}),post:(lt)=>{popT(lt,.6,'людей: 2200',960,140,100,{c:RED});popT(lt,1.6,'місць: 1178',960,960,80)}},
 {a:K_.TIDY-.3,b:S_.RADIO,d3:1,whipOut:[0,1300],subj3:()=>[-500,DECK+730,250],cam:(lt,d,t)=>{const u=ease(lt/d);return{...DF,p:orb(lerp(-.6,.3,u),850,DECK+880,[-500,DECK+600,250]),tg:[-500,DECK+620,250],fov:fovP(54,t,K_.TIDY,.15,.4)}},
  draw:(lt,d,t)=>shipScene(t,{sky:DAY,lights:-1,speed:600,extra:()=>{presenter(t,[-500,DECK+600,250],.9,{aR:1.1+.5*Math.sin(t*6),face:'smile'});sparkles(t,[-500,DECK+600,0],12,1100)}}),
  post:(lt,d,t)=>{stamp(t,LT.L6+4.0,'ЗАКОН ДОЗВОЛЯВ',1450,640,60,.08);popT(t,K_.TIDY,'зате охайно',960,150,90,{c:'#2e9e4f'})}},
 /* ---- RADIO ---- */
 {a:S_.RADIO,b:S_.RADIO+3.6,d3:1,whipIn:[0,1300],cam:(lt,d)=>{const u=ease(lt/d);return{...IF,p:V3.lerp([700,800,-900],[350,520,150],u),tg:V3.lerp([0,450,900],[0,380,700],u),fov:58,roll:lerp(-.08,.02,u)}},
  draw:(lt,d,t)=>radioRoom(t,{tap:true,storm:45,warn:true}),post:(lt)=>popT(lt,.4,'радіорубка «Марконі»',960,980,64,{c:'#fffaf0'})},
 {a:S_.RADIO+3.6,b:LT.L8-.1,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{...IF,p:orb(lerp(-.5,.5,u),1150,lerp(700,560,u),[-150,250,500]),tg:[-150,260,600],fov:54,roll:lerp(.04,-.04,u)}},
  draw:(lt,d,t)=>radioRoom(t,{tap:true,storm:70,warn:true}),post:(lt,d,t)=>{const n=Math.min(6,1+Math.floor(lt*2.2));T('попереджень про лід: '+n,1150,250,48,{c:RED});popT(lt,1.8,'а передаємо: «ЦІЛУЮ, ТІТКА»',960,985,58,{c:'#fffaf0'})}},
 {a:LT.L8-.1,b:K_.SHUT-.35,d3:1,dark:true,whipIn:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([19500,2400,-23500],[18500,1900,-22500],u),tg:V3.lerp([9000,500,-11000],[5000,700,-6000],u),fov:46,roll:.03}},
  draw:(lt,d,t)=>{const TR2=makeTR([14000,0,-17500],.9,0,0,[0,0,0],.55);shipScene(t,{speed:0,extra:(TR)=>{q([14000,0,-17500],()=>californian(t,TR2,{lights:1}));q([14000,-10,-14000],()=>iceFloes(4,24,[14000,0,-16500],5000));morseArcs(t,[14000,1500,-17500],[0,1500,0])}})},
  post:(lt)=>{popT(lt,.4,'«Каліфорніан»:',960,870,62,{c:'#e6ebf2'});popT(lt,.9,'«Ми стоїмо, навколо лід»',960,960,64,{c:'#ffd98a'})}},
 {a:K_.SHUT-.35,b:S_.SEA,d3:1,whipOut:[0,-1300],shake:(lt,t)=>t>K_.SHUT?24*Math.exp(-(t-K_.SHUT)*2.5):0,cam:(lt,d,t)=>{const u=easeOut(lt/d);return{...IF,p:V3.lerp([250,430,-350],[100,400,-180],u),tg:[-150,215,430],fov:fovP(50,t,K_.SHUT,.3,.5),roll:lerp(.08,-.05,u)}},
  draw:(lt,d,t)=>radioRoom(t,{tap:true,storm:30,face:'o',mouth:Math.abs(Math.sin(t*14))}),
  post:(lt,d,t)=>{const a=prog(t,K_.SHUT,K_.SHUT+.25);if(a>0){T('ЗАТКНИСЬ!',960,420,lerp(30,150,easeOut(a)),{c:RED,rot:-.05});popT(t,K_.SHUT+.6,'я зайнятий',1450,880,80,{c:'#fffaf0'})}popT(t,K_.SHUT+1.6,'(дослівно)',1500,960,54,{c:'#c9a46a'})}},
 /* ---- SEA: швидкість, без місяця, штиль ---- */
 {a:S_.SEA,b:S_.SEA+4,d3:1,dark:true,whipIn:[0,-1300],shake:()=>5,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([6500,250,-900],[5600,350,-1300],u),tg:[3000,900,0],fov:60,roll:.06}},
  draw:(lt,d,t)=>{shipScene(t,{speed:5200});speedLines(t)},post:(lt)=>{popT(lt,.3,'22 вузли — майже максимум',960,140,70,{c:'#e6ebf2'});popT(lt,1.6,'місяця: нема',1500,960,60,{c:'#ffd98a'})}},
 {a:S_.SEA+4,b:S_.NEST,d3:1,dark:true,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,fog:[20000,90000],p:V3.lerp([-3000,900,-9000],[-1500,700,-8500],u),tg:[2500,900,2000],fov:60,roll:.02}},
  draw:(lt,d,t)=>shipScene(t,{ship:false,mirror:true,extra:()=>{q([8000,500,-2000],()=>{berg3([8000,0,-2000]);label3([8000,3400,-2000],'цієї ночі: тиша',56,{k:5,c:'#ffd98a'})});q([-2500,500,7000],()=>{berg3([-2500,0,7000]);label3([-2500,3400,7000],'зазвичай: піна',56,{k:5,c:'#e6ebf2'});for(let i=0;i<16;i++){const a=i/16*TAU;bb([-2500+Math.cos(a)*2600,30,7000+Math.sin(a)*1700],(s)=>shape(scallop(0,0,(160+40*Math.sin(t*3+i))*s,60*s,5,.3,i),{fill:'#e6ebf2',lw:1.6,key:i}))}})}}),
  post:(lt)=>{popT(lt,.5,'море як дзеркало',960,140,74,{c:'#e6ebf2'});popT(lt,1.8,'нема піни — нема айсберга',960,960,62,{c:'#ffd98a'})}},
 /* ---- NEST: біноклі ---- */
 {a:S_.NEST,b:S_.NEST+3.4,d3:1,dark:true,subj3:()=>NEST3,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:orb(lerp(.9,-.3,u),lerp(850,620,u),DECK+lerp(2200,1950,u),NEST3),tg:V3.add(NEST3,[0,150,0]),fov:50,roll:lerp(.05,-.05,u)}},
  draw:(lt,d,t)=>shipScene(t,{nest:(TR)=>lookouts(TR,t,1)}),post:(lt)=>stamp(lt,.8,'БІНОКЛІВ: 0',1450,900,80,-.06)},
 {a:S_.NEST+3.4,b:S_.BRIDGE,d3:1,dark:true,whipOut:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([3700,DECK+2000,-1100],[3900,DECK+2400,-1800],u),tg:V3.lerp([3330,DECK+1820,-150],[3200,DECK+2200,-150],u),fov:50,roll:-.04}},
  draw:(lt,d,t)=>shipScene(t,{nest:(TR)=>lookouts(TR,t,1),extra:()=>lockerPanel(t)}),post:(lt,d,t)=>{const a=back(prog(lt,.9,1.4));if(a>0)officerHome(1400,560,a*.95,t)}},
 /* ---- BRIDGE: 37 секунд ---- */
 {a:S_.BRIDGE,b:K_.TURN-.2,d3:1,dark:true,whipIn:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...IF,p:V3.lerp([0,700,-600],[200,520,100],u),tg:[0,450,1700],fov:56,roll:lerp(-.05,.02,u)}},
  draw:(lt,d,t)=>bridgeRoom(t,{berg:lerp(.3,1.3,lt/d),bergX:-200,extra:()=>crew3([-450,0,1300],1.3,{aL:2.6,aR:.3,face:'o',key:22,flip:-1})}),
  post:(lt,d)=>{const n=Math.max(0,Math.ceil(37*(1-lt/d)));clockFace(1600,250,150,0,{sector:1-n/60});T(String(n),1600,250,110,{c:RED});popT(lt,.2,'від «бачу» до удару',1600,450,46,{c:'#e6ebf2'})}},
 {a:K_.TURN-.2,b:S_.BRIDGE+5.3,d3:1,dark:true,shake:(lt)=>8,cam:(lt,d,t)=>{const u=ease(lt/d);return{...IF,p:orb(lerp(-.8,.6,u),lerp(900,700,u),lerp(650,550,u),[200,400,800]),tg:[250,380,800],fov:fovP(56,t,K_.TURN,.25,.4),roll:lerp(.1,-.08,u)}},
  draw:(lt,d,t)=>bridgeRoom(t,{tel:easeOut(prog(lt,.1,.4)),wheel:-lt*9,berg:1.2,bergX:-200,extra:()=>crew3([-300,0,450],1.4,{aL:2.2,aR:1.7,face:'o',key:23,rot:.1*Math.sin(t*20)})}),
  post:(lt)=>{stamp(lt,.3,'КЕРМО НА БОРТ',700,180,64,-.08);stamp(lt,1.1,'МАШИНИ НАЗАД',1250,320,64,.06)}},
 {a:S_.BRIDGE+5.3,b:S_.UNDER,d3:1,dark:true,whipOut:[0,1300],cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([2000,14000,-2500],[3000,11000,-4200],u),tg:[2500,0,-1200],fov:48,roll:.3}},
  draw:(lt,d,t)=>shipScene(t,{TR:makeTR([0,0,0],-.08*ease(prog(lt,0,d))),berg:[lerp(8500,5000,lt/d),0,BZ],extra:()=>{if(t>K_.SLOW-.3){const u=prog(t,K_.SLOW-.3,S_.UNDER);bb([lerp(-3000,6000,u),20,1300],(s)=>snail(0,0,s*6),{nofog:true})}}}),
  post:(lt,d,t)=>{popT(lt,.3,'повертає…',960,140,80,{c:'#e6ebf2'});popT(t,K_.SLOW,'повільно. дуже.',960,960,74,{c:'#ffd98a'})}},
 /* ---- UNDER: 90 метрів, 5 відсіків ---- */
 {a:S_.UNDER,b:S_.UNDER+2.8,d3:1,dark:true,whipIn:[0,1300],shake:()=>12,cam:(lt,d)=>{const x=lerp(4200,1800,lt/d);return{fog:[2000,14000],fogA:.6,fogC:'#0b2033',p:[x+4600,-650,-2900],tg:[x,-330,-470],fov:56,roll:.08}},
  draw:(lt,d,t)=>underwater(t,{gash:lerp(.1,1,lt/d),bergX:lerp(2600,-400,lt/d)}),post:(lt)=>popT(lt,1.2,'90 метрів',960,150,96,{c:'#e6ebf2'})},
 {a:S_.UNDER+2.8,b:K_.MATH-.3,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{fog:[30000,60000],fogA:0,p:orb(lerp(-.4,.1,u),lerp(9000,8200,u),lerp(3000,2400,u),[1500,0,0]),tg:[1500,0,0],fov:50,roll:-.03}},
  draw:(lt,d,t)=>{const TR=makeTR([0,-100,0],0,.02);cutaway(t,{TR,fill:fillAt(lt,0,[11,12,13,14,15],.3,.6,.9),nums:()=>1,red:i=>i>=11})},
  post:(lt,d,t)=>{popT(t,K_.WATER5,'затоплено: 5',960,150,90,{c:RED});popT(lt,2.2,'витримує: 4',960,960,80,{c:'#2e9e4f'})}},
 {a:K_.MATH-.3,b:S_.DRAW,d3:1,whipOut:[1500,0],shake:(lt,t)=>t>K_.MATH?20*Math.exp(-(t-K_.MATH)*2.5):0,cam:(lt,d,t)=>{const u=easeOut(lt/d);return{fog:[30000,60000],fogA:0,p:V3.lerp([1500,2200,9000],[1500,1500,7000],u),tg:[1200,600,0],fov:fovP(52,t,K_.MATH,.3,.5),roll:lerp(.06,-.02,u)}},
  draw:(lt,d,t)=>{const TR=makeTR([0,-300-lt*80,0],0,.05+lt*.01);cutaway(t,{TR,fill:fillAt(99,0,[10,11,12,13,14,15]),nums:()=>0,hi:()=>1});presenterBig(t)},
  post:(lt,d,t)=>{const a=prog(t,K_.MATH,K_.MATH+.2);if(a>0)T('5 > 4',960,330,lerp(40,260,easeOut(a)),{c:RED,rot:-.04});popT(t,K_.MATH+.8,'математика невблаганна',960,960,64)}},
];
function presenterBig(t){uncle3([-300,-250,2600],3.4,{mouth:mouthAt(t),aR:2.3,aL:.2,face:'calm',dz:20000})}

/* ---- шлюпки, ракети, розлам, світанок, правила ---- */
const DAVX=1650,DAVZ=-470;
function boatLower(t,y,n){const TR=makeTR([DAVX,y,DAVZ-150],0);
  q([DAVX,y+200,DAVZ-150],()=>{for(const dx of[-300,300])rope3([DAVX+dx,DECK+800,DAVZ-150],[DAVX+dx,y+110,DAVZ-150],0,{lw:2});
    boat3(TR,{L:380,W:120,H:100,people:(TR,Hh)=>{for(let i=0;i<14;i++){const sx=lerp(-300,300,(i%7)/6),sz=i<7?-55:55;const on=i<n;
      if(on)person(TR.p([sx,Hh-10,sz]),.9,i,{c:['#fff','#f0c040','#9fd0f0'][i%3]});else bb(TR.p([sx,Hh+5,sz]),(s)=>shape(rectP(-14*s,-6*s,28*s,12*s),{fill:'#2e9e4f',lw:1.4,key:i}))}}})})}
function deckParty(t){for(let i=0;i<9;i++){const P=[-1100+i*130,DECK+605,-300+((i*97)%200)];person(P,1.5,i,{arm:true,c:['#fff','#f0c040','#9fd0f0','#e8a0a0'][i%4]});
  bb(V3.add(P,[30,140,0]),(s)=>{shape([[-10*s,0],[10*s,0],[6*s,30*s],[-6*s,30*s]],{fill:'#f0c040',lw:1.6,key:i})},{dz:-10})}}
function breakTR(t,which){ // розлам: 0 — цілий, 1 — ніс, 2 — корма
  const u=prog(t,S_.BREAK,S_.BREAK+3.3),v=prog(t,S_.BREAK+3.3,S_.CARP);
  if(which===0)return makeTR([0,-lerp(300,700,u),0],0,lerp(.07,.2,u),0,[-600,0,0]);
  if(which===1)return makeTR([0,-700-v*4000,0],0,.2+v*.6,0,[-600,0,0]);
  return makeTR([0,-700+lerp(0,500,Math.min(1,v*3))-Math.max(0,v-.45)*6000,0],0,.2+lerp(0,1.25,easeOut(Math.min(1,v*1.6))),0,[-600,0,0])}
function sinking(t,o={}){const brk=t>=S_.BREAK+3.3;const fl=(Math.sin(t*37)>.6||t>S_.BREAK+3.8)?-1:1;
  shipScene(t,{speed:0,smoke:false,clip:true,under:true,lights:fl,...(brk?{TR:breakTR(t,2),cut:[-4600,-600],TR2:breakTR(t,1),cut2:[-600,4600]}:{TR:breakTR(t,0)}),
    post2:()=>{if(brk){const p=P3([-600,0,0]);if(p)for(let i=0;i<8;i++){const a=(t*1.2+i/8)%1;withAlpha((1-a)*.55,()=>shape(circP(p.x+(i-4)*40*p.s*8,p.y-a*200*p.s*6,(20+a*60)*p.s*6,22),{fill:'#cfe0ff',lw:2,key:i}))}}}})}
const CARPX=[-26000,0,9000];
function lifeboatsSea(t,seed,n,R0,C=[0,0,0]){const R=rng(seed);for(let i=0;i<n;i++){const P=[C[0]+(R()-.5)*R0*2,0,C[2]+(R()-.5)*R0*2];const yaw=R()*TAU,bob=Math.sin(t*1.5+i)*20;
  q(P,()=>boat3(makeTR([P[0],bob-20,P[2]],yaw,0,.05*Math.sin(t+i)),{L:380,W:120,H:100,people:(TR,Hh)=>{for(let k=0;k<5;k++)person(TR.p([lerp(-260,260,k/4),Hh-10,0]),.9,k+i*7,{c:'#fff'})}}))}}
function rulesHeap(TR){for(let lay=0;lay<5;lay++)for(const side of[-1,1])for(let i=0;i<8;i++){const x=-2400+i*660,z=side*(150+lay*30);boxT(TR,x-160,DECK+700+lay*130,z-60,x+160,DECK+800+lay*130,z+60,{fill:'#f4f4f4',key:lay*40+i,lw:1.8})}}
function searchBeam(P,dir,len,a){const E=V3.add(P,V3.mul(dir,len)),side=V3.norm(V3.cross(dir,[0,1,0]));const A=V3.add(E,V3.mul(side,len*.12)),B=V3.add(E,V3.mul(side,-len*.12));
  withAlpha(a,()=>poly3([P,A,B],{fill:'rgba(255,240,190,.35)',stroke:null}))}
function stable(t){ // двері на причалі + кінь під водою
  const lock=prog(t,K_.HORSE+.3,K_.HORSE+.7);
  qbox(-900,-100,-300,900,40,300,{fill:'#9c7a52',key:1});
  qbox(-500,40,-60,-420,900,60,{fill:'#7a5a3a',key:2});qbox(420,40,-60,500,900,60,{fill:'#7a5a3a',key:3});qbox(-500,900,-60,500,980,60,{fill:'#7a5a3a',key:4});
  q([0,470,-20],()=>{const ang=lerp(1.2,0,easeOut(prog(t,K_.HORSE-.2,K_.HORSE+.3)));const TR=makeTR([-420,40,-40],ang,0,0,[0,0,0]);boxT(TR,0,0,-15,840,860,15,{fill:'#c9a46a',key:5,deco:(f,m)=>{if(f==='front'||f==='back'){line3(m(0,0),m(1,1),{lw:4,key:1});line3(m(1,0),m(0,1),{lw:4,key:2})}}});
    if(lock>0){const p=P3([300,460,-80]);if(p){const s=p.s*back(lock);shape(rectP(p.x-40*s,p.y-30*s,80*s,70*s),{fill:'#f0c040',lw:3,key:6});shape(arcP(p.x,p.y-30*s,28*s,Math.PI,TAU,8),{closed:false,lw:6,key:7})}}});
}
const shotsLate=[
 /* ---- DRAW: Ендрюс ---- */
 {a:S_.DRAW,b:S_.DRAW+3.7,d3:1,whipIn:[1500,0],subj3:()=>[-200,500,900],cam:(lt,d)=>{const u=ease(lt/d);return{...IF,p:V3.lerp([0,3600,-1800],[300,1600,-1700],u),tg:V3.lerp([0,0,0],[0,250,200],u),fov:50,roll:lerp(.15,.03,u)}},
  draw:(lt,d,t)=>blueprintTable(t,{dmg:prog(lt,.5,2),extra:()=>presenter(t,[-750,0,150],2.2,{aR:2.0,face:'calm',dz:2500})}),
  post:(lt)=>{popT(lt,.3,'Томас Ендрюс, конструктор',960,140,62,{c:'#fffaf0'});const a=prog(lt,1.4,1.8);if(a>0){clockFace(1580,700,170,1.5,{sector:.125*a});T('1–1,5 год',1580,920,54,{c:'#fffaf0'})}}},
 {a:S_.DRAW+3.7,b:K_.PLAN-.3,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{...IF,p:orb(lerp(-.5,.1,u),3000,1200,[0,0,0]),tg:[0,500,0],fov:50,roll:-.03}},
  draw:(lt,d,t)=>blueprintTable(t,{dmg:1,extra:()=>{const a=easeOut(prog(lt,.2,.9)),b=easeOut(prog(lt,.8,1.8));qbox(-600,0,-100,-250,lerp(1,500,a),200,{fill:'#9fd0f0',key:7});qbox(250,0,-100,600,lerp(1,880,b),200,{fill:'#e8a0a0',key:8});
    if(a>.9)label3([-425,620,50],'прогноз 1:30',46,{k:2.6,c:'#fffaf0',dz:-3000});if(b>.9)label3([120,1000,50],'факт 2:40',46,{k:2.6,c:'#ffb0a0',dz:-3000})}})},
 {a:K_.PLAN-.3,b:S_.LAUNCH,d3:1,whipOut:[0,-1300],shake:(lt,t)=>t>K_.PLAN?10*Math.exp(-(t-K_.PLAN)*3):0,cam:(lt,d,t)=>{const u=ease(lt/d);return{...IF,p:orb(lerp(.3,.7,u),2300,1500,[0,0,0]),tg:[0,400,0],fov:fovP(50,t,K_.PLAN,.2,.4),roll:.04}},
  draw:(lt,d,t)=>blueprintTable(t,{dmg:1}),post:(lt,d,t)=>{if(t>K_.PLAN){medal(960,560,back(prog(t,K_.PLAN,K_.PLAN+.4))*1.6,t);confetti(t,70)}popT(t,K_.PLAN+.3,'ПЕРЕВИКОНАЛИ',960,150,90,{c:RED})}},
 /* ---- LAUNCH: 12 з 40 ---- */
 {a:S_.LAUNCH,b:K_.COLD-.3,d3:1,dark:true,whipIn:[0,-1300],subj3:(t)=>[DAVX,lerp(DECK+600,150,prog(t-S_.LAUNCH,0,4)),DAVZ-150],
  cam:(lt,d)=>{const y=lerp(DECK+600,150,prog(lt,0,4));return{...NF,p:[DAVX+900,y+lerp(500,250,lt/d),DAVZ-1300],tg:[DAVX,y+60,DAVZ-150],fov:56,roll:-.05}},
  draw:(lt,d,t)=>shipScene(t,{speed:0,lights:1,boatsGone:(bx,side)=>bx===DAVX&&side<0,extra:()=>boatLower(t,lerp(DECK+600,150,prog(lt,0,4)),12)}),post:(lt,d,t)=>{const n=Math.min(12,Math.floor(lt*5));T(n+' / 40',1180,330,110,{c:RED});popT(lt,1.2,'перші шлюпки — напівпорожні',960,960,58,{c:'#e6ebf2'})}},
 {a:K_.COLD-.3,b:S_.CALIF,d3:1,dark:true,shake:()=>3,cam:(lt,d,t)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([-300,DECK+2700,-3600],[-450,DECK+2400,-3200],u),tg:[-550,DECK+650,-200],fov:fovP(46,t,K_.COLD,.15,.4),roll:.05}},
  draw:(lt,d,t)=>shipScene(t,{speed:0,lights:1,extra:()=>deckParty(t)}),post:(lt,d,t)=>{popT(t,K_.COLD,'«та він же непотоплюваний»',960,1000,70,{c:RED})}},
 /* ---- CALIF: ракети ---- */
 {a:S_.CALIF,b:S_.CALIF+3,d3:1,dark:true,whipIn:[-1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...NF,fog:[30000,120000],p:V3.lerp([15200,700,-18600],[15000,600,-18300],u),tg:[0,1500,0],fov:lerp(36,24,u),roll:.02}},
  draw:(lt,d,t)=>{const TR2=makeTR([14000,0,-17500],.9,0,0,[0,0,0],.55);shipScene(t,{speed:0,lights:1,TR:makeTR([0,-250,0],0,.06),extra:()=>{q([14000,0,-17500],()=>californian(t,TR2));iceFloes(4,18,[14000,0,-15500],5000);
    for(let k=0;k<3;k++)rocket(t,S_.CALIF+k*.9,[-200,DECK+300,0],k)}})},
  post:(lt)=>popT(lt,.3,'з «Каліфорніана» бачать ракети',960,950,58,{c:'#e6ebf2'})},
 {a:S_.CALIF+3,b:K_.PARTY-.2,d3:1,whipOut:[0,1300],cam:(lt,d)=>{const u=ease(lt/d);return{...IF,p:V3.lerp([500,700,-200],[300,450,200],u),tg:[0,250,600],fov:56,roll:-.05}},
  draw:(lt,d,t)=>{radioRoom(t,{storm:0,extra:()=>{}})},
  post:(lt,d,t)=>{withAlpha(.45,()=>{ctx.fillStyle='#000';ctx.fillRect(0,0,W,H)});for(let i=0;i<3;i++){const a=(lt*.8+i/3)%1;T('Z',1050+i*70+a*80,520-i*70-a*160,60+i*20,{c:'#e6ebf2',a:1-a})}popT(lt,.2,'радист спить',1450,960,74,{c:'#e6ebf2'})}},
 {a:K_.PARTY-.2,b:S_.BREAK,d3:1,dark:true,whipOut:[1500,0],shake:(lt,t)=>t>K_.PARTY?6:0,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,fog:[30000,120000],p:V3.lerp([15600,900,-18500],[15400,800,-18000],u),tg:[13000,700,-15000],fov:52,roll:.04}},
  draw:(lt,d,t)=>{const TR2=makeTR([14000,0,-17500],.9,0,0,[0,0,0],.55);shipScene(t,{speed:0,lights:1,TR:makeTR([0,-300,0],0,.07),extra:()=>{q([14000,0,-17500],()=>californian(t,TR2));
    for(let k=0;k<4;k++)rocket(t,K_.PARTY-.4+k*.5,[-200,DECK+300,0],k);
    for(let i=0;i<3;i++){const P=TR2.p([-200+i*400,DECK,-300]);man3(P,.75,{cap:true,face:'smile',aR:1.8+.3*Math.sin(t*6+i),aL:.4,key:60+i});partyHat(V3.add(P,[0,125*.75*1.25,0]),.8)}}})},
  post:(lt,d,t)=>{if(t>K_.PARTY){confetti(t,50,9);stamp(t,K_.PARTY+.1,'СВЯТКУЮТЬ!',960,170,90,.05,'#f0c040')}}},
 /* ---- BREAK: 2:20 ---- */
 {a:S_.BREAK,b:S_.BREAK+3.6,d3:1,dark:true,whipIn:[1500,0],shake:(lt)=>lt>2.8?16:3,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([-2000,1500,-12000],[-600,900,-10000],u),tg:[-300,600,0],fov:50,roll:.03}},
  draw:(lt,d,t)=>sinking(t),post:(lt)=>{clockFace(1700,200,120,2+20/60);popT(lt,.2,'2:20',1700,370,64,{c:'#e6ebf2'})}},
 {a:S_.BREAK+3.6,b:S_.CARP,d3:1,dark:true,shake:()=>8,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([-500,250,-8000],[-1200,180,-7000],u),tg:[-1200,2000,0],fov:56,roll:-.05}},
  draw:(lt,d,t)=>sinking(t),post:(lt)=>{popT(lt,.8,'вода: −2°C',960,950,90,{c:'#9fd0f0'})}},
 /* ---- CARP: світанок ---- */
 {a:S_.CARP,b:S_.CARP+3.2,d3:1,whipIn:[0,-1300],cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([-2000,2600,-7000],[0,1400,-6000],u),tg:[0,0,2000],fov:52,roll:.02}},
  draw:(lt,d,t)=>shipScene(t,{sky:DAWN,ship:false,speed:0,extra:()=>{iceFloes(7,40,[0,0,3000],9000);lifeboatsSea(t,5,9,4000,[0,0,2000])}}),
  post:(lt)=>{popT(lt,.4,'світанок',960,150,74);popT(lt,1.2,'загинули понад 1500',960,950,66,{c:RED})}},
 {a:S_.CARP+3.2,b:S_.RULES,d3:1,whipOut:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([3000,900,-5000],[2000,700,-4000],u),tg:V3.lerp([-14000,1000,8000],[-9000,800,6000],u),fov:50,roll:-.02}},
  draw:(lt,d,t)=>{const TR=makeTR([lerp(-22000,-17000,lt/3),0,8000],-.5,0,0,[0,0,0],.65);shipScene(t,{sky:DAWN,ship:false,speed:0,extra:()=>{iceFloes(7,40,[0,0,3000],9000);lifeboatsSea(t,5,9,4000,[0,0,2000]);q(TR.p([0,0,0]),()=>ship3(t,{TR,funnels:[0],boats:true,smoke:true,lights:-1}))}})},
  post:(lt)=>{popT(lt,.3,'«Карпатія»',960,150,80);popT(lt,1.2,'врятовано ~700',960,950,70,{c:'#2e9e4f'})}},
 /* ---- RULES: шлюпки, радіо, патруль, кінь ---- */
 {a:S_.RULES,b:S_.RULES+3,d3:1,whipIn:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([-6000,3500,-7000],[-3200,2400,-5200],u),tg:[0,DECK+700,0],fov:50,roll:-.03}},
  draw:(lt,d,t)=>shipScene(t,{sky:DAY,lights:-1,speed:600,deck:(TR)=>rulesHeap(TR),deckAt:[0,DECK+900,0]}),post:(lt)=>stamp(lt,.4,'ШЛЮПКИ ДЛЯ ВСІХ',960,170,80,-.05,'#2e9e4f')},
 {a:S_.RULES+3,b:K_.HORSE-.3,d3:1,dark:true,cam:(lt,d)=>{const u=ease(lt/d);return{...NF,p:V3.lerp([-3000,1600,-6000],[-1500,1200,-5200],u),tg:[3000,500,0],fov:52,roll:.03}},
  draw:(lt,d,t)=>{const TR=makeTR([0,0,0],.3,0,0,[0,0,0],.5);shipScene(t,{ship:false,speed:400,berg:[7000,0,1500],extra:()=>{q([0,0,0],()=>{ship3(t,{TR,funnels:[0],boats:false,lights:1,smoke:true});const P=TR.p([3000,DECK+500,0]);
    const dir=V3.norm([Math.cos(Math.sin(t*.8)*.4)*1,-.08,Math.sin(Math.sin(t*.8)*.4)*.6]);searchBeam(P,dir,9000,1)})}})},
  post:(lt)=>{popT(lt,.2,'крижаний патруль',960,150,74,{c:'#e6ebf2'});popT(lt,1.0,'радіо: 24/7',960,950,74,{c:'#ffd98a'})}},
 {a:K_.HORSE-.3,b:S_.EXT2,d3:1,whipOut:[1500,0],cam:(lt,d)=>{const u=ease(lt/d);return{...DF,p:V3.lerp([1800,900,-2600],[1400,600,-2000],u),tg:[300,200,0],fov:54,roll:-.03}},
  draw:(lt,d,t)=>{DAY();qBegin();stable(t);qFlush();
    const s=P3([700,-60,800]);const g=P3([700,0,800]);
    if(s){horse(s.x,s.y+260,s.s*1.8,{leg:t*5,snorkel:true});for(let i=0;i<4;i++){const a=(t+i/4)%1;shape(circP(s.x+150*s.s*1.8,s.y-a*200,10+a*10,8),{fill:null,lw:2,key:i,stroke:'#fff'})}}
    ctx.save();ctx.globalAlpha=.6;ctx.fillStyle='#5aa9e6';ctx.fillRect(-400,(g?g.y:700)-60,W+800,H);ctx.restore()},
  post:(lt,d,t)=>{popT(t,K_.HORSE+.2,'двері замкнули',960,150,80);popT(t,K_.HORSE+1.0,'кінь уже потонув',960,950,70,{c:RED})}},
];

/* ---- EXT2: знову стоп-кадр, підсумок, розмороження ---- */
const sumWords=(t,TR)=>{[['поспіх',LT.L19+.6,[UD[0]-250,UD[1]+420,UD[2]+300]],['пиха',LT.L19+1.3,[UD[0]+50,UD[1]+520,UD[2]+380]],['«та нормально буде»',LT.L19+2.1,[UD[0]-100,UD[1]+330,UD[2]+450]]].forEach(([w,t0,P],i)=>{
  if(t<t0||t>UNFREEZE)return;const a=back(prog(t,t0,t0+.3));if(a<=0)return;const x=500+i*20,y=430+i*105,size=52*a;ctx.save();ctx.translate(x,y);ctx.rotate([-.05,.04,-.03][i]);ctx.font=`700 ${size}px Hand`;const w2=ctx.measureText(w).width+40;shape(rrP(-w2/2,-size*.75,w2,size*1.5,12),{fill:'#fffaf0',lw:3,key:i});T(w,0,0,size,{c:i===2?RED:'#1c1c1c'});ctx.restore()})};
const shotsEnd=[
 {a:S_.EXT2,b:K_.CLASSIC-.2,d3:1,dark:true,whipIn:[1500,0],subj3:subjD,cam:(lt,d,t)=>{const TR=frozenTR(),u=ease(lt/d);return{...NF,p:TR.p([UD[0]+lerp(1800,650,u),UD[1]+lerp(900,260,u),UD[2]+lerp(1600,400,u)]),tg:TR.p([UD[0],UD[1]+lerp(300,150,u),UD[2]]),fov:50,roll:lerp(.08,0,u)}},
  draw:(lt,d,t)=>openDeck(t,{uncle:(TR)=>uncleFinal(t,TR)}),post:(lt,d,t)=>{freezeTint(t);sumWords(t)}},
 {a:K_.CLASSIC-.2,b:UNFREEZE,d3:1,dark:true,lock:(lt,t)=>t>SNAP&&t<SNAP+.35,subj3:subjD,cam:(lt,d,t)=>{const TR=frozenTR(),u=ease(prog(t,K_.CLASSIC-.2,SNAP));return{...NF,p:TR.p([UD[0]+lerp(420,330,u),UD[1]+lerp(190,170,u),UD[2]+lerp(-250,150,u)]),tg:TR.p([UD[0],UD[1]+115,UD[2]]),fov:fovP(46,t,SNAP+.25,.15,.3),roll:lerp(-.03,0,u)}},
  draw:(lt,d,t)=>openDeck(t,{uncle:(TR)=>uncleFinal(t,TR)}),post:(lt,d,t)=>{freezeTint(t);sumWords(t);if(t>SNAP&&t<SNAP+.3)T('клац',1300,380,70,{c:'#ffd98a',a:1-prog(t,SNAP,SNAP+.3)})}},
 {a:UNFREEZE,b:S_.END,d3:1,dark:true,shake:(lt,t)=>30*Math.pow(1-prog(t,UNFREEZE,UNFREEZE+1.5),2),subj3:subjD,
  cam:(lt,d,t)=>{const TR=shipTR(simTime(t)),qq=easeOut(prog(t,UNFREEZE+.3,UNFREEZE+1.6));return{...NF,p:V3.lerp(TR.p([UD[0]+330,UD[1]+170,UD[2]+150]),TR.p([UD[0]+1500,UD[1]+150,UD[2]-3800]),qq),tg:V3.lerp(TR.p([UD[0],UD[1]+115,UD[2]]),TR.p([UD[0]+150,300,UD[2]-1100]),qq),fov:52,roll:lerp(-.06,0,qq)}},
  draw:(lt,d,t)=>openDeck(t,{uncle:(TR)=>uncleFinal(t,TR)}),post:(lt,d,t)=>{const TR=shipTR(simTime(t));{const E=TR.p(UD);splash(t,UNFREEZE+1.62,[E[0]+228,0,E[2]-1368])}}},
 /* ---- фінальна картка ---- */
 {a:S_.END,b:DUR+1,lock:(lt)=>lt>2.2,cam:(lt,d)=>({x:lerp(990,960,ease(prog(lt,0,2.2))),y:lerp(560,540,ease(prog(lt,0,2.2))),z:1+.06*ease(prog(lt,0,2.2)),r:0}),
  draw:(lt)=>{for(let i=0;i<5;i++)shape(arcP(960,1010+i*14,700+i*120,Math.PI*1.1,Math.PI*1.9,40),{closed:false,lw:2,key:i,stroke:'#9fb3c8'});
    T('Чому затонув «Титанік»?',960,280,96,{a:prog(lt,.1,.5)});T('далі: звідки взялися податки',960,400,52,{w:500,c:GREY,a:prog(lt,.6,1)});
    uncle(960,900,1.9,{face:'smile',aR:2.4+.35*Math.sin(lt*9),headRef:false});shape([[905,615],[1015,610],[1010,660],[915,665]],{fill:ICE,lw:3,key:9});
    for(let i=0;i<4;i++){const a=(lt*1.4+i/4)%1;shape(circP(880+i*60,640+a*260,6,8),{fill:'#9fd0f0',lw:1.5,key:i})}}},
];
SHOTS.push(...shotsOpen,...shotsExplain,...shotsLate,...shotsEnd);
