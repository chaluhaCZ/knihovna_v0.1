/* NOK 2027 — Dorian returning phase. Three.js / MindAR integration helper.
   Load return-effect.js before calling. The caller retains the live camera renderer. */
import { createAnimationClock } from "./performance.js?v=mobile-1";
export const DORIAN_RETURN_DURATION=7000;
const W=1.24,REF_DISTANCE=4.78,FRONT_Z=.129;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function matchNode(root,n){return root.getObjectByName(n)||root.getObjectByName(n.replace(/\s/g,'_'))}

/** Play the 7-second Return clip over the scanner's real camera feed. `gltf` is a loaded Dorian_Return_C.glb.
 *  `anchorGroup` is the MindAR group for the verified book cover target. `onReturned` persists progress once.
 *  Existing render loop should keep rendering; no other code should update this mixer's time. */
export function playDorianReturn({THREE,scene,camera,anchorGroup,gltf,onReturned,onFinished,onFrame,renderFrame,quality,parent=document.body,showConfirmation=true,pageImage}){
 const clip=gltf?.animations?.find(a=>a.name==='Return'),root=gltf?.scene;if(!clip||!root||!anchorGroup)return Promise.reject(Error('Missing book marker or Return animation'));
 if(!globalThis.DorianReturnFX)return Promise.reject(Error('return-effect.js must be loaded first'));
 const book=matchNode(root,'Book Body'),portrait=matchNode(root,'Floating painted portrait');if(!book||!portrait)return Promise.reject(Error('Missing named book or portrait nodes'));
 const holder=new THREE.Group();holder.name='Dorian return temporary holder';holder.add(root);holder.scale.setScalar(1/W);holder.position.set(0,0,-FRONT_Z/W+.003);anchorGroup.add(holder);scene.updateMatrixWorld(true);
 const startPos=holder.getWorldPosition(new THREE.Vector3()),startQ=holder.getWorldQuaternion(new THREE.Quaternion()),startScale=holder.getWorldScale(new THREE.Vector3());scene.attach(holder);scene.updateMatrixWorld(true);
 // The virtual animation begins on the detected book, then moves into a screen-aligned 3D stage.
 // Once it closes, it settles back at the last known tracked marker and is removed.
 const mixer=new THREE.AnimationMixer(root),action=mixer.clipAction(clip);action.reset().setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
 const cull=[];root.traverse(o=>{if(o.isMesh){cull.push([o,o.frustumCulled]);o.frustumCulled=false}});
 const overlay=document.createElement('canvas');overlay.setAttribute('aria-hidden','true');Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9999'});parent.append(overlay);const c=overlay.getContext('2d');
 let message=null;if(showConfirmation){message=document.createElement('div');message.setAttribute('role','status');message.textContent='✓  Vráceno!';Object.assign(message.style,{position:'fixed',left:'50%',bottom:'max(9%, env(safe-area-inset-bottom))',transform:'translate(-50%, 12px)',zIndex:'10000',background:'#22342bf0',border:'1px solid #d6b77c',borderRadius:'14px',padding:'14px 26px',font:'600 26px Georgia, serif',color:'#fff4d8',opacity:'0',pointerEvents:'none',whiteSpace:'nowrap',boxShadow:'0 6px 24px #17231d90'});parent.append(message)}
 const proj=new THREE.Vector3(),cp=new THREE.Vector3(),cq=new THREE.Quaternion(),dir=new THREE.Vector3(),stagePos=new THREE.Vector3(),stageSize=new THREE.Vector3(),aimPos=new THREE.Vector3(),aimQ=new THREE.Quaternion(),aimScale=new THREE.Vector3(),offset=new THREE.Vector3(0,0,-FRONT_Z/W+.003);
 const projected=node=>{node.getWorldPosition(proj).project(camera);return{x:(proj.x+1)/2,y:(1-proj.y)/2}};
 const clock=createAnimationClock(7000);let collected=false,latestPos=startPos.clone(),latestQ=startQ.clone(),latestScale=startScale.clone();
 const clean=()=>{overlay.remove();holder.remove(root);holder.removeFromParent();for(const[o,v] of cull)o.frustumCulled=v;mixer.stopAllAction()};
 return new Promise((resolve,reject)=>{
  const frame=now=>{try{
    const ms=clock(now,document.hidden),t=ms/1000;mixer.setTime(t);camera.updateMatrixWorld(true);
    camera.getWorldPosition(cp);camera.getWorldQuaternion(cq);camera.getWorldDirection(dir);
    const dist=Math.max(camera.near*8,aimPos.copy(startPos).sub(cp).dot(dir),.5*startScale.y);const vTan=1/Math.abs(camera.projectionMatrix.elements[5]),hTan=1/Math.abs(camera.projectionMatrix.elements[0]);const stageScale=dist/REF_DISTANCE*Math.min(vTan/Math.tan(Math.PI/10),hTan/(Math.tan(Math.PI/10)*9/16));
    stagePos.copy(cp).addScaledVector(dir,dist);const settle=ease((t-5.73)/.67),lift=ease((t-.05)/1.08);let blend=lift*(1-settle);
    // Remember the latest visible anchor. If tracking vanishes, use its last pose rather than interrupt the animation.
    if(anchorGroup.visible){anchorGroup.updateMatrixWorld(true);anchorGroup.localToWorld(latestPos.copy(offset));anchorGroup.getWorldQuaternion(latestQ);anchorGroup.getWorldScale(latestScale).multiplyScalar(1/W)}
    aimPos.copy(startPos).lerp(latestPos,settle);aimQ.copy(startQ).slerp(latestQ,settle);aimScale.copy(startScale).lerp(latestScale,settle);
    holder.position.copy(aimPos).lerp(stagePos,blend);holder.quaternion.copy(aimQ).slerp(cq,blend);holder.scale.copy(aimScale).lerp(stageSize.setScalar(stageScale),blend);holder.visible=ms<6500;scene.updateMatrixWorld(true);onFrame?.(ms);
    const w=parent===document.body?innerWidth:parent.clientWidth,h=parent===document.body?innerHeight:parent.clientHeight,settings=quality?.()||{overlayDpr:2,particles:1},dpr=Math.min(devicePixelRatio||1,settings.overlayDpr);
    if(overlay.width!==Math.round(w*dpr)||overlay.height!==Math.round(h*dpr)){overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr)}c.setTransform(dpr,0,0,dpr,0,0);
    DorianReturnFX.render(c,w,h,ms,{book:projected(book),portrait:projected(portrait)},settings.particles);
    // Optional real-camera safety curtain: a textured page sweeps across the entire view even if the device's aspect differs.
    if(pageImage&&t>=5.0&&t<=5.74){const p=clamp((t-5.0)/.74),d=Math.hypot(w,h),x=w*.5+d*(2*ease(p)-1)*1.72,y=h*.5;c.save();c.translate(x,y);c.rotate(-.25+.4*p);c.globalAlpha=ease(p/.17)*(1-ease((p-.83)/.17));c.drawImage(pageImage,-d*.80,-d*1.1,d*1.6,d*2.2);c.restore()}
    const reveal=DorianReturnFX.revealProgress(ms);if(message){message.style.opacity=String(reveal);message.style.transform=`translate(-50%, ${12*(1-reveal)}px)`}
    if(ms>=DorianReturnFX.confirmAt&&!collected){collected=true;onReturned?.()}
    renderFrame?.();
    if(ms<7000)requestAnimationFrame(frame);else{clean();if(message)setTimeout(()=>message.remove(),1600);onFinished?.();resolve()}
   }catch(e){clean();message?.remove();reject(e)}};requestAnimationFrame(frame)
 });
}
