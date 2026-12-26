/* Captain Nemo's Nautilus — shared return choreography. The same Style C
   submarine, real 3D hinged book, miniature marine life and animated water. */
import * as THREE from 'three';
import {createNautilusBook} from './book-model.js';
import {createAnimationClock} from '../dorian/performance.js?v=mobile-1';
export const RETURN_SECONDS=7;
export const RETURN_CUES={lift:.15,open:1.08,ocean:1.78,nautilus:1.92,sail:3.05,arrival:4.65,wipe:4.94,closed:5.87,complete:7};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const rand=i=>{const x=Math.sin(47.13+i*127.1)*43758.5453;return x-Math.floor(x)};
function materials(o){return Array.isArray(o.material)?o.material:[o.material]}
function modelMaterial(color,extra={}){return new THREE.MeshStandardMaterial({color,roughness:.80,metalness:.03,...extra})}
const sphere=new THREE.SphereGeometry(1,16,10);
function ellipsoid(parent,mat,scale,pos){
 const o=new THREE.Mesh(sphere,mat);o.scale.set(...scale);o.position.set(...pos);parent.add(o);return o
}
function flatFin(points,mat){
 const s=new THREE.Shape();s.moveTo(...points[0]);points.slice(1).forEach(p=>s.lineTo(...p));s.closePath();
 return new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.006,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.006,bevelThickness:.004}),mat);
}
const fishPalettes=[[0xd99b58,0xb9713f,0xf5c880],[0x6da6b6,0x45768b,0xb8d9d4],[0x9cba98,0x547e75,0xcbe1a6]];
function fish(i){
 const g=new THREE.Group(),p=fishPalettes[i%3],body=modelMaterial(p[0]),fin=modelMaterial(p[1]),belly=modelMaterial(p[2]),eye=modelMaterial(0x1d3139),ivory=modelMaterial(0xece7c9);
 ellipsoid(g,body,[.108,.058,.035],[0,0,0]);ellipsoid(g,belly,[.076,.023,.032],[.013,-.024,0]);
 const tail=new THREE.Group();tail.position.x=-.088;g.add(tail);
 tail.add(flatFin([[0,0],[-.083,.062],[-.070,.004],[-.084,-.057]],fin));
 const dorsal=flatFin([[-.054,.031],[-.027,.073],[.022,.052],[.036,.025]],fin);g.add(dorsal);
 const lower=flatFin([[-.046,-.024],[-.022,-.054],[.023,-.027]],fin);g.add(lower);
 for(const side of [-1,1]){
  ellipsoid(g,ivory,[.015,.015,.006],[.058,.011,side*.031]);ellipsoid(g,eye,[.009,.010,.0065],[.061,.012,side*.037]);
  const f=flatFin([[0,0],[-.049,-.038],[-.04,.001]],belly);f.position.set(.007,-.014,side*.031);f.rotation.y=side*.45;g.add(f)
 }
 return{g,tail};
}
function jelly(i){
 const g=new THREE.Group(),bell=new THREE.Group();g.add(bell);
 const m=modelMaterial(i?0xa9dbe0:0xc2c0df,{transparent:true,opacity:.91,emissive:i?0x254344:0x403448,emissiveIntensity:.24,side:THREE.DoubleSide});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(1,22,12,0,TAU,0,Math.PI*.52),m);dome.scale.set(.092,.066,.074);bell.add(dome);
 ellipsoid(bell,modelMaterial(i?0x75b6c3:0xa394c3,{transparent:true,opacity:.84}),[.091,.012,.074],[0,0,0]);
 const tent=[],tm=modelMaterial(i?0x91cfcd:0xbda6d1,{transparent:true,opacity:.86});
 for(let j=0;j<6;j++){
  const a=j*TAU/6,pts=[];const x=.061*Math.cos(a),z=.045*Math.sin(a);
  for(let k=0;k<=12;k++)pts.push(new THREE.Vector3(x+.018*Math.sin(k*.7+j),-.005-k*.013-(j%2)*.007,z+.017*Math.cos(k*.8+j)));
  const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),14,.0055,5,false),tm);g.add(tube);tent.push(tube)
 }
 return{g,bell,tent};
}
function octopus(){
 const g=new THREE.Group(),m=modelMaterial(0xbb7862),pale=modelMaterial(0xe4b095),eye=modelMaterial(0x213a41);
 ellipsoid(g,m,[.079,.088,.061],[0,.045,0]);ellipsoid(g,pale,[.052,.035,.057],[0,-.015,0]);
 for(const x of [-.027,.027]){ellipsoid(g,pale,[.018,.021,.010],[x,.048,.054]);ellipsoid(g,eye,[.009,.013,.008],[x,.050,.064])}
 const arms=[];
 for(let j=0;j<8;j++){
  const a=j*TAU/8,pts=[];
  for(let k=0;k<=12;k++){const p=k/12,r=.037+.116*p;pts.push(new THREE.Vector3(r*Math.cos(a+.50*p),-.036-.065*Math.sin(Math.PI*p)+.028*p*p,r*Math.sin(a+.50*p)))}
  const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),14,.010,6,false),m);g.add(tube);arms.push(tube)
 }
 return{g,arms};
}
function waterCanvas(){
 const c=document.createElement('canvas');c.width=512;c.height=640;const x=c.getContext('2d'),w=c.width,h=c.height;
 x.save();x.translate(w/2,h/2);x.scale(1,h/w);
 const r=w*.477;
 x.beginPath();x.arc(0,0,r,0,TAU);x.clip();
 const g=x.createRadialGradient(-w*.1,-w*.16,w*.015,0,0,r);
 g.addColorStop(0,'#2c8296');g.addColorStop(.42,'#15506d');g.addColorStop(.70,'#176e85');g.addColorStop(.90,'#55baca');g.addColorStop(.975,'#b3e3da');g.addColorStop(1,'#dbf2d9');
 x.fillStyle=g;x.fillRect(-w/2,-w/2,w,w);
 // Broad hand-painted curved caustics, ocean depth and soft broken foam.
 for(let i=0;i<38;i++){
  const a=rand(i+16)*TAU,rr=(.1+.86*rand(i+32))*r,len=.10+rand(i+55)*.34;
  x.strokeStyle='rgba(179,239,231,'+(.055+.14*rand(i+12))+')';x.lineWidth=1.5+3.1*rand(i+47);
  x.beginPath();x.ellipse(Math.cos(a)*rr*.08,Math.sin(a)*rr*.08,rr,rr*.83,a,a,a+len);x.stroke()
 }
 for(let i=0;i<1600;i++){
  const a=rand(i+713)*TAU,rr=rand(i+321)*r;
  x.fillStyle=i%3?'rgba(181,237,230,.055)':'rgba(9,53,72,.06)';x.fillRect(rr*Math.cos(a),rr*Math.sin(a),1.1+rand(i+4)*2,1.3)
 }
 x.lineWidth=5;x.strokeStyle='#c2eadb';x.globalAlpha=.72;x.beginPath();x.arc(0,0,r*.967,0,TAU);x.stroke();
 x.restore();return c
}
function makePortal(bookModel){
 const g=new THREE.Group();bookModel.book.add(g);g.position.copy(bookModel.rightPage.position);g.position.z+=.029;
 const map=new THREE.CanvasTexture(waterCanvas());map.colorSpace=THREE.SRGBColorSpace;
 const surface=new THREE.Mesh(new THREE.PlaneGeometry(1.02,1.30),new THREE.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));g.add(surface);
 const ripples=[];
 for(let i=0;i<4;i++){const m=new THREE.MeshBasicMaterial({color:i%2?0xa4e3df:0xe6f8d4,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});const ring=new THREE.Mesh(new THREE.RingGeometry(.94,1,64),m);ring.position.z=.006+i*.001;g.add(ring);ripples.push(ring)}
 return{g,surface,ripples};
}
function makeRibbon(){
 const N=32,pos=new Float32Array((N+1)*6),idx=[];
 for(let i=0;i<N;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));geo.setIndex(idx);
 const mat=new THREE.MeshBasicMaterial({color:0x8fe6e2,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array((N+1)*3),3).setUsage(THREE.DynamicDrawUsage));const line=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xd9fbec,transparent:true,opacity:0,depthWrite:false}));line.frustumCulled=false;
 const group=new THREE.Group();group.add(mesh,line);return{N,mesh,line,group}
}
function ribbonPose(r,t,i,target,on){
 r.group.visible=on>.003;if(!r.group.visible)return;const pos=r.mesh.geometry.attributes.position,lp=r.line.geometry.attributes.position;
 const p=ease((t-1.70-i*.13)/.8),end=1-ease((t-4.42-i*.09)/.65),span=p*end;
 for(let j=0;j<=r.N;j++){
  const u=j/r.N,a=TAU*(u*.76+i*.5)+.52*t,rad=(.15+.56*u)*span;
  const x=target.x+(Math.cos(a)*rad-.15*u)*span,y=target.y+(.98*u+.16*Math.sin(a)*span)*span,z=target.z+.10+.16*Math.sin(a)*span;
  const w=(.012+.031*Math.sin(Math.PI*u))*span*(.75+.25*Math.sin(a*2.7+t*3));
  pos.setXYZ(2*j,x-w,y-w*.62,z);pos.setXYZ(2*j+1,x+w,y+w*.62,z+.008);
  lp.setXYZ(j,x+w,y+w*.62,z+.012)
 }
 pos.needsUpdate=lp.needsUpdate=true;r.mesh.material.opacity=.27*on;r.line.material.opacity=.48*on;
}
export function createNautilusReturnScene(gltf,coverImage){
 const clip=gltf.animations.find(a=>a.name==='Idle');if(!clip)throw Error('Missing Nautilus Idle animation');
 const bookModel=createNautilusBook(coverImage),root=bookModel.root,portal=makePortal(bookModel);
 const boatHolder=new THREE.Group();boatHolder.name='Nautilus return holder';root.add(boatHolder);boatHolder.add(gltf.scene);
 const mixer=new THREE.AnimationMixer(gltf.scene),action=mixer.clipAction(clip).setLoop(THREE.LoopRepeat,Infinity);action.play();
 const fishes=Array.from({length:6},(_,i)=>fish(i));const jellies=[jelly(0),jelly(1)],oct=octopus();
 for(const a of [...fishes,...jellies,oct])root.add(a.g);
 const ribbons=[makeRibbon(),makeRibbon()];ribbons.forEach(r=>root.add(r.group));
 let target=new THREE.Vector3(),boatCenter=new THREE.Vector3(),bow=new THREE.Vector3(),stern=new THREE.Vector3(),boatForward=new THREE.Vector3(0,0,1),tangent=new THREE.Vector3();
 function characterPose(t){
  bookModel.book.updateMatrixWorld(true);
  target.copy(bookModel.rightPage.getWorldPosition(new THREE.Vector3()));root.worldToLocal(target);target.z+=.018;
  const show=ease((t-1.89)/.42),p=clamp((t-3.04)/1.62),move=ease(p);
  boatHolder.visible=show>.001&&t<4.67;
  const start=new THREE.Vector3(-.06,.43,.65),ctrl=new THREE.Vector3(.36,.58,.57);
  const end=target.clone().add(new THREE.Vector3(0,.01,.03));
  const q=1-move;boatHolder.position.copy(start).multiplyScalar(q*q).addScaledVector(ctrl,2*q*move).addScaledVector(end,move*move);
  boatHolder.position.y+=.022*Math.sin(t*5)*(1-move);
  tangent.copy(ctrl).sub(start).multiplyScalar(2*q).addScaledVector(end.clone().sub(ctrl),2*move).normalize();
  const baseYaw=1.12,heading=new THREE.Quaternion().setFromUnitVectors(boatForward,tangent),base=new THREE.Quaternion().setFromEuler(new THREE.Euler(.04,baseYaw,-.035));
  boatHolder.quaternion.copy(base).slerp(heading,ease((t-2.85)/.62));
  boatHolder.scale.setScalar(Math.max(.001,.220*show*(1-.98*ease((p-.45)/.55))));
  mixer.setTime(t%clip.duration);
  boatHolder.updateMatrixWorld(true);
  boatCenter.copy(boatHolder.position);
  bow.copy(boatHolder.localToWorld(new THREE.Vector3(0,0,2.38)));root.worldToLocal(bow);
  stern.copy(boatHolder.localToWorld(new THREE.Vector3(0,0,-2.61)));root.worldToLocal(stern);
 }
 function pose(t,particles=1){
  t=Math.max(0,Math.min(7,t));bookModel.pose(t,particles);characterPose(t);
  const op=ease((t-1.65)/.64)*(1-ease((t-4.98)/.55));
  portal.g.visible=op>.003;portal.surface.material.opacity=op*.99;portal.surface.scale.setScalar(.79+.21*op);
  portal.ripples.forEach((r,i)=>{
   const p=((t*.57+i*.25)%1+1)%1;r.scale.set(.47*(.10+.91*p),.60*(.10+.91*p),1);r.material.opacity=op*(1-p)*.49;
  });
  // Each swimmer leaves the page, arcs around the submarine, then returns to the portal.
  for(let i=0;i<fishes.length;i++){
   const a=fishes[i],s=1.83+i*.10,e=4.62+(i%3)*.10,p=clamp((t-s)/(e-s)),up=ease(p/.25),back=ease((p-.65)/.35),vis=up*(1-back);
   const side=i%2?-1:1,angle=p*TAU*.86+i*.73;
   const dest=new THREE.Vector3(side*(.35+.15*rand(i+15)),.67+.40*rand(i+35),.46+.085*rand(i+11));
   const x=mix(target.x,dest.x,up)*(1-back)+target.x*back+Math.sin(angle)*.10*vis;
   const y=mix(target.y,dest.y,up)*(1-back)+target.y*back+.13*Math.cos(angle)*vis;
   const z=mix(target.z,dest.z,vis);
   a.g.position.set(x,y,z);a.g.scale.setScalar(vis*(.73+.32*rand(i+11)));a.g.visible=t>s&&t<e;
   const dx=dest.x-target.x,dir=p<.59?Math.sign(dx)||1:-Math.sign(dx)||1;
   a.g.rotation.set(.16*Math.sin(t*4+i),dir<0?Math.PI:0,(dir<0?-1:1)*(.18*Math.cos(angle)-.28*back));
   a.tail.rotation.y=.72*Math.sin(t*13+i*1.1);
  }
  for(let i=0;i<jellies.length;i++){
   const a=jellies[i],s=1.97+i*.17,e=4.87+i*.09,p=clamp((t-s)/(e-s)),enter=ease(p/.27),back=ease((p-.63)/.37),vis=enter*(1-back),side=i?-1:1;
   a.g.visible=t>s&&t<e;a.g.position.set(mix(target.x,side*.49,vis)+.047*Math.sin(t*3+i)*vis,mix(target.y,.85+(.16*i),vis)+.055*Math.sin(t*4+i)*vis,mix(target.z,.47,vis));
   a.g.scale.setScalar(vis*(1.02+.14*i));a.g.rotation.z=.14*Math.sin(t*3+i);
   a.bell.scale.set(1+.12*Math.sin(t*7+i),1-.12*Math.sin(t*7+i),1+.12*Math.sin(t*7+i));
   a.tent.forEach((v,j)=>{v.rotation.z=.16*Math.sin(t*5+j*.7);v.rotation.x=.14*Math.cos(t*4+j*.65)})
  }
  {const s=2.16,e=4.79,p=clamp((t-s)/(e-s)),v=ease(p/.30)*(1-ease((p-.62)/.38));oct.g.visible=t>s&&t<e;oct.g.position.set(mix(target.x,-.40,v),mix(target.y,.055+.054*Math.sin(t*5),v),mix(target.z,.73,v));oct.g.scale.setScalar(v*1.04);oct.g.rotation.z=.12*Math.sin(t*4);oct.arms.forEach((a,i)=>{a.rotation.x=.27*Math.sin(t*6+i);a.rotation.z=.18*Math.cos(t*6+i)})}
  ribbons.forEach((r,i)=>ribbonPose(r,t,i,target,op));
  root.updateMatrixWorld(true);
 }
 pose(0);
 function dispose(){
  mixer.stopAllAction();boatHolder.remove(gltf.scene);root.removeFromParent();
  const geos=new Set(),mats=new Set(),maps=new Set();
  root.traverse(o=>{if(o.isMesh||o.isLine){if(o.geometry&&o.geometry!==sphere)geos.add(o.geometry);for(const m of materials(o)){mats.add(m);if(m.map)maps.add(m.map)}}});
  for(const g of geos)g.dispose();for(const t of maps)t.dispose();for(const m of mats)m.dispose();
 }
 return{...bookModel,boatHolder,portal,fishes,jellies,oct,ribbons,pose,dispose,target,boatCenter,bow,stern,clip};
}

// Canvas compositing: delicate water highlights and bubbles, with a final antique page wipe.
function halo(c,x,y,r,a){
 if(a<=.001)return;const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(167,247,239,'+(.33*a)+')');q.addColorStop(.28,'rgba(82,195,220,'+(.18*a)+')');q.addColorStop(1,'rgba(76,186,222,0)');c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r);
}
let bubbleSprite;
function bubbleTexture(){
 if(bubbleSprite)return bubbleSprite;
 const cv=document.createElement('canvas');cv.width=cv.height=128;
 const c=cv.getContext('2d'),g=c.createRadialGradient(46,37,2,64,64,61);
 g.addColorStop(0,'rgba(223,255,249,.05)');g.addColorStop(.65,'rgba(97,188,207,.14)');g.addColorStop(.89,'rgba(78,187,209,.46)');g.addColorStop(.96,'rgba(218,252,239,.91)');g.addColorStop(1,'rgba(153,229,234,0)');
 c.fillStyle=g;c.beginPath();c.arc(64,64,61,0,TAU);c.fill();c.strokeStyle='#f0fff2';c.lineWidth=3.0;c.lineCap='round';c.beginPath();c.arc(64,64,47,3.8,4.52);c.stroke();c.fillStyle='#f3fff2';c.beginPath();c.ellipse(36,29,5.2,2.8,-.4,0,TAU);c.fill();return bubbleSprite=cv;
}
function drawBubble(c,x,y,r,a){
 if(a<.015||r<.6)return;c.globalAlpha=clamp(a);c.drawImage(bubbleTexture(),x-r,y-r,2*r,2*r)
}
export function renderNautilusReturnFX(c,w,h,t,model,camera,particles=1,curtain=true){
 c.clearRect(0,0,w,h);if(t<.25||t>=7)return;
 const d=Math.hypot(w,h),proj=v=>{const p=v.clone().project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2]},fromLocal=v=>model.root.localToWorld(v.clone());
 const [bx,by]=proj(model.book.getWorldPosition(new THREE.Vector3())),[tx,ty]=proj(fromLocal(model.target)),[sx,sy]=proj(fromLocal(model.stern)),[wx,wy]=proj(fromLocal(model.boatCenter));
 const swell=ease((t-1.68)/.62)*(1-ease((t-4.72)/.65)),sail=ease((t-2.65)/.45)*(1-ease((t-4.50)/.22)),arr=ease((t-4.09)/.39)*(1-ease((t-4.68)/.49));
 c.save();c.globalCompositeOperation='screen';halo(c,bx,by,d*.40,.48*swell);halo(c,tx,ty,d*.23,.85*swell+.55*arr);halo(c,wx,wy,d*.19,.22*sail);
 // Underwater dust and gold-toned pinpricks of book magic.
 for(let i=0;i<Math.floor(58*particles);i++){
  const p=(t*.57+rand(i+22))%1,a=rand(i+108)*TAU+p*1.9,r=d*(.02+.20*p)*(.5+rand(i+5)*.8);
  c.globalAlpha=swell*(1-p)*(.30+.55*rand(i+41));c.fillStyle=i%5===0?'#ffe4a8':'#d9fff3';c.beginPath();c.arc(tx+Math.cos(a)*r,ty+Math.sin(a)*r*.77-.075*d*p,.7+rand(i+71)*1.6,0,TAU);c.fill()
 }
 c.restore();
 const count=Math.floor(72*particles);
 for(let i=0;i<count;i++){
  const p=(t*.74+rand(i+73))%1,phase=rand(i+3)*TAU,a=swell*Math.sin(Math.PI*p)*(.42+.51*rand(i+42));
  const x=tx+(rand(i+15)-.5)*d*.105+Math.sin(phase+p*3.8)*d*.044*p,y=ty-d*.32*p+Math.cos(phase)*d*.027;
  drawBubble(c,x,y,(.004+rand(i+87)*.018)*d*(.45+.6*p),a);
 }
 // The propeller leaves a trail of bubbles along the submarine's approach.
 for(let i=0;i<Math.floor(26*particles);i++){
  const p=(t*1.14+rand(i+311))%1,a=sail*Math.sin(Math.PI*p)*.78;
  drawBubble(c,sx-d*.16*p+Math.sin(i+p*5)*d*.018,sy-d*.06*p+Math.cos(i+p*3)*d*.028,(.005+.012*rand(i+211))*d*(.5+.7*p),a);
 }
 // A visible expanding spray at impact, over the page rather than across the UI.
 for(let i=0;i<Math.floor(26*particles);i++){
  const p=clamp((t-4.17)/.73),a=rand(i+917)*TAU,r=d*p*(.038+.13*rand(i+723));
  drawBubble(c,tx+Math.cos(a)*r,ty+Math.sin(a)*r*.82-d*.035*p,d*(.008+.015*rand(i+7))*(1+.25*p),arr*(1-p*.43));
 }
 c.globalAlpha=1;
 // Full-view foreground textured leaf, timed with 3D closing book.
 if(curtain&&t>=4.94&&t<5.91){
  const p=clamp((t-4.94)/.97),x=w*.5+d*(ease(p)*2.6-1.30),s=d*1.47;
  c.save();c.translate(x,h*.5);c.rotate(-.30+.55*p);c.globalAlpha=ease(p/.12)*(1-ease((p-.88)/.12));
  c.shadowColor='rgba(50,32,14,.32)';c.shadowBlur=14;c.drawImage(model.pageCanvas,-s*.55,-s*.85,s*1.1,s*1.7);c.restore();
 }
}

// Live integration: run only after the actual book target is found and prior
// progress says the submarine was caught. Freeze tracking during the cinematic.
export function playNautilusReturn({scene,camera,anchorGroup,gltf,coverImage,trackingGate,resetAnchors,parent=document.body,onReturned,onFinished,onFrame,renderFrame,getParticles=()=>1}){
 if(!anchorGroup?.visible||!gltf||!coverImage)return Promise.reject(Error('Missing visible verified book anchor or preloaded assets'));
 const model=createNautilusReturnScene(gltf,coverImage),holder=new THREE.Group();holder.add(model.root);
 holder.scale.setScalar(1/model.coverWidth);holder.position.set(0,0,-model.coverFrontZ/model.coverWidth+.003);
 anchorGroup.add(holder);scene.updateMatrixWorld(true);scene.attach(holder);
 const startPos=holder.position.clone(),startQ=holder.quaternion.clone(),startScale=holder.scale.clone();
 const overlay=document.createElement('canvas'),msg=document.createElement('div');
 Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9999'});parent.append(overlay);const c=overlay.getContext('2d');
 msg.textContent='✓ Vráceno!';msg.setAttribute('role','status');Object.assign(msg.style,{position:'fixed',bottom:'max(9%,env(safe-area-inset-bottom))',left:'50%',transform:'translate(-50%,12px)',zIndex:'10000',background:'#163e49f0',border:'1px solid #d6b77c',borderRadius:'14px',padding:'14px 26px',font:'600 26px Georgia,serif',color:'#fff4d8',opacity:'0',pointerEvents:'none',whiteSpace:'nowrap'});parent.append(msg);
 trackingGate?.pause();const clock=createAnimationClock(7000,100);let returned=false;
 return new Promise((resolve,reject)=>{
  const finish=async(error)=>{try{holder.removeFromParent();model.dispose();overlay.remove();if(error)msg.remove();else setTimeout(()=>msg.remove(),1600);await trackingGate?.resume(resetAnchors);if(error)reject(error);else{onFinished?.();resolve()}}catch(e){reject(e)}};
  function frame(now){try{
    const ms=clock(now,document.hidden),t=ms/1000;if(document.hidden){requestAnimationFrame(frame);return}
    camera.updateMatrixWorld(true);const cp=camera.getWorldPosition(new THREE.Vector3()),cq=camera.getWorldQuaternion(new THREE.Quaternion()),dir=camera.getWorldDirection(new THREE.Vector3());
    const dist=Math.max(camera.near*8,startPos.clone().sub(cp).dot(dir),.5*startScale.y);
    const stagePos=cp.clone().addScaledVector(dir,dist),stageScale=dist*2/Math.abs(camera.projectionMatrix.elements[0])/1.76;
    const blend=ease((t-.04)/1.03)*(1-ease((t-5.81)/.58));
    holder.position.copy(startPos).lerp(stagePos,blend);holder.quaternion.copy(startQ).slerp(cq,blend);holder.scale.copy(startScale).lerp(new THREE.Vector3(stageScale,stageScale,stageScale),blend);holder.visible=t<6.45;
    const quality=getParticles();model.pose(t,quality);scene.updateMatrixWorld(true);
    const w=parent===document.body?innerWidth:parent.clientWidth,h=parent===document.body?innerHeight:parent.clientHeight,dpr=Math.min(devicePixelRatio||1,quality<.6?1:1.5);
    if(overlay.width!==Math.round(w*dpr)||overlay.height!==Math.round(h*dpr)){overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr)}c.setTransform(dpr,0,0,dpr,0,0);
    renderNautilusReturnFX(c,w,h,t,model,camera,quality,true);
    const reveal=ease((t-6.28)/.36);msg.style.opacity=reveal;msg.style.transform='translate(-50%,'+12*(1-reveal)+'px)';
    onFrame?.(ms);renderFrame?.();
    if(t>=6.55&&!returned){returned=true;onReturned?.()}
    if(t<7)requestAnimationFrame(frame);else finish();
  }catch(e){finish(e)}}requestAnimationFrame(frame);
 });
}
