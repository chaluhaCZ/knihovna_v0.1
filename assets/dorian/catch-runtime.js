/* Camera-ready integration helper for Three.js and MindAR. Load capture-effect.js first.
   The caller retains the live camera renderer and tracking system. */
import { createAnimationClock } from "./performance.js?v=mobile-1";
export function playDorianCatch({THREE,scene,camera,holder,mixer,root,clip,onCollected,onRestore,onFinished,onFrame,renderFrame,quality,restorePlane,showConfirmation=true,parent=document.body}){
 if(!root||!clip||clip.name!=='Catch')return Promise.reject(new Error('Missing Dorian Catch clip or model root.'));
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);scene.attach(holder);scene.updateMatrixWorld(true);
 const start=holder.position.clone(),startQ=holder.quaternion.clone(),initialScale=holder.scale.clone();
 const overlay=document.createElement('canvas');overlay.setAttribute('aria-hidden','true');Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9999'});parent.append(overlay);
 const c=overlay.getContext('2d');let message=null;
 if(showConfirmation){message=document.createElement('div');message.setAttribute('role','status');message.textContent='✓  Chyceno!';Object.assign(message.style,{position:'fixed',left:'50%',bottom:'max(12%, env(safe-area-inset-bottom))',transform:'translate(-50%, 12px)',zIndex:'10000',background:'#22342bf0',border:'1px solid #d6b77c',borderRadius:'14px',padding:'14px 26px',font:'600 26px Georgia, serif',color:'#fff4d8',opacity:'0',pointerEvents:'none',whiteSpace:'nowrap',boxShadow:'0 6px 24px #17231d90'});parent.append(message)}
 if(restorePlane){restorePlane.visible=false;restorePlane.material.opacity=0;}
 const clock=createAnimationClock(5000),smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const oldCull=[];holder.traverse(o=>{if(o.isMesh){oldCull.push([o,o.frustumCulled]);o.frustumCulled=false}});
 mixer.stopAllAction();const action=mixer.clipAction(clip);action.reset().setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
 let collected=false,restore=false;holder.visible=true;root.visible=true;
 const q=new THREE.Quaternion(),cam=new THREE.Vector3(),dir=new THREE.Vector3(),up=new THREE.Vector3(),end=new THREE.Vector3();
 // A screen-facing trajectory uses the actual camera pose and available distance, not a fixed-scale zoom.
 return new Promise((resolve,reject)=>{
  const clean=()=>{overlay.remove();for(const[o,v] of oldCull)o.frustumCulled=v};
  function frame(now){try{
    const ms=clock(now,document.hidden),t=ms/1000;mixer.setTime(t);onFrame?.(ms);
    // The exported Catch clip moves forward +3.37 model units. Re-map that into camera space.
    const travel=Math.max(0,Math.min(1,root.position.z/3.37));root.position.z=0;
    camera.getWorldQuaternion(q);camera.getWorldPosition(cam);camera.getWorldDirection(dir);
    up.set(0,1,0).applyQuaternion(q);const sc=initialScale.y;end.copy(cam).addScaledVector(dir,Math.max(camera.near*4,.58*sc)).addScaledVector(up,-1.04*sc);
    holder.position.copy(start).lerp(end,travel);holder.quaternion.copy(startQ).slerp(q,smooth(t/.65));
    holder.visible=ms<4300;const w=parent===document.body?innerWidth:parent.clientWidth,h=parent===document.body?innerHeight:parent.clientHeight,settings=quality?.()||{overlayDpr:2,particles:1},dpr=Math.min(devicePixelRatio||1,settings.overlayDpr);
    if(overlay.width!==Math.round(w*dpr)||overlay.height!==Math.round(h*dpr)){overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr)}c.setTransform(dpr,0,0,dpr,0,0);DorianCatchFX.render(c,w,h,ms,undefined,settings.particles);
    if(ms>=4420&&!collected){collected=true;onCollected?.()}
    if(ms>=4420&&!restore){restore=true;onRestore?.()} // caller restores the original portrait on the tracked anchor
    const reveal=DorianCatchFX.revealProgress(ms);if(restorePlane){restorePlane.visible=reveal>0;restorePlane.material.opacity=reveal;}if(message){message.style.opacity=String(reveal);message.style.transform=`translate(-50%, ${12*(1-reveal)}px)`;}
    renderFrame?.();
    if(ms<5000)requestAnimationFrame(frame);else{clean();if(message)setTimeout(()=>message.remove(),1600);onFinished?.();resolve()}
   }catch(e){clean();message?.remove();reject(e)}}requestAnimationFrame(frame);
 });
}
// Crop the original photographed portrait region only; source pixels are unchanged.
export function originalPortraitTexture(THREE,source){const cv=document.createElement('canvas');cv.width=320;cv.height=452;cv.getContext('2d').drawImage(source,231,88,320,452,0,0,320,452);const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;return tx}

// The intended new hideout target is the empty 2:3 canvas. Use the same image ratio for
// the restored plane so it remains aligned with the printed target. Add before capture.
export function createRestoredPortraitPlane(THREE,anchorGroup,texture){const plane=new THREE.Mesh(new THREE.PlaneGeometry(1,1.5),new THREE.MeshBasicMaterial({map:texture,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));plane.position.z=.006;plane.visible=false;anchorGroup.add(plane);return plane}
