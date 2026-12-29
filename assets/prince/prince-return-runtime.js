/* NOK 2027, Little Prince — the actual seven-second return stage.
   Reuses the approved Style C model and exact sleeping pose from Catch. */
import * as THREE from 'three';
import {createAnimationClock} from '../dorian/performance.js';
export const RETURN_SECONDS=7;
export const COVER_W=1.38,COVER_H=COVER_W*445/298;
const DEPTH=.135,FRONT_Z=DEPTH/2+.011;
export const RETURN_CUES={stars:.12,shake:.30,sleep:1.55,approach:2.4,wake:3.34,stand:4.55,land:5.40,illustration:6.25,complete:7};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const rnd=i=>{const x=Math.sin(47.13+i*127.1)*43758.5453;return x-Math.floor(x)};
function phase(t,a,b){return ease((t-a)/(b-a))}
function pulse(t,a,b,c,d){return phase(t,a,b)*(1-phase(t,c,d))}
function texture(img){
 const tex=new THREE.Texture(img);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
function makePageTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');
 x.fillStyle='#ded5c4';x.fillRect(0,0,128,256);
 for(let i=0;i<94;i++){x.fillStyle=i%4===0?'#ab9b84':i%3===0?'#eee8dc':'#c6bba8';x.globalAlpha=.32+rnd(i)*.45;x.fillRect(0,i*256/94,128,Math.max(.5,rnd(i+5)*1.3));}
 x.globalAlpha=1;return texture(c);
}
function makeBook(coverImage,blankImage){
 const book=new THREE.Group(),originalTex=texture(coverImage),blankTex=texture(blankImage),pageTex=makePageTexture();
 const pageMat=new THREE.MeshStandardMaterial({map:pageTex,color:0xffffff,roughness:.88});
 const edgeMat=new THREE.MeshStandardMaterial({color:0xe5ded0,roughness:.91});
 const paper = new THREE.Mesh(new THREE.BoxGeometry(COVER_W-.035,COVER_H-.035,DEPTH),[pageMat,edgeMat,pageMat,pageMat,edgeMat,edgeMat]);
 book.add(paper);
 const back=new THREE.Mesh(new THREE.BoxGeometry(COVER_W+.003,COVER_H+.003,.017),new THREE.MeshStandardMaterial({color:0xf0eee5,roughness:.86}));back.position.z=-DEPTH/2-.009;book.add(back);
 const coverBody=new THREE.Mesh(new THREE.BoxGeometry(COVER_W,COVER_H,.018),new THREE.MeshStandardMaterial({color:0xf5f2eb,roughness:.83}));coverBody.position.z=DEPTH/2;book.add(coverBody);
 const geo=new THREE.PlaneGeometry(COVER_W,COVER_H);
 const orig=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:originalTex,toneMapped:false}));orig.position.z=FRONT_Z;book.add(orig);
 // Only a tiny local patch in the blank texture differs from the original cover.
 // A fade restores the actual, unchanged illustration.
 const blank=new THREE.Mesh(geo.clone(),new THREE.MeshBasicMaterial({map:blankTex,toneMapped:false,transparent:true,opacity:0,depthWrite:false}));blank.position.z=FRONT_Z+.0007;blank.renderOrder=2;book.add(blank);
 const spine=new THREE.Mesh(new THREE.BoxGeometry(.028,COVER_H+.003,DEPTH+.035),new THREE.MeshStandardMaterial({color:0xd9d3c7,roughness:.9}));spine.position.x=-COVER_W/2+.011;book.add(spine);
 // Accurate original printed prince placement from the supplied image: feet (229,263), crown (228,156).
 const targetFoot=new THREE.Vector3((229/298-.5)*COVER_W,(.5-263/445)*COVER_H,FRONT_Z+.085);
 const targetCenter=new THREE.Vector3((228/298-.5)*COVER_W,(.5-210/445)*COVER_H,FRONT_Z+.012);
 return {book,orig,blank,targetFoot,targetCenter,originalTex,blankTex,pageTex};
}
function samplePose(gltf){
 const scene=gltf.scene,character=scene.getObjectByName('Prince_Root'),clip=gltf.animations.find(a=>a.name==='Catch');
 if(!character||!clip)throw Error('Missing approved Little Prince Catch rig');
 const mixer=new THREE.AnimationMixer(scene),action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);
 action.clampWhenFinished=true;action.play();
 const nodes=[];character.traverse(o=>nodes.push(o));const originalParent=character.parent;const original=nodes.map(o=>({p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),v:o.visible}));
 function take(t){mixer.setTime(t);scene.updateMatrixWorld(true);return nodes.map(o=>({p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}))}
 const sleeping=take(6.70),standing=take(.035);
 mixer.stopAllAction();
 // Keep only the prince in this temporary scene; the fox and rose are not returned.
 character.removeFromParent();
 const eyes=nodes.filter(o=>o.name.startsWith('Prince_EyeOpen_')&&o.type==='Object3D'),lids=nodes.filter(o=>o.name.startsWith('Prince_EyeClosed_')&&o.type==='Object3D');
 // GLTFLoader nodes can be Group or Object3D; use the actual named pivot (no mesh suffix).
 const get=prefix=>nodes.filter(o=>o.name===prefix+'_L'||o.name===prefix+'_R');
 const eyeNodes=get('Prince_EyeOpen'),lidNodes=get('Prince_EyeClosed');
 const head=character.getObjectByName('Prince_Head'),body=character.getObjectByName('Prince_Body'),scarf=character.getObjectByName('Scarf_Pivot');
 if(eyeNodes.length!==2||lidNodes.length!==2||!head||!body||!scarf)throw Error('Missing animated facial/rig pivots');
 character.traverse(o=>{if(o.isMesh){o.frustumCulled=false;}});
 return {nodes,character,head,body,scarf,eyes:eyeNodes,lids:lidNodes,sleeping,standing,scene,restore(){originalParent?.add(character);nodes.forEach((o,i)=>{const a=original[i];o.position.copy(a.p);o.quaternion.copy(a.q);o.scale.copy(a.s);o.visible=a.v})}};
}
export function createPrinceReturnScene(gltf,coverImage,blankImage){
 const root=new THREE.Group(),bm=makeBook(coverImage,blankImage);root.add(bm.book);
 const rig=samplePose(gltf),holder=new THREE.Group();holder.name='Sleeping prince return';holder.add(rig.character);root.add(holder);
 // Per-actor pivot at pelvis, not his boots. This preserves the left shoulder
 // position while he floats and lets him straighten without orbiting his feet.
 const hip=new THREE.Vector3(0,.78,0),temp=new THREE.Vector3(),qStand=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-.47);
 const qHead=new THREE.Quaternion(),qBody=new THREE.Quaternion(),qScarf=new THREE.Quaternion(),eul=new THREE.Euler();
 const actorCenter=new THREE.Vector3(),targetWorld=new THREE.Vector3(),footWorld=new THREE.Vector3(),targetQ=new THREE.Quaternion(),targetHip=new THREE.Vector3();
 let standProgress=0,landProgress=0,returned=false,actorOpacity=1;
 const mats=new Map(),originalMaterials=new Map();rig.character.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material])){
  if(!mats.has(m)){const cm=m.clone();cm.transparent=true;cm.depthWrite=true;cm.forceSinglePass=true;mats.set(m,cm)}
 }});
 rig.character.traverse(o=>{if(o.isMesh){originalMaterials.set(o,o.material);o.material=Array.isArray(o.material)?o.material.map(m=>mats.get(m)):mats.get(o.material)}});
 function setBook(t){
  const shift=phase(t,.08,.92)*(1-phase(t,4.40,5.30)),lift=pulse(t,.05,.80,1.35,2.1);
  const shake=pulse(t,.30,.68,1.32,1.85);
  const tilt=pulse(t,.14,.67,1.13,2.0);
  bm.book.position.set(.035*Math.sin(t*35)*shake,-.27*shift+.024*Math.sin(t*29)*shake,.27*lift);
  bm.book.rotation.set(-.085*tilt+.026*Math.sin(t*28)*shake,.11*tilt+.042*Math.sin(t*33)*shake,.023*tilt+.051*Math.sin(t*27)*shake);
  bm.book.scale.setScalar(1-.12*shift+.035*lift);
  bm.blank.material.opacity=phase(t,.56,1.35)*(1-phase(t,5.88,6.24));bm.blank.visible=bm.blank.material.opacity>.001;
  bm.book.updateMatrixWorld(true);
  targetWorld.copy(bm.targetCenter);bm.book.localToWorld(targetWorld);root.worldToLocal(targetWorld);
  footWorld.copy(bm.targetFoot);bm.book.localToWorld(footWorld);root.worldToLocal(footWorld);
  // Book orientation relative to the stage (rather than camera), including a live marker transform.
  targetQ.copy(bm.book.quaternion);
 }
 function poseCharacter(t){
  const show=phase(t,1.35,1.89),wake=phase(t,3.32,4.55),approach=phase(t,2.10,3.55),land=phase(t,4.55,5.40);
  const merge=phase(t,5.84,6.22);standProgress=wake;landProgress=land;returned=t>=6.24;actorOpacity=1-merge;
  const {nodes,character,sleeping,standing,head,body,scarf}=rig;
  // Rotate all articulated joints from the actual caught sleeping pose to the
  // original standing pose. No limb or face geometry is replaced.
  for(let i=0;i<nodes.length;i++){
   const o=nodes[i],a=sleeping[i],b=standing[i];o.position.copy(a.p).lerp(b.p,wake);o.quaternion.copy(a.q).slerp(b.q,wake);o.scale.copy(a.s).lerp(b.s,wake);
  }
  character.quaternion.copy(sleeping[0].q).slerp(qStand,wake);
  const breathing=(1-wake)*.016*Math.sin(t*3.4),stir=pulse(t,3.25,3.66,4.00,4.51);
  eul.set(-.10*stir+.018*Math.sin(t*5)*wake*(1-land),-.11*stir,0);qHead.setFromEuler(eul);head.quaternion.multiply(qHead);
  eul.set(.02*breathing,0,.022*stir);qBody.setFromEuler(eul);body.quaternion.multiply(qBody);
  eul.set(.035*Math.sin(t*4.4)*(1-land),.04*stir,.06*Math.sin(t*5.7)*(1-land));qScarf.setFromEuler(eul);scarf.quaternion.multiply(qScarf);
  const closed=t<3.64||(t>=3.96&&t<4.09);for(const n of rig.eyes){n.visible=!closed;n.scale.setScalar(closed?.001:1)}for(const n of rig.lids){n.visible=closed;n.scale.setScalar(closed?1:.001)}
  // Center the pose at the pelvis while changing its orientation.
  character.position.copy(hip).applyQuaternion(character.quaternion).negate();
  // Sleep floats from upper left, drifts toward the cover, then settles feet first.
  const floatX=mix(-.20,.045,approach)+.022*Math.sin(t*2.7)*(1-land);
  const floatY=mix(.65,.46,approach)+.045*Math.sin(t*3.0)*(1-land)+.11*stir;
  const floatZ=mix(.83,.69,approach);
  const scaleFloat=mix(.48,.43,wake)*( .78+.22*show);
  const targetScale=(107/445*COVER_H)/2.17*bm.book.scale.x;
  const scale=mix(scaleFloat,targetScale,land);
  // Both feet will sit at the exact pixel location on the photographed cover.
  targetHip.copy(hip).multiplyScalar(targetScale).applyQuaternion(targetQ).add(footWorld);
  holder.position.set(floatX,floatY,floatZ).lerp(targetHip,land);
  holder.quaternion.identity().slerp(targetQ,land);
  holder.scale.setScalar(Math.max(.001,scale));holder.visible=show>.001&&merge<.999;
  holder.updateMatrixWorld(true);
  // Use transparency only on the fast, star-covered transition. Else keep the
  // opaque depth-write behavior (mobile performance and consistent shading).
  for(const mat of mats.values()){mat.opacity=actorOpacity*show;mat.depthWrite=actorOpacity*show>.98;mat.transparent=actorOpacity*show<.98}
  actorCenter.copy(holder.position);
 }
 function pose(t){t=clamp(t/7)*7;setBook(t);poseCharacter(t);root.updateMatrixWorld(true)}
 pose(0);
 function dispose(){holder.remove(rig.character);for(const [o,m] of originalMaterials)o.material=m;rig.restore();root.removeFromParent();for(const m of mats.values())m.dispose();const bookMaterials=new Set();bm.book.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)bookMaterials.add(m)}});for(const m of bookMaterials)m.dispose();bm.originalTex.dispose();bm.blankTex.dispose();bm.pageTex.dispose()}
 return {...bm,root,holder,rig,pose,dispose,actorCenter,targetWorld,footWorld,get state(){const feet=rig.character.getWorldPosition(new THREE.Vector3());root.worldToLocal(feet);return {actorFeet:feet.toArray(),sleeping:holder.visible&&standProgress<.27,awake:holder.visible&&standProgress>.27,standProgress,landProgress,returned,illustration:1-bm.blank.material.opacity,actorVisible:holder.visible,actorOpacity,actorScale:holder.scale.x,actorPosition:holder.position.toArray(),targetFoot:footWorld.toArray(),targetCenter:targetWorld.toArray(),eyesOpen:rig.eyes.every(n=>n.visible)}},coverWidth:COVER_W,coverFrontZ:FRONT_Z};
}

export class PrinceStarField{
 constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.w=0;this.h=0;this.dpr=1;this.active=0;
  this.star=this.makeSprite(true);this.dot=this.makeSprite(false);
 }
 makeSprite(star){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),g=c.createRadialGradient(64,64,1,64,64,62);
  g.addColorStop(0,'rgba(255,251,217,1)');g.addColorStop(.12,'rgba(255,228,151,.9)');g.addColorStop(.29,'rgba(255,199,92,.42)');g.addColorStop(.60,'rgba(244,178,65,.09)');g.addColorStop(1,'rgba(240,175,55,0)');
  c.fillStyle=g;c.fillRect(0,0,128,128);
  if(star){c.fillStyle='#fff4c9';c.translate(64,64);c.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4-Math.PI/2,r=j%2?7:38;j?c.lineTo(r*Math.cos(a),r*Math.sin(a)):c.moveTo(r*Math.cos(a),r*Math.sin(a))}c.closePath();c.fill();
   c.rotate(Math.PI/4);c.fillStyle='rgba(255,219,140,.82)';c.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4-Math.PI/2,r=j%2?3:18;j?c.lineTo(r*Math.cos(a),r*Math.sin(a)):c.moveTo(r*Math.cos(a),r*Math.sin(a))}c.closePath();c.fill()}
  return cv
 }
 resize(w,h,dpr=1){this.w=w;this.h=h;this.dpr=Math.max(.6,Math.min(2,dpr));const x=Math.round(w*this.dpr),y=Math.round(h*this.dpr);if(this.canvas.width!==x||this.canvas.height!==y){this.canvas.width=x;this.canvas.height=y}this.c.setTransform(this.dpr,0,0,this.dpr,0,0)}
 point(v,model,camera){const p=model.root.localToWorld(v.clone()).project(camera);return [(p.x+1)*this.w/2,(1-p.y)*this.h/2]}
 sprite(img,x,y,r,a,angle=0){if(a<=.001||r<.6)return;const c=this.c;c.globalAlpha=clamp(a);if(angle){c.save();c.translate(x,y);c.rotate(angle);c.drawImage(img,-r,-r,r*2,r*2);c.restore()}else c.drawImage(img,x-r,y-r,2*r,2*r);this.active++}
 halo(x,y,r,a){this.sprite(this.dot,x,y,r,a)}
 render(t,model,camera,quality=1){const c=this.c,w=this.w,h=this.h,d=Math.hypot(w,h);c.clearRect(0,0,w,h);this.active=0;if(t<.06||t>=6.8)return;
  const field=pulse(t,.08,.65,5.76,6.55),arrival=pulse(t,5.76,5.98,6.12,6.56),lift=pulse(t,.25,.68,1.1,1.63),show=pulse(t,1.28,1.68,2.05,2.65);
  const [tx,ty]=this.point(model.targetWorld,model,camera),[px,py]=this.point(model.actorCenter,model,camera);
  // Stars visibly fill the entire viewport, including the corners. The count
  // reduces gracefully on weaker phones while timing and the 3D action do not.
  c.save();c.globalCompositeOperation='screen';
  this.halo(w*.50,h*.43,d*.44,.24*lift);this.halo(px,py,d*.14,.45*show);this.halo(tx,ty,d*.19,.68*arrival);
  const n=Math.max(36,Math.round(96*quality));
  for(let i=0;i<n;i++){
   const life=.9+rnd(i+111)*1.9,u=(t/life+rnd(i+71))%1,tw=Math.pow(Math.sin(Math.PI*u),1.2);
   const bx=rnd(i*5+1)*w,by=rnd(i*5+2)*h,drift=(rnd(i+90)-.5)*.11*w;
   const x=bx+drift*Math.sin(t*1.35+i),y=(by+.065*h*t*(i%2?1:-1)+h)%h;
   const large=i%7===0,rr=large?d*(.023+.019*rnd(i+3)):d*(.009+.009*rnd(i+6));
   this.sprite(large?this.star:this.dot,x,y,rr,field*tw*(large?.75:.62),large?.08*Math.sin(t+i):0);
  }
  // Orbital stream surrounds the sleeping prince, then travels into the book.
  const orbit=pulse(t,1.33,1.82,5.48,6.13),N=Math.max(12,Math.round(36*quality));
  for(let i=0;i<N;i++){const a=i*2.399963+t*1.4,rad=d*(.048+.11*rnd(i+70)),u=(t*.57+rnd(i+4))%1,k=phase(t,4.62,5.83),cx=mix(px,tx,k),cy=mix(py,ty,k);
   this.sprite(i%6===0?this.star:this.dot,cx+Math.cos(a)*rad*(1-.66*k),cy+Math.sin(a)*rad*.51*(1-.66*k),d*(.009+.007*rnd(i+14)),orbit*Math.sin(Math.PI*u)*.8)}
  // The cover character disappears beneath a local twinkle and reforms from
  // the exact photographic illustration at the end.
  const erase=pulse(t,.45,.83,1.12,1.48);
  for(let i=0;i<Math.max(12,Math.round(42*quality));i++){
   const a=i*2.399963+t*2.15,rad=d*(.018+.12*rnd(i+21)),p=(t*.82+rnd(i+2))%1,amp=Math.max(erase,arrival);
   this.sprite(i%5===0?this.star:this.dot,tx+Math.cos(a)*rad*Math.sin(Math.PI*p),ty+Math.sin(a)*rad*.68*Math.sin(Math.PI*p),d*(.011+.014*rnd(i+60)),amp*Math.sin(Math.PI*p)*.96)
  }
  this.sprite(this.star,tx,ty,d*.10,Math.max(.72*erase,.97*arrival),-.17);
  c.restore();c.globalAlpha=1;
 }
 dispose(){this.c.clearRect(0,0,this.w,this.h)}
}

// Integration: identical locking/tracking convention as the existing returns.
// Only the verified, caught-but-not-returned book marker may call this function.
export function playPrinceReturn({scene,camera,anchorGroup,gltf,coverImage,blankImage,trackingGate,resetAnchors,parent=document.body,onReturned,onFinished,renderFrame,onFrame,getParticles=()=>1}){
 if(!anchorGroup?.visible||!gltf||!coverImage||!blankImage)return Promise.reject(Error('Missing verified book anchor or loaded assets'));
 const model=createPrinceReturnScene(gltf,coverImage,blankImage),holder=new THREE.Group();holder.add(model.root);
 holder.scale.setScalar(1/model.coverWidth);holder.position.set(0,0,-model.coverFrontZ/model.coverWidth+.003);
 anchorGroup.add(holder);scene.updateMatrixWorld(true);scene.attach(holder);
 const startPos=holder.position.clone(),startQ=holder.quaternion.clone(),startScale=holder.scale.clone();
 const overlay=document.createElement('canvas'),msg=document.createElement('div');
 Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9999'});parent.append(overlay);
 const stars=new PrinceStarField(overlay);
 msg.textContent='Vráceno!';msg.setAttribute('role','status');Object.assign(msg.style,{position:'fixed',bottom:'max(8%,env(safe-area-inset-bottom))',left:'50%',transform:'translate(-50%,10px)',zIndex:'10000',color:'#fff4d8',font:'400 clamp(36px,7vw,64px) Georgia,serif',textShadow:'0 2px 14px #13291e,0 0 24px #d2a35a72',opacity:'0',pointerEvents:'none',whiteSpace:'nowrap'});parent.append(msg);
 trackingGate?.pause();const clock=createAnimationClock(7000,100);let returned=false;
 return new Promise((resolve,reject)=>{
  async function finish(e){try{holder.removeFromParent();model.dispose();stars.dispose();overlay.remove();if(e)msg.remove();else setTimeout(()=>msg.remove(),1600);await trackingGate?.resume(resetAnchors);if(e)reject(e);else{onFinished?.();resolve()}}catch(err){msg.remove();reject(err)}}
  const cp=new THREE.Vector3(),cq=new THREE.Quaternion(),dir=new THREE.Vector3(),stagePos=new THREE.Vector3(),stageScale=new THREE.Vector3();
  function frame(now){try{
    const t=clock(now,document.hidden)/1000;if(document.hidden){requestAnimationFrame(frame);return}
    camera.updateMatrixWorld(true);camera.getWorldPosition(cp);camera.getWorldQuaternion(cq);camera.getWorldDirection(dir);
    const dist=Math.max(camera.near*8,startPos.clone().sub(cp).dot(dir),.5*startScale.y);
    const s=Math.min(2*dist/Math.abs(camera.projectionMatrix.elements[0])/1.74,2*dist/Math.abs(camera.projectionMatrix.elements[5])/2.80);
    stagePos.copy(cp).addScaledVector(dir,dist);stageScale.setScalar(s);
    const blend=phase(t,.04,.96)*(1-phase(t,6.16,6.62));
    holder.position.copy(startPos).lerp(stagePos,blend);holder.quaternion.copy(startQ).slerp(cq,blend);holder.scale.copy(startScale).lerp(stageScale,blend);holder.visible=t<6.65;
    model.pose(t);scene.updateMatrixWorld(true);onFrame?.(t*1000);renderFrame?.();const q=getParticles(),w=parent===document.body?innerWidth:parent.clientWidth,h=parent===document.body?innerHeight:parent.clientHeight;
    stars.resize(w,h,Math.min(devicePixelRatio||1,q<.6?1:1.5));stars.render(t,model,camera,q);
    const reveal=phase(t,6.24,6.67);msg.style.opacity=reveal;msg.style.transform='translate(-50%,'+10*(1-reveal)+'px)';
    if(t>=6.6&&!returned){returned=true;onReturned?.()}
    if(t<7)requestAnimationFrame(frame);else finish();
  }catch(e){finish(e)}}requestAnimationFrame(frame)
 });
}
