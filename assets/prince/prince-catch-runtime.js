/* NOK 2027 — Style C Little Prince catching sequence.
   The 7-second Catch GLB owns all actor, rose and eyelid movement.
   This module keeps decorative effects cheap and genuinely location-specific. */
export const PRINCE_CATCH_SECONDS=7;
export const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
// Fox-only, material-local dissolve. Shared clay/enamel materials on the prince
// stay untouched. Cached uniform makes reset, replay, and reused scene nodes safe.
const foxDissolves=new WeakMap();
function prepareFoxDissolve(fox){
 let uniform=foxDissolves.get(fox);if(uniform)return uniform;
 uniform={value:0};foxDissolves.set(fox,uniform);
 const clones=new Map();
 function dissolveMaterial(source){
  if(clones.has(source))return clones.get(source);
  const m=source.clone();
  m.onBeforeCompile=shader=>{
   shader.uniforms.uFoxDissolve=uniform;
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFoxDissolvePosition;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvFoxDissolvePosition = position;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vFoxDissolvePosition;
uniform float uFoxDissolve;
float foxHash(vec3 p){
 return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);
}
float foxNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(foxHash(i),foxHash(i+vec3(1.,0.,0.)),f.x),mix(foxHash(i+vec3(0.,1.,0.)),foxHash(i+vec3(1.,1.,0.)),f.x),f.y),
 mix(mix(foxHash(i+vec3(0.,0.,1.)),foxHash(i+vec3(1.,0.,1.)),f.x),mix(foxHash(i+vec3(0.,1.,1.)),foxHash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);
}`)
   .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
float foxSparkEdge=0.0;
if(uFoxDissolve>0.001){
 float foxGrain=0.72*foxNoise(vFoxDissolvePosition*34.0)+0.28*foxHash(floor(vFoxDissolvePosition*82.0));
 if(foxGrain<uFoxDissolve)discard;
 foxSparkEdge=(1.0-smoothstep(uFoxDissolve,uFoxDissolve+0.12,foxGrain))*smoothstep(0.0,0.12,uFoxDissolve);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0,0.59,0.13),foxSparkEdge*0.88);
}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance += foxSparkEdge*vec3(0.95,0.46,0.055);`);
  };
  m.customProgramCacheKey=()=> 'prince-fox-golden-dissolve-v1';
  clones.set(source,m);return m;
 }
 fox.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(dissolveMaterial):dissolveMaterial(o.material)});
 return uniform;
}
export function princeNodes(root){
 const get=name=>{const n=root.getObjectByName(name);if(!n)throw Error('Missing '+name);return n};
 const fox=get('Fox_Root');
 return {prince:get('Prince_Root'),fox,foxDissolve:prepareFoxDissolve(fox),rose:get('Rose_Root'),bloom:get('Rose_Bloom'),head:get('Prince_Head'),
 eyes:['L','R'].map(s=>get('Prince_EyeOpen_'+s)),lids:['L','R'].map(s=>get('Prince_EyeClosed_'+s))};
}
export function applyPrinceVisibility(n){
 // Tiny animated nodes are not worth submitting; this also reduces mobile draw calls.
 for(const node of [n.fox,n.rose,n.bloom,...n.eyes,...n.lids])node.visible=node.scale.x>.018;
 if(n.foxDissolve)n.foxDissolve.value=0;
}
export function princePose(t,n){
 applyPrinceVisibility(n);
 const dissolve=smooth((t-.35)/.65);n.foxDissolve.value=dissolve;
 if(dissolve>=.999)n.fox.visible=false;
 return {dissolve,foxVisible:n.fox.visible,roseVisible:n.rose.visible,bloomVisible:n.bloom.visible,
   sleeping:t>=5.45&&n.lids.every(x=>x.visible)&&n.eyes.every(x=>!x.visible),
   confirmation:smooth((t-6.02)/.50)};
}
export class PrinceMagicEffects {
 constructor(THREE,canvas){
  this.THREE=THREE;this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});this.width=0;this.height=0;this.active=0;this.v=new THREE.Vector3();this.world=new THREE.Vector3();
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,1,32,32,30);r.addColorStop(0,'rgba(255,244,198,.98)');r.addColorStop(.14,'rgba(255,213,122,.78)');r.addColorStop(.36,'rgba(255,193,78,.28)');r.addColorStop(1,'rgba(255,182,61,0)');g.fillStyle=r;g.fillRect(0,0,64,64);this.sprite=c;
  const star=document.createElement('canvas');star.width=star.height=40;const sg=star.getContext('2d');sg.fillStyle='#ffedbd';sg.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4-Math.PI/2,d=j%2?3:15;const x=20+Math.cos(a)*d,y=20+Math.sin(a)*d;j?sg.lineTo(x,y):sg.moveTo(x,y)}sg.closePath();sg.fill();this.star=star;
 }
 resize(w,h,dpr=1){
  const k=Math.max(.5,Math.min(2,dpr));this.width=w;this.height=h;
  const a=Math.round(w*k),b=Math.round(h*k);if(this.canvas.width!==a||this.canvas.height!==b){this.canvas.width=a;this.canvas.height=b}
  this.ctx.setTransform(k,0,0,k,0,0)
 }
 reset(){this.ctx.clearRect(0,0,this.width,this.height);this.active=0}
 project(obj,x,y,z,camera){
  this.v.set(x,y,z);obj.localToWorld(this.v);this.v.project(camera);return [(this.v.x*.5+.5)*this.width,(-this.v.y*.5+.5)*this.height,this.v.z];
 }
 update(t,n,camera,quality=1){
  this.reset();if(t<.06||t>7)return;const ctx=this.ctx;const count=Math.max(12,Math.round(34*quality));
  const size=Math.max(8,Math.min(18,this.width*.024));
  // Fox remains in place. A localized shower of warm sparks grows from its
  // silhouette, then swirls upwards as the red rose sprouts at the same spot.
  if(t>.06&&t<1.68){
   const rnd=i=>{const x=Math.sin(i*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
   const foxPoint=(x,y,z)=>{this.world.set(x,y,z).applyQuaternion(n.fox.quaternion).add(n.fox.position);return this.project(n.fox.parent,this.world.x,this.world.y,this.world.z,camera)};
   const [fx0,fy0]=foxPoint(0,.1,0),[fx1,fy1]=foxPoint(0,1.27,0);
   const screenFox=Math.max(65,Math.hypot(fx1-fx0,fy1-fy0));
   // Large, local luminous wisps obscure the transition, even at low particle quality.
   const flare=smooth((t-.34)/.20)*(1-smooth((t-.82)/.40));
   ctx.globalCompositeOperation='lighter';
   if(flare>0){
    for(let i=0;i<9;i++){
     const a=i*2.39996+t*4.0,yy=.18+(i%5)*.24;
     const [x,y,z]=foxPoint(.11+.21*Math.cos(a),yy,.13+.14*Math.sin(a));
     if(z>1)continue;const r=screenFox*(.10+.048*rnd(i+5));
     ctx.globalAlpha=flare*(.32+.16*rnd(i+19));ctx.drawImage(this.sprite,x-r,y-r,2*r,2*r);this.active++;
    }
   }
   const number=Math.max(32,Math.round(78*quality));
   for(let i=0;i<number;i++){
    const born=.075+.70*rnd(i+11),life=.64+.42*rnd(i+57),age=(t-born)/life;if(age<=0||age>=1)continue;
    const ang=i*2.39996,zone=i%5;let bx=0,by=0,bz=0;
    if(zone===0){bx=.32+.17*rnd(i+7);by=.12+.26*rnd(i+4);bz=-.05+.24*rnd(i+3)}
    else if(zone===1||zone===2){bx=(rnd(i+13)-.5)*.27;by=.16+.64*rnd(i+19);bz=-.14+.30*rnd(i+23)}
    else {bx=(rnd(i+21)-.5)*.29;by=.78+.49*rnd(i+29);bz=.10+.24*rnd(i+35)}
    const radius=.07+.30*age,xx=bx+Math.cos(ang+age*2.8)*radius,yy=by+.36*age+.07*Math.sin(age*Math.PI),zz=bz+Math.sin(ang+age*2.8)*radius*.78;
    const [x,y,z]=foxPoint(xx,yy,zz);if(z>1)continue;
    const intensity=Math.sin(age*Math.PI)*(.62+.37*rnd(i+37)),r=Math.max(3,screenFox*(.025+.060*rnd(i+42)));
    ctx.globalAlpha=intensity;ctx.drawImage(i%6===0?this.star:this.sprite,x-r,y-r,2*r,2*r);this.active++;
    // Tiny, fast gold-white pinpoints at the heart of a few glowing particles.
    if(i%4===0){ctx.globalAlpha=intensity*.82;ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(x,y,Math.max(1.1,r*.14),0,Math.PI*2);ctx.fill()}
   }
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  // Burst and little spiral rising from the earth as the rose blooms.
  if(t>1.0&&t<2.6){
    for(let i=0;i<count;i++){
      const born=1.02+(i%13)*.045,age=(t-born)/(1.02+(i%5)*.11);if(age<=0||age>=1)continue;
      const ang=i*2.39996+age*5.5,rad=.11+.22*Math.sin(Math.PI*age),y=.04+age*1.18;
      const [x,sy,z]=this.project(n.rose.parent,n.rose.position.x+Math.cos(ang)*rad,n.rose.position.y+y, n.rose.position.z+Math.sin(ang)*rad,camera);if(z>1)continue;
      const a=.8*Math.sin(age*Math.PI),r=size*(.35+.5*Math.sin(i*12.3)**2);ctx.globalAlpha=a;ctx.drawImage(i%7===0?this.star:this.sprite,x-r,sy-r,r*2,r*2);this.active++;
    }
  }
  // Barely visible fragrance just above the actual bloom during the prince's sniff.
  if(t>3.38&&t<4.46){
    for(let i=0;i<Math.max(4,Math.round(11*quality));i++){
      const age=(t-3.42-i*.044)/.88;if(age<=0||age>=1)continue;
      const phi=i*2.4+age*2.2,a=Math.sin(Math.PI*age)*.36;
      const [x,y,z]=this.project(n.bloom,.06*Math.cos(phi),.05+.19*age,.065*Math.sin(phi),camera);if(z>1)continue;
      ctx.globalAlpha=a;ctx.drawImage(this.sprite,x-size*.5,y-size*.5,size,size);this.active++;
    }
  }
  // Final, very understated gold flecks as the sleepy capture text appears.
  if(t>5.76){
    for(let i=0;i<Math.max(6,Math.round(18*quality));i++){
      const age=(t-5.77-i*.035)/1.08;if(age<=0||age>=1)continue;const a=i*2.39996,rad=.19+.09*Math.sin(age*Math.PI);
      const [x,y,z]=this.project(n.head,Math.cos(a)*rad,.29+.24*age,Math.sin(a)*rad,camera);if(z>1)continue;
      const d=(size*.55)*(1+.18*Math.sin(i));ctx.globalAlpha=Math.sin(age*Math.PI)*.54;ctx.drawImage(i%5===0?this.star:this.sprite,x-d,y-d,2*d,2*d);this.active++;
    }
  }
  ctx.globalAlpha=1;
 }
 dispose(){this.reset()}
}
