/* Лого студії «ЧОМУ?!» — малюється тими ж «ручними» лініями, що й мультик.
   studioLogo(x,y,s,t,o) — значок; studioWatermark(t) — маленький у кутку; studioEndCard(t,t0,title) — фінальна заставка. */
function studioLogo(x,y,s,t,o={}){const p=o.p===undefined?1:o.p;if(p<=0)return;
  ctx.save();ctx.translate(x,y);ctx.scale(s*p,s*p);ctx.rotate((o.rot||0)+(1-p)*.6);
  const lw=LW/s,amp=AMP/s;
  if(!o.small)for(let i=0;i<12;i++){const a=i/12*TAU+t*.4;withAlpha(.5,()=>shape([[Math.cos(a-.08)*150,Math.sin(a-.08)*150],[Math.cos(a)*205,Math.sin(a)*205],[Math.cos(a+.08)*150,Math.sin(a+.08)*150]],{fill:'#f7d75a',stroke:null,key:900+i}))}
  shape(circP(0,0,140,40),{fill:RED,lw:lw*1.2,amp,key:910});shape(circP(0,0,118,36),{fill:'#fffaf0',lw:lw*.9,amp,key:911});
  // бутерброд, що летить маслом донизу
  ctx.save();ctx.translate(0,-18+6*Math.sin(t*3));ctx.rotate(Math.PI+.35+.12*Math.sin(t*2.2));toast2d(0,0,1.35,0,{face:'o',key:920});ctx.restore();
  T('СТУДІЯ',0,-84,28,{c:INK});
  // стрічка
  shape([[-190,30],[170,18],[180,92],[-180,104]],{fill:RED,lw:lw*1.1,amp,key:940});
  shape([[-190,30],[-222,52],[-200,74],[-180,104]],{fill:'#b83a2e',lw:lw,amp,key:941});shape([[170,18],[204,38],[186,62],[180,92]],{fill:'#b83a2e',lw:lw,amp,key:942});
  T('ЧОМУ?!',-2,62,72,{c:'#fffaf0',rot:-.035});
  ctx.restore()}
function studioWatermark(t){if(t>S_.END-.3)return;withAlpha(.9*Math.min(1,t/1.2),()=>studioLogo(1830,1000,.32,t,{small:true,rot:-.06}))}
function studioEndCard(t,t0,title){const lt=t-t0;
  T(title,960,170,66,{a:Math.min(1,lt*3)});
  studioLogo(960,560,1.45,t,{p:back(prog(lt,.15,.7))});
  const a=prog(lt,.9,1.3);if(a>0){T('наука, яка болить',960,900,56,{c:INK,a,sc:back(a)});popT(lt,1.5,'підпишись — буде ще 🔔',960,990,46,{c:RED})}}
