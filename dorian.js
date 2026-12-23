import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const $=id=>document.getElementById(id);
const ASSETS='./assets/dorian/';
const KEY='nok-2027-dorian-test-2';
const BOOK_RATIO=950/620;
const BASE_SCALE=.72;
let mode=null, current=null, busy=false, ar=null, renderer=null, camera=null, scene=null, mixer=null, actions={}, holder=null, root=null, idle=null, anchors=[], photo=null, atlas=null, animFrame=0, lastTime=0, caughtStorageProblem=false, storageKey=KEY, disposed=false;
let state={caught:false,returned:false};
const view=$('view');
const vectors=[[-.5,BOOK_RATIO/2],[.5,BOOK_RATIO/2],[.5,-BOOK_RATIO/2],[-.5,-BOOK_RATIO/2]];

function readState(){try{const raw=JSON.parse(localStorage.getItem(storageKey));state={caught:!!(raw?.caught||raw?.returned),returned:!!raw?.returned}}catch{state={caught:false,returned:false};caughtStorageProblem=true}}
function saveState(){try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{caughtStorageProblem=true}renderUI()}
function report(text){$('status').textContent=text}
function renderUI(){
  $('collection').textContent=state.returned?'1/1 · Vrácen do knihy':state.caught?'1/1 · Chycen, čeká na návrat':'0/1 · Ještě nenalezen';
  $('catch').hidden=!(mode&&current===0&&!state.caught&&!busy&&mixer);
  $('reset').disabled=busy;$('exit').disabled=busy;
  for(const name of ['find','book','lose'])$(name).disabled=busy;
  if(caughtStorageProblem){$('warning').hidden=false;$('warning').textContent='Prohlížeč nepovolil ukládání; pokrok nemusí přežít zavření stránky.'}
  if(busy)return;
  if(state.returned)report('Dorian je zpět ve svém obraze. Hotovo!');
  else if(current===0)report(state.caught?'Doriana už máš. Najdi správnou obálku.':'Dorian nalezen! Chyť ho do sbírky.');
  else if(current===1)report(state.caught?'Správná kniha. Přidrž záběr…':'Nejprve najdi a chyť Doriana.');
  else report(state.caught?'Hledej obálku knihy Obraz Doriana Graye.':'Namiř kameru na obrázek Doriana.');
}
function attachModel(){
  if(!holder)return;
  const parent=mode==='camera'?anchors[0]?.group:scene;
  if(!parent)return;
  parent.add(holder);holder.position.set(0,mode==='camera'?-0.74:0,mode==='camera'?.17:0);
  holder.quaternion.identity();holder.scale.setScalar(mode==='camera'?BASE_SCALE:1);
  holder.visible=current===0&&!state.caught;
  mixer.stopAllAction();idle=actions.Idle;idle.reset().setLoop(THREE.LoopRepeat,Infinity).play();
}
function markTarget(i){
  if(disposed)return;current=i;
  if(holder&&!busy)holder.visible=i===0&&!state.caught;
  renderUI();
  if(i===1&&state.caught&&!state.returned&&!busy)void returnToBook();
}
async function loadModel(){
  const gltf=await new GLTFLoader().loadAsync(ASSETS+'Dorian_Storybook_Catch.glb');
  root=gltf.scene;holder=new THREE.Group();holder.add(root);
  mixer=new THREE.AnimationMixer(root);
  actions=Object.fromEntries(gltf.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  if(!actions.Idle||!actions.Catch)throw new Error('Chybí klipy Idle nebo Catch');
  attachModel();
}
function lights(){
  scene.add(new THREE.HemisphereLight(0xfff2d9,0x69798a,1.05));
  const key=new THREE.DirectionalLight(0xfff3dd,1.65);key.position.set(-2,4,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0xa6c8ff,.55);fill.position.set(4,2,-3);scene.add(fill);
}
function tick(t){
  if(disposed)return;
  const dt=lastTime?Math.min((t-lastTime)/1000,.35):0;lastTime=t;
  mixer?.update(dt);
  renderer.render(scene,camera);
  animFrame=requestAnimationFrame(tick);
}
function resizeDemo(){
  if(mode!=='demo'||!renderer)return;
  renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();
}
function showHUD(){
  $('intro').hidden=true;$('hud').hidden=false;$('simulate').hidden=mode!=='demo';
  $('mode').textContent=mode==='demo'?'Simulace · bez kamery':'Živá kamera · obrázkové AR';
  report('Načítám Doriana a animace…');
}
function readyMode(m){
  mode=m;disposed=false;storageKey=KEY+(m==='demo'?':demo':'');readState();
  $('warning').hidden=true;current=null;busy=false;lastTime=0;showHUD();
}
async function startDemo(){
  readyMode('demo');
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,.66,7.3);camera.lookAt(0,.66,0);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));view.append(renderer.domElement);
  photo=document.createElement('img');photo.className='demo-photo';photo.alt='';photo.hidden=true;view.prepend(photo);
  resizeDemo();addEventListener('resize',resizeDemo);lights();
  await Promise.all([loadModel(),DorianReturn.loadAtlas(ASSETS+'Dorian_Return_Atlas.png').then(a=>atlas=a)]);
  tick(performance.now());renderUI();
}
async function startCamera(){
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('Kamera vyžaduje HTTPS a podporovaný prohlížeč.');
  readyMode('camera');
  const {MindARThree}=await import('./vendor/mindar/mindar-image-three.prod.js');
  // Verify target data before requesting the camera, so a failed load is actionable.
  const targetResponse=await fetch(ASSETS+'targets.mind');if(!targetResponse.ok)throw new Error('Nelze načíst obrázkové cíle.');
  ar=new MindARThree({container:view,imageTargetSrc:ASSETS+'targets.mind',maxTrack:1,uiLoading:'no',uiScanning:'no',uiError:'no'});
  ({scene,camera,renderer}=ar);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  anchors=[ar.addAnchor(0),ar.addAnchor(1)];
  anchors.forEach((a,i)=>{a.onTargetFound=()=>markTarget(i);a.onTargetLost=()=>{if(current===i)markTarget(null)}});
  lights();await Promise.all([loadModel(),DorianReturn.loadAtlas(ASSETS+'Dorian_Return_Atlas.png').then(a=>atlas=a)]);
  report('Povol přístup ke kameře a počkej na připravení sledování…');await ar.start();
  renderer.domElement.style.zIndex='1';ar.video.style.zIndex='0';
  if(ar.cssRenderer?.domElement)ar.cssRenderer.domElement.style.pointerEvents='none';
  tick(performance.now());renderUI();
}
function simulate(i){
  if(mode!=='demo'||busy||!mixer)return;
  if(i===1){photo.src=ASSETS+'book-reference.webp';photo.hidden=false;photo.decode().then(()=>markTarget(1)).catch(()=>report('Nelze načíst referenční obálku.'))}
  else {photo.hidden=true;markTarget(i);}
}
function viewportPoint(v){const p=v.clone().project(camera),rect=renderer.domElement.getBoundingClientRect();return{x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2}}
function catchCenter(){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const p=viewportPoint(holder.localToWorld(new THREE.Vector3(0,1.12,0)));return{x:Math.max(.15,Math.min(.85,p.x/innerWidth)),y:Math.max(.18,Math.min(.7,p.y/innerHeight))}}
async function catchDorian(){
  if(busy||current!==0||state.caught||!mixer)return;
  busy=true;report('Chytám Doriana…');renderUI();
  const center=catchCenter();
  // Detach from tracker so the one-shot animation survives temporary target loss.
  scene.updateMatrixWorld(true);scene.attach(holder);
  if(mode==='camera')holder.lookAt(camera.getWorldPosition(new THREE.Vector3()));
  holder.visible=true;
  try{
    await DorianCapture.play({center,playClip:()=>{mixer.stopAllAction();const a=actions.Catch;a.reset().setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.play()},onCollected:()=>{state.caught=true;holder.visible=false;saveState()}});
  }catch(e){console.error(e);report('Chycení se nezdařilo. Zkus to znovu.');attachModel()}
  finally{busy=false;renderUI();if(current===1&&state.caught&&!state.returned)void returnToBook()}
}
function getQuad(){
  if(current!==1)return null;
  if(mode==='demo'){
    if(!photo?.naturalWidth)return null;
    const r=photo.getBoundingClientRect(),s=Math.min(r.width/photo.naturalWidth,r.height/photo.naturalHeight);
    const left=r.left+(r.width-photo.naturalWidth*s)/2,top=r.top+(r.height-photo.naturalHeight*s)/2;
    return [[119,276],[720,271],[746,1215],[122,1222]].map(([x,y])=>({x:left+x*s,y:top+y*s}));
  }
  if(!anchors[1]?.visible)return null;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  return vectors.map(([x,y])=>viewportPoint(anchors[1].group.localToWorld(new THREE.Vector3(x,y,0))));
}
async function returnToBook(){
  if(busy||current!==1||!state.caught||state.returned||!atlas)return;
  if(!getQuad())return;
  busy=true;report('Dorian se vrací do obrazu…');renderUI();
  try{await DorianReturn.play({getQuad,atlas,onReturned:()=>{state.returned=true;saveState()}})}
  catch(e){console.error(e);report('Návrat se nezdařil. Naskenuj obálku znovu.')}
  finally{busy=false;renderUI()}
}
function stop(){
  disposed=true;cancelAnimationFrame(animFrame);removeEventListener('resize',resizeDemo);
  if(ar){try{ar.controller?.stopProcessVideo()}catch{}try{ar.video?.srcObject?.getTracks().forEach(t=>t.stop())}catch{}}
  renderer?.dispose();scene?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m?.dispose())}});
  view.replaceChildren();ar=null;renderer=null;scene=null;camera=null;mixer=null;holder=null;anchors=[];photo=null;mode=null;busy=false;current=null;
  $('intro').hidden=false;$('hud').hidden=true;$('start').disabled=false;$('demo').disabled=false;
}
async function start(which){
  $('start').disabled=true;$('demo').disabled=true;
  try{await(which==='camera'?startCamera():startDemo())}
  catch(e){console.error(e);stop();$('intro').querySelector('.sub').textContent='Nepodařilo se spustit '+(which==='camera'?'kameru':'simulaci')+'. '+(e?.message||'Zkontroluj oprávnění nebo zkus jiný prohlížeč.')}
}
$('start').onclick=()=>start('camera');$('demo').onclick=()=>start('demo');
$('find').onclick=()=>simulate(0);$('book').onclick=()=>simulate(1);$('lose').onclick=()=>simulate(null);
$('catch').onclick=catchDorian;$('exit').onclick=()=>{if(!busy)location.reload()};
$('reset').onclick=()=>{if(!busy&&confirm('Vymazat pokrok této testovací hry?')){state={caught:false,returned:false};saveState();attachModel();renderUI()}};
$('start').disabled=false;$('demo').disabled=false;
