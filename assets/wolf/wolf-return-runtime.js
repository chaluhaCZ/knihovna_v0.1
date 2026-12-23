/* White Fang return, Style C. Shared between offline preview and live-camera integration. */
import * as THREE from 'three';
import {createWolfBook} from './book-model.js';
import {createAnimationClock} from '../dorian/performance.js?v=mobile-1';
export const RETURN_SECONDS=7;
export const RETURN_CUES={lift:.15,open:1.08,wolf:1.91,release:2.70,jump:3.48,arrival:4.54,wipe:4.74,closed:5.87,complete:7};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const rand=i=>{const x=Math.sin(47.13+i*127.1)*43758.5453;return x-Math.floor(x)};
const RELEASE=RETURN_CUES.release;
function materials(o){return Array.isArray(o.material)?o.material:[o.material]}
export function createWolfReturnScene(gltf,coverImage){
 const clip=gltf.animations.find(a=>a.name==='ReturnLeap');
 if(!clip)throw Error('Missing ReturnLeap animation');
 const bookModel=createWolfBook(coverImage),root=bookModel.root;
 const wolfHolder=new THREE.Group();wolfHolder.name='Wolf return holder';root.add(wolfHolder);wolfHolder.add(gltf.scene);
 const collar=gltf.scene.getObjectByName('Wolf_Collar');if(!collar)throw Error('Missing Wolf_Collar');
 gltf.scene.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
 const mixer=new THREE.AnimationMixer(gltf.scene),action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);
 action.clampWhenFinished=true;action.play();
 let floatCollar=new THREE.Group();floatCollar.name='Released red leather collar';root.add(floatCollar);
 let collarCenter=new THREE.Vector3(),target=new THREE.Vector3(),neck=new THREE.Vector3(),wolfCenter=new THREE.Vector3();
 function characterPose(t){
  const show=ease((t-1.89)/.38),turn=ease((t-2.92)/.49),p=clamp((t-3.48)/1.07);
  // Start at upper left with left-facing three-quarter view. Rotate toward the book,
  // then leap in a curved path directly to its actual right-hand page.
  const gate=ease((p-.64)/.36),approach=ease(p);
  wolfHolder.visible=t>=1.89&&t<4.56;
  const startX=-.035,startY=.24,startZ=.72;
  bookModel.book.updateMatrixWorld(true);
  target.copy(bookModel.rightPage.getWorldPosition(new THREE.Vector3()));root.worldToLocal(target);
  let x=mix(startX,target.x,approach),y=mix(startY,target.y-.08,approach)+.48*Math.sin(Math.PI*p),z=mix(startZ,target.z+.035,approach);
  const yaw=mix(-Math.PI/4,Math.atan2(target.x-startX,target.z-startZ),turn);
  wolfHolder.position.set(x,y,z);wolfHolder.rotation.set(.16*Math.sin(Math.PI*p)+.40*ease((p-.55)/.45),yaw,0);
  wolfHolder.scale.setScalar(Math.max(.001,.45*show*(1-.98*gate)));
  mixer.setTime(Math.min(t,clip.duration-.001));
  wolfHolder.updateMatrixWorld(true);
  neck.copy(gltf.scene.getObjectByName('Neck').getWorldPosition(new THREE.Vector3()));root.worldToLocal(neck);
  wolfCenter.copy(wolfHolder.localToWorld(new THREE.Vector3(0,.68,0)));root.worldToLocal(wolfCenter);
 }
 // Bake the *actual* fitted collar from the release pose. It is not replaced
 // with a generic ring, and its brass buckle and stitching remain visible.
 bookModel.pose(RELEASE);characterPose(RELEASE);root.updateMatrixWorld(true);
 const parts=[];
 collar.traverse(o=>{if(o.isMesh){o.skeleton?.update();const geo=o.geometry.clone(),a=geo.attributes.position,p=new THREE.Vector3();for(let i=0;i<a.count;i++){o.getVertexPosition(i,p);o.localToWorld(p);root.worldToLocal(p);a.setXYZ(i,p.x,p.y,p.z)}parts.push({geo,mats:materials(o).map(m=>{const n=m.clone();n.transparent=true;n.depthWrite=false;return n})})}});
 const bound=new THREE.Box3();
 for(const part of parts){part.geo.computeBoundingBox();bound.union(part.geo.boundingBox)}
 bound.getCenter(collarCenter);
 for(const part of parts){part.geo.translate(-collarCenter.x,-collarCenter.y,-collarCenter.z);part.geo.computeVertexNormals();floatCollar.add(new THREE.Mesh(part.geo,part.mats.length===1?part.mats[0]:part.mats))}
 function pose(t,particles=1){
  t=Math.max(0,Math.min(RETURN_SECONDS,t));bookModel.pose(t,particles);characterPose(t);
  const u=clamp((t-RELEASE)/.61),fade=1-ease((u-.35)/.65);
  collar.visible=t<RELEASE;
  floatCollar.visible=t>=RELEASE&&t<RELEASE+.61;
  // Collar springs up off the neck and turns into sparks before White Fang leaps.
  floatCollar.position.copy(collarCenter).add(new THREE.Vector3(-.14*u,.67*ease(u),.14*u));
  floatCollar.rotation.set(u*.7,u*3.2,-u*1.1);floatCollar.scale.setScalar((1+.23*ease(u))*(.36+.64*fade));
  floatCollar.traverse(o=>{if(o.isMesh)for(const m of materials(o))m.opacity=fade});
  root.updateMatrixWorld(true);
 }
 pose(0);
 function dispose(){mixer.stopAllAction();wolfHolder.remove(gltf.scene);collar.visible=true;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of materials(o)){m.map?.dispose();m.dispose()}}})}
 return{...bookModel,wolfHolder,collar,floatCollar,pose,dispose,neck,wolfCenter,target,clip};
}

function halo(c,x,y,r,a){if(a<=.001)return;const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,230,157,'+(.34*a)+')');q.addColorStop(.28,'rgba(255,192,79,'+(.17*a)+')');q.addColorStop(1,'rgba(255,184,64,0)');c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2)}
function burst(c,x,y,d,t,a,n,seed){if(a<=.001)return;for(let i=0;i<n;i++){const p=(t*1.15+rand(seed+i*5))%1,angle=rand(i+seed+27)*Math.PI*2+t*1.8+p*1.6,r=d*(.012+.16*p)*(.5+rand(i+seed+5)),xx=x+r*Math.cos(angle),yy=y+r*Math.sin(angle)-.055*d*p;const alpha=a*(1-p)*(.45+.55*rand(i+seed+77)),size=(.7+rand(i+seed+70)*1.6)*Math.max(.7,d/650);c.fillStyle='rgba(255,229,169,'+alpha+')';c.beginPath();c.arc(xx,yy,size,0,Math.PI*2);c.fill();if(i%9===0){c.strokeStyle='rgba(255,211,124,'+alpha*.74+')';c.lineWidth=.85;c.beginPath();c.moveTo(xx-5*Math.cos(angle),yy-5*Math.sin(angle));c.lineTo(xx+3*Math.cos(angle),yy+3*Math.sin(angle));c.stroke()}}}
export function renderWolfReturnFX(c,w,h,t,model,camera,particles=1,curtain=true){
 c.clearRect(0,0,w,h);if(t<.25||t>=7)return;
 const d=Math.hypot(w,h),proj=v=>{const p=v.clone().project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2]},fromLocal=v=>model.root.localToWorld(v.clone());
 const [bx,by]=proj(model.book.getWorldPosition(new THREE.Vector3())),[cx,cy]=proj(model.floatCollar.getWorldPosition(new THREE.Vector3())),[wx,wy]=proj(fromLocal(model.wolfCenter)),[tx,ty]=proj(fromLocal(model.target));
 const warm=ease((t-.3)/.6)*(1-ease((t-5.8)/.7)),release=ease((t-2.64)/.18)*(1-ease((t-3.31)/.36)),arrival=ease((t-4.1)/.32)*(1-ease((t-4.66)/.48)),wolf=ease((t-1.91)/.25)*(1-ease((t-2.3)/.45));
 c.save();c.globalCompositeOperation='screen';halo(c,bx,by,d*.37,.55*warm);halo(c,cx,cy,d*.16,.85*release);halo(c,wx,wy,d*.21,wolf);halo(c,tx,ty,d*.32,arrival);
 burst(c,bx,by,d*1.6,t,.8*warm,Math.floor(58*particles),15);
 burst(c,cx,cy,d,t,release,Math.floor(48*particles),400);
 burst(c,wx,wy,d,t,wolf,Math.floor(36*particles),1000);
 // A streak of gold traces the leap, and gathers into the destination page.
 burst(c,tx,ty,d*1.55,t,arrival,Math.floor(75*particles),111);
 const leap=ease((t-3.44)/.26)*(1-ease((t-4.47)/.21));
 if(leap>.001){
  for(let i=0;i<Math.floor(22*particles);i++){const u=i/21,p=rand(i+4),x=mix(wx,tx,u)+Math.sin(u*9+t*8)*p*7,y=mix(wy,ty,u)-.10*h*Math.sin(Math.PI*u);c.globalAlpha=leap*(1-u)*.7;c.fillStyle='#ffdc96';c.beginPath();c.arc(x,y,Math.max(.7,1.9*(1-u)),0,Math.PI*2);c.fill()}c.globalAlpha=1;
 }
 c.restore();
 // Guaranteed full-view page sweep, matching the Dorian transition. The 3D leaves
 // lead the wipe; a textured foreground leaf covers every camera aspect ratio.
 if(curtain&&t>=4.94&&t<5.91){
  const p=clamp((t-4.94)/.97),x=w*.5+d*(ease(p)*2.6-1.30),s=d*1.47;
  c.save();c.translate(x,h*.5);c.rotate(-.30+.55*p);c.globalAlpha=ease(p/.12)*(1-ease((p-.88)/.12));
  c.shadowColor='rgba(50,32,14,.32)';c.shadowBlur=14;c.drawImage(model.pageCanvas,-s*.55,-s*.85,s*1.1,s*1.7);c.restore();
 }
}

// Integration contract: trigger from the verified White Fang book marker only
// after catching him. Existing tracking gate freezes the anchor, and the camera
// video and renderer continue; this module owns only its temporary scene.
export function playWolfReturn({scene,camera,anchorGroup,gltf,coverImage,trackingGate,resetAnchors,parent=document.body,onReturned,onFinished,onFrame,renderFrame,getParticles=()=>1}){
 if(!anchorGroup?.visible||!gltf||!coverImage)return Promise.reject(Error('Missing visible verified book anchor or preloaded assets'));
 const model=createWolfReturnScene(gltf,coverImage),holder=new THREE.Group();holder.add(model.root);
 holder.scale.setScalar(1/model.coverWidth);holder.position.set(0,0,-model.coverFrontZ/model.coverWidth+.003);
 anchorGroup.add(holder);scene.updateMatrixWorld(true);scene.attach(holder);
 const startPos=holder.position.clone(),startQ=holder.quaternion.clone(),startScale=holder.scale.clone();
 const overlay=document.createElement('canvas'),msg=document.createElement('div');
 Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9999'});parent.append(overlay);const c=overlay.getContext('2d');
 msg.textContent='✓ Vráceno!';msg.setAttribute('role','status');Object.assign(msg.style,{position:'fixed',bottom:'max(9%,env(safe-area-inset-bottom))',left:'50%',transform:'translate(-50%,12px)',zIndex:'10000',background:'#223a31f0',border:'1px solid #d6b77c',borderRadius:'14px',padding:'14px 26px',font:'600 26px Georgia,serif',color:'#fff4d8',opacity:'0',pointerEvents:'none',whiteSpace:'nowrap'});parent.append(msg);
 trackingGate?.pause();const clock=createAnimationClock(7000,100);let returned=false;
 return new Promise((resolve,reject)=>{
  const finish=async(error)=>{try{holder.removeFromParent();model.dispose();overlay.remove();if(error)msg.remove();else setTimeout(()=>msg.remove(),1600);await trackingGate?.resume(resetAnchors);if(error)reject(error);else{onFinished?.();resolve()}}catch(e){reject(e)}};
  function frame(now){try{
    const t=clock(now,document.hidden)/1000;if(document.hidden){requestAnimationFrame(frame);return}
    camera.updateMatrixWorld(true);const cp=camera.getWorldPosition(new THREE.Vector3()),cq=camera.getWorldQuaternion(new THREE.Quaternion()),dir=camera.getWorldDirection(new THREE.Vector3());
    // Use real camera projection, including calibrated mobile aspect ratio.
    const dist=Math.max(camera.near*8,startPos.clone().sub(cp).dot(dir),.5*startScale.y);
    const stagePos=cp.clone().addScaledVector(dir,dist),stageScale=Math.min(dist*2/Math.abs(camera.projectionMatrix.elements[0])/1.64,dist*2/Math.abs(camera.projectionMatrix.elements[5])/2.92);
    const blend=ease((t-.04)/1.03)*(1-ease((t-5.81)/.58));
    holder.position.copy(startPos).lerp(stagePos,blend);holder.quaternion.copy(startQ).slerp(cq,blend);holder.scale.copy(startScale).lerp(new THREE.Vector3(stageScale,stageScale,stageScale),blend);holder.visible=t<6.45;
    const quality=getParticles();model.pose(t,quality);scene.updateMatrixWorld(true);
    const w=parent===document.body?innerWidth:parent.clientWidth,h=parent===document.body?innerHeight:parent.clientHeight,dpr=Math.min(devicePixelRatio||1,quality<.6?1:1.5);
    if(overlay.width!==Math.round(w*dpr)||overlay.height!==Math.round(h*dpr)){overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr)}c.setTransform(dpr,0,0,dpr,0,0);
    renderWolfReturnFX(c,w,h,t,model,camera,quality,true);onFrame?.(t*1000);renderFrame?.();
    const reveal=ease((t-6.28)/.36);msg.style.opacity=reveal;msg.style.transform='translate(-50%,'+12*(1-reveal)+'px)';
    if(t>=6.55&&!returned){returned=true;onReturned?.()}
    if(t<7)requestAnimationFrame(frame);else finish();
  }catch(e){finish(e)}}requestAnimationFrame(frame);
 });
}
