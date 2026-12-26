/* Approved Nautilus capture: camera-relative 3D periscope, bubble veil,
   original book clue. The shared game owns tracking pause/resume and locking. */
import * as THREE from 'three';
import {NautilusBubbleEffects,nautilusCatchPose,smooth} from './nautilus-catch-runtime.js';
import {createAnimationClock} from '../dorian/performance.js?v=mobile-1';
const COVER='./assets/nautilus/Nautilus_book_cover.webp';
export function playNautilusCatch({scene,camera,holder,root,peri,mixer,clip,quality,renderFrame,onFrame,onCollected}){
 if(!clip||clip.name!=='Catch'||!root||!peri)throw Error('Missing Nautilus animation or periscope');
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);scene.attach(holder);
 const start=holder.position.clone(),startQ=holder.quaternion.clone(),initialScale=holder.scale.clone();
 const overlay=document.createElement('canvas');overlay.className='nautilus-bubble-layer';overlay.setAttribute('aria-hidden','true');document.body.append(overlay);
 const effects=new NautilusBubbleEffects(THREE,overlay);
 const clue=document.createElement('div');clue.className='nautilus-catch-clue';clue.innerHTML='<strong>Najdi tuto knihu</strong><img alt="Originální obálka knihy Dvacet tisíc mil pod mořem" src="'+COVER+'">';document.body.append(clue);
 const msg=document.createElement('div');msg.className='cinematic-confirm nautilus-confirm';msg.setAttribute('role','status');msg.textContent='✓ Chyceno!';document.body.append(msg);
 const clock=createAnimationClock(7000,100),cp=new THREE.Vector3(),cq=new THREE.Quaternion(),dir=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(),aim=new THREE.Vector3(),stageQ=new THREE.Quaternion(),stageS=new THREE.Vector3(),yawQ=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),1.06);
 mixer.stopAllAction();const action=mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();holder.visible=true;
 let collected=false;
 const clean=()=>{effects.dispose();overlay.remove();clue.remove();msg.remove();holder.visible=false;mixer.stopAllAction()};
 return new Promise((resolve,reject)=>{
  function frame(now){try{
    const ms=clock(now,document.hidden),t=ms/1000;
    if(document.hidden){requestAnimationFrame(frame);return}
    mixer.setTime(Math.min(t,clip.duration-.001));
    camera.updateMatrixWorld(true);camera.getWorldPosition(cp);camera.getWorldQuaternion(cq);camera.getWorldDirection(dir);
    right.set(1,0,0).applyQuaternion(cq);up.set(0,1,0).applyQuaternion(cq);
    const dist=Math.max(camera.near*8,aim.copy(start).sub(cp).dot(dir),initialScale.y*3.6),hTan=1/Math.abs(camera.projectionMatrix.elements[0]),vTan=1/Math.abs(camera.projectionMatrix.elements[5]);
    const portrait=hTan/vTan<.95,blend=smooth(t/.65),final=smooth((t-5.31)/.78);
    const push=smooth((t-.05)/.93)*(1-smooth((t-1.6)/1.0));
    const s=Math.min(2*dist*hTan/6.2,2*dist*vTan/4.15)*(1+.035*push);
    // Keep the entire bow/stern visible while transitioning from marker to
    // calibrated, screen-facing pose. Then make room for the exact book clue.
    aim.copy(cp).addScaledVector(dir,dist).addScaledVector(right,portrait?0:-s*1.35*final)
      .addScaledVector(up,s*(-.37+(portrait?1.38:.15)*final));
    stageQ.copy(cq).multiply(yawQ);
    holder.position.copy(start).lerp(aim,blend);holder.quaternion.copy(startQ).slerp(stageQ,blend);
    holder.scale.copy(initialScale).lerp(stageS.setScalar(s*(1-(portrait?.29:.17)*final)),blend);
    scene.updateMatrixWorld(true);
    const pose=nautilusCatchPose(t,root,peri,camera,THREE);holder.visible=!pose.covered;
    const q=quality?.(),w=innerWidth,h=innerHeight;effects.resize(w,h,Math.min(devicePixelRatio||1,q?.overlayDpr??1.5));
    effects.update(t,holder,camera,q?.particles??1);
    const b=smooth((t-5.64)/.48);clue.style.opacity=String(b);clue.classList.toggle('portrait',portrait);
    msg.style.opacity=String(pose.confirmation);msg.style.transform='translate(-50%,'+12*(1-pose.confirmation)+'px)';
    onFrame?.(ms);renderFrame?.();
    if(ms>=6650&&!collected){collected=true;onCollected?.()}
    if(ms<7000)requestAnimationFrame(frame);else{clean();resolve()}
   }catch(e){clean();reject(e)}}requestAnimationFrame(frame)
 });
}
