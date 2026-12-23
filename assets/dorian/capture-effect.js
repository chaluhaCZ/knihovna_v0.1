/* Dorian catch effect — dependency-free phone overlay. MIT-style reusable project code. */
(function (g) {
  'use strict';
  const duration=2800, confirmAt=2020;
  const clamp=x=>Math.max(0,Math.min(1,x)); const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const rnd=(i)=>{const a=Math.sin(i*12.9898+78.233)*43758.5453;return a-Math.floor(a)};
  const round=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r);};
  function wind(c,w,h,t,center,front=false){
    const u=w/540, x=center.x*w, y=center.y*h, time=t/1000;
    if(time<.12||time>2.16)return;
    const rise=ease((time-.12)/.35), close=ease((time-1.42)/.55), fall=1-ease((time-1.96)/.20), a=rise*fall;
    c.save(); c.globalCompositeOperation='screen';
    // Long curved air trails spiral towards the lens. Narrowing orbits reinforce suction.
    let r=(145*(1-close)+12*close)*u;
    for(let i=0;i<8;i++){
      const p=i/8*2*Math.PI+time*(4.4+close*3.1), rr=r*(.55+(i%3)*.23), squish=.77;
      if((i%2===0)!==front)continue;
      c.beginPath();let tail=p-1.72;
      for(let j=0;j<=32;j++){
        let f=j/32, ang=tail+1.72*f, rad=rr*(1.22-.57*f);
        let xx=x+Math.cos(ang)*rad, yy=y+Math.sin(ang)*rad*squish;
        if(j===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);
      }
      c.lineCap='round';c.lineWidth=(i%3===0?2.8:1.55)*u;c.strokeStyle=`rgba(116,242,255,${.46*a})`;c.shadowColor='#69dfff';c.shadowBlur=12*u;c.stroke();c.shadowBlur=0;
    }
    for(let i=0;i<46;i++){
      if((i%2===0)!==front)continue;
      const phase=(time*.85+rnd(i*5+4))%1;
      const rad=(190*(1-phase)+10)*u*(1-.84*close);
      const angle=rnd(i+5)*Math.PI*2+time*5.2+phase*2.7;
      const px=x+rad*Math.cos(angle),py=y+rad*Math.sin(angle)*.78;
      const opacity=(.25+.7*rnd(i+56))*a*(1-phase*.3);
      const prev=angle-.12-(phase*.06);
      c.beginPath();c.moveTo(x+(rad+12*u)*Math.cos(prev),y+(rad+12*u)*Math.sin(prev)*.78);c.lineTo(px,py);c.strokeStyle=`rgba(183,246,255,${opacity})`;c.lineWidth=(1+rnd(i+30)*1.8)*u;c.lineCap='round'; c.stroke();
      c.fillStyle=`rgba(239,255,245,${opacity})`;c.beginPath();c.arc(px,py,(.9+rnd(i+8)*1.4)*u,0,Math.PI*2);c.fill();
    }
    if(front){
      const snap=ease((time-1.68)/.27)*(1-ease((time-1.98)/.18));
      const glow=c.createRadialGradient(x,y,0,x,y,(46+snap*16)*u);glow.addColorStop(0,`rgba(225,255,255,${.9*snap})`);glow.addColorStop(.24,`rgba(117,251,255,${.75*snap})`);glow.addColorStop(1,'rgba(76,226,255,0)');c.fillStyle=glow;c.fillRect(x-70*u,y-70*u,140*u,140*u);
      if(snap>0){c.beginPath();c.arc(x,y,(5+snap*24)*u,0,Math.PI*2);c.strokeStyle=`rgba(220,255,255,${snap})`;c.lineWidth=2.5*u;c.stroke();}
    }c.restore();
  }
  function confirmation(c,w,h,t,center){
    if(t<confirmAt)return; const u=w/540, x=center.x*w,y=center.y*h;
    const p=ease((t-confirmAt)/220);const pulse=1+.09*Math.sin(Math.PI*p);
    c.save();c.globalAlpha=p;c.translate(x,y);c.scale(pulse,pulse);
    const gradient=c.createRadialGradient(0,0,8*u,0,0,112*u);gradient.addColorStop(0,'rgba(130,255,235,.30)');gradient.addColorStop(1,'rgba(130,255,235,0)');c.fillStyle=gradient;c.fillRect(-120*u,-120*u,240*u,240*u);
    c.shadowColor='#3df4cf';c.shadowBlur=18*u;c.fillStyle='#D6FFF1';c.strokeStyle='#66FFD5';c.lineWidth=2*u;round(c,-31*u,-79*u,62*u,62*u,31*u);c.fill();c.stroke();c.shadowBlur=0;
    c.beginPath();c.moveTo(-13*u,-47*u);c.lineTo(-3*u,-37*u);c.lineTo(15*u,-55*u);c.lineWidth=6*u;c.strokeStyle='#086651';c.lineCap='round';c.lineJoin='round';c.stroke();
    c.font=`700 ${43*u}px Inter,Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(3,14,24,.9)';c.shadowBlur=14*u;c.fillStyle='white';c.fillText('Chyceno!',0,24*u);c.restore();
  }
  /** Overlay for real AR. playClip must start the GLB Catch clip once, without looping.
      onCollected is called once at 2.02s: persist the character and hide/remove its AR entity.
      center uses normalized screen coordinates, default center. */
  function play({playClip,onCollected,center={x:.5,y:.48},parent=document.body}={}){
    const a=document.createElement('canvas');a.setAttribute('aria-hidden','true');Object.assign(a.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9999'});parent.appendChild(a);let collected=false;
    const start=performance.now(); if(playClip)playClip('Catch');
    return new Promise((resolve,reject)=>{
      function frame(now){
        const t=Math.min(now-start,duration),r=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight;
        if(a.width!==Math.round(w*r)||a.height!==Math.round(h*r)){a.width=Math.round(w*r);a.height=Math.round(h*r)}
        const c=a.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);wind(c,w,h,t,center,false);wind(c,w,h,t,center,true);confirmation(c,w,h,t,center);
        if(t>=confirmAt&&!collected){collected=true;try{if(onCollected)onCollected()}catch(e){a.remove();reject(e);return}}
        if(t<duration){requestAnimationFrame(frame)}else{a.remove();resolve()}
      }requestAnimationFrame(frame);
    });
  }
  g.DorianCapture={duration,confirmAt,wind,confirmation,play};
})(typeof window!=='undefined'?window:globalThis);
