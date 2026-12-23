import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './assets/dorian/capture-effect.js?v=mobile-1';
import './assets/dorian/return-effect.js?v=mobile-1';
import { playDorianCatch } from './assets/dorian/catch-runtime.js?v=mobile-1';
import { playDorianReturn } from './assets/dorian/return-runtime.js?v=mobile-1';
import { AdaptiveQuality, TrackingGate } from './assets/dorian/performance.js?v=mobile-1';

const $=id=>document.getElementById(id);
const ASSETS='./assets/dorian/';
// Preserve the working Test 2 collection and its isolated demo collection.
const KEY='nok-2027-dorian-test-2';
const HIDEOUT_RATIOS={0:560/438,2:1.5};
const isHideout=i=>i===0||i===2;
const BOOK_RATIO=950/620;
const BOOK_COVER=ASSETS+'book-target.png';
const BASE_SCALE=.86;
const view=$('view');
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
let mode=null,current=null,busy=false,ready=false,ar=null,renderer=null,camera=null,scene=null;
let holder=null,root=null,mixer=null,actions={},returnGltf=null,pageImage=null,anchors=[],restoredPlanes={};
let photo=null,plate=null,animFrame=0,lastTime=0,disposed=false,caughtStorageProblem=false,storageKey=KEY;
let state={caught:false,returned:false},errorMessage='';
let trackingGate=null,quality=null,sceneDrawn=true,animationPhase='scan',animationMs=0;
const currentQuality=()=>quality?.settings;
function renderAnimationFrame(){renderer.render(scene,camera);sceneDrawn=true}
// Opt-in, local-only diagnostic snapshots for device testing. No telemetry.
if(new URLSearchParams(location.search).get('debug')==='perf'){
  window.nokDorianDebug=()=>({mode,current,busy,ready,phase:animationPhase,ms:animationMs,
    quality:quality?.level,fps:quality?.fps,renderPixelRatio:renderer?.getPixelRatio(),
    trackerPhase:trackingGate?.phase||'none',trackerRunning:!!ar?.controller?.processingVideo,
    cameraPlaying:!!ar?.video&&!ar.video.paused,triangles:renderer?.info.render.triangles,
    clueVisible:isHideout(current)&&!!anchors[current]?.group.visible&&!!restoredPlanes[current]?.visible,
    clueImage:isHideout(current)?restoredPlanes[current]?.material.map?.image?.src:null,
    saved:{...state},error:errorMessage});
}
function pauseTracking(){if(mode==='camera')trackingGate?.pause()}
async function resumeTracking(){
  if(mode!=='camera'||!trackingGate)return;
  // The animation used the last valid tracked pose. Reacquire from the live
  // image before showing another anchored object rather than using a stale pose.
  try{
    await trackingGate.resume(()=>{
      for(const a of anchors){a.visible=false;a.group.visible=false}
      current=null;
    });
  }catch(e){console.error(e);errorMessage='Sledování se nepodařilo obnovit. Spusť kameru znovu.'}
}

function readState(){try{const raw=JSON.parse(localStorage.getItem(storageKey));state={caught:!!(raw?.caught||raw?.returned),returned:!!raw?.returned}}catch{state={caught:false,returned:false};caughtStorageProblem=true}}
function saveState(){try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{caughtStorageProblem=true}renderUI()}
function report(text){$('status').textContent=text}
function renderUI(){
  $('collection').textContent=state.returned?'1/1 · Vrácen do knihy':state.caught?'1/1 · Chycen, čeká na návrat':'0/1 · Ještě nenalezen';
  $('catch').hidden=!(ready&&isHideout(current)&&!state.caught&&!busy&&mixer);
  $('reset').disabled=busy||!ready;$('exit').disabled=busy;
  for(const name of ['find','book','lose'])$(name).disabled=busy||!ready;
  const needsBook=state.caught&&!state.returned;
  const collectionImage=$('collection-image');
  const nextImage=state.caught?BOOK_COVER:ASSETS+'empty-portrait.jpg';
  if(collectionImage.getAttribute('src')!==nextImage)collectionImage.src=nextImage;
  collectionImage.alt=state.caught?'Obálka knihy Obraz Doriana Graye':'';
  $('inventory').classList.toggle('book-clue',needsBook);
  $('inventory-label').textContent=needsBook?'Najdi tuto knihu':'Moje sbírka';
  $('book-clue-title').hidden=!needsBook;
  document.body.classList.toggle('animating',busy);
  if(caughtStorageProblem){$('warning').hidden=false;$('warning').textContent='Prohlížeč nepovolil ukládání; pokrok nemusí přežít zavření stránky.'}
  if(busy||!ready)return;
  if(errorMessage){report(errorMessage);return}
  if(state.returned)report('Dorian je zpět ve svém obraze. Hotovo!');
  else if(isHideout(current))report(state.caught?'Doriana už máš. Najdi správnou obálku.':'Dorian nalezen! Chyť ho do sbírky.');
  else if(current===1)report(state.caught?'Správná kniha. Přidrž záběr…':'Nejprve najdi a chyť Doriana.');
  else report(state.caught?'Hledej obálku knihy Obraz Doriana Graye.':'Namiř kameru na obrázek Doriana.');
}
function restorePortraits(){
  for(const plane of Object.values(restoredPlanes)){plane.visible=state.caught;plane.material.opacity=state.caught?1:0}
}
function attachModel(){
  if(!holder||!mixer)return;
  if(!isHideout(current)){holder.visible=false;return}
  const parent=anchors[current]?.group;
  if(!parent)return;
  parent.add(holder);
  holder.position.set(0,-HIDEOUT_RATIOS[current]/2,.105);
  holder.quaternion.identity();holder.scale.setScalar(BASE_SCALE*(mode==="demo"?.89:1));
  holder.visible=!state.caught;
  mixer.stopAllAction();root.visible=true;root.position.set(0,0,0);root.scale.setScalar(1);
  root.rotation.set(0,-28*Math.PI/180,0);
  actions.Idle.reset().setLoop(THREE.LoopRepeat,Infinity).play();
}
function markTarget(i){
  if(disposed)return;current=i;errorMessage='';
  if(!busy){attachModel();restorePortraits()}
  renderUI();
  if(ready&&i===1&&state.caught&&!state.returned&&!busy)void returnToBook();
}
function loadImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Nelze načíst obrázek '+url));img.src=url})}
async function loadAssets(){
  const loader=new GLTFLoader();
  // Load both animated models before enabling scan actions.
  const [gltf,book,image,paper]=await Promise.all([
    loader.loadAsync(ASSETS+'Dorian_Catch_C.glb'),
    loader.loadAsync(ASSETS+'Dorian_Return_C.glb'),
    loadImage(BOOK_COVER),
    loadImage(ASSETS+'antique-page.png')
  ]);
  returnGltf=book;pageImage=paper;
  if(!book.animations.some(c=>c.name==='Return'&&Math.abs(c.duration-7)<.05))throw Error('Chybí animace návratu.');
  root=gltf.scene.getObjectByName('DorianARcharacter')||gltf.scene.children[0];
  holder=new THREE.Group();holder.add(gltf.scene);scene.add(holder);holder.visible=false;
  gltf.scene.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  mixer=new THREE.AnimationMixer(gltf.scene);
  actions=Object.fromEntries(gltf.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  if(!actions.Idle||!actions.Catch||!root)throw Error('Chybí animace Doriana.');
  const texture=new THREE.Texture(image);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
  // Show the same full, undistorted photographed cover over either hideout.
  for(const i of Object.keys(HIDEOUT_RATIOS)){
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(1,BOOK_RATIO),new THREE.MeshBasicMaterial({map:texture,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    plane.position.z=.006;plane.visible=false;anchors[i].group.add(plane);restoredPlanes[i]=plane;
  }
  restorePortraits();
}
function lights(){
  scene.add(new THREE.HemisphereLight(0xffebd0,0x899498,1.03));
  const key=new THREE.DirectionalLight(0xfff0d7,1.48);key.position.set(-3,4,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0xd7e3ef,.40);fill.position.set(3,2,4);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xffcb8b,.65);rim.position.set(2,3,-4);scene.add(rim);
}
function configureRenderer(){
  quality=new AdaptiveQuality(renderer,devicePixelRatio);sceneDrawn=true;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  renderer.setClearColor(0,0);
  renderer.domElement.style.zIndex='1';
}
function tick(t){
  if(disposed)return;
  const dt=lastTime?Math.min((t-lastTime)/1000,.1):0;lastTime=t;
  quality?.observe(t,busy,document.hidden);
  // A single render per display frame: during cinematics the helpers render
  // immediately after applying their pose. During scanning, skip the empty
  // WebGL scene—the camera is a separate, continuously playing video.
  if(!busy){
    if(isHideout(current)){
      if(!state.caught)mixer?.update(dt);
      renderer.render(scene,camera);sceneDrawn=true;
    }else if(sceneDrawn){renderer.clear();sceneDrawn=false}
  }
  animFrame=requestAnimationFrame(tick);
}
function resizeDemo(){
  if(mode!=='demo'||!renderer)return;
  renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();
  // Demo anchors mirror the printed/photo targets. Positions are normalized to the displayed image.
  const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),h=2*4.78*tan,w=h*camera.aspect;
  const dims=(ratio)=>Math.min(w,h/ratio);
  for(const i of [0,2]){const a=anchors[i]?.group;if(!a)continue;const s=dims(HIDEOUT_RATIOS[i]);a.scale.setScalar(s);a.position.set(0,0,0)}
  // Book covers ~69% of the width and ~62% of the height of the photo.
  const bw=Math.min(w,h*864/1536)*.70,book=anchors[1]?.group;
  if(book){book.scale.setScalar(bw);book.position.set(0,.01,0)}
}
function showHUD(){
  $('intro').hidden=true;$('hud').hidden=false;$('simulate').hidden=mode!=='demo';
  $('mode').textContent=mode==='demo'?'Simulace · bez kamery':'Živá kamera · obrázkové AR';
  report('Načítám Doriana a animace…');renderUI();
}
function readyMode(m){
  mode=m;disposed=false;ready=false;storageKey=KEY+(m==='demo'?':demo':'');readState();
  $('warning').hidden=true;current=null;busy=false;lastTime=0;errorMessage='';trackingGate=null;animationPhase='scan';animationMs=0;showHUD();
}
async function startDemo(){
  readyMode('demo');
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.035,50);camera.position.set(0,0,4.78);camera.lookAt(0,0,0);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});configureRenderer();view.append(renderer.domElement);
  plate=document.createElement('img');plate.className='demo-photo demo-plate';plate.alt='';plate.src=ASSETS+'demo-table.jpg';plate.hidden=true;view.prepend(plate);
  photo=document.createElement('img');photo.className='demo-photo';photo.alt='';photo.hidden=true;view.insertBefore(photo,renderer.domElement);
  anchors=[0,1,2].map(()=>{const group=new THREE.Group();group.visible=false;scene.add(group);return {group,visible:false}});
  resizeDemo();addEventListener('resize',resizeDemo);lights();
  await loadAssets();ready=true;tick(performance.now());renderUI();
}
async function startCamera(){
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Kamera vyžaduje HTTPS a podporovaný prohlížeč.');
  readyMode('camera');
  const {MindARThree}=await import('./vendor/mindar/mindar-image-three.prod.js');
  const src=ASSETS+'targets.mind?v=mobile-1';
  const targetResponse=await fetch(src);if(!targetResponse.ok)throw Error('Nelze načíst obrázkové cíle.');
  ar=new MindARThree({container:view,imageTargetSrc:src,maxTrack:1,uiLoading:'no',uiScanning:'no',uiError:'no'});
  ({scene,camera,renderer}=ar);configureRenderer();
  anchors=[ar.addAnchor(0),ar.addAnchor(1),ar.addAnchor(2)];
  anchors.forEach((a,i)=>{a.onTargetFound=()=>markTarget(i);a.onTargetLost=()=>{if(current===i)markTarget(null)}});
  lights();await loadAssets();
  report('Povol přístup ke kameře a počkej na připravení sledování…');await ar.start();
  trackingGate=new TrackingGate(ar.controller,ar.video);
  renderer.domElement.style.zIndex='1';ar.video.style.zIndex='0';
  if(ar.cssRenderer?.domElement)ar.cssRenderer.domElement.style.pointerEvents='none';
  ready=true;tick(performance.now());renderUI();
  if(current===1&&state.caught&&!state.returned)void returnToBook();
}
let simulateToken=0;
async function simulate(i){
  if(mode!=='demo'||busy||!ready)return;
  const token=++simulateToken;
  anchors.forEach((a,j)=>{a.visible=a.group.visible=i===j});
  if(i===null){photo.hidden=true;plate.hidden=true;markTarget(null);return}
  photo.hidden=false;photo.style.opacity='1';plate.hidden=i!==1;
  photo.src=ASSETS+(i===1?'book-reference.webp':'empty-portrait.jpg');
  try{await photo.decode();if(token===simulateToken&&!busy)markTarget(i)}catch{if(token===simulateToken)report('Nelze načíst referenční obrázek.')}
}
async function catchDorian(){
  if(!ready||busy||!isHideout(current)||state.caught||!mixer)return;
  const which=current,restorePlane=restoredPlanes[which];
  busy=true;errorMessage='';animationPhase='catch';animationMs=0;report('Chytám Doriana…');renderUI();pauseTracking();
  try{
    await playDorianCatch({THREE,scene,camera,holder,mixer,root,clip:actions.Catch.getClip(),restorePlane,quality:currentQuality,renderFrame:renderAnimationFrame,onFrame:ms=>{animationMs=ms},onCollected:()=>{state.caught=true;saveState()}});
  }catch(e){console.error(e);errorMessage='Chycení se nezdařilo. Zkus to znovu.'}
  finally{
    holder.visible=false;restorePortraits();await resumeTracking();
    busy=false;animationPhase='scan';if(!state.caught)attachModel();renderUI();
    if(current===1&&state.caught&&!state.returned)void returnToBook();
  }
}
async function returnToBook(){
  if(!ready||busy||current!==1||!state.caught||state.returned||!returnGltf||!anchors[1]?.group.visible)return;
  busy=true;errorMessage='';animationPhase='return';animationMs=0;report('Dorian se vrací do obrazu…');renderUI();pauseTracking();
  try{
    await playDorianReturn({THREE,scene,camera,anchorGroup:anchors[1].group,gltf:returnGltf,pageImage,quality:currentQuality,renderFrame:renderAnimationFrame,
      onFrame:ms=>{animationMs=ms;if(mode==='demo'){const t=ms/1000;photo.style.opacity=String(1-ease((t-.05)/.33)*(1-ease((t-6.28)/.42)))}},
      onReturned:()=>{state.returned=true;saveState()}
    });
  }catch(e){console.error(e);errorMessage='Návrat se nezdařil. Naskenuj obálku znovu.'}
  finally{if(photo)photo.style.opacity='1';await resumeTracking();busy=false;animationPhase='scan';renderUI()}
}
function stop(){
  disposed=true;ready=false;cancelAnimationFrame(animFrame);removeEventListener('resize',resizeDemo);
  trackingGate?.dispose();trackingGate=null;quality=null;
  if(ar){try{ar.stop()}catch{}try{ar.video?.srcObject?.getTracks().forEach(t=>t.stop())}catch{}}
  renderer?.dispose();scene?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m?.dispose())}});
  view.replaceChildren();ar=null;renderer=null;scene=null;camera=null;mixer=null;holder=null;returnGltf=null;anchors=[];restoredPlanes={};photo=null;plate=null;mode=null;busy=false;current=null;
  document.body.classList.remove('animating');$('intro').hidden=false;$('hud').hidden=true;$('start').disabled=false;$('demo').disabled=false;
}
async function start(which){
  $('start').disabled=true;$('demo').disabled=true;
  try{await(which==='camera'?startCamera():startDemo())}
  catch(e){console.error(e);stop();$('intro').querySelector('.sub').textContent='Nepodařilo se spustit '+(which==='camera'?'kameru':'simulaci')+'. '+(e?.message||'Zkontroluj oprávnění nebo zkus jiný prohlížeč.')}
}
$('start').onclick=()=>start('camera');$('demo').onclick=()=>start('demo');
$('find').onclick=()=>simulate(2);$('book').onclick=()=>simulate(1);$('lose').onclick=()=>simulate(null);
$('catch').onclick=catchDorian;$('exit').onclick=()=>{if(!busy)location.reload()};
$('reset').onclick=()=>{if(ready&&!busy&&confirm('Vymazat pokrok této testovací hry?')){state={caught:false,returned:false};errorMessage='';saveState();restorePortraits();attachModel();renderUI()}};
$('start').disabled=false;$('demo').disabled=false;
