/* Captain Nemo's Nautilus — real-time, camera-relative bubble capture.
   The GLB preserves the original Style C sculpture and adds Periscope_Pivot.
   Effects use one lightweight transparent 2D layer composited over the 3D scene.
   All coordinates are derived from the tracked model and camera, not fixed pixels. */
export const NAUTILUS_CATCH_SECONDS=7;
export const NAUTILUS_CATCH_CUES={look:.15,vent:1.35,burst:2.55,covered:4.15,reveal:4.65,confirmation:5.63,complete:7};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const lerp=(a,b,t)=>a+(b-a)*t;
const hash=n=>{const f=Math.sin(n*127.1+311.7)*43758.5453123;return f-Math.floor(f)};
const TAU=Math.PI*2;
export function nautilusCatchPose(t,root,peri,camera,THREE){
 // Calculate the actual camera bearing in the submarine's local coordinate frame.
 root.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);
 const q=root.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
 const az=Math.atan2(q.x-peri.position.x,q.z-peri.position.z);
 const lock=smooth((t-.13)/1.15),settle=Math.sin(Math.PI*smooth((t-.71)/.48))*.065;
 peri.rotation.set(0,az*lock+Math.sign(az)*settle,0);
 return {bearing:az,swivel:peri.rotation.y,covered:t>=4.15&&t<4.65,confirmation:smooth((t-5.50)/.52)};
}
// Small hand-painted bubble sprites; varied highlight positions, tinted glasslike interiors.
function makeBubble(kind,variant){
 const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d'),n=80,r=71;
 const fill=g.createRadialGradient(65,49,3,80,85,76);
 if(kind==='cloud'){
  fill.addColorStop(0,'rgba(226,251,249,0.94)');fill.addColorStop(.28,'rgba(178,234,231,0.91)');
  fill.addColorStop(.66,'rgba(95,177,193,0.89)');fill.addColorStop(.86,'rgba(74,146,166,0.92)');fill.addColorStop(.96,'rgba(179,231,235,0.96)');fill.addColorStop(1,'rgba(154,223,230,0)');
 }else{
  fill.addColorStop(0,'rgba(194,242,242,0.12)');fill.addColorStop(.55,'rgba(87,180,199,0.18)');
  fill.addColorStop(.86,'rgba(66,151,176,0.42)');fill.addColorStop(.96,'rgba(191,240,241,0.88)');fill.addColorStop(1,'rgba(161,225,230,0)');
 }
 g.fillStyle=fill;g.beginPath();g.arc(n,n,r+4,0,TAU);g.fill();
 g.lineWidth=2.3;g.strokeStyle=kind==='cloud'?'rgba(234,254,249,.83)':'rgba(217,250,249,.82)';
 g.beginPath();g.arc(n,n,r-2,0,TAU);g.stroke();
 g.save();g.translate(n,n);g.rotate(-.16+variant*.26);g.strokeStyle='rgba(251,255,247,.88)';g.lineCap='round';g.lineWidth=4.8;
 g.beginPath();g.ellipse(0,0,r*.78,r*.78,0,3.8,4.52);g.stroke();
 g.strokeStyle='rgba(232,252,250,.50)';g.lineWidth=2.1;g.beginPath();g.ellipse(0,0,r*.84,r*.84,0,.68,1.10);g.stroke();
 g.fillStyle='rgba(255,255,242,.85)';g.beginPath();g.ellipse(-31,-39,6.1,3.1,-.60,0,TAU);g.fill();g.restore();
 return c;
}
export class NautilusBubbleEffects{
 constructor(THREE,canvas){
  this.T=THREE;this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});this.w=1;this.h=1;this.dpr=1;
  this.sprites=Array.from({length:3},(_,i)=>makeBubble('vent',i));
  this.clouds=Array.from({length:3},(_,i)=>makeBubble('cloud',i));
  this.temp=new THREE.Vector3();
  // Particles originate from valves / underside, both sides and stern.
  this.vents=Array.from({length:124},(_,i)=>{
   const z=-2.04+4.22*hash(i+14),s=hash(i+326)<.5?-1:1;
   let x=s*(.38+.43*hash(i+8)),y=-.51+.65*hash(i+308);
   if(i%6===0){x=s*.3;y=.65}
   return {i,x,y,z,birth:1.27+2.55*hash(i+78),life:1.18+1.55*hash(i+16),size:.013+.050*hash(i+22)**1.85,swirl:hash(i+95)*TAU,drift:(hash(i+19)-.5)*.49};
  });
  // A staggered double layer of expanding bubbles creates an actual occluding
  // cloud with overlapping silhouettes. Keep these important bubbles on every
  // quality tier; only decorative vent bubbles are reduced.
  this.curtain=[];
  for(let layer=0;layer<2;layer++)for(let row=0;row<5;row++)for(let col=0;col<8;col++){
   const i=this.curtain.length,a=hash(i+980),b=hash(i+1230);
   this.curtain.push({i,layer,u:(col+.5+(a-.5)*.61+(layer?-.18:.08))/8,v:(row+.5+(b-.5)*.70)/5,
    seed:hash(i+88),birth:2.28+.67*hash(i+445)+(.2*layer),size:.088+.053*hash(i+17),spread:hash(i+31),wave:hash(i+38)*TAU});
  }
  this.bounds={x:0,y:0,w:1,h:1};this.active=0;
 }
 resize(w,h,dpr=1){
  w=Math.max(1,w);h=Math.max(1,h);dpr=Math.max(.65,Math.min(1.75,dpr));
  if(this.w===w&&this.h===h&&this.dpr===dpr)return;
  this.w=w;this.h=h;this.dpr=dpr;this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
  this.ctx.setTransform(dpr,0,0,dpr,0,0);
 }
 reset(){this.ctx.clearRect(0,0,this.w,this.h);this.active=0;this.canvas.style.visibility='hidden'}
 project(holder,camera,x,y,z){
  const q=this.temp.set(x,y,z);holder.localToWorld(q);q.project(camera);return [(q.x*.5+.5)*this.w,(.5-q.y*.5)*this.h];
 }
 draw(sprite,x,y,r,alpha){
  if(r<.7||alpha<.012||x+r<0||y+r<0||x-r>this.w||y-r>this.h)return;
  this.ctx.globalAlpha=clamp(alpha);this.ctx.drawImage(sprite,x-r,y-r,2*r,2*r);this.active++;
 }
 update(t,holder,camera,quality=1){
  const C=this.ctx,w=this.w,h=this.h;C.clearRect(0,0,w,h);this.active=0;
  if(t<1.27||t>6.38){this.canvas.style.visibility='hidden';return}
  this.canvas.style.visibility='visible';holder.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);
  // Project sculpted hull + tower extents, rather than a generic screen-sized cloud.
  const box=[];for(let x of [-1.34,1.34])for(let y of [-1.03,1.01])for(let z of [-2.64,2.50])box.push(this.project(holder,camera,x,y,z));box.push(this.project(holder,camera,0,2.02,.16));
  const minx=Math.min(...box.map(p=>p[0])),maxx=Math.max(...box.map(p=>p[0])),miny=Math.min(...box.map(p=>p[1])),maxy=Math.max(...box.map(p=>p[1]));
  const bw=maxx-minx,bh=maxy-miny,m=Math.min(bw,w*1.35);this.bounds={x:minx,y:miny,w:bw,h:bh};
  // Smaller bubbles carry the eye up from the boat, before the giant burst.
  const count=Math.floor(this.vents.length*clamp(quality,.42,1));
  for(let k=0;k<count;k++){
   const d=this.vents[k],p=(t-d.birth)/d.life;if(p<0||p>1)continue;
   const o=this.project(holder,camera,d.x+p*d.drift+Math.sin(d.swirl+p*5)*.10*p,d.y+p*2.9,d.z+Math.cos(d.swirl+p*3)*.14*p);
   const r=m*d.size*(.46+.76*p);const a=smooth(p/.11)*(1-smooth((p-.73)/.27))*(.62+.23*hash(k+61));
   this.draw(this.sprites[d.i%3],o[0],o[1],r,a);
  }
  // Bubble cloud grows from beneath the submarine into the foreground. At full
  // coverage the bubbles overlap densely, then float up and away (no screen flash).
  for(const d of this.curtain){
   const f=smooth((t-d.birth)/(4.12-d.birth));if(f<=0)continue;
   const q=smooth((t-4.57-(.17*d.seed))/.99);
   const exitY=smooth((t-4.70-d.seed*.17)/1.55)*bh*1.5;
   const sx=minx+bw*(.44+.17*Math.sin(d.wave))+(d.u-.5)*bw*.35;
   const sy=miny+bh*(.86+.16*d.seed);
   const tx=minx+bw*(d.u*.99+.005),ty=miny+bh*(d.v*.99+.005);
   const x=lerp(sx,tx,f)+Math.sin(d.wave+t*2.8)*m*.025*q+q*(d.u-.5)*m*.32;
   const y=lerp(sy,ty,f)-exitY;
   const r=m*d.size*(.16+.84*f)*(1+.18*q);
   const fade=1-smooth((t-5.13-d.seed*.25)/.97);
   const a=f*(1-.07*d.layer)*fade;
   this.draw(this.clouds[d.i%3],x,y,r,a);
  }
  C.globalAlpha=1;
 }
 dispose(){this.reset()}
}
