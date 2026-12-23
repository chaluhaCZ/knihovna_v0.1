/* Approved White Fang catch choreography in the real AR renderer. */
import * as THREE from 'three';
import {WolfCatchEffects,wolfCatchPlacement,smooth} from './wolf-catch-runtime.js';
import {createAnimationClock} from '../dorian/performance.js?v=mobile-1';
const COVER='./assets/wolf/Wolf_book_cover.png';
export function playWolfCatch({scene,camera,holder,mixer,clip,collar,audio,quality,onFrame,renderFrame,onCollected}){
 if(!clip||clip.name!=='Catch'||!collar)throw Error('Missing wolf catch animation or collar');
 // Called directly from the player's Catch button. Start audio in the gesture.
 let audioAllowed=false,done=false;
 audio.pause();audio.currentTime=0;audio.muted=false;audio.play().then(()=>{audioAllowed=true;if(done)audio.pause()}).catch(()=>{});
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);scene.attach(holder);
 const start=holder.position.clone(),startQ=holder.quaternion.clone(),initialScale=holder.scale.clone();
 const effects=new WolfCatchEffects(THREE,scene),clock=createAnimationClock(7000);
 const clue=document.createElement('div');clue.className='wolf-catch-clue';clue.innerHTML='<img alt="Originální obálka knihy Bílý tesák" src="'+COVER+'"><strong>Najdi tuto knihu</strong><span>Bílý tesák</span>';document.body.append(clue);
 const msg=document.createElement('div');msg.className='cinematic-confirm';msg.setAttribute('role','status');msg.textContent='✓ Chyceno!';document.body.append(msg);
 const flash=document.createElement('div');flash.className='wolf-catch-flash';document.body.append(flash);
 const cp=new THREE.Vector3(),cq=new THREE.Quaternion(),dir=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(),aim=new THREE.Vector3(),yawQ=new THREE.Quaternion(),stageQ=new THREE.Quaternion(),stageS=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
 mixer.stopAllAction();const action=mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();holder.visible=true;collar.visible=false;
 let collected=false;
 const clean=(success)=>{done=true;audio.pause();effects.dispose();clue.remove();flash.remove();msg.remove();holder.visible=false;collar.visible=success;mixer.stopAllAction();};
 return new Promise((resolve,reject)=>{
  function frame(now){try{
    const ms=clock(now,document.hidden),t=ms/1000;
    if(document.hidden){audio.pause();requestAnimationFrame(frame);return}
    mixer.setTime(Math.min(t,clip.duration-.001));
    camera.updateMatrixWorld(true);camera.getWorldPosition(cp);camera.getWorldQuaternion(cq);camera.getWorldDirection(dir);
    right.set(1,0,0).applyQuaternion(cq);up.set(0,1,0).applyQuaternion(cq);
    const dist=Math.max(camera.near*8,aim.copy(start).sub(cp).dot(dir),initialScale.y*2),hTan=1/Math.abs(camera.projectionMatrix.elements[0]),vTan=1/Math.abs(camera.projectionMatrix.elements[5]);
    const aspect=hTan/vTan,portrait=aspect<.95;
    const finalZoom=smooth((t-5.08)/.55),s=Math.min(2*dist*hTan/(3.20-.55*finalZoom),2*dist*vTan/(3-.15*finalZoom));
    const refDist=dist/s,plan=wolfCatchPlacement(t,0,refDist,portrait);
    // Keep the intended diagonal flee trajectory visible without moving the real
    // camera. Only partially counter the lateral movement, as in the preview.
    const blend=smooth(t/.65),final=plan.reveal;
    aim.copy(cp).addScaledVector(dir,dist-s*plan.z).addScaledVector(right,s*(plan.x-plan.panX*1.03))
      .addScaledVector(up,-s*(.65+final*(portrait?.10:.03)));
    yawQ.setFromAxisAngle(Y,plan.yaw);stageQ.copy(cq).multiply(yawQ);
    holder.position.copy(start).lerp(aim,blend);holder.quaternion.copy(startQ).slerp(stageQ,blend);
    holder.scale.copy(initialScale).lerp(stageS.setScalar(s*plan.scale),blend);
    collar.visible=t>=5.35;
    effects.update(t,holder,camera,quality?.()?.particles??1);
    const b=smooth((t-5.72)/.52),confirm=smooth((t-5.54)/.45);
    clue.style.opacity=String(b);clue.style.transform='translateY('+12*(1-b)+'px)';
    msg.style.opacity=String(confirm);msg.style.transform='translate(-50%,'+12*(1-confirm)+'px)';
    flash.style.opacity=String(.72*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-5.06)/.62))));
    if(audioAllowed&&t<7){if(audio.paused){audio.currentTime=t;audio.play().catch(()=>{})}else if(Math.abs(audio.currentTime-t)>.55)audio.currentTime=t}
    onFrame?.(ms);renderFrame?.();
    if(ms>=6650&&!collected){collected=true;onCollected?.()}
    if(ms<7000)requestAnimationFrame(frame);else{clean(true);resolve()}
   }catch(e){clean(false);reject(e)}}
  requestAnimationFrame(frame);
 });
}
