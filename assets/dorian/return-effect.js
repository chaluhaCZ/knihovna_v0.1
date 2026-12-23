/* NOK 2027 — Dorian returning sequence. Canvas 2D; no external dependencies. */
(function(g){'use strict';
 const duration=3600,returnedAt=2833,TILE_W=280,TILE_H=400,COLS=8,FRAMES=32;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
 const rnd=n=>{let s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
 // Quad points are in viewport pixels, ordered top-left, top-right, bottom-right, bottom-left.
 function point(q,u,v){let a={x:mix(q[0].x,q[1].x,u),y:mix(q[0].y,q[1].y,u)},b={x:mix(q[3].x,q[2].x,u),y:mix(q[3].y,q[2].y,u)};return{x:mix(a.x,b.x,v),y:mix(a.y,b.y,v)}}
 function span(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
 function bookSize(q){return{w:(span(q[0],q[1])+span(q[3],q[2]))*.5,h:(span(q[0],q[3])+span(q[1],q[2]))*.5}}
 function path(c,q,coords){c.beginPath();coords.forEach((v,i)=>{const a=point(q,v[0],v[1]);if(i===0)c.moveTo(a.x,a.y);else c.lineTo(a.x,a.y)});c.closePath()}
 function oval(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2)}
 function glow(c,x,y,r,alpha){if(alpha<=0)return;c.save();let gg=c.createRadialGradient(x,y,0,x,y,r);gg.addColorStop(0,`rgba(255,244,184,${alpha})`);gg.addColorStop(.24,`rgba(255,207,110,${alpha*.5})`);gg.addColorStop(1,'rgba(255,194,71,0)');c.fillStyle=gg;c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
 function frameLight(c,q,w,h,t,front=false){
  let open=ease((t-1.42)/.55),fade=1-ease((t-2.70)/.42),strength=open*fade;
  if(strength<=0.001)return;
  const ctr=point(q,.637,.325),rx=w*.218,ry=h*.209;
  c.save();c.globalCompositeOperation='screen';
  // Clip warm portal glow to actual painted area, keeping the lettering and frame legible.
  if(!front){c.save();path(c,q,[[.367,.101],[.890,.069],[.894,.558],[.381,.572]]);c.clip();
  const grad=c.createRadialGradient(ctr.x,ctr.y,0,ctr.x,ctr.y,ry*1.1);grad.addColorStop(0,`rgba(255,218,122,${.16*strength})`);grad.addColorStop(.60,`rgba(255,212,105,${.08*strength})`);grad.addColorStop(1,'rgba(255,204,120,0)');c.fillStyle=grad;c.fillRect(ctr.x-ry*1.2,ctr.y-ry*1.2,ry*2.4,ry*2.4);c.restore();
  // The actual rectangular portrait frame lights up, not a generic circular target.
  path(c,q,[[.320,.073],[.936,.031],[.934,.581],[.335,.598]]);c.lineJoin='round';c.lineWidth=w*.007;c.strokeStyle=`rgba(255,205,96,${.65*strength})`;c.shadowColor='#ffc258';c.shadowBlur=w*.028;c.stroke();c.shadowBlur=0;}
  // Tiny orbiting flecks curl into the canvas as Dorian crosses the threshold.
  for(let i=0;i<32;i++){
   if((i%2===0)!==front)continue;let f=(rnd(i+30)+t*.72)%1,angle=rnd(i+5)*Math.PI*2+t*2.5+f*.9;
   let collapse=1-.70*ease((t-2.30)/.45),rr=(.3+.77*(1-f))*collapse;
   let x=ctr.x+rx*rr*Math.cos(angle),y=ctr.y+ry*rr*Math.sin(angle);
   let a=(.25+.75*rnd(i+41))*strength*Math.sin(Math.PI*f);
   c.strokeStyle=`rgba(255,226,141,${a})`;c.lineWidth=w*(.0018+rnd(i+80)*.002);c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x-w*.012*Math.cos(angle-.4),y-h*.009*Math.sin(angle-.4));c.stroke();
   c.fillStyle=`rgba(255,247,202,${a})`;oval(c,x,y,w*.004,w*.004);c.fill();
  }
  if(front){const f=ease((t-2.38)/.18)*(1-ease((t-2.91)/.25));if(f>0){
    // Bright vertical ripple spreads from his point of entry, then restores the portrait.
    let p=ease((t-2.38)/.54);c.lineWidth=w*.0035;c.strokeStyle=`rgba(255,242,179,${.76*f})`;c.shadowColor='#ffd37c';c.shadowBlur=w*.026;oval(c,ctr.x,ctr.y,rx*(.19+.86*p),ry*(.23+.82*p));c.stroke();c.shadowBlur=0;glow(c,ctr.x,ctr.y,rx*.93,.24*f);
  }}c.restore();
 }
 function drawCharacter(c,atlas,q,w,h,t){
  if(t>=2.78)return;const walk=ease((t-.36)/1.77),entry=ease((t-2.13)/.65),appear=ease(t/.28);
  const u=mix(.285,.635,walk)+.006*Math.sin(t*8)*Math.sin(Math.PI*walk),v=mix(.985,.525,walk)-.065*entry;
  const foot=point(q,u,v);const scale=mix(.43,.285,walk)*(1-.20*entry);const height=h*scale/.83,width=height*TILE_W/TILE_H*(1-.12*entry);
  const alpha=appear*(1-ease((t-2.32)/.46));
  // A soft contact shadow and rising embers establish the character in the book's plane.
  c.save();let shadow=c.createRadialGradient(foot.x,foot.y,0,foot.x,foot.y,w*.09);shadow.addColorStop(0,`rgba(25,13,9,${.28*alpha})`);shadow.addColorStop(1,'rgba(25,13,9,0)');c.translate(foot.x,foot.y);c.scale(1,.17);c.translate(-foot.x,-foot.y);c.fillStyle=shadow;c.fillRect(foot.x-w*.095,foot.y-w*.095,w*.19,w*.19);c.restore();
  const f=Math.min(FRAMES-1,Math.floor(t*12)),sx=(f%COLS)*TILE_W,sy=Math.floor(f/COLS)*TILE_H;
  let x=foot.x-width/2,y=foot.y-height*.935;
  c.save();c.globalAlpha=alpha;if(t>2.16&&'filter' in c)c.filter=`sepia(${Math.min(.8,ease((t-2.16)/.49)*.8)})`;
  c.drawImage(atlas,sx,sy,TILE_W,TILE_H,x,y,width,height);c.restore();
  if(t<.48){let a=(1-ease(t/.48))*.65;glow(c,foot.x,foot.y,w*.13,a);c.save();c.globalCompositeOperation='screen';for(let i=0;i<18;i++){let p=rnd(i+19),ang=rnd(i+50)*Math.PI*2;let d=w*.085*(.5+p)*(1-t*.7);c.fillStyle=`rgba(255,236,163,${a*(.2+.8*rnd(i+70))})`;oval(c,foot.x+Math.cos(ang)*d,foot.y+Math.sin(ang)*d*.32-h*.06*t,w*.003,w*.003);c.fill()}c.restore()}
 }
 function confirm(c,q,w,h,t){
  if(t<returnedAt/1000)return;let p=ease((t-returnedAt/1000)/.18);const ctr=point(q,.52,.85),u=w/600;let ww=258*u,hh=56*u;
  c.save();c.globalAlpha=p;c.translate(ctr.x,ctr.y+12*u*(1-p));c.shadowColor='rgba(0,0,0,.40)';c.shadowBlur=18*u;c.beginPath();c.roundRect(-ww/2,-hh/2,ww,hh,28*u);c.fillStyle='#153e34f4';c.fill();c.shadowBlur=0;c.beginPath();c.arc(-ww/2+29*u,0,15*u,0,Math.PI*2);c.fillStyle='#D3FFF0';c.fill();c.beginPath();c.moveTo(-ww/2+21*u,0);c.lineTo(-ww/2+27*u,6*u);c.lineTo(-ww/2+38*u,-7*u);c.strokeStyle='#17634d';c.lineCap='round';c.lineJoin='round';c.lineWidth=3.3*u;c.stroke();c.fillStyle='#fffef4';c.font=`700 ${29*u}px Inter,Arial,sans-serif`;c.textAlign='left';c.textBaseline='middle';c.fillText('Vráceno!',-ww/2+53*u,0);c.restore();
 }
 function draw(ctx,atlas,timeMs,quad,{showConfirmation=true}={}){if(!atlas||!quad||quad.length!==4)return;const t=Math.max(0,timeMs)/1000,{w,h}=bookSize(quad);ctx.save();frameLight(ctx,quad,w,h,t,false);drawCharacter(ctx,atlas,quad,w,h,t);frameLight(ctx,quad,w,h,t,true);if(showConfirmation)confirm(ctx,quad,w,h,t);ctx.restore()}
 function loadAtlas(url='Dorian_Return_Atlas.png'){return new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=url})}
 /** Play once after the game recognizes this book. getQuad() must return live cover corners.
   onReturned persists the player's returned state; the effect calls it only once. */
 async function play({getQuad,atlas,atlasUrl,onReturned,parent=document.body,showConfirmation=true}={}){
  if(typeof getQuad!=='function')throw Error('getQuad must return the tracked book cover corners');const valid=q=>Array.isArray(q)&&q.length===4&&q.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));const im=atlas||await loadAtlas(atlasUrl);let last=getQuad();if(!valid(last))throw Error('The book cover must already be recognized');let a=document.createElement('canvas');Object.assign(a.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9999'});a.setAttribute('aria-hidden','true');parent.appendChild(a);let start=performance.now(),done=false;
  return new Promise((res,rej)=>{function tick(now){let t=Math.min(now-start,duration),r=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight;const q=getQuad();if(valid(q))last=q;
   if(a.width!==Math.round(w*r)||a.height!==Math.round(h*r)){a.width=Math.round(w*r);a.height=Math.round(h*r)}let c=a.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);if(last)draw(c,im,t,last,{showConfirmation});
   if(t>=returnedAt&&!done){done=true;try{if(onReturned)onReturned()}catch(e){a.remove();rej(e);return}}
   if(t<duration)requestAnimationFrame(tick);else{a.remove();res()}
  }requestAnimationFrame(tick)})
 }
 g.DorianReturn={duration,returnedAt,draw,point,loadAtlas,play};
})(typeof window!=='undefined'?window:globalThis);
