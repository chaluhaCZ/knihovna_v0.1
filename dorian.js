import {startTutorial,stopTutorial,tutorialRunning} from './onboarding-tutorial.js?v=ui-redesign-2';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import './assets/dorian/capture-effect.js?v=mobile-1';
import './assets/dorian/return-effect.js?v=mobile-1';
import {playDorianCatch} from './assets/dorian/catch-runtime.js?v=mobile-1';
import {playDorianReturn} from './assets/dorian/return-runtime.js?v=mobile-1';
import {AdaptiveQuality,TrackingGate} from './assets/dorian/performance.js?v=mobile-1';
import {playWolfCatch} from './assets/wolf/catch-in-game.js?v=whitefang-1';
import {playWolfReturn} from './assets/wolf/wolf-return-runtime.js?v=whitefang-1';
import {playNautilusCatch} from './assets/nautilus/catch-in-game.js?v=nautilus-1';
import {playNautilusReturn} from './assets/nautilus/nautilus-return-runtime.js?v=nautilus-1';
import {playPrinceCatch} from './assets/prince/catch-in-game.js?v=prince-1';
import {playPrinceReturn} from './assets/prince/prince-return-runtime.js?v=prince-1';
import {princeNodes,applyPrinceVisibility} from './assets/prince/prince-catch-runtime.js';
const $=id=>document.getElementById(id),D='./assets/dorian/',W='./assets/wolf/',N='./assets/nautilus/',P='./assets/prince/';
const CHARACTER={
 dorian:{key:'nok-2027-dorian-test-2',hideouts:[0],book:1,hideoutRatio:1080/720,cover:D+'book-target.png',coverRatio:950/620,hideout:D+'empty-portrait.jpg',photo:D+'book-reference.webp',catchModel:D+'Dorian_Catch_C.glb',returnModel:D+'Dorian_Return_C.glb',name:'Dorian Gray',title:'Obraz Doriana Graye'},
 wolf:{key:'nok-2027-white-fang-v1',hideouts:[2],book:3,hideoutRatio:650/900,cover:W+'Wolf_book_cover.png',coverRatio:950/650,hideout:W+'wolf-tracks.jpg',photo:W+'Wolf_book_photo.webp',catchModel:W+'Wolf_Catch_C.glb',returnModel:W+'Wolf_Return_C.glb',name:'Bílý tesák',title:'Bílý tesák'},
 nautilus:{key:'nok-2027-nautilus-v1',hideouts:[4],book:5,hideoutRatio:650/900,cover:N+'Nautilus_book_cover.webp',coverRatio:648/449,hideout:N+'nautilus-marker.jpg',photo:N+'Nautilus_book_cover.webp',catchModel:N+'Nautilus_Catch_C.glb',name:'Nautilus',title:'Dvacet tisíc mil pod mořem'},
 prince:{key:'nok-2027-little-prince-v1',hideouts:[6],book:7,hideoutRatio:1000/900,cover:P+'Little_Prince_book_cover.webp',coverRatio:445/298,hideout:P+'fox-marker.jpg',photo:P+'Little_Prince_book_cover.webp',catchModel:P+'Little_Prince_Catch_C.glb',blankCover:P+'Little_Prince_book_cover_empty.png',name:'Malý princ',title:'Malý princ'}
};
// Each character has exactly one hunt target and one matching book.
// Keep this order identical to compile-local.html and assets/targets.mind.
const HIDEOUT_RATIOS=Object.fromEntries(Object.values(CHARACTER).flatMap(cfg=>cfg.hideouts.map(i=>[i,cfg.hideoutRatio])));
const TARGET_PHOTO=Object.fromEntries(Object.values(CHARACTER).flatMap(cfg=>[...cfg.hideouts.map(i=>[i,cfg.hideout]),[cfg.book,cfg.photo]]));
const TARGET_COUNT=Object.keys(TARGET_PHOTO).length;
const targetCharacter=i=>Object.keys(CHARACTER).find(id=>CHARACTER[id].book===i||CHARACTER[id].hideouts.includes(i))??null;
const isHideout=i=>i!==null&&Object.hasOwn(HIDEOUT_RATIOS,i),isBook=i=>Object.values(CHARACTER).some(cfg=>cfg.book===i),view=$('view');
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const blank=()=>({caught:false,returned:false});
const blankAll=()=>Object.fromEntries(Object.keys(CHARACTER).map(id=>[id,blank()]));
let state=blankAll(),models={},restoredPlanes={},anchors=[];
let mode=null,current=null,busy=false,ready=false,ar=null,renderer=null,camera=null,scene=null;
let photo=null,plate=null,animFrame=0,lastTime=0,disposed=false,caughtStorageProblem=false,errorMessage='';
let trackingGate=null,quality=null,sceneDrawn=true,animationPhase='scan',animationMs=0,animationCharacter=null,wolfAudio=null;
let cameraStream=null,cameraVideo=null,requestingCamera=false,startingGame=false,clueCharacter=null;
const params=new URLSearchParams(location.search);
const demoEnabled=params.get('demo')==='1'||params.get('debug')==='perf';
function stage(name){
 document.body.dataset.stage=name;
 $('intro').hidden=name!=='welcome';$('story').hidden=name!=='story';
 $('guide').hidden=name!=='guide';$('instructions').hidden=name!=='instructions';
 if(name!=='game')closeClue(false);$('hud').hidden=name!=='game';
 if(name==='instructions')startTutorial($('catch-tutorial'));else stopTutorial();
}
function cameraError(e){
 if(e?.name==='NotAllowedError'||e?.name==='PermissionDeniedError')return 'Přístup ke kameře nebyl povolen. Povolte jej v nastavení prohlížeče a zkuste to znovu.';
 if(e?.name==='NotFoundError')return 'Nepodařilo se najít kameru. Zkontrolujte zařízení a zkuste to znovu.';
 if(e?.name==='NotReadableError')return 'Kamera je právě používána jinou aplikací. Zavřete ji a zkuste to znovu.';
 return 'Nepodařilo se spustit kameru. '+(e?.message||'Zkontrolujte oprávnění a zkuste to znovu.');
}
function introError(message){$('intro-error').textContent=message;$('intro-error').hidden=!message}
function releaseCamera(){
 if(cameraStream){cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null}
 if(cameraVideo){cameraVideo.pause();cameraVideo.srcObject=null;cameraVideo.remove();cameraVideo=null}
}
async function requestCamera(){
 if(requestingCamera||startingGame||document.body.dataset.stage!=='welcome')return;
 requestingCamera=true;$('start').disabled=true;$('demo').disabled=true;introError('');
 $('start-label').textContent='Čekám na povolení kamery…';
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Kamera vyžaduje HTTPS a podporovaný prohlížeč.');
  // Ask immediately inside the welcome button's click handler, before any
  // model loads or AR initialization. This is the only camera acquisition.
  cameraStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}});
  cameraVideo=document.createElement('video');cameraVideo.className='preview-camera';cameraVideo.style.position='absolute';cameraVideo.style.zIndex='0';
  cameraVideo.autoplay=true;cameraVideo.muted=true;cameraVideo.defaultMuted=true;cameraVideo.playsInline=true;
  cameraVideo.setAttribute('autoplay','');cameraVideo.setAttribute('muted','');cameraVideo.setAttribute('playsinline','');
  cameraVideo.setAttribute('aria-label','Živý záběr kamery');
  cameraVideo.srcObject=cameraStream;view.prepend(cameraVideo);
  let timeout;
  try{await Promise.race([cameraVideo.play(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Kamera neposkytuje obraz.')),15000)})])}
  finally{clearTimeout(timeout)}
  if(!cameraVideo.videoWidth||!cameraVideo.videoHeight||cameraVideo.paused)throw Error('Kamera neposkytuje obraz.');
  // The actual video is playing. No target matching or WebGL is running yet.
  stage('story');$('story-next').disabled=false;
 }catch(e){console.error(e);releaseCamera();stage('welcome');introError(cameraError(e))}
 finally{requestingCamera=false;$('start-label').textContent='Povolit kameru zde';$('start').disabled=false;$('demo').disabled=false}
}
const qualitySettings=()=>quality?.settings;
function renderAnimationFrame(){renderer.render(scene,camera);sceneDrawn=true}
const storageKey=id=>CHARACTER[id].key+(mode==='demo'?':demo':'');
function readState(){caughtStorageProblem=false;for(const id of Object.keys(CHARACTER)){try{const raw=JSON.parse(localStorage.getItem(storageKey(id)));state[id]={caught:!!(raw?.caught||raw?.returned),returned:!!raw?.returned}}catch{state[id]=blank();caughtStorageProblem=true}}}
function saveState(id){try{localStorage.setItem(storageKey(id),JSON.stringify(state[id]))}catch{caughtStorageProblem=true}renderUI()}
if(new URLSearchParams(location.search).get('debug')==='perf'){
 const debug=()=>({stage:document.body.dataset.stage,tutorialRunning:tutorialRunning(),clueCharacter,mode,current,busy,ready,phase:animationPhase,character:animationCharacter,ms:animationMs,quality:quality?.level,fps:quality?.fps,renderPixelRatio:renderer?.getPixelRatio(),trackerPhase:trackingGate?.phase||'none',trackerRunning:!!ar?.controller?.processingVideo,cameraPlaying:!!cameraVideo&&!cameraVideo.paused&&cameraVideo.readyState>=2,triangles:renderer?.info.render.triangles,
 clueVisible:isHideout(current)&&!!anchors[current]?.group.visible&&!!restoredPlanes[current]?.visible,clueImage:isHideout(current)?restoredPlanes[current]?.material.map?.image?.src:null,
 saved:{...state.dorian},progress:Object.fromEntries(Object.entries(state).map(([id,s])=>[id,{...s}])),wolfCollared:models.wolf?.collar?.visible,error:errorMessage});
 window.nokDorianDebug=debug;window.nokGameDebug=debug;
}
function pauseTracking(){if(mode==='camera')trackingGate?.pause()}
async function resumeTracking(){
 if(mode!=='camera'||!trackingGate)return;
 try{await trackingGate.resume(()=>{for(const a of anchors){a.visible=false;a.group.visible=false}current=null})}
 catch(e){console.error(e);errorMessage='Sledování se nepodařilo obnovit. Znovu načti stránku.'}
}
// Keep status available to assistive technology without taking up camera space.
function report(text){
 $('status').textContent=text;
 $('game-error').hidden=!errorMessage;
 if(errorMessage)$('game-error').textContent=errorMessage;
}
function showClue(id){
 if(document.body.dataset.stage!=='game'||busy||!CHARACTER[id])return;
 const cfg=CHARACTER[id],s=state[id];
 clueCharacter=id;
 $('clue-title').textContent=s.returned?'Vráceno do knihy':s.caught?'Kterou knihu hledat?':'Kde postavu hledat?';
 $('clue-name').textContent=cfg.name;
 const img=$('clue-image');
 img.src=s.caught?cfg.cover:cfg.hideout;
 img.alt=s.caught?'Obálka knihy: '+cfg.title:'Obrázek ke skenování: '+cfg.name;
 $('hud').inert=true;$('character-clue').hidden=false;$('clue-close').focus({preventScroll:true});
}
function closeClue(restoreFocus=true){
 const id=clueCharacter;clueCharacter=null;
 $('character-clue').hidden=true;$('hud').inert=false;
 if(restoreFocus&&id&&document.body.dataset.stage==='game')$('card-'+id).focus({preventScroll:true});
}
// There is no top toolbar. Respect the phone's top safe area when framing models.
const gameTop=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--game-safe-top'))||0;
function renderCard(id){
 const cfg=CHARACTER[id],s=state[id],prefix=id==='dorian'?'':id+'-',card=$('card-'+id),image=$(prefix+'collection-image'),needs=s.caught&&!s.returned;
 const path=s.caught?cfg.cover:cfg.hideout;
 if(image.getAttribute('src')!==path)image.src=path;image.alt=s.caught?'Obálka knihy '+cfg.title:'';
 const status=s.returned?'Vráceno do knihy':s.caught?'Chyceno · Najdi knihu':'Nenalezeno';
 $(prefix+'collection').textContent=status;
 card.setAttribute('aria-label',cfg.name+', '+status+', zobrazit obrázek');
 card.disabled=busy;
 card.classList.toggle('book-clue',needs);card.classList.toggle('active',targetCharacter(current)===id);
}
function renderUI(){
 const id=targetCharacter(current),s=id?state[id]:null;
 const caught=Object.values(state).filter(s=>s.caught).length,returned=Object.values(state).filter(s=>s.returned).length;
 $('total').textContent=caught+'/'+Object.keys(CHARACTER).length+' chyceno · '+returned+'/'+Object.keys(CHARACTER).length+' vráceno';for(const id of Object.keys(CHARACTER))renderCard(id);
 $('catch').hidden=!(ready&&isHideout(current)&&s&&!s.caught&&!busy&&models[id]?.mixer);
 $('return').hidden=!(ready&&isBook(current)&&s?.caught&&!s.returned&&!busy&&models[id]?.returnGltf&&anchors[current]?.group.visible);
 $('catch').textContent=id==='wolf'?'Chytit vlka':id==='nautilus'?'Chytit Nautilus':id==='prince'?'Chytit Malého prince':'Chytit Doriana';
 $('reset').disabled=busy||!ready||caught===0;
 for(const n of ['find','book','findWolf','wolfBook','findNautilus','nautilusBook','findPrince','princeBook','lose'])$(n).disabled=busy||!ready;
 document.body.classList.toggle('animating',busy);
 if(caughtStorageProblem){$('warning').hidden=false;$('warning').textContent='Prohlížeč nepovolil ukládání; pokrok nemusí přežít zavření stránky.'}
 if(busy||!ready)return;
 if(errorMessage){report(errorMessage);return}
 if(returned===Object.keys(CHARACTER).length){report('Všechny čtyři postavy jsou zpět ve svých knihách. Hotovo!');return}
 if(id){
  if(isHideout(current)){
   if(s.returned)report(id==='wolf'?'Vlk už je zpět ve své knize.':id==='nautilus'?'Nautilus už je zpět ve své knize.':id==='prince'?'Malý princ už je zpět ve své knize.':'Dorian už je zpět ve svém obraze.');
   else if(s.caught)report('Postavu už máš. Najdi správnou obálku.');
   else report(id==='wolf'?'Vlčí stopy nalezeny! Chyť vlka do sbírky.':id==='nautilus'?'Nautilus nalezen! Chyť ponorku do sbírky.':id==='prince'?'Liška nalezena! Chyť Malého prince do sbírky.':'Dorian nalezen! Chyť ho do sbírky.');
  }else if(isBook(current))report(s.returned?'Tato postava už je vrácena.':s.caught?'Správná kniha. Stiskni Vrátit.':id==='wolf'?'Nejprve najdi vlčí stopy a chyť vlka.':id==='nautilus'?'Nejprve najdi námořní mapu a chyť Nautilus.':id==='prince'?'Nejprve najdi lišku a chyť Malého prince.':'Nejprve najdi a chyť Doriana.');
 }else if(Object.values(state).some(s=>s.caught&&!s.returned))report('Najdi správnou obálku podle své sbírky, nebo hledej další postavu.');
 else report('Namiř kameru na Dorianův obraz, vlčí stopy, námořní mapu nebo obrázek lišky.');
}
function restoreClues(){for(const [i,p] of Object.entries(restoredPlanes)){
 const s=state[targetCharacter(Number(i))];p.visible=s.caught;p.material.opacity=s.caught?1:0;
 if(['nautilus','prince'].includes(targetCharacter(Number(i)))){
  const index=Number(i),id=targetCharacter(index);
  // The clue is portrait-shaped but the printed map is landscape. Fit the
  // complete photographed cover instead of cropping its title and author.
  const ratio=CHARACTER[id].coverRatio,fit=Math.min(1,HIDEOUT_RATIOS[index]/ratio);
  p.scale.setScalar(fit);p.position.y=0;
  if(mode==='demo'&&current===index&&s.caught){
   const screenTop=gameTop()+6;
   const hudTop=$('hud').getBoundingClientRect().top-6;
   const h=2*4.78*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/anchors[index].group.scale.x;
   const center=(screenTop+Math.max(screenTop+48,hudTop))/2;
   p.scale.setScalar(Math.min(fit,Math.max(48,hudTop-screenTop)*h/view.clientHeight/ratio));
   p.position.y=(.5-center/view.clientHeight)*h;
  }
 }
}}
function hideModels(){for(const m of Object.values(models))m.holder.visible=false}
function attachModel(){
 hideModels();if(!isHideout(current))return;
 const id=targetCharacter(current),m=models[id],parent=anchors[current]?.group;if(!parent||!m?.mixer)return;
 parent.add(m.holder);m.holder.quaternion.identity();m.holder.visible=!state[id].caught;m.mixer.stopAllAction();
 if(id==='dorian'){
  m.holder.position.set(0,-HIDEOUT_RATIOS[current]/2,.105);m.holder.scale.setScalar(.86*(mode==='demo'?.89:1));
  m.root.visible=true;m.root.position.set(0,0,0);m.root.scale.setScalar(1);m.root.rotation.set(0,-28*Math.PI/180,0);
  m.actions.Idle.reset().setLoop(THREE.LoopRepeat,Infinity).play();
 }else if(id==='nautilus'){
  // Keep the 5.3-unit submarine in frame even when the phone is very close
  // to the printed clue. The model rises from the marker and faces the viewer.
  parent.updateWorldMatrix(true,false);camera.updateMatrixWorld(true);
  const cp=camera.getWorldPosition(new THREE.Vector3()),cq=camera.getWorldQuaternion(new THREE.Quaternion());
  const anchorScale=Math.max(.0001,parent.getWorldScale(new THREE.Vector3()).x);
  const distance=Math.max(.10,parent.getWorldPosition(new THREE.Vector3()).sub(cp).dot(camera.getWorldDirection(new THREE.Vector3())))/anchorScale;
  const hTan=1/Math.abs(camera.projectionMatrix.elements[0]),vTan=1/Math.abs(camera.projectionMatrix.elements[5]);
  const scale=Math.min(.175,distance*.15,2*distance*hTan/6.65,2*distance*vTan/4.15);
  // The demo's additional simulation buttons take up more of a phone screen
  // than the live HUD. Lift the model above those controls without changing
  // the calibrated, marker-relative pose used by the real camera.
  let lift=.09;
  if(mode==='demo'){
   const screenTop=gameTop();
   const hudTop=$('hud').getBoundingClientRect().top-($('catch').hidden?48:0);
   const screenY=(screenTop+Math.max(screenTop+72,hudTop))/2;
   lift=Math.max(lift,(.5-screenY/view.clientHeight)*2*distance*vTan);
  }
  m.holder.position.set(0,lift,.075);m.holder.scale.setScalar(Math.max(.02,scale));
  m.holder.quaternion.copy(parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(cq).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),1.06)));
  if(m.holder.visible){const entry=m.actions.Hunt_Entrance;entry.reset().setLoop(THREE.LoopOnce,1);entry.clampWhenFinished=true;entry.play();m.hunting=true;}
 }else if(id==='prince'){
  parent.updateWorldMatrix(true,false);camera.updateMatrixWorld(true);
  const cp=camera.getWorldPosition(new THREE.Vector3()),cq=camera.getWorldQuaternion(new THREE.Quaternion()),camQ=parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(cq);
  const anchorScale=Math.max(.0001,parent.getWorldScale(new THREE.Vector3()).x),d=Math.max(.12,parent.getWorldPosition(new THREE.Vector3()).sub(cp).dot(camera.getWorldDirection(new THREE.Vector3())))/anchorScale;
  const hTan=1/Math.abs(camera.projectionMatrix.elements[0]),vTan=1/Math.abs(camera.projectionMatrix.elements[5]);
  // The model is screen-facing and centred in the unobstructed space above
  // the HUD, in both camera AND demo mode. This avoids hiding half the pair
  // behind the inventory on short phones and accounts for close/off-axis scans.
  const projected=parent.getWorldPosition(new THREE.Vector3()).project(camera),anchorY=(1-projected.y)*view.clientHeight/2,anchorX=(1+projected.x)*view.clientWidth/2;
  const screenTop=gameTop()+8,
    hudTop=$('hud').getBoundingClientRect().top-($('catch').hidden?54:0)-8;
  const top=Math.max(0,screenTop),bottom=Math.max(top+82,hudTop);
  const screenY=(top+bottom)/2+7,lift=(anchorY-screenY)*2*d*vTan/view.clientHeight,limit=(bottom-top)*2*d*vTan/view.clientHeight;
  const scale=Math.max(.025,Math.min(.48,d*.30,2*d*hTan/2.65,limit/2.70));
  const halfWidth=scale*1.36*view.clientWidth/(2*d*hTan),safeX=Math.min(view.clientWidth-halfWidth-8,Math.max(halfWidth+8,anchorX));
  const shiftX=(safeX-anchorX)*2*d*hTan/view.clientWidth;
  m.holder.position.set(0,0,.065);m.holder.position.add(new THREE.Vector3(shiftX,lift-.97*scale,0).applyQuaternion(camQ));
  m.holder.scale.setScalar(scale);m.holder.quaternion.copy(camQ.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-.16)));
  if(m.holder.visible){const entry=m.actions.Hunt_Entrance;entry.reset().setLoop(THREE.LoopOnce,1);entry.clampWhenFinished=true;entry.play();m.hunting=true;}
  m.mixer.update(0);applyPrinceVisibility(m.princeRig);
 }else{
  m.collar.visible=false;
  if(mode==='demo'){m.holder.position.set(0,.12,.12);m.holder.scale.setScalar(.39);m.holder.rotation.set(.10,-Math.PI/4,0)}
  else{
   // The printed trail lies on the floor. Model Y is the marker normal (Z),
   // not its printed vertical axis. Rotate toward the phone in the plane.
   parent.updateWorldMatrix(true,false);camera.updateMatrixWorld(true);
   const cp=camera.getWorldPosition(new THREE.Vector3()),cam=parent.worldToLocal(cp.clone());
   const yaw=Math.hypot(cam.x,cam.y)>.07?Math.atan2(cam.x,-cam.y)-Math.PI/4:-.72;
   const projectedDistance=Math.max(.15,parent.getWorldPosition(new THREE.Vector3()).sub(cp).dot(camera.getWorldDirection(new THREE.Vector3()))),
     anchorScale=Math.max(.0001,parent.getWorldScale(new THREE.Vector3()).x),localDistance=projectedDistance/anchorScale,
     hTan=1/Math.abs(camera.projectionMatrix.elements[0]),vTan=1/Math.abs(camera.projectionMatrix.elements[5]);
   // Close scans must not put the wolf's head inside the camera. Bound its
   // apparent width/height and depth using the calibrated camera projection.
   const scale=Math.min(.48,localDistance*.30,2*localDistance*hTan/3.15,2*localDistance*vTan/3.0);
   m.holder.position.set(0,.035,.025);m.holder.scale.setScalar(Math.max(.035,scale));
   const groundQ=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw));
   const screenQ=parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(camera.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.PI/4));
   // With a nearly overhead scan, the magical character emerges upright
   // toward the screen instead of showing only the top of its back.
   const overhead=ease((Math.abs(cam.z)/Math.max(.001,cam.length())-.68)/.29);
   m.holder.quaternion.copy(groundQ).slerp(screenQ,overhead);
  }
  if(m.holder.visible){const entry=m.actions.Hunt_Entrance;
   entry.reset().setLoop(THREE.LoopOnce,1);entry.clampWhenFinished=true;entry.play();
   m.hunting=true;
  }
 }
}
function markTarget(i){
 if(disposed||busy)return;current=i;errorMessage='';attachModel();restoreClues();renderUI();
}
function loadImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Nelze načíst obrázek '+url));img.src=url})}
async function loadAssets(){
 const loader=new GLTFLoader();
 // Preload each approved model once; Nautilus uses one shared mesh for all three phases.
 const [dorian,db,di,paper,wolf,wb,wi,nautilus,ni,prince,pi,pblank]=await Promise.all([
  loader.loadAsync(CHARACTER.dorian.catchModel),loader.loadAsync(CHARACTER.dorian.returnModel),loadImage(CHARACTER.dorian.cover),loadImage(D+'antique-page.png'),
  loader.loadAsync(CHARACTER.wolf.catchModel),loader.loadAsync(CHARACTER.wolf.returnModel),loadImage(CHARACTER.wolf.cover),loader.loadAsync(CHARACTER.nautilus.catchModel),loadImage(CHARACTER.nautilus.cover),
  loader.loadAsync(CHARACTER.prince.catchModel),loadImage(CHARACTER.prince.cover),loadImage(CHARACTER.prince.blankCover)]);
 // The Nautilus is a rigid articulated model, not skinned. Clone the node
 // hierarchy for the return stage while sharing immutable geometry/materials.
 const nb={...nautilus,scene:nautilus.scene.clone(true)},pb={...prince,scene:prince.scene.clone(true)};
 for(const [id,gltf,book,image] of [['dorian',dorian,db,di],['wolf',wolf,wb,wi],['nautilus',nautilus,nb,ni],['prince',prince,pb,pi]]){
  const cfg=CHARACTER[id],holder=new THREE.Group();holder.add(gltf.scene);scene.add(holder);holder.visible=false;
  gltf.scene.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  const mixer=new THREE.AnimationMixer(gltf.scene),actions=Object.fromEntries(gltf.animations.map(c=>[c.name,mixer.clipAction(c)]));
  const root=id==='dorian'?(gltf.scene.getObjectByName('DorianARcharacter')||gltf.scene.children[0]):id==='nautilus'?gltf.scene.getObjectByName('Nautilus_Root'):gltf.scene;
  const collar=id==='wolf'?gltf.scene.getObjectByName('Wolf_Collar'):null,peri=id==='nautilus'?gltf.scene.getObjectByName('Periscope_Pivot'):null;
  if(!actions.Idle||!actions.Catch||!root||!book.animations.some(c=>c.name===(id==='wolf'?'ReturnLeap':id==='nautilus'?'Idle':id==='prince'?'Catch':'Return'))||(id==='wolf'&&(!collar||!actions.Hunt_Entrance))||(id==='nautilus'&&(!peri||!actions.Hunt_Entrance))||(id==='prince'&&!actions.Hunt_Entrance))throw Error('Chybí animace postavy '+cfg.name);
  if(collar)collar.visible=false;
  const m=models[id]={holder,root,mixer,actions,returnGltf:book,coverImage:image,collar,peri,hunting:false,pageImage:id==='dorian'?paper:null,blankCoverImage:id==='prince'?pblank:null,princeRig:id==='prince'?princeNodes(holder):null};
  if(id==='wolf'||id==='nautilus'||id==='prince')mixer.addEventListener('finished',e=>{if(m.hunting&&e.action===actions.Hunt_Entrance){m.hunting=false;actions.Hunt_Entrance.stop();actions.Idle.reset().setLoop(THREE.LoopRepeat,Infinity).play()}});
  const texture=new THREE.Texture(image);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
  for(const i of cfg.hideouts){const plane=new THREE.Mesh(new THREE.PlaneGeometry(1,cfg.coverRatio),new THREE.MeshBasicMaterial({map:texture,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));plane.position.z=.006;plane.visible=false;anchors[i].group.add(plane);restoredPlanes[i]=plane}
 }
 wolfAudio=new Audio(W+'Wolf_catch_sound.mp3');wolfAudio.preload='auto';
 restoreClues();
}
function lights(){scene.add(new THREE.HemisphereLight(0xffebd0,0x899498,1.03));const key=new THREE.DirectionalLight(0xfff0d7,1.48);key.position.set(-3,4,5);scene.add(key);const fill=new THREE.DirectionalLight(0xd7e3ef,.40);fill.position.set(3,2,4);scene.add(fill);const rim=new THREE.DirectionalLight(0xffcb8b,.65);rim.position.set(2,3,-4);scene.add(rim)}
function configureRenderer(){quality=new AdaptiveQuality(renderer,devicePixelRatio);sceneDrawn=true;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.setClearColor(0,0);renderer.domElement.style.zIndex='1'}
function tick(t){
 if(disposed)return;const dt=lastTime?Math.min((t-lastTime)/1000,.1):0;lastTime=t;quality?.observe(t,busy,document.hidden);
 if(!busy&&!document.hidden){
  if(isHideout(current)){const id=targetCharacter(current);if(!state[id].caught){models[id]?.mixer.update(dt);if(id==='prince'&&models[id]?.princeRig)applyPrinceVisibility(models[id].princeRig)}renderer.render(scene,camera);sceneDrawn=true}
  else if(sceneDrawn){renderer.clear();sceneDrawn=false}
 }
 animFrame=requestAnimationFrame(tick);
}
function resizeDemo(){
 if(mode!=='demo'||!renderer)return;renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();
 const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),h=2*4.78*tan,w=h*camera.aspect,dims=ratio=>Math.min(w,h/ratio);
 for(const i of Object.keys(HIDEOUT_RATIOS).map(Number)){const a=anchors[i]?.group;if(!a)continue;const s=dims(HIDEOUT_RATIOS[i]);a.scale.setScalar(s);a.position.set(0,0,0)}
 const bw=Math.min(w,h*864/1536);for(const [id,f] of [['dorian',.70],['wolf',.90],['nautilus',.94],['prince',.96]]){const cfg=CHARACTER[id],book=anchors[cfg.book]?.group;if(book){book.scale.setScalar(id==='nautilus'||id==='prince'?dims(cfg.coverRatio)*.96:bw*f);book.position.set(0,id==='dorian'?.01:id==='wolf'?-.035:0,0)}}
}
function showHUD(){stage('game');$('simulate').hidden=mode!=='demo';report('Načítám postavy a animace…');renderUI()}
function readyMode(m){mode=m;disposed=false;ready=false;readState();$('warning').hidden=true;current=null;busy=false;lastTime=0;errorMessage='';trackingGate=null;animationPhase='scan';animationMs=0;animationCharacter=null;showHUD()}
async function startDemo(){
 readyMode('demo');scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.035,50);camera.position.set(0,0,4.78);camera.lookAt(0,0,0);
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});configureRenderer();view.append(renderer.domElement);
 plate=document.createElement('img');plate.className='demo-photo demo-plate';plate.alt='';plate.src=D+'demo-table.jpg';plate.hidden=true;view.prepend(plate);
 photo=document.createElement('img');photo.className='demo-photo';photo.alt='';photo.hidden=true;view.insertBefore(photo,renderer.domElement);
 anchors=Array.from({length:TARGET_COUNT},(_,i)=>i).map(()=>{const group=new THREE.Group();group.visible=false;scene.add(group);return{group,visible:false}});
 resizeDemo();addEventListener('resize',resizeDemo);lights();await loadAssets();ready=true;tick(performance.now());renderUI();
}
async function startCamera(){
 if(!cameraVideo||!cameraStream?.getVideoTracks().some(t=>t.readyState==='live'))throw Error('Kamera není aktivní. Povolte ji znovu.');
 readyMode('camera');const {MindARThree}=await import('./vendor/mindar/mindar-image-three.prod.js');
 const src='./assets/targets.mind?v=dorian-clean-1';const res=await fetch(src);if(!res.ok)throw Error('Nelze načíst obrázkové cíle.');
 ar=new MindARThree({container:view,imageTargetSrc:src,maxTrack:1,uiLoading:'no',uiScanning:'no',uiError:'no'});
 ({scene,camera,renderer}=ar);configureRenderer();anchors=Array.from({length:TARGET_COUNT},(_,i)=>i).map(i=>ar.addAnchor(i));
 anchors.forEach((a,i)=>{a.onTargetFound=()=>markTarget(i);a.onTargetLost=()=>{if(current===i)markTarget(null)}});
 lights();await loadAssets();report('Připravuji rozpoznávání obrázků…');
 // Reuse the already playing video rather than starting another stream.
 // MindAR is vendored at a fixed version; its start() invokes _startVideo()
 // before _startAR(), so provide the existing element for its calibration.
 ar._startVideo=async()=>{
  if(!cameraVideo||!cameraStream?.getVideoTracks().some(t=>t.readyState==='live'))throw Error('Kamera byla odpojena.');
  await cameraVideo.play();
  ar.video=cameraVideo;cameraVideo.classList.remove('preview-camera');
  cameraVideo.setAttribute('width',cameraVideo.videoWidth);cameraVideo.setAttribute('height',cameraVideo.videoHeight);
 };
 await ar.start();
 trackingGate=new TrackingGate(ar.controller,ar.video);renderer.domElement.style.zIndex='1';ar.video.style.zIndex='0';
 if(ar.cssRenderer?.domElement)ar.cssRenderer.domElement.style.pointerEvents='none';
 ready=true;tick(performance.now());renderUI();
}
let simulateToken=0;
async function simulate(i){
 if(mode!=='demo'||busy||!ready||clueCharacter)return;const token=++simulateToken;anchors.forEach((a,j)=>{a.visible=a.group.visible=i===j});
 view.classList.toggle('wolf-book-scene',i===CHARACTER.wolf.book);view.classList.toggle('nautilus-book-scene',i===CHARACTER.nautilus.book);view.classList.toggle('prince-book-scene',i===CHARACTER.prince.book);
 if(i===null){photo.hidden=true;plate.hidden=true;markTarget(null);return}
 photo.hidden=false;photo.style.opacity='1';plate.hidden=i!==CHARACTER.dorian.book;photo.src=TARGET_PHOTO[i];
 try{await photo.decode();if(token===simulateToken&&!busy)markTarget(i)}catch{if(token===simulateToken){errorMessage='Nelze načíst referenční obrázek.';report(errorMessage)}}
}
async function catchCharacter(){
 const id=targetCharacter(current),m=models[id];if(!ready||busy||clueCharacter||!isHideout(current)||!id||state[id].caught||!m?.mixer)return;
 const which=current,restorePlane=restoredPlanes[which];
 busy=true;errorMessage='';animationPhase='catch';animationCharacter=id;animationMs=0;report(id==='wolf'?'Chytám vlka…':id==='nautilus'?'Chytám Nautilus…':id==='prince'?'Chytám Malého prince…':'Chytám Doriana…');renderUI();view.classList.toggle('prince-catching',id==='prince');pauseTracking();m.hunting=false;
 const onCollected=()=>{state[id].caught=true;saveState(id)},onFrame=ms=>{animationMs=ms};
 try{
  if(id==='dorian')await playDorianCatch({THREE,scene,camera,holder:m.holder,mixer:m.mixer,root:m.root,clip:m.actions.Catch.getClip(),restorePlane,quality:qualitySettings,renderFrame:renderAnimationFrame,onFrame,onCollected});
  else if(id==='wolf')await playWolfCatch({scene,camera,holder:m.holder,mixer:m.mixer,clip:m.actions.Catch.getClip(),collar:m.collar,audio:wolfAudio,quality:qualitySettings,renderFrame:renderAnimationFrame,onFrame,onCollected});
  else if(id==='prince')await playPrinceCatch({scene,camera,holder:m.holder,mixer:m.mixer,clip:m.actions.Catch.getClip(),clueImage:CHARACTER.prince.cover,quality:qualitySettings,renderFrame:renderAnimationFrame,onFrame,onCollected});
  else await playNautilusCatch({scene,camera,holder:m.holder,root:m.root,peri:m.peri,mixer:m.mixer,clip:m.actions.Catch.getClip(),quality:qualitySettings,renderFrame:renderAnimationFrame,onFrame,onCollected});
 }catch(e){console.error(e);errorMessage='Chycení se nezdařilo. Zkus to znovu.'}
 finally{view.classList.remove('prince-catching');m.holder.visible=false;restoreClues();await resumeTracking();busy=false;animationPhase='scan';if(!state[id].caught)attachModel();renderUI()}
}
async function returnToBook(id){
 const cfg=CHARACTER[id],m=models[id];if(!ready||busy||clueCharacter||current!==cfg.book||!state[id].caught||state[id].returned||!m?.returnGltf||!anchors[cfg.book]?.group.visible)return;
 busy=true;errorMessage='';animationPhase='return';animationCharacter=id;animationMs=0;report(id==='wolf'?'Vlk se vrací do knihy…':id==='nautilus'?'Nautilus se vrací do knihy…':id==='prince'?'Malý princ se vrací na svou planetku…':'Dorian se vrací do obrazu…');renderUI();pauseTracking();hideModels();
 const onReturned=()=>{state[id].returned=true;saveState(id)},onFrame=ms=>{animationMs=ms;if(mode==='demo'){const t=ms/1000;photo.style.opacity=String(1-ease((t-.05)/.33)*(1-ease((t-6.28)/.42)))}};
 try{
  if(id==='dorian')await playDorianReturn({THREE,scene,camera,anchorGroup:anchors[cfg.book].group,gltf:m.returnGltf,pageImage:m.pageImage,quality:qualitySettings,renderFrame:renderAnimationFrame,onFrame,onReturned});
  else if(id==='wolf')await playWolfReturn({scene,camera,anchorGroup:anchors[cfg.book].group,gltf:m.returnGltf,coverImage:m.coverImage,getParticles:()=>qualitySettings()?.particles??1,renderFrame:renderAnimationFrame,onFrame,onReturned});
  else if(id==='prince')await playPrinceReturn({scene,camera,anchorGroup:anchors[cfg.book].group,gltf:m.returnGltf,coverImage:m.coverImage,blankImage:m.blankCoverImage,getParticles:()=>qualitySettings()?.particles??1,renderFrame:renderAnimationFrame,onFrame,onReturned});
  else await playNautilusReturn({scene,camera,anchorGroup:anchors[cfg.book].group,gltf:m.returnGltf,coverImage:m.coverImage,getParticles:()=>qualitySettings()?.particles??1,renderFrame:renderAnimationFrame,onFrame,onReturned});
 }catch(e){console.error(e);errorMessage='Návrat se nezdařil. Naskenuj obálku znovu.'}
 finally{if(photo)photo.style.opacity='1';await resumeTracking();busy=false;animationPhase='scan';renderUI()}
}
function stop(){
 disposed=true;ready=false;cancelAnimationFrame(animFrame);removeEventListener('resize',resizeDemo);trackingGate?.dispose();trackingGate=null;quality=null;
 if(ar){try{ar.stop()}catch{}try{ar.video?.srcObject?.getTracks().forEach(t=>t.stop())}catch{}}
 releaseCamera();
 wolfAudio?.pause();renderer?.dispose();scene?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m?.dispose())}});
 view.replaceChildren();view.classList.remove('wolf-book-scene','nautilus-book-scene','prince-book-scene','prince-catching');ar=null;renderer=null;scene=null;camera=null;models={};anchors=[];restoredPlanes={};photo=null;plate=null;mode=null;busy=false;current=null;
 document.body.classList.remove('animating');stage('welcome');$('start').disabled=false;$('demo').disabled=false;$('story-next').disabled=false;$('guide-next').disabled=false;$('tutorial-start').disabled=false;
}
async function start(which){
 if(startingGame||requestingCamera||mode)return;
 if(which==='camera'&&document.body.dataset.stage!=='instructions')return;
 if(which==='demo'&&(!demoEnabled||document.body.dataset.stage!=='welcome'))return;
 startingGame=true;$('start').disabled=true;$('demo').disabled=true;$('story-next').disabled=true;$('guide-next').disabled=true;$('tutorial-start').disabled=true;introError('');
 try{await(which==='camera'?startCamera():startDemo())}
 catch(e){console.error(e);stop();introError(which==='camera'?cameraError(e):'Nepodařilo se spustit simulaci. '+(e?.message||'Zkus jiný prohlížeč.'))}
 finally{startingGame=false}
}
$('start').onclick=requestCamera;
$('story-next').onclick=()=>{if(document.body.dataset.stage==='story')stage('guide')};
$('guide-next').onclick=()=>{if(document.body.dataset.stage==='guide')stage('instructions')};
$('tutorial-start').onclick=()=>start('camera');$('demo').onclick=()=>start('demo');
$('find').onclick=()=>simulate(CHARACTER.dorian.hideouts[0]);$('book').onclick=()=>simulate(CHARACTER.dorian.book);$('findWolf').onclick=()=>simulate(CHARACTER.wolf.hideouts[0]);$('wolfBook').onclick=()=>simulate(CHARACTER.wolf.book);$('findNautilus').onclick=()=>simulate(CHARACTER.nautilus.hideouts[0]);$('nautilusBook').onclick=()=>simulate(CHARACTER.nautilus.book);$('findPrince').onclick=()=>simulate(CHARACTER.prince.hideouts[0]);$('princeBook').onclick=()=>simulate(CHARACTER.prince.book);$('lose').onclick=()=>simulate(null);
$('catch').onclick=catchCharacter;$('return').onclick=()=>{const id=targetCharacter(current);if(id)void returnToBook(id)};
for(const id of Object.keys(CHARACTER))$('card-'+id).onclick=()=>showClue(id);
$('clue-close').onclick=()=>closeClue();
$('character-clue').addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();closeClue()}
 else if(e.key==='Tab'){e.preventDefault();$('clue-close').focus()}
});
$('reset').onclick=()=>{if(ready&&!busy&&!clueCharacter&&confirm('Vymazat pokrok všech čtyř postav v této hře?')){state=blankAll();errorMessage='';for(const id of Object.keys(CHARACTER))saveState(id);restoreClues();attachModel();renderUI()}};
$('demo').hidden=!demoEnabled;
$('start').disabled=false;$('demo').disabled=false;
