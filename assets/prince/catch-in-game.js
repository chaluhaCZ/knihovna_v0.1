/* Capture runtime for the shared NOK 2027 game. The game owns tracking pause,
   progress storage, and the correct future book-cover clue. */
import * as THREE from 'three';
import {princeNodes,princePose,PrinceMagicEffects,smooth} from './prince-catch-runtime.js';
import {createAnimationClock} from '../dorian/performance.js';
export function playPrinceCatch({scene,camera,holder,mixer,clip,clueImage,quality,renderFrame,onFrame,onCollected}){
 if(!clip||clip.name!=='Catch')throw Error('Missing Little Prince Catch animation');
 const n=princeNodes(holder);
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);scene.attach(holder);
 const start=holder.position.clone(),startQ=holder.quaternion.clone(),initialScale=holder.scale.clone();
 const overlay=document.createElement('canvas');overlay.setAttribute('aria-hidden','true');
 Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:10000,pointerEvents:'none'});document.body.append(overlay);
 const effects=new PrinceMagicEffects(THREE,overlay);
 const msg=document.createElement('div');msg.setAttribute('role','status');msg.textContent='Chyceno!';
 Object.assign(msg.style,{position:'fixed',bottom:'8%',left:'50%',transform:'translate(-50%,12px)',zIndex:10002,color:'#fff0c8',textShadow:'0 2px 14px #13291e,0 0 24px #d2a35a72',font:'400 clamp(36px,7vw,64px) Georgia,serif',pointerEvents:'none',opacity:0,whiteSpace:'nowrap'});document.body.append(msg);
 const clue=document.createElement('div');clue.className='prince-catch-clue';clue.hidden=true;
 if(clueImage){const image=new Image();image.src=clueImage;image.alt='Malý princ — obálka knihy';const label=document.createElement('strong');label.textContent='Najdi tuto knihu';clue.append(image,label);document.body.append(clue)}
 const clock=createAnimationClock(7000,100),cp=new THREE.Vector3(),cq=new THREE.Quaternion(),dir=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(),aim=new THREE.Vector3(),stageQ=new THREE.Quaternion(),stageS=new THREE.Vector3(),yawQ=new THREE.Quaternion();
 mixer.stopAllAction();const action=mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();holder.visible=true;
 let collected=false;
 const clean=()=>{effects.dispose();overlay.remove();msg.remove();clue.remove();holder.visible=false;mixer.stopAllAction()};
 return new Promise((resolve,reject)=>{
  function frame(now){try{
    const ms=clock(now,document.hidden),t=ms/1000;if(document.hidden){requestAnimationFrame(frame);return}
    mixer.setTime(Math.min(t,clip.duration-.001));
    camera.updateMatrixWorld(true);camera.getWorldPosition(cp);camera.getWorldQuaternion(cq);camera.getWorldDirection(dir);
    right.set(1,0,0).applyQuaternion(cq);up.set(0,1,0).applyQuaternion(cq);
    // Keep the entire pair/rose in frame even when scanning a close target.
    const dist=Math.max(camera.near*8,aim.copy(start).sub(cp).dot(dir),initialScale.y*3.6),hTan=1/Math.abs(camera.projectionMatrix.elements[0]),vTan=1/Math.abs(camera.projectionMatrix.elements[5]);
    const blend=smooth(t/.48),sniff=smooth((t-1.45)/1.0)*(1-smooth((t-4.3)/.95)),settled=smooth((t-4.98)/.90);
    const s=Math.min(2*dist*hTan/(2.5+.70*settled),2*dist*vTan/3.05)*(1+.04*settled);
    aim.copy(cp).addScaledVector(dir,dist).addScaledVector(right,-s*(.20+.035*sniff-.67*settled)).addScaledVector(up,-s*(1.1-.44*settled));
    yawQ.setFromAxisAngle(new THREE.Vector3(0,1,0),-(.19+.42*sniff));stageQ.copy(cq).multiply(yawQ);
    holder.position.copy(start).lerp(aim,blend);holder.quaternion.copy(startQ).slerp(stageQ,blend);
    holder.scale.copy(initialScale).lerp(stageS.setScalar(s),blend);scene.updateMatrixWorld(true);
    const p=princePose(t,n),q=quality?.();effects.resize(innerWidth,innerHeight,Math.min(devicePixelRatio||1,q?.overlayDpr??1.5));effects.update(t,n,camera,q?.particles??1);
    msg.style.opacity=String(p.confirmation);msg.style.transform='translate(-50%,'+10*(1-p.confirmation)+'px)';
    const clueAlpha=smooth((t-6.28)/.43);clue.hidden=!clueImage||clueAlpha<.005;clue.style.opacity=String(clueAlpha);
    onFrame?.(ms);renderFrame?.();if(ms>=6650&&!collected){collected=true;onCollected?.()}
    if(ms<7000)requestAnimationFrame(frame);else{clean();resolve()}
   }catch(e){clean();reject(e)}}requestAnimationFrame(frame)
 });
}
