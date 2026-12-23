/* NOK 2027 — Dorian return, screen-space gold dust and age-warm magic overlay. */
(function(g){'use strict';
 const duration=7000,confirmAt=6200;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const rnd=i=>{const s=Math.sin((i+7)*127.1+56.73)*43758.5453;return s-Math.floor(s)};
 function star(c,x,y,r,a,angle){c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=a;c.beginPath();c.moveTo(0,-r*1.9);c.quadraticCurveTo(r*.2,-r*.2,r,0);c.quadraticCurveTo(r*.2,r*.18,0,r*1.9);c.quadraticCurveTo(-r*.2,r*.2,-r,0);c.quadraticCurveTo(-r*.2,-r*.2,0,-r*1.9);c.fillStyle='#ffeab0';c.fill();c.restore()}
 function halo(c,x,y,r,a){if(a<=0||r<=0)return;const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,215,132,${.18*a})`);q.addColorStop(.38,`rgba(255,187,86,${.09*a})`);q.addColorStop(1,'rgba(215,151,53,0)');c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2)}
 function render(c,w,h,ms,centers={},density=1){const t=ms/1000,d=Math.hypot(w,h),u=Math.max(.55,w/420);c.clearRect(0,0,w,h);if(t<.42||t>=7)return;
  const book=centers.book||{x:.5,y:.54},portrait=centers.portrait||{x:.65,y:.30};const bx=book.x*w,by=book.y*h,px=portrait.x*w,py=portrait.y*h;
  const warm=ease((t-.42)/.55)*(1-ease((t-5.8)/.8)),card=ease((t-2.27)/.33)*(1-ease((t-4.33)/.24)),burst=ease((t-4.43)/.44)*(1-ease((t-5.83)/.58)),restore=ease((t-5.84)/.31)*(1-ease((t-6.64)/.36));
  c.save();c.globalCompositeOperation='screen';halo(c,bx,by,d*.40,warm*.65);halo(c,px,py,d*.24,card*.85);halo(c,w*.5,h*.5,d*.48,burst*.52);halo(c,bx,by,d*.32,restore*.7);
  for(let i=0;i<Math.ceil(66*density);i++){let p=(t*.39+rnd(i*7+27))%1,a=rnd(i+5)*Math.PI*2+t*1.25+p*2.9,r=(.10+.26*p)*d;let x=bx+r*.85*Math.cos(a),y=by+r*Math.sin(a)-.11*d*p;let alpha=warm*(.22+.58*rnd(i+430))*(1-p*.45);c.fillStyle=`rgba(248,203,112,${alpha})`;c.beginPath();c.arc(x,y,(.6+rnd(i+65)*1.5)*u,0,Math.PI*2);c.fill();if(i%11===0)star(c,x,y,2.4*u,alpha,a)}
  for(let i=0;i<Math.ceil(34*density);i++){let p=(t*.65+rnd(i+400))%1,a=rnd(i+293)*Math.PI*2+t*2.8,r=(.04+.12*p)*d;let x=px+r*Math.cos(a),y=py+r*Math.sin(a)*.69-.04*d*p,alpha=card*(1-p)*(.4+.6*rnd(i+992));c.strokeStyle=`rgba(245,193,84,${alpha*.5})`;c.lineWidth=(.6+rnd(i+2))*u;c.beginPath();c.moveTo(x-10*u*Math.cos(a),y-10*u*Math.sin(a));c.lineTo(x,y);c.stroke();c.fillStyle=`rgba(255,232,174,${alpha})`;c.beginPath();c.arc(x,y,(1+rnd(i+661)*1.5)*u,0,Math.PI*2);c.fill();if(i%8===0)star(c,x,y,2.5*u,alpha,a)}
  for(let i=0;i<Math.ceil(90*density);i++){let p=(t*.78+rnd(i+813))%1,a=rnd(i+883)*Math.PI*2+t*.9,r=(.06+.64*p)*d;let x=w*.5+Math.cos(a)*r,y=h*.5+Math.sin(a)*r*.9;let alpha=burst*(1-p*.55)*(.28+.7*rnd(i+600)),sz=(.7+rnd(i+491)*1.9)*u;c.strokeStyle=`rgba(240,185,76,${alpha*.5})`;c.lineWidth=sz*.65;c.beginPath();c.moveTo(x-14*u*Math.cos(a),y-14*u*Math.sin(a));c.lineTo(x,y);c.stroke();c.fillStyle=`rgba(255,231,173,${alpha})`;c.beginPath();c.arc(x,y,sz,0,Math.PI*2);c.fill();if(i%13===0)star(c,x,y,sz*1.5,alpha,a)}
  // Final gentle glints around the cover, then everything settles.
  for(let i=0;i<Math.ceil(20*density);i++){let a=rnd(i+2938)*Math.PI*2,r=(.21+.07*rnd(i+608))*d,p=(rnd(i+4)+t*.7)%1;star(c,bx+r*.65*Math.cos(a),by+r*Math.sin(a),(.8+1.6*p)*u,restore*(1-p)*.85,a)}
  c.restore();
 }
 g.DorianReturnFX={duration,confirmAt,render,revealProgress:ms=>ease((ms-confirmAt)/420)};
})(typeof window==='undefined'?globalThis:window);
