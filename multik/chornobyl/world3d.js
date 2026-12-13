/* =====================================================================
   3D-локації (рушій — engine3d.js). Завантажується після основного скрипта.
   ===================================================================== */
const O3=[0,1500,0];               // центр вибуху — верх реакторного блоку
const MH3=[-700,0,-2700];          // люк, звідки вилазить дядько
const EU3=[420,0,-2350];           // де дядько стоїть у фіналі
const LIT3=[300,1020,-652];        // освітлене вікно (наїзд камери)
const W3=(()=>{const R=rng(321);
  const trees=[];for(let i=0;i<150;i++){let x=-14000+R()*28000,z=-9000+R()*21000;if(Math.abs(x)<3200&&z<3000&&z>-4200)continue;if(Math.abs(x-0)<1500&&z<-3500)continue;trees.push([x,z,.8+R()*.6,R()<.55,i])}
  const stars=Array.from({length:90},()=>{const a=-1.2+R()*2.4,e=.12+R()*.9;return[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e),R()*6,4+R()*5]});
  const deb=Array.from({length:70},()=>{const a=R()*TAU,e=.25+R()*1.2;const v=1900+R()*3300;return{v:[Math.cos(a)*Math.cos(e)*v,Math.sin(e)*v*1.1,Math.sin(a)*Math.cos(e)*v],L:40+R()*70}});
  const hills=[];for(let i=0;i<=60;i++){const a=-1.5+i/60*3;hills.push([Math.sin(a)*42000,1500+1300*Math.abs(Math.sin(i*1.7))*R()+900*Math.sin(i*.6),Math.cos(a)*42000])}
  return{trees,stars,deb,hills}})();

function sky3(t,frozen){
  const tt=frozen?FREEZE:t;
  for(const[x,y,z,p,s]of W3.stars){const P=P3(V3.add(C3.p,[x*1e5,y*1e5,z*1e5]));if(!P)continue;const a=.35+.65*Math.abs(Math.sin(tt*.8+p));
    withAlpha(a,()=>{line(P.x-s,P.y,P.x+s,P.y,{lw:1.8,amp:.2});line(P.x,P.y-s,P.x,P.y+s,{lw:1.8,amp:.2})})}
  const M=P3(V3.add(C3.p,[.55e5,.62e5,.9e5]));if(M){shape(circP(M.x,M.y,46,20),{key:31,lw:2.6});shape(circP(M.x-14,M.y-10,9,10),{key:32,lw:2});shape(circP(M.x+12,M.y+14,6,8),{key:33,lw:2})}
}
function ground3(){
  poly3([[-90000,0,-90000],[90000,0,-90000],[90000,0,90000],[-90000,0,90000]],{fill:PAPER,stroke:null});
  poly3([...W3.hills,[42000*Math.sin(1.5),0,42000*Math.cos(1.5)],[-42000*Math.sin(1.5),0,42000*Math.cos(1.5)]],{fill:'#f7f7f7',lw:2.2,key:11});
  groundMarks(4,-9000,9000,-9000,9000,520,0);
}
const winRow=(m,n,v0,v1,o={})=>{for(let i=0;i<n;i++){const u0=(i+.25)/n,u1=(i+.75)/n;poly3([m(u0,v0),m(u1,v0),m(u1,v1),m(u0,v1)],{fill:o.fill||'#ffffff',lw:2,key:i*3+(o.key||0)})}};
function block4(dmg){
  const deco=(f,m)=>{if(f==='front'){for(let r=0;r<3;r++)winRow(m,7,.22+r*.2,.32+r*.2,{key:r*50});
      if(!dmg){const P=[LIT3,V3.add(LIT3,[150,0,0]),V3.add(LIT3,[150,110,0]),V3.add(LIT3,[0,110,0])];poly3(P,{fill:'#ffe9a8',lw:2.4,key:77})}}
    if(f==='right'||f==='left')for(let i=1;i<5;i++)line3(m(i/5,0),m(i/5,.95),{lw:1.4,stroke:GREY})};
  if(!dmg){box3(-800,0,-650,800,1500,650,{deco,key:400});return}
  box3(-800,0,-650,800,1100,650,{deco,key:400,skip:['top']});
  // зруйнований верх: зубчасті стіни
  const jag=(z,flip)=>{const p=[[-800,1100,z]];for(let i=0;i<=8;i++){const x=-800+i*200;p.push([x,i%2?1180:1500-(i%4==0?120:0),z])}p.push([800,1100,z]);return flip?p.reverse():p};
  const front=jag(-650),back=jag(650,true);
  const walls=[[front,[0,0,-1]],[back,[0,0,1]],[[[-800,1100,650],[-800,1350,650],[-800,1300,-650],[-800,1100,-650]],[-1,0,0]],[[[800,1100,-650],[800,1280,-650],[800,1400,650],[800,1100,650]],[1,0,0]]];
  poly3([[-800,1090,-650],[800,1090,-650],[800,1090,650],[-800,1090,650]],{fill:'#bdbdbd',key:404});
  const vis=walls.map(([P,n])=>({P,n,z:zOf(P[2]),front:V3.dot(n,V3.sub(C3.p,P[1]))>0})).sort((a,b)=>b.z-a.z);
  for(const w of vis)poly3(w.P,{fill:w.front?shade('#f1f1f1',w.n):'#d6d6d6',key:410+w.P.length});
}
function stack3(t,dmg){
  const X=-1000,Z=250;
  q([X,2200,Z+400],()=>{
    const legs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[[X+a*430,850,Z+b*430],[X+a*170,3500,Z+b*170]]);
    const at=(L,k)=>V3.lerp(L[0],L[1],k);
    // задні ноги/розпірки спершу (за трубою), потім труба, потім передні
    const camSide=(i)=>V3.dot(V3.sub(at(legs[i],.5),[X,2000,Z]),V3.sub(C3.p,[X,2000,Z]))>0;
    const drawLat=(front)=>{for(let i=0;i<4;i++){const j=(i+1)%4;const fr=camSide(i)&&camSide(j);if(fr!==front)continue;
      line3(legs[i][0],legs[i][1],{lw:2.6,key:i});for(let k=0;k<6;k++){const a=k/6,b=(k+1)/6;line3(at(legs[i],a),at(legs[j],b),{lw:1.6,key:i*9+k});line3(at(legs[j],a),at(legs[i],b),{lw:1.6,key:i*9+k+40});line3(at(legs[i],b),at(legs[j],b),{lw:1.8,key:i*9+k+80})}}
      if(!front)for(let i=0;i<4;i++)if(!camSide(i))line3(legs[i][0],legs[i][1],{lw:2.6,key:i})};
    drawLat(false);
    cyl3([X,850,Z],[X,3900,Z],120,{n:16,key:600,fill:'#f1f1f1',deco:(m)=>{for(const u of[.8,.9]){const ring=[];for(let i=0;i<=16;i++)ring.push(m(u,i/16*TAU));}
      for(const u of[.78,.82,.88,.92])line3s(Array.from({length:17},(_,i)=>m(u,i/16*TAU+Math.PI)).filter(p=>V3.dot(V3.sub(p,[X,p[1],Z]),V3.sub(C3.p,[X,p[1],Z]))>0),{lw:2,key:u*100})}});
    drawLat(true);
    if(!dmg&&Math.sin(t*5)>0){const p=P3([X,3920,Z]);if(p){glow(p.x,p.y,40,RED,.8);dot(p.x,p.y,5,RED)}}
  });
}
function pylon3(X,Z,hh=1900){q([X,hh/2,Z],()=>{const b=260,tp=60;const L=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>[[X+a*b,0,Z+c*b],[X+a*tp,hh,Z+c*tp]]);
  for(let i=0;i<4;i++){const j=(i+1)%4;line3(L[i][0],L[i][1],{lw:2.2,key:i});for(let k=0;k<5;k++){const a=k/5,c=(k+1)/5;line3(V3.lerp(...L[i],a),V3.lerp(...L[j],c),{lw:1.3,key:k+i*7})}}
  line3([X-520,hh*.82,Z],[X+520,hh*.82,Z],{lw:2.4});line3([X-380,hh*.95,Z],[X+380,hh*.95,Z],{lw:2.2})})}
function wires3(){const A=[[2200,560,0],[3600,1560,2600],[5800,1560,4400],[8200,1560,6200]];
  for(let i=0;i<A.length-1;i++)for(const dx of[-500,500]){const a=V3.add(A[i],[i?dx:dx*.3,0,0]),b=V3.add(A[i+1],[dx,0,0]);const pts=[];for(let k=0;k<=12;k++){const u=k/12;const p=V3.lerp(a,b,u);p[1]-=Math.sin(u*Math.PI)*160;pts.push(p)}q(V3.lerp(a,b,.5),()=>line3s(pts,{lw:1.5,key:i}))}}
function trees3(){for(const[x,z,s,pn,i]of W3.trees){const P=[x,0,z];if(zOf(P)<900)continue;bb(P,(sc)=>{const k=sc*4.6*s;pn?pine(0,0,k,i):tree(0,0,k*.95,i)})}}
function lid3(st,frozen){const L=lidPos(st);if(!L.on)return;const p=(st-LID0);
  const C=[O3[0]+(L.x-OX)*5,O3[1]+(OY-L.y)*5,O3[2]-260*easeOut(prog(st,LID0,LID0+2.2))];
  const ax=V3.norm([1,0,.35]),rot=L.rot*.9;
  const disc=(cc,r)=>Array.from({length:28},(_,i)=>{const a=i/28*TAU;const v=[Math.cos(a)*r,0,Math.sin(a)*r];// Родрігес
    const c=Math.cos(rot),s=Math.sin(rot),k=ax;const kv=V3.cross(k,v),kd=V3.dot(k,v);return V3.add(cc,V3.add(V3.add(V3.mul(v,c),V3.mul(kv,s)),V3.mul(k,kd*(1-c))))});
  if(frozen)for(let k=1;k<=3;k++)q(V3.add(C,[0,-k*160,0]),()=>withAlpha(.3/k,()=>poly3(disc(V3.add(C,[0,-k*170,0]),440+k*90),{fill:null,lw:2,key:500+k})));
  q(C,()=>{poly3(disc(C,430),{fill:'#e2e2e2',lw:3,key:400});poly3(disc(V3.add(C,[0,-40,0]),430),{fill:null,lw:1.6,key:401})});
}
function debris3(e,frozen){if(e<0)return;for(const[i,d]of W3.deb.entries()){const P=[O3[0]+d.v[0]*e,O3[1]+d.v[1]*e-3500*e*e,O3[2]+d.v[2]*e];if(P[1]<0)continue;
  const vel=V3.norm([d.v[0],d.v[1]-7000*e,d.v[2]]);const T=V3.sub(P,V3.mul(vel,d.L));
  q(P,()=>{if(frozen)withAlpha(.25,()=>line3(V3.sub(P,V3.mul(vel,d.L*3)),V3.sub(P,V3.mul(vel,d.L*7)),{lw:2,amp:.3,key:i}));line3(P,T,{lw:2.6,amp:.4,key:i})})}}
function exterior3(t,o={}){
  const st=o.st===undefined?t:o.st,e=st-BOOM,dmg=st>=LID0,frozen=!!o.frozen;
  sky3(t,frozen);ground3();
  qBegin();
  trees3();pylon3(3600,2600,1800);pylon3(5800,4400,1800);pylon3(8200,6200,1800);wires3();
  // машинний зал і прибудова
  qbox(-5200,0,-500,-800,850,700,{key:300,deco:(f,m)=>{if(f==='front'){winRow(m,16,.45,.65,{key:7});for(let i=1;i<8;i++)line3(m(i/8,0),m(i/8,1),{lw:1.3,stroke:GREY,key:i})}if(f==='top')for(let i=1;i<10;i++)line3(m(i/10,0),m(i/10,1),{lw:1.2,stroke:'#cfcfcf',key:i})}});
  qbox(800,0,-450,2300,600,500,{key:310,deco:(f,m)=>{if(f==='front')line3(m(.08,.6),m(.92,.6),{lw:1.6})}});
  q([0,750,0],()=>block4(dmg));
  stack3(t,dmg);
  // люк
  q(MH3,()=>{if(o.manhole)o.manhole()});
  // вибух: світіння/дим/зірка — спрайти; уламки і кришка — справжнє 3D
  if(e>=0)sprite(O3,5,OX,OY,()=>boomBack(e),{dz:-400});
  if(st>=LID0&&st<BOOM){const qq=st-LID0;sprite(O3,5,OX,OY,()=>{for(let i=0;i<5;i++){const x=OX-40+i*20,yy=OY-10-((qq*160+i*17)%60);line(x,yy,x+h(i,qq|0)*4,yy-18,{lw:2,amp:.6,key:i})}},{dz:-500})}
  if(e>=0)sprite(O3,5,OX,OY,()=>{for(let i=0;i<3;i++){const fl=.8+.2*Math.sin(st*20+i*2);shape(scallop(OX-40+i*40,OY+20,28*fl,36*fl,5,.3,i),{fill:RED,key:300+i,lw:2.4})}},{dz:-700});
  debris3(e,frozen);lid3(st,frozen);
  if(o.extra)o.extra();
  qFlush();
}
function manhole3(t,open){const c=circ3(MH3,80,'y',18);poly3(c,{fill:INK,key:801});const mo=open;poly3(circ3(V3.add(MH3,[mo*150,4,-mo*20]),80,'y',18),{fill:'#dcdcdc',key:802})}

/* =================== 3D: ПУЛЬТОВА БЩУ-4 =================== */
const CRW={x0:-1800,x1:1800,z1:2500,h:720};
const CR_UNCLE=[1050,0,1450];
function panelDeco(i,t,m){
  const kind=i%5,R=rng(70+i);
  const rect=(u0,v0,u1,v1,o)=>poly3([m(u0,v0),m(u1,v0),m(u1,v1),m(u0,v1)],o);
  rect(.08,.1,.92,.9,{fill:'#fcfcfc',lw:1.6,key:i});
  if(kind===0||kind===4){for(let r=0;r<5;r++)for(let c=0;c<5;c++){const on=R()<.35,blink=Math.sin(t*3+r*c+i)>.6;rect(.14+c*.15,.62-r*.11,.24+c*.15,.69-r*.11,{fill:on?(blink&&R()<.4?RED:INK):'#ffffff',lw:1.2,key:r*9+c,amp:.3})}}
  if(kind===1){for(let r=0;r<2;r++)for(let c=0;c<3;c++){const C=m(.24+c*.26,.62-r*.3),C2=m(.24+c*.26+.1,.62-r*.3);const rr=V3.len(V3.sub(C2,C));poly3(circ3(C,rr,'z',14),{fill:'#ffffff',lw:1.4,key:r*5+c});const a=-2+Math.sin(t*1.3+r+c)*.5;line3(C,V3.add(C,[Math.cos(a)*rr*.8,Math.sin(a)*rr*.8,0]),{lw:1.6})}}
  if(kind===2){rect(.15,.3,.85,.75,{fill:'#ffffff',lw:1.4,key:3});const pts=[];for(let k=0;k<=20;k++){const u=k/20;pts.push(m(.17+u*.66,.52+.08*Math.sin(u*14+t*3)))}line3s(pts,{lw:2,stroke:RED,amp:.3})}
  if(kind===3){for(let c=0;c<8;c++){const hgt=.2+.4*Math.abs(Math.sin(c*1.7+i+t*.4));rect(.14+c*.09,.2,.19+c*.09,.2+hgt,{fill:INK,lw:1,amp:.2,key:c})}}
}
function skala3(t,m){const C=m(.5,.55),C2=m(.92,.55),r=V3.len(V3.sub(C2,C));poly3(circ3(C,r,'z',30),{fill:'#fbfbfb',lw:2.2,key:901});const R=rng(3);
  for(let k=0;k<120;k++){const a=R()*TAU,rr=Math.sqrt(R())*r*.92;const P=V3.add(C,[Math.cos(a)*rr,Math.sin(a)*rr,-2]);const p=P3(P);if(!p)continue;const q=R();ctx.fillStyle=q<.1?RED:q<.45?INK:'#bdbdbd';const sz=Math.max(1.5,9*p.s);ctx.fillRect(p.x-sz/2,p.y-sz/2,sz,sz)}}
function clock3(C,r,hh,mm,ss){poly3(circ3(C,r,'z',28),{fill:'#ffffff',lw:2.6,key:61});for(let i=0;i<12;i++){const b=i/12*TAU;line3(V3.add(C,[Math.cos(b)*r*.84,Math.sin(b)*r*.84,-2]),V3.add(C,[Math.cos(b)*r*.94,Math.sin(b)*r*.94,-2]),{lw:2})}
  const hand=(a,L,lw,c)=>line3(V3.add(C,[0,0,-3]),V3.add(C,[Math.sin(a)*L,Math.cos(a)*L,-3]),{lw,stroke:c});
  hand((hh%12+mm/60)/12*TAU,r*.5,3.6);hand(mm/60*TAU,r*.78,2.6);hand(ss/60*TAU,r*.85,1.6,RED)}
function controlRoom3(t,o={}){
  const{x0,x1,z1,h:Hh}=CRW;
  poly3([[x0,0,-800],[x1,0,-800],[x1,0,z1],[x0,0,z1]],{fill:'#fafafa',stroke:null});floorGrid(x0,x1,-800,z1,300,0,{stroke:'#e4e4e4'});
  poly3([[x0,Hh,-800],[x0,Hh,z1],[x1,Hh,z1],[x1,Hh,-800]],{fill:'#f3f3f3',stroke:null});
  for(let x=-1400;x<=1400;x+=700)for(let z=-300;z<=2100;z+=600){const P=[[x-200,Hh-2,z],[x+200,Hh-2,z],[x+200,Hh-2,z+250],[x-200,Hh-2,z+250]];poly3(P,{fill:'#fffbe8',lw:1.6,key:x+z})}
  poly3([[x0,0,z1],[x1,0,z1],[x1,Hh,z1],[x0,Hh,z1]],{fill:'#f6f6f6',lw:2,key:1});
  poly3([[x0,0,-800],[x0,0,z1],[x0,Hh,z1],[x0,Hh,-800]],{fill:shade('#f6f6f6',[1,0,0]),lw:2,key:2});poly3([[x1,0,z1],[x1,0,-800],[x1,Hh,-800],[x1,Hh,z1]],{fill:shade('#f6f6f6',[-1,0,0]),lw:2,key:3});
  const ck=o.clock||[1,23,Math.floor(t)];clock3([700,600,z1-4],70,ck[0],ck[1],ck[2]);
  qBegin();
  for(let i=0;i<11;i++){const xa=-1650+i*300;if(i===5){qbox(xa,60,z1-140,xa+300,520,z1-20,{key:i*13,deco:(f,m)=>{if(f==='front')skala3(t,m)}});continue}
    qbox(xa,60,z1-140,xa+300,520,z1-20,{key:i*13,fill:i%2?'#ffffff':'#fafafa',deco:(f,m)=>{if(f==='front')panelDeco(i,t,m)}})}
  // пульт
  qbox(-1650,0,1700,1650,95,1950,{key:21,fill:'#efefef',deco:(f,m)=>{if(f==='top')for(let k=0;k<40;k++)for(let r=0;r<2;r++){const P=m(.02+k*.024,.3+r*.3);const p=P3(P);if(p)dot(p.x,p.y,Math.max(1.2,6*p.s),(k*3+r)%7===0?RED:INK)}}});
  if(o.gauge!==undefined)sprite([1350,330,z1-145],2.4,0,0,()=>{shape(circP(0,0,95,24),{key:950,fill:'#fff'});gauge(0,40,80,o.gauge,{lw:2})},{dz:-10});
  // оператори
  const fr=!!o.frozen;
  man3([-750,0,1580],1,{cap:true,look:fr?0:Math.sin(t*1.3)*.6,key:1,blink:!fr&&(t%3.1)<.12});
  man3([-80,0,1600],1,{cap:true,item:'clip',aL:.6,aR:.6,look:-.6,key:2});
  man3([1350,0,1570],1,{cap:true,look:-1,aR:fr?.15:.3+.1*Math.sin(t*2),key:3});
  // крісла
  for(const[x,z]of[[-1200,900],[-300,1000],[700,850],[1500,950]]){qbox(x-110,90,z-110,x+110,130,z+110,{key:x,fill:'#e9e9e9'});qbox(x-110,130,z+90,x+110,330,z+120,{key:x+1,fill:'#e2e2e2'});qcyl([x,0,z],[x,90,z],16,{n:8,key:x+2})}
  if(o.extra)o.extra();
  qFlush();
}
function sceneCR1_3(t){controlRoom3(t)}
function sceneCR2_3(t){const lt=t-S_.CR2,spin=lt*lt*1.4;const hh=1+Math.floor(spin*12/60)%12,mm=Math.floor(spin*12)%60;
  controlRoom3(t,{clock:[hh,mm,Math.floor(spin*720)%60],frozen:true,gauge:lerp(.5,.012,ease(prog(lt,.8,3))),extra:()=>uncle3(CR_UNCLE,1,{mouth:mouthAt(t),aL:2.3+.25*Math.sin(t*5),aR:.6,look:1})})}

/* =================== 3D: МАШИННИЙ ЗАЛ =================== */
const TH={x0:-2500,x1:11000,z1:2800,h:1700};
const ux3=lt=>lerp(-300,8200,sstep(prog(lt,.25,4.5)));
function turbine3(x0,t,spin,label){
  qbox(x0,0,1100,x0+3000,140,1900,{key:x0,fill:'#eeeeee'});
  qcyl([x0+150,480,1500],[x0+1700,480,1500],330,{n:20,key:x0+1,deco:(m)=>{for(const u of[.25,.5,.75])line3s(Array.from({length:21},(_,i)=>m(u,i/20*TAU)).filter(p=>V3.dot(V3.sub(p,[p[0],480,1500]),V3.sub(C3.p,[p[0],480,1500]))>0),{lw:1.6,key:u*10})}});
  qbox(x0+1750,140,1250,x0+2850,760,1750,{key:x0+2,deco:(f,m)=>{if(f==='front'){for(let i=1;i<6;i++)line3(m(i/6,.1),m(i/6,.9),{lw:1.2,stroke:GREY,key:i})}}});
  q([x0+60,480,1500],()=>{const C=[x0+60,480,1500];poly3(circ3(C,250,'x',22),{fill:'#ffffff',lw:2.6,key:x0+3});for(let i=0;i<5;i++){const a=spin+i*TAU/5;line3(C,V3.add(C,[0,Math.cos(a)*230,Math.sin(a)*230]),{lw:2.4,key:i})}});
  sprite([x0+2300,900,1250],3,0,0,()=>T(label,0,0,60,{c:GREY}),{dz:-50});
}
function turbineHall3(t,spin,o={}){
  const{x0,x1,z1,h:Hh}=TH;
  poly3([[x0,0,-1200],[x1,0,-1200],[x1,0,z1],[x0,0,z1]],{fill:'#fafafa',stroke:null});
  for(let z=-1000;z<=z1;z+=400)line3([x0,0,z],[x1,0,z],{lw:1.4,stroke:'#dcdcdc',key:z});groundMarks(14,x0,x1,-1100,z1,260,1,{lw:1.6});
  poly3([[x0,0,z1],[x1,0,z1],[x1,Hh,z1],[x0,Hh,z1]],{fill:'#f5f5f5',lw:2,key:1});
  poly3([[x0,Hh,-1200],[x0,Hh,z1],[x1,Hh,z1],[x1,Hh,-1200]],{fill:'#efefef',stroke:null});
  for(let x=x0+300;x<x1;x+=700){poly3([[x,250,z1-3],[x+380,250,z1-3],[x+380,1350,z1-3],[x,1350,z1-3]],{fill:'#fbfcff',lw:2.2,key:x});line3([x+190,250,z1-4],[x+190,1350,z1-4],{lw:1.3});for(let k=1;k<4;k++)line3([x,250+k*275,z1-4],[x+380,250+k*275,z1-4],{lw:1.3,key:k})}
  for(let x=x0;x<x1;x+=700){line3([x,Hh,-1200],[x,Hh,z1],{lw:3,key:x});line3([x,Hh-120,-1200],[x,Hh-120,z1],{lw:1.6,key:x+1})}
  qBegin();
  for(let x=x0;x<x1;x+=1400)qbox(x-60,0,z1-160,x+60,Hh,z1-40,{key:x,fill:'#f0f0f0'});
  turbine3(0,t,spin*1.05,'ТГ-7');turbine3(3800,t,spin,'ТГ-8');
  for(const x of[8000,8900]){qbox(x,0,1200,x+420,600,1650,{key:x,fill:'#efefef',deco:(f,m)=>{if(f==='front')sprite(m(.5,.5),2.3,0,0,()=>T('ГЦН',0,0,44,{c:GREY}),{dz:-5})}});qcyl([x+210,600,1425],[x+210,860,1425],170,{key:x+1})}
  qcyl([7200,260,900],[11000,260,900],90,{n:14,key:44,fill:'#eef6ff',deco:(m)=>{}});
  for(let k=0;k<10;k++){const xx=7300+((k*380+t*900*Math.max(.15,spin/40))%3600);sprite([xx,260,810],2,0,0,()=>arrowHead(0,0,0,12,{lw:2.4,stroke:BLUE}),{dz:-20})}
  // поруччя на передньому плані
  for(let x=x0;x<x1;x+=450)qbox(x-12,0,-260,x+12,330,-236,{key:x,fill:'#dedede'});
  q([3000,300,-250],()=>{line3([x0,330,-248],[x1,330,-248],{lw:4});line3([x0,200,-248],[x1,200,-248],{lw:2.6})});
  if(o.extra)o.extra();
  qFlush();
}
function sceneTurb3(t){const lt=t-S_.TURB,spin=40*Math.exp(-lt*.45)*lt+lt*8;const ux=ux3(lt),run=lt>.25&&lt<4.5;
  turbineHall3(t,spin,{extra:()=>uncle3([ux,0,700],1,{mouth:mouthAt(t),walk:run?t*34:undefined,stride:16,aL:run?.15+.9*Math.sin(t*34):(lt>4.5?2.3+.2*Math.sin(t*4):.15),aR:run?.15-.9*Math.sin(t*34):.15,rot:run?.12:0,look:run?1:-.5,flip:lt>4.6?-1:1})});
  if(run){const p=P3([ux,0,700]);if(p)runFx(p.x,p.y,p.s,1,t)}}

/* =================== 3D: ЦЕНТРАЛЬНИЙ ЗАЛ =================== */
const CAPS3=(()=>{const a=[];for(let x=-900;x<=900;x+=62)for(let z=-900;z<=900;z+=62)if(x*x+z*z<850*850)a.push([x,z]);return a})();
const RODS3=[[-760,-120],[-500,190],[-250,-250],[60,120],[310,-90],[560,230],[760,0],[-930,40]].map(([x,z])=>[Math.round(x/62)*62,Math.round(z/62)*62]);
const hallX3=lt=>lerp(-1250,1250,sstep(prog(lt,.5,4.6)));
function capsGrid(){ctx.lineWidth=1.2*LWK;ctx.strokeStyle=INK;for(const[x,z]of CAPS3){const P=[[x-22,32,z-22],[x+22,32,z-22],[x+22,32,z+22],[x-22,32,z+22]].map(vc);if(P.some(c=>c[2]<=NEAR))continue;const s=P.map(pj);
  ctx.beginPath();ctx.moveTo(s[0][0],s[0][1]);for(let i=1;i<4;i++)ctx.lineTo(s[i][0],s[i][1]);ctx.closePath();ctx.fillStyle='#ffffff';ctx.fill();ctx.globalAlpha=dstyle(P[0][2]).a;ctx.stroke();ctx.globalAlpha=1}}
function centralHall3(t,lifts,o={}){
  poly3([[-4000,0,-3500],[4000,0,-3500],[4000,0,2400],[-4000,0,2400]],{fill:'#fbfbfb',stroke:null});groundMarks(22,-4000,4000,-3500,2400,200,1);
  poly3([[-4000,0,2400],[4000,0,2400],[4000,2200,2400],[-4000,2200,2400]],{fill:'#f4f4f4',lw:2,key:3});
  for(let x=-3800;x<3800;x+=560){line3([x,0,2398],[x,2200,2398],{lw:2,key:x});poly3([[x+80,1500,2396],[x+480,1500,2396],[x+480,1800,2396],[x+80,1800,2396]],{fill:'#fbfbff',lw:1.8,key:x+1})}
  poly3([[-4000,0,-3500],[-4000,0,2400],[-4000,2200,2400],[-4000,2200,-3500]],{fill:shade('#f4f4f4',[1,0,0]),lw:2,key:4});
  poly3(circ3([0,30,0],1000,'y',60),{fill:'#ececec',lw:3,key:6});poly3(circ3([0,32,0],930,'y',60),{fill:'#f2f2f2',lw:2,key:7});
  capsGrid();
  qBegin();
  qbox(-4000,1850,600,4000,2050,900,{key:9,fill:'#dcdcdc'});qbox(-300,1650,500,300,1850,1000,{key:10,fill:'#d0d0d0'});q([0,1300,750],()=>line3([0,1650,750],[0,1100,750],{lw:2}));
  RODS3.forEach(([x,z],i)=>{const L=lifts[i]||0;if(L<=0)return;const top=32+L*900;qbox(x-20,32,z-20,x+20,top,z+20,{key:700+i,fill:'#3a3a3a'});qbox(x-28,top,z-28,x+28,top+26,z+28,{key:720+i,fill:'#cfcfcf'});
    if(L<1)sprite([x,60,z],2,0,0,()=>withAlpha(1-L,()=>{for(let k=0;k<3;k++)line(-30-k*6,-10-k*14,-44-k*6,-18-k*14,{lw:2})}))});
  if(o.extra)o.extra();
  qFlush();
}
function sceneHall3(t){const lt=t-S_.HALL,ux=hallX3(lt);const lifts=RODS3.map(([x])=>ease(prog(ux,x-60,x+250)));const run=lt>.5&&lt<4.6,br=t>K_.BRAVE-.1;
  centralHall3(t,lifts,{extra:()=>uncle3([ux,32,-150],1,{mouth:mouthAt(t),walk:run?t*34:undefined,stride:16,aL:run?2.6:(br?2.5:.15),aR:run?.15-.9*Math.sin(t*34):(br?2.5:.15),rot:run?.12:0,look:run?1:(br?0:-1),sweat:br?t:0})});
  if(run){const p=P3([ux,32,-150]);if(p)runFx(p.x,p.y,p.s,1,t)}}

/* =================== 3D: ВСЕРЕДИНІ КАНАЛУ =================== */
const CH_R=430;
const chanUy=lt=>lerp(0,5200,ease(prog(lt,0,Math.min(8,DCH()))));
const BUB3=(()=>{const R=rng(31);return Array.from({length:160},()=>({a:R()*TAU,r:Math.sqrt(R())*CH_R*.85,s:R(),v:R(),o:R()}))})();
function channel3(t,heat,uy){
  ctx.fillStyle=PAPER;ctx.fillRect(-300,-300,W+600,H+600);
  const y0=Math.floor((C3.p[1]-2600)/260)*260;
  // стінки каналу: кільця і твірні (графіт довкола)
  for(let y=y0;y<C3.p[1]+5200;y+=260){const hot=clamp((y-uy+1200)/3000)*heat;line3s([...circ3([0,y,0],CH_R,'y',36),circ3([0,y,0],CH_R,'y',36)[0]],{lw:2,stroke:hot>.5?'#ff8a6a':'#3a4a60',amp:.4,key:y})}
  for(let k=0;k<20;k++){const a=k/20*TAU;line3([Math.cos(a)*CH_R,C3.p[1]-2600,Math.sin(a)*CH_R],[Math.cos(a)*CH_R,C3.p[1]+5200,Math.sin(a)*CH_R],{lw:1.6,stroke:'#4a5a72',amp:.4,key:k})}
  const g=P3([0,uy+600,250]);if(g)glow(g.x,g.y,700*g.s*1.5+200,rgba(heat>.7?'#cfe8ff':BLUE,.5),.8+heat*.2);
  qBegin();
  for(const dx of[-130,0,130])qcyl([dx,C3.p[1]-2600,260],[dx,C3.p[1]+5200,260],32,{n:10,key:dx,fill:'#9fb3cc',open:true});
  const n=Math.round(40+heat*120);
  for(let i=0;i<n;i++){const b=BUB3[i],sp=(500+b.v*800)*(.6+heat*1.4);const y=C3.p[1]-1500+((t*sp+b.o*6000)%6000);const P=[Math.cos(b.a)*b.r,y,Math.sin(b.a)*b.r];
    bb(P,(s)=>shape(circP(0,0,Math.max(2,(12+b.s*22*(.6+heat))*s),9),{lw:2,key:i,amp:.5,fill:null}))}
  if(o_chanExtra)o_chanExtra();
  qFlush();
}
let o_chanExtra=null;
function sceneChan3(t){const lt=t-S_.CHAN,heat=ease(prog(lt,.3,DCH())),uy=chanUy(lt)+40*Math.sin(t*2.2),ped=t>K_.PEDAL;
  o_chanExtra=()=>{for(let k=0;k<4;k++){const by=uy+330+((t*300+k*90)%400);bb([60+Math.sin(t*3+k)*12,by,-80],(s)=>shape(circP(0,0,(8+k%2*5)*s,8),{fill:null,lw:2,key:k}))}
    uncle3([-40,uy,-80],1,{mask:true,aL:ped?2.7+.15*Math.sin(t*12):2.2+.4*Math.sin(t*3),aR:ped?2.7+.15*Math.sin(t*12+1):2.4+.4*Math.sin(t*3+1),walk:t*6,stride:8,rot:ped?.12*Math.sin(t*9):.08*Math.sin(t*1.5)})};
  channel3(t,heat,uy);o_chanExtra=null}

/* =================== 3D: ГРАФІТОВА КЛАДКА, СТРИЖНІ =================== */
const GRID3=(()=>{const a=[];for(let i=-4;i<=4;i++)for(let j=-3;j<=5;j++)a.push([i*620,j*620]);return a})();
function rodField3(t,o){ // o: {rods:[{x,z,tip}], flare, flareY, heat}
  ctx.fillStyle=PAPER;ctx.fillRect(-300,-300,W+600,H+600);
  const yA=C3.p[1]-4000,yB=C3.p[1]+4000;
  // кладка: горизонтальні шви блоків на «стінах» між каналами (у глибині)
  for(let y=Math.floor(yA/600)*600;y<yB;y+=600)for(const z of[-2100,3400])line3([-3000,y,z],[3000,y,z],{lw:1.4,stroke:'#3a4352',amp:.4,key:y+z});
  qBegin();
  for(const[x,z]of GRID3){if(x===0&&z===0&&o.center)continue;q([x,C3.p[1],z],()=>{const hot=o.heat||0;
    const p=P3([x,C3.p[1],z]);if(p)glow(p.x,p.y,320*p.s+40,rgba(hot>.6?'#ffffff':BLUE,.45),.6+hot*.4);
    for(let y=Math.floor(yA/300)*300;y<yB;y+=300)line3s([...circ3([x,y,z],110,'y',14),circ3([x,y,z],110,'y',14)[0]],{lw:1.3,stroke:'#5a6a82',amp:.3,key:y});
    for(const a of[0,Math.PI])line3([x+Math.cos(a+.6)*110,yA,z+Math.sin(a+.6)*110],[x+Math.cos(a+.6)*110,yB,z+Math.sin(a+.6)*110],{lw:1.6,stroke:'#6b7a92',amp:.3})})}
  for(const r of o.rods){
    qbox(r.x-45,r.tip+700,r.z-45,r.x+45,r.tip+9000,r.z+45,{key:801+r.x,fill:'#05070a'});
    qbox(r.x-45,r.tip,r.z-45,r.x+45,r.tip+700,r.z+45,{key:802+r.x,fill:'#6b7585',deco:(f,m)=>{if(f!=='top'&&f!=='bottom')for(let k=1;k<8;k++)line3(m(0,k/8),m(1,k/8-.1),{lw:1.2,stroke:'#c9d2df',key:k})}});}
  if(o.flare>0){const P=[0,o.flareY,0];bb(P,(s)=>{glow(0,0,(500+o.flare*700)*s,rgba(o.flare>.5?RED:'#d7ecff',.75),o.flare*.8);glow(0,0,260*s,'rgba(255,255,255,.95)',o.flare*.8)},{dz:-3000,nofog:true});
    for(const[x,z]of GRID3.slice(0,40))for(let k=0;k<2;k++){const y=o.flareY-600+((t*1200+k*700+x)%1400);bb([x,y,z],(s)=>withAlpha(o.flare,()=>{line(0,0,0,-180*s,{lw:5,stroke:RED});arrowHead(0,-186*s,-Math.PI/2,Math.max(8,60*s),{lw:5,stroke:RED})}))}}
  if(o.labels){const r=o.rods[0];sprite([r.x+80,r.tip+350,r.z-60],1.7,0,0,()=>T('графіт',0,0,46,{align:'left',w:500}),{dz:-100});sprite([r.x+80,r.tip+1400,r.z-60],1.7,0,0,()=>T('поглинач',0,0,40,{align:'left',w:500,c:'#8a96a8'}),{dz:-100})}
  if(o.extra)o.extra();
  qFlush();
}
const rodTip3=lt=>lerp(4200,-300,ease(prog(lt,.2,FL()+.9)));
function sceneRod3(t){const lt=t-S_.ROD,tip=rodTip3(lt),flare=ease(prog(lt,FL(),FL()+1.3));
  rodField3(t,{rods:[{x:0,z:0,tip}],center:true,flare,flareY:tip,heat:flare,labels:t<K_.FAST-.5||t>K_.FAST+2.2,extra:()=>uncle3([-300,tip+150+30*Math.sin(t*2),750],1,{mask:true,aL:lt>1.2?1.6:.4,aR:2.6,flip:-1,rot:-.05,face:'o',dz:50})})}
function sceneCore3(lt){const rods=ease(prog(lt,0,1.3)),heat=easeIn(prog(lt,.4,1.7));const tip=lerp(5200,900,rods);
  rodField3(13.8+lt,{rods:GRID3.filter((_,i)=>i%2===0).map(([x,z],i)=>({x,z,tip:tip+(i%3)*180})),heat,flare:heat>.5?(heat-.5)*2:0,flareY:400})}

/* =================== 3D-ШОТИ =================== */
const OLD=SHOTS.slice();
const orb=(a,r,y,C=[0,0,0])=>[C[0]+Math.sin(a)*r,y,C[2]-Math.cos(a)*r];
const fovP=(f,t,t0,amt=.22,d=.5)=>f*(1-punch(t,t0,amt,d));
function uncleExt1(t){const g=Math.sin(t*6),L2=LT.L2,go=K_.GO;
  if(t<18.6)return;
  if(t<19.3){const qq=back(prog(t,18.6,19.2));q(zOf(MH3)-5,()=>{const p=P3(MH3);if(!p)return;ctx.save();ctx.beginPath();ctx.rect(p.x-260*p.s,p.y-420*p.s,520*p.s,420*p.s);ctx.clip();uncle(p.x,p.y+lerp(190,0,qq)*p.s,p.s,{aL:2.6,aR:2.6,headRef:false,shadow:false});ctx.restore()});return}
  uncle3(MH3,1,{mouth:mouthAt(t),aR:t>go-.1?1.9+.3*g:(t>L2?.9+.2*Math.sin(t*3):.15),aL:t<L2-.1?2.7:(t<go-.1?2.2:.15),look:t<L2-.1?Math.sin(t*3):(t<go?-1:.5),dz:10})}
function sceneExt1_3(t){const frozen=t>=FREEZE;exterior3(t,{st:simTime(t),frozen,manhole:()=>{if(t>=18.3)manhole3(t,easeOut(prog(t,18.3,18.6)))},extra:()=>uncleExt1(t)})}
function sceneExt2_3(t){const frozen=t<UNFREEZE;
  exterior3(t,{st:simTime(t),frozen,manhole:()=>manhole3(t,1),extra:()=>{
    if(t<UNFREEZE){const snap=prog(t,SNAP,SNAP+.3),l9=LT.L9;uncle3(EU3,1,{mouth:mouthAt(t),sweat:t<K_.ALL?t:0,aL:t<l9?(t>K_.ALL?2.3:.4+.2*Math.sin(t*9)):.15,aR:snap>0?lerp(.15,2.5,snap):(t<l9?(t>K_.ALL?2.3:.4+.2*Math.sin(t*9+1)):.15),look:t>l9&&t<SNAP?-.8:0})}
    else{const qq=t-UNFREEZE;if(qq<2.4){const P=[EU3[0]+2600*qq,EU3[1]+2100*qq-1250*qq*qq,EU3[2]-400*qq];if(P[1]>-50)q(P,()=>{const p=P3(P);if(p)uncle(p.x,p.y,p.s,{face:'o',rot:qq*7,aL:2.8,aR:2.8,walk:qq*40,stride:14,headRef:false,shadow:false})})}}}})}
const ripple3=(t)=>{if(t>=FREEZE&&t<FREEZE+.9){const p=P3(O3)||{x:960,y:300};const qq=prog(t,FREEZE,FREEZE+.9);withAlpha(1-qq,()=>{shape(circP(p.x,p.y,80+qq*1400,48),{fill:null,lw:6,amp:2,key:1});shape(circP(p.x,p.y,40+qq*1100,48),{fill:null,lw:2.5,amp:2,key:2})})}};
const EXT_FOG={fog:[6000,30000],fogA:.7};

const SH_EXT=[
 {a:0,b:3.2,lb:1,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{...EXT_FOG,p:V3.lerp([1200,5600,-9800],[2700,650,-8600],u),tg:V3.lerp([300,6400,0],[100,1050,0],u),fov:44}},
  draw:(lt)=>exterior3(lt),post:OLD[0].post},
 {a:3.2,b:5.0,lb:1,d3:1,cam:(lt,d)=>{const u=easeIn(lt/d),W0=V3.add(LIT3,[75,55,0]);return{...EXT_FOG,p:V3.lerp([2700,650,-8600],V3.add(W0,[-20,-10,-140]),u),tg:V3.lerp([100,1050,0],W0,Math.min(1,u*3)),fov:lerp(44,34,u),roll:.05*u}},
  draw:(lt,d)=>blurLayer(easeIn(lt/d)*9,()=>exterior3(3.2+lt))},
 {a:15.8,b:LT.L2,lb:t=>1-prog(t,17.7,18.5),d3:1,vx:t=>t<18.6?980:clamp(P3(MH3)?P3(MH3).x:900,550,1370),subj3:null,
  shake:(lt,t)=>t>=BOOM&&t<FREEZE?32*Math.pow(1-prog(t,BOOM,FREEZE),1.5):0,
  cam:(lt,d,t)=>{if(t<FREEZE){const u=prog(t,15.8,FREEZE);return{...EXT_FOG,p:orb(lerp(.24,.18,u),lerp(8600,7600,u),lerp(950,800,u)),tg:[0,lerp(1300,1600,ease(u)),0],fov:44}}
    const p=ease(prog(t,FREEZE,18.8)),qq=ease(prog(t,18.85,LT.L2));
    const P1=orb(lerp(.18,-.52,p),lerp(7600,6400,p),lerp(800,560,p)),T1=[lerp(0,-300,p),lerp(1600,1000,p),0];
    return{...EXT_FOG,p:V3.lerp(P1,V3.add(MH3,[650,300,-1500]),qq),tg:V3.lerp(T1,V3.add(MH3,[0,150,0]),qq),fov:lerp(44,40,qq),roll:Math.sin(Math.PI*p)*.06}},
  draw:(lt,d,t)=>sceneExt1_3(t),post:(lt,d,t)=>{ripple3(t);freezeTint(t)}},
 {a:LT.L2,b:S_.TURB,d3:1,whipOut:[-1500,0],vx:()=>{const p=P3(MH3);return p?clamp(p.x,550,1370):960},
  cam:(lt,d,t)=>{const u=ease(lt/d),a=lerp(.55,-.1,u),r=lerp(1000,820,u);return{...EXT_FOG,p:orb(a,r,lerp(190,150,u),MH3),tg:V3.lerp(V3.add(MH3,[0,150,0]),O3,lerp(.13,.09,u)),fov:fovP(54,t,K_.GO,.22,.6),roll:lerp(-.04,.03,u)}},
  draw:(lt,d,t)=>sceneExt1_3(t),post:(lt,d,t)=>freezeTint(t)},
];
const SH_EXT2=[
 {a:S_.EXT2,b:LT.L9-.15,d3:1,whipIn:[1500,0],vx:()=>{const p=P3(EU3);return p?clamp(p.x,550,1370):960},
  cam:(lt,d,t)=>{const u=ease(lt/d);return{...EXT_FOG,p:V3.lerp(orb(-.6,6800,1500),orb(.3,1500,110,EU3),u),tg:V3.lerp([0,1300,0],V3.lerp(V3.add(EU3,[0,170,0]),O3,.2),ease(Math.min(1,u*1.3))),fov:fovP(46,t,K_.ALL,.15,.6),roll:lerp(.05,0,u)}},
  draw:(lt,d,t)=>sceneExt2_3(t),post:(lt,d,t)=>ext2Post(lt,t)},
 {a:LT.L9-.15,b:UNFREEZE,d3:1,lock:(lt,t)=>t>SNAP&&t<SNAP+.35,vx:()=>{const p=P3(EU3);return p?clamp(p.x,550,1370):960},
  cam:(lt,d,t)=>{const u=ease(prog(t,LT.L9-.15,SNAP));return{...EXT_FOG,p:orb(lerp(-.35,-.15,u),lerp(760,600,u),lerp(150,170,u),EU3),tg:V3.lerp(V3.add(EU3,[0,150,0]),O3,.05),fov:fovP(40,t,SNAP+.25,.15,.3),roll:lerp(.03,0,u)}},
  draw:(lt,d,t)=>sceneExt2_3(t),post:(lt,d,t)=>ext2Post(lt,t)},
 {a:UNFREEZE,b:S_.END,d3:1,vx:t=>clamp(960+(t-UNFREEZE)*400,960,1370),
  shake:(lt,t)=>40*Math.pow(1-prog(t,UNFREEZE,UNFREEZE+1.6),2),
  cam:(lt,d,t)=>{const qq=easeOut(prog(t,UNFREEZE,UNFREEZE+1.3));return{...EXT_FOG,p:V3.lerp(orb(-.15,700,170,EU3),orb(.15,7000,1100),qq),tg:V3.lerp(V3.add(EU3,[0,150,0]),[900,1500,0],qq),fov:40,roll:lerp(-.06,0,qq)}},
  draw:(lt,d,t)=>sceneExt2_3(t),post:(lt,d,t)=>ext2Post(lt,t)},
];
const IN_FOG={fog:[2500,9000],fogA:.55};
const subjU=(f)=>(t)=>V3.add(f(t),[0,90,0]);
const SH_IN={
 cr1:{a:5.0,b:7.6,lb:1,d3:1,cam:(lt,d)=>{const u=ease(lt/d);return{...IN_FOG,p:V3.lerp([-1500,330,-300],[700,280,350],u),tg:V3.lerp([-700,300,2500],[1300,260,2500],u),fov:52,roll:lerp(.02,-.02,u)}},draw:(lt)=>sceneCR1_3(5+lt)},
 core:{a:13.8,b:15.6,lb:1,dark:true,d3:1,shake:OLD[7].shake,post:OLD[7].post,
  cam:(lt,d)=>{const u=easeIn(lt/d);return{fog:[3000,12000],fogA:.6,p:V3.lerp([3600,6200,-5200],[2200,3600,-3300],ease(lt/d)),tg:[0,lerp(900,700,u),500],fov:lerp(52,44,u),roll:lerp(-.03,.06,u)}},draw:(lt)=>sceneCore3(lt)},
 turb1:{a:S_.TURB,b:S_.TURB+2.3,d3:1,whipIn:[-1500,0],subj3:subjU(t=>[ux3(t-S_.TURB),0,700]),
  cam:(lt)=>{const ux=ux3(lt);return{...IN_FOG,p:[ux+1100,820,-1300],tg:[ux+200,200,800],fov:54,roll:-.02}},draw:(lt,d,t)=>sceneTurb3(t)},
 turb2:{a:S_.TURB+2.3,b:S_.CR2,d3:1,whipOut:[-1500,0],subj3:subjU(t=>[ux3(t-S_.TURB),0,700]),
  cam:(lt,d,t)=>{const L=t-S_.TURB,ux=ux3(L),o=ease(prog(L,4.3,d+2.3));const P1=[ux+700,70,230],T1=[ux,280,800];const C=[ux3(9),0,700];
    return{...IN_FOG,p:V3.lerp(P1,orb(lerp(.8,.25,o),900,150,C),o),tg:V3.lerp(T1,V3.add(C,[0,150,0]),o),fov:56,roll:lerp(.05,0,o)}},draw:(lt,d,t)=>sceneTurb3(t)},
 cr2a:{a:S_.CR2,b:S_.CR2+2.4,d3:1,whipIn:[-1500,0],subj3:subjU(()=>CR_UNCLE),
  cam:(lt)=>{const u=ease(prog(lt,.45,2.4));return{...IN_FOG,p:V3.lerp([700,600,2200],[1800,280,450],u),tg:V3.lerp([700,600,2500],V3.add(CR_UNCLE,[0,170,0]),u),fov:lerp(38,52,u),roll:lerp(.08,0,u)}},draw:(lt,d,t)=>sceneCR2_3(t)},
 cr2b:{a:S_.CR2+2.4,b:S_.HALL,d3:1,whipOut:[0,-1300],subj3:subjU(()=>CR_UNCLE),
  cam:(lt,d)=>{const u=ease(lt/d);return{...IN_FOG,p:orb(lerp(.55,-.25,u),lerp(950,700,u),lerp(260,200,u),CR_UNCLE),tg:V3.add(CR_UNCLE,[lerp(150,0,u),160,0]),fov:50,roll:lerp(-.03,.02,u)}},draw:(lt,d,t)=>sceneCR2_3(t)},
 hall1:{a:S_.HALL,b:S_.HALL+2.3,d3:1,whipIn:[0,-1300],subj3:subjU(t=>[hallX3(t-S_.HALL),32,-150]),
  cam:(lt)=>{const u=ease(prog(lt,0,2.3));return{...IN_FOG,p:V3.lerp([-1700,170,-1000],[700,2400,-3300],u),tg:V3.lerp([-1200,160,-150],[0,60,250],u),fov:52,roll:lerp(.06,0,u)}},draw:(lt,d,t)=>sceneHall3(t)},
 hall2:{a:S_.HALL+2.3,b:K_.BRAVE-.25,d3:1,subj3:subjU(t=>[hallX3(t-S_.HALL),32,-150]),
  cam:(lt,d,t)=>{const ux=hallX3(t-S_.HALL);return{...IN_FOG,p:[ux-700,70,-1150],tg:[ux+350,300,300],fov:60,roll:.05}},draw:(lt,d,t)=>sceneHall3(t)},
 hall3:{a:K_.BRAVE-.25,b:S_.CHAN,d3:1,whipOut:[0,1300],subj3:subjU(()=>[hallX3(9),32,-150]),
  cam:(lt,d,t)=>{const u=ease(lt/d),C=[hallX3(9),32,-150];return{...IN_FOG,p:orb(lerp(.5,.05,u),lerp(1000,640,u),lerp(330,190,u),C),tg:V3.add(C,[0,150,0]),fov:fovP(50,t,K_.BRAVE,.2,.5),roll:lerp(-.05,0,u)}},draw:(lt,d,t)=>sceneHall3(t)},
 chan1:{a:S_.CHAN,b:S_.CHAN+3.8,dark:true,d3:1,whipIn:[0,1300],vx:()=>980,
  cam:(lt,d,t)=>{const uy=chanUy(lt);return{fog:[1500,6000],fogA:.75,p:[230,uy-1000,-260],tg:[-40,uy+200,-80],fov:64,roll:lt*.12}},draw:(lt,d,t)=>sceneChan3(t)},
 chan2:{a:S_.CHAN+3.8,b:K_.PEDAL-.15,dark:true,d3:1,vx:()=>960,
  cam:(lt,d,t)=>{const uy=chanUy(t-S_.CHAN),u=ease(lt/d);return{fog:[1500,6000],fogA:.75,p:orb(lerp(-.5,.35,u),lerp(400,330,u),uy+lerp(230,170,u),[-40,0,-80]),tg:[-40,uy+140,-80],fov:56,roll:lerp(-.05,.04,u)}},draw:(lt,d,t)=>sceneChan3(t)},
 chan3:{a:K_.PEDAL-.15,b:S_.ROD,dark:true,d3:1,whipOut:[0,1300],shake:(lt)=>4+lt*2,vx:()=>960,
  cam:(lt,d,t)=>{const uy=chanUy(t-S_.CHAN),u=easeOut(prog(lt,0,1.3));return{fog:[2000,9000],fogA:.7,p:V3.lerp(orb(.3,300,uy+170,[-40,0,-80]),[60,uy-3600,-180],u),tg:[-40,uy+lerp(140,500,u),-80],fov:lerp(54,66,u),roll:lerp(.08,-.1,u)+lt*.05}},draw:(lt,d,t)=>sceneChan3(t)},
 rod1:{a:S_.ROD,b:K_.FAST-.5,dark:true,d3:1,whipIn:[0,1300],vx:()=>980,
  cam:(lt,d)=>{const tip=rodTip3(lt),u=lt/d;return{fog:[2500,11000],fogA:.6,p:[lerp(1300,700,u),tip+700,lerp(-1600,-1100,u)],tg:[0,tip+250,0],fov:52,roll:lerp(.05,-.03,u)}},draw:(lt,d,t)=>sceneRod3(t)},
 rod2:{a:K_.FAST-.5,b:K_.FAST+2.2,dark:true,d3:1,shake:(lt)=>lt>.5?Math.min(16,(lt-.5)*14):0,vx:()=>960,
  cam:(lt,d,t)=>{const tip=rodTip3(t-S_.ROD),u=lt/d;return{fog:[2500,11000],fogA:.6,p:[lerp(520,380,u),tip+lerp(420,300,u),lerp(-560,-700,u)],tg:[0,tip+330,0],fov:fovP(48,t,K_.FAST,.28,.5),roll:lerp(-.07,.05,u)}},draw:(lt,d,t)=>sceneRod3(t)},
 rod3:{a:K_.FAST+2.2,b:S_.EXT2,dark:true,d3:1,whipOut:[1500,0],shake:()=>10,vx:()=>960,
  cam:(lt,d,t)=>{const tip=rodTip3(t-S_.ROD),u=easeOut(prog(lt,0,d));return{fog:[3000,14000],fogA:.6,p:V3.lerp([380,tip+300,-700],[2600,tip+3000,-4600],u),tg:[0,tip+lerp(330,0,u),0],fov:lerp(48,58,u),roll:lerp(.05,0,u)}},draw:(lt,d,t)=>sceneRod3(t)},
};
SHOTS.length=0;
SHOTS.push(SH_EXT[0],SH_EXT[1],SH_IN.cr1,...OLD.slice(3,7),SH_IN.core,OLD[8],SH_EXT[2],SH_EXT[3],
  SH_IN.turb1,SH_IN.turb2,SH_IN.cr2a,SH_IN.cr2b,SH_IN.hall1,SH_IN.hall2,SH_IN.hall3,SH_IN.chan1,SH_IN.chan2,SH_IN.chan3,SH_IN.rod1,SH_IN.rod2,SH_IN.rod3,
  ...SH_EXT2,OLD[27]);
