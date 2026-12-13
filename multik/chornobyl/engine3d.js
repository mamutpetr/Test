/* =====================================================================
   3D-рушій «від руки»: перспективна камера, відсікання ближньої площини,
   painter-сортування, затінення граней, туман глибини, спрайти-білборди.
   Світ: X вправо, Y вгору, Z вглиб. 1 одиниця ≈ 1 «піксель» персонажа (дядько ≈ 165).
   ===================================================================== */
const V3={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
  lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
let C3=null,Q=null;const NEAR=25;
const LIGHT3=V3.norm([-.45,.8,-.55]);
function cam3(c){ // c: {p,tg,fov,roll,fog:[z0,z1],fogA,fogC}
  const f=V3.norm(V3.sub(c.tg,c.p));let r=V3.cross([0,1,0],f);if(V3.len(r)<1e-6)r=[1,0,0];r=V3.norm(r);const u=V3.cross(f,r);
  const roll=c.roll||0;
  C3={p:c.p,f,r,u,F:(W/2)/Math.tan((c.fov||50)*Math.PI/360),cr:Math.cos(roll),sr:Math.sin(roll),fog:c.fog||[3000,20000],fogA:c.fogA===undefined?.75:c.fogA,fogC:c.fogC||PAPER};
}
function vc(P){const d=[P[0]-C3.p[0],P[1]-C3.p[1],P[2]-C3.p[2]];const x=V3.dot(d,C3.r),y=V3.dot(d,C3.u);return[x*C3.cr-y*C3.sr,x*C3.sr+y*C3.cr,V3.dot(d,C3.f)]}
function pj(c){return[W/2+C3.F*c[0]/c[2],H/2-C3.F*c[1]/c[2]]}
function P3(P){const c=vc(P);if(c[2]<=NEAR)return null;const s=pj(c);return{x:s[0],y:s[1],z:c[2],s:C3.F/c[2]}}
function zOf(P){return vc(P)[2]}
function fogK(z){return clamp((z-C3.fog[0])/(C3.fog[1]-C3.fog[0]))}
function dstyle(z){const s=C3.F/Math.max(z,NEAR);return{lwk:clamp(Math.pow(s/1.4,.45),.32,1.7),a:1-C3.fogA*fogK(z)}}
function mixC(c1,c2,k){if(!c1||!c1.startsWith('#')||!c2.startsWith('#'))return c1;const a=parseInt(c1.slice(1),16),b=parseInt(c2.slice(1),16);
  const m=(s)=>Math.round(((a>>s)&255)*(1-k)+((b>>s)&255)*k);return`rgb(${m(16)},${m(8)},${m(0)})`}
function clipPoly(cs){ // Сазерленд–Ходжман по z>NEAR
  const out=[];for(let i=0;i<cs.length;i++){const a=cs[i],b=cs[(i+1)%cs.length],ia=a[2]>NEAR,ib=b[2]>NEAR;
    if(ia)out.push(a);if(ia!==ib){const t=(NEAR-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,NEAR])}}return out}
function clipSeg(a,b){if(a[2]<=NEAR&&b[2]<=NEAR)return null;if(a[2]>NEAR&&b[2]>NEAR)return[a,b];const t=(NEAR-a[2])/(b[2]-a[2]);const m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,NEAR+.01];return a[2]>NEAR?[a,m]:[m,b]}
// полігон у 3D (заливка + лінія від руки)
function poly3(pts,o={}){
  let cs=pts.map(vc);if(o.closed===false){line3s(pts,o);return}
  cs=clipPoly(cs);if(cs.length<3)return;let z=0;for(const c of cs)z+=c[2];z/=cs.length;
  const ds=dstyle(o.zref||z),fk=fogK(o.zref||z)*C3.fogA;const sp=cs.map(pj);
  const fill=o.fill===undefined?PAPER:o.fill;const stroke=o.stroke===undefined?INK:o.stroke;
  const k0=LWK,a0=AMPK;LWK=k0*ds.lwk;AMPK=a0*Math.min(1,ds.lwk);
  ctx.save();if(fill&&stroke){shape(sp,{...o,fill:mixC(fill,C3.fogC,fk),stroke:null});ctx.globalAlpha*=ds.a;shape(sp,{...o,fill:null})}
  else{if(!fill)ctx.globalAlpha*=ds.a;shape(sp,{...o,fill:fill?mixC(fill,C3.fogC,fk):fill})}
  ctx.restore();LWK=k0;AMPK=a0;
}
function line3s(pts,o={}){ // ламана в 3D (з відсіканням)
  const cs=pts.map(vc);let run=[];const flush=()=>{if(run.length>1){let z=0;for(const c of run)z+=c[2];z/=run.length;const ds=dstyle(z);
    const k0=LWK,a0=AMPK;LWK=k0*ds.lwk;AMPK=a0*Math.min(1,ds.lwk);withAlpha(ds.a*(o.a===undefined?1:o.a),()=>shape(run.map(pj),{...o,closed:false}));LWK=k0;AMPK=a0}run=[]};
  for(let i=0;i<cs.length-1;i++){const s=clipSeg(cs[i],cs[i+1]);if(!s){flush();continue}if(!run.length)run.push(s[0]);else if(cs[i][2]<=NEAR){flush();run.push(s[0])}run.push(s[1]);if(cs[i+1][2]<=NEAR)flush()}
  flush();
}
const line3=(a,b,o={})=>line3s([a,b],o);
// черга з сортуванням за глибиною
function qBegin(){Q=[]}
function q(P,fn){const z=typeof P==='number'?P:zOf(P);if(Q)Q.push([z,fn]);else fn()}
function qFlush(){const L=Q;Q=null;L.sort((a,b)=>b[0]-a[0]);for(const[,fn]of L)fn()}
// затінення за нормаллю
function shade(base,n,dark=.22){const k=clamp(.5+.5*V3.dot(n,LIGHT3));return mixC(base,INK==='#1c1c1c'?'#b9b9b9':'#05070a',(1-k)*dark*2.2)}
// прямокутна грань: origin + u*U + v*V ; deco(map) малює деталі
function face3(O,U,V,n,o={}){const P=[O,V3.add(O,U),V3.add(V3.add(O,U),V),V3.add(O,V)];
  const ctr=V3.add(O,V3.mul(V3.add(U,V),.5));if(!o.both&&V3.dot(n,V3.sub(C3.p,ctr))<=0)return false;
  poly3(P,{fill:o.flat?o.fill||PAPER:shade(o.fill||PAPER,n,o.dark),key:o.key,lw:o.lw,amp:o.amp,stroke:o.stroke});
  if(o.deco)o.deco((u,v)=>V3.add(O,V3.add(V3.mul(U,u),V3.mul(V,v))));return true}
function box3(x0,y0,z0,x1,y1,z1,o={}){
  const F=[ // [O,U,V,n,name]
    [[x0,y0,z0],[x1-x0,0,0],[0,y1-y0,0],[0,0,-1],'front'],[[x1,y0,z1],[x0-x1,0,0],[0,y1-y0,0],[0,0,1],'back'],
    [[x0,y0,z1],[0,0,z0-z1],[0,y1-y0,0],[-1,0,0],'left'],[[x1,y0,z0],[0,0,z1-z0],[0,y1-y0,0],[1,0,0],'right'],
    [[x0,y1,z0],[x1-x0,0,0],[0,0,z1-z0],[0,1,0],'top'],[[x0,y0,z1],[x1-x0,0,0],[0,0,z0-z1],[0,-1,0],'bottom']];
  const vis=F.filter(f=>!(o.skip||[]).includes(f[4])).map(f=>({f,z:zOf(V3.add(f[0],V3.mul(V3.add(f[1],f[2]),.5)))})).sort((a,b)=>b.z-a.z);
  for(const{f}of vis)face3(f[0],f[1],f[2],f[3],{...o,key:(o.key||0)+f[4].length*13,deco:o.deco?(m)=>o.deco(f[4],m):null});
}
const qbox=(x0,y0,z0,x1,y1,z1,o={})=>q([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],()=>box3(x0,y0,z0,x1,y1,z1,o));
// циліндр між точками A,B
function cyl3(A,B,r,o={}){
  const ax=V3.norm(V3.sub(B,A));let e1=V3.cross(ax,[0,1,0]);if(V3.len(e1)<1e-3)e1=V3.cross(ax,[1,0,0]);e1=V3.norm(e1);const e2=V3.cross(ax,e1);
  const n=o.n||18,ring=(C)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU;return V3.add(C,V3.add(V3.mul(e1,Math.cos(a)*r),V3.mul(e2,Math.sin(a)*r)))});
  const ra=ring(A),rb=ring(B),fill=o.fill||PAPER;const vis=[];
  for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,nn=V3.add(V3.mul(e1,Math.cos(a)),V3.mul(e2,Math.sin(a)));const c=V3.mul(V3.add(V3.add(ra[i],rb[(i+1)%n]),V3.add(ra[(i+1)%n],rb[i])),.25);
    vis[i]=V3.dot(nn,V3.sub(C3.p,c))>0;if(vis[i])poly3([ra[i],ra[(i+1)%n],rb[(i+1)%n],rb[i]],{fill:shade(fill,nn,o.dark),stroke:null})}
  for(let i=0;i<n;i++){const j=(i+1)%n;if(vis[i]!==vis[j]){line3(ra[j],rb[j],{key:i+(o.key||0),lw:o.lw})}}
  const capA=V3.dot(V3.mul(ax,-1),V3.sub(C3.p,A))>0,capB=V3.dot(ax,V3.sub(C3.p,B))>0;
  for(const[cap,R,on]of[[A,ra,capA],[B,rb,capB]]){if(o.open)continue;if(on)poly3(R,{fill:shade(fill,on===capB&&R===rb?ax:V3.mul(ax,-1),o.dark),key:(o.key||0)+7,lw:o.lw});
    else{const seg=[];for(let i=0;i<=n;i++){const k=i%n;if(vis[k]||vis[(k+n-1)%n])seg.push(R[k]);else if(seg.length){line3s(seg,{key:o.key,lw:o.lw});seg.length=0}}if(seg.length>1)line3s(seg,{key:o.key,lw:o.lw})}}
  if(o.deco)o.deco((u,a)=>V3.add(V3.lerp(A,B,u),V3.add(V3.mul(e1,Math.cos(a)*r*1.01),V3.mul(e2,Math.sin(a)*r*1.01))));
}
const qcyl=(A,B,r,o={})=>q(V3.lerp(A,B,.5),()=>cyl3(A,B,r,o));
function circ3(C,r,axis='y',n=24){return Array.from({length:n},(_,i)=>{const a=i/n*TAU,c=Math.cos(a)*r,s=Math.sin(a)*r;return axis==='y'?[C[0]+c,C[1],C[2]+s]:axis==='z'?[C[0]+c,C[1]+s,C[2]]:[C[0],C[1]+c,C[2]+s]})}
// спрайт: 2D-малюнок у точці світу, масштаб = перспектива
function bb(P,fn,o={}){const p=P3(P);if(!p)return;q(p.z+(o.dz||0),()=>{const ds=dstyle(p.z);const k0=LWK,a0=AMPK;LWK=k0*ds.lwk;AMPK=a0*Math.min(1,ds.lwk);
  ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha*=o.nofog?1:ds.a;fn(p.s,p);ctx.restore();LWK=k0;AMPK=a0})}
// 2D-малюнок у власних координатах (ax,ay) — як спрайт розміру k
function sprite(P,k,ax,ay,fn,o={}){bb(P,(s)=>{const sc=s*k;ctx.scale(sc,sc);ctx.translate(-ax,-ay);const k0=LWK,a0=AMPK;LWK=k0/sc;AMPK=a0/sc;fn();LWK=k0;AMPK=a0},o)}
// тінь-еліпс на підлозі
function shadow3(P,r,a=.13){const cs=circ3([P[0],P[1]+1,P[2]],r,'y',16).map(vc);if(cs.some(c=>c[2]<=NEAR))return;
  ctx.save();ctx.globalAlpha*=a;ctx.beginPath();cs.map(pj).forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.restore()}
// людина-білборд (ноги в P), h — масштаб відносно 165 од.
function man3(P,s,opts,fn=man){q(zOf(P)-(opts.dz||0),()=>{shadow3(P,42*s);const p=P3(P);if(!p)return;const ds=dstyle(p.z);ctx.save();ctx.globalAlpha*=ds.a;
  const k0=LWK;LWK=k0*ds.lwk;fn(p.x,p.y,p.s*s,{...opts,shadow:false});LWK=k0;ctx.restore()})}
const uncle3=(P,s,opts)=>man3(P,s,opts,uncle);
// розкидані штрихи на площині (текстура підлоги/землі)
function groundMarks(seed,x0,x1,z0,z1,n,y=0,o={}){const R=rng(seed);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),z=z0+R()*(z1-z0),L=30+R()*60,a=R()*TAU*(R()<.3?1:.15);
  const P=[x,y,z];const c=vc(P);if(c[2]<=NEAR||c[2]>(o.far||25000))continue;const p=pj(c);if(p[0]<-200||p[0]>W+200||p[1]<-200||p[1]>H+200)continue;
  line3([x,y,z],[x+Math.cos(a)*L,y,z+Math.sin(a)*L],{lw:o.lw||2.1,amp:.5,key:i,stroke:o.stroke})}}
function floorGrid(x0,x1,z0,z1,step,y=0,o={}){for(let x=x0;x<=x1;x+=step)line3([x,y,z0],[x,y,z1],{lw:o.lw||1.4,stroke:o.stroke||'#cfcfcf',amp:.4,key:x});for(let z=z0;z<=z1;z+=step)line3([x0,y,z],[x1,y,z],{lw:o.lw||1.4,stroke:o.stroke||'#cfcfcf',amp:.4,key:z})}
