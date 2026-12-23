/* NOK 2027 — Dorian Catch: shared golden-magic overlay, no external dependencies. */
(function(g){'use strict';
 const duration=5000,particleAt=3650,hiddenAt=4300,confirmAt=4420;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const rand=i=>{const s=Math.sin((i+3)*127.1+56.73)*43758.5453;return s-Math.floor(s)};
 function star(ctx,x,y,r,a,angle){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=a;ctx.beginPath();ctx.moveTo(0,-r*1.9);ctx.quadraticCurveTo(r*.18,-r*.2,r,0);ctx.quadraticCurveTo(r*.18,r*.2,0,r*1.9);ctx.quadraticCurveTo(-r*.18,r*.2,-r,0);ctx.quadraticCurveTo(-r*.18,-r*.2,0,-r*1.9);ctx.fillStyle='#fff4c2';ctx.fill();ctx.restore()}
 function render(ctx,w,h,ms,center={x:.5,y:.48},density=1){
  const t=ms/1000;ctx.clearRect(0,0,w,h);if(ms<particleAt)return;
  const x=center.x*w,y=center.y*h,d=Math.hypot(w,h),u=Math.max(.55,w/420),rise=ease((t-3.65)/.48),spread=ease((t-4.18)/.77),fade=1-ease((t-4.53)/.47);
  ctx.save();ctx.globalCompositeOperation='screen';
  // Little motes accumulate along Dorian's silhouette as he approaches the lens.
  for(let i=0;i<Math.ceil(60*density);i++){
   const p=(rand(i+11)+t*.7)%1,a=rand(i+2)*Math.PI*2+t*.94;const radius=(.12+.40*p)*d*(.52+.48*rise);
   const mx=x+Math.cos(a)*radius*.72,my=y+Math.sin(a)*radius*.95;const alpha=rise*(1-spread)*(.3+.65*rand(i+991))*(.5+.5*Math.sin(Math.PI*p));
   ctx.fillStyle=`rgba(255,215,124,${alpha})`;ctx.beginPath();ctx.arc(mx,my,(.9+rand(i+70)*2.1)*u,0,Math.PI*2);ctx.fill();if(i%9===0)star(ctx,mx,my,2.4*u,alpha,a);
  }
  // A soft gold wash blankets the final screen-filling approach; not a hard white flash.
  const bloom=ease((t-4.03)/.21)*(1-ease((t-4.27)/.43));
  if(bloom){const g=ctx.createRadialGradient(x,y,0,x,y,d*.64);g.addColorStop(0,`rgba(255,238,188,${.78*bloom})`);g.addColorStop(.24,`rgba(255,205,105,${.50*bloom})`);g.addColorStop(.7,`rgba(222,157,49,${.24*bloom})`);g.addColorStop(1,'rgba(200,125,32,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
  // Hundreds of golden motes burst outward and float away as the original portrait reappears.
  if(t>4.12){const q=clamp((t-4.12)/.88),exp=1-Math.pow(1-q,2);for(let i=0;i<Math.ceil(105*density);i++){
    const a=rand(i+120)*Math.PI*2,r=(.08+.68*rand(i+480))*d*exp;const mx=x+Math.cos(a)*r,my=y+Math.sin(a)*r*.90+18*u*q*q;
    const len=(3+rand(i+100)*15)*u*(1-q),alpha=fade*(.30+.7*rand(i+500))*ease(q/.12);const sz=(.7+rand(i+1)*2.5)*u;
    ctx.strokeStyle=`rgba(241,184,80,${alpha*.65})`;ctx.lineWidth=sz*.55;ctx.beginPath();ctx.moveTo(mx-len*Math.cos(a),my-len*Math.sin(a));ctx.lineTo(mx,my);ctx.stroke();
    ctx.fillStyle=`rgba(255,241,185,${alpha})`;ctx.beginPath();ctx.arc(mx,my,sz,0,Math.PI*2);ctx.fill();if(i%12===0)star(ctx,mx,my,sz*1.7,alpha,a+q);
  }}ctx.restore();
 }
 function revealProgress(ms){return ease((ms-confirmAt)/420)}
 g.DorianCatchFX={duration,particleAt,hiddenAt,confirmAt,render,revealProgress};
})(typeof window==='undefined'?globalThis:window);
