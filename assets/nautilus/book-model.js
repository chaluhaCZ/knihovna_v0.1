/* NOK 2027, Nautilus return animation. Procedural, editable book model and 7-second choreography. */
import * as THREE from 'three';
const W=1.30,H=1.876,DEPTH=.178,PI=Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function keyed(t,keys){if(t<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++){if(t<=keys[i][0]){let [a,u]=keys[i-1],[b,v]=keys[i];return u+(v-u)*ease((t-a)/(b-a))}}return keys.at(-1)[1]}
function rnd(i){let f=Math.sin(47.13+i*127.1)*43758.5453;return f-Math.floor(f)}
function rgba(c){return new THREE.Color(c)}
function canvas(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c}
function tex(cv){let t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function paperCanvas(kind='printed',seed=0){return canvas(640,960,(c,w,h)=>{
 const grad=c.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#ad8858');grad.addColorStop(.045,'#dfc99d');grad.addColorStop(.16,'#f1dfb8');grad.addColorStop(.82,'#eaddb5');grad.addColorStop(.97,'#c7a773');grad.addColorStop(1,'#967145');c.fillStyle=grad;c.fillRect(0,0,w,h);
 // Mottled paper fibres, small foxing marks and soft age around the edges.
 for(let i=0;i<12000;i++){let x=rnd(i*5+seed)*w,y=rnd(i*5+1+seed)*h,r=.4+rnd(i*5+2+seed)*1.8;c.fillStyle=i%3===0?'rgba(255,249,221,.10)':'rgba(119,87,46,.065)';c.fillRect(x,y,r,.5+rnd(i*5+3)*1.2)}
 for(let i=0;i<70;i++){let x=rnd(i+seed+3000)*w,y=rnd(i+seed+8000)*h,r=4+16*rnd(i+seed+4000);let q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(115,74,34,.10)');q.addColorStop(1,'rgba(115,74,34,0)');c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2)}
 c.strokeStyle='rgba(103,77,43,.22)';c.lineWidth=1.6;c.strokeRect(21,21,w-42,h-42);
 if(kind==='title'){
  c.strokeStyle='rgba(119,90,51,.55)';c.lineWidth=2;c.strokeRect(92,138,w-184,h-276);c.textAlign='center';c.fillStyle='#59452d';c.font='28px Georgia';c.fillText('JULES VERNE',w/2,258);c.font='43px Georgia';c.fillText('DVACET TISÍC MIL',w/2,422);c.font='49px Georgia';c.fillText('POD MOŘEM',w/2,500);c.font='40px Georgia';c.fillText('✦',w/2,635);c.font='19px Georgia';c.fillText('ROMÁN',w/2,714);
 }else if(kind==='blank'){
  c.strokeStyle='rgba(119,90,51,.40)';c.lineWidth=2;c.strokeRect(59,89,w-118,h-178);c.textAlign='center';c.fillStyle='rgba(97,71,42,.75)';c.font='25px Georgia';c.fillText('DVACET TISÍC MIL POD MOŘEM',w/2,60);c.font='22px Georgia';c.fillText('✦',w/2,h-48);
 }else{
  // No invented literary quotations: typographic texture only, as seen on fast-flipping book leaves.
  c.textAlign='center';c.fillStyle='#674e35';c.font='21px Georgia';c.fillText('JULES VERNE',w/2,67);c.strokeStyle='rgba(105,79,47,.5)';c.beginPath();c.moveTo(67,83);c.lineTo(w-67,83);c.stroke();
  for(let row=0;row<33;row++){let y=116+row*23;if(row===9||row===21||row===31)continue;let x=74+(row===0||row===10||row===22?21:0);let until=w-75;if(row===8||row===20||row===30)until=w-135-rnd(row+seed)*100;for(let n=0;x<until;n++){let cw=4+rnd(row*37+n+seed)*9,hh=1.5+rnd(row*31+n*5+seed)*2;c.fillStyle=`rgba(83,65,41,${.42+.3*rnd(n+row*21)})`;c.fillRect(x,y+2,cw,hh);if(n%3===0)c.fillRect(x+cw*.3,y-2,1.3,4);x+=cw+2+rnd(n+row+seed)*2+(n%5===0?6:0)}}
  c.font='18px Georgia';c.textAlign='center';c.fillText(String(37+seed%120),w/2,h-38);
 }
})}
function edgeCanvas(){return canvas(384,192,(c,w,h)=>{c.fillStyle='#c9b58e';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=2.6){c.fillStyle=`rgba(102,80,49,${.10+rnd(y)*.20})`;c.fillRect(0,y,w,1);c.fillStyle='rgba(253,232,189,.25)';c.fillRect(0,y+1,w,.7)}let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(79,48,29,.28)');g.addColorStop(.1,'rgba(255,251,226,.06)');g.addColorStop(.9,'rgba(255,251,226,.05)');g.addColorStop(1,'rgba(79,48,29,.24)');c.fillStyle=g;c.fillRect(0,0,w,h)})}
function clothCanvas(){return canvas(256,384,(c,w,h)=>{c.fillStyle='#437b88';c.fillRect(0,0,w,h);for(let i=0;i<12000;i++){c.fillStyle=i%3===0?'rgba(244,202,157,.12)':'rgba(58,38,28,.12)';c.fillRect(rnd(i)*w,rnd(i+90000)*h,1.6,.8)}let g=c.createRadialGradient(w*.45,h*.44,2,w*.5,h*.5,h*.5);g.addColorStop(0,'rgba(225,183,149,.14)');g.addColorStop(1,'rgba(29,48,54,.36)');c.fillStyle=g;c.fillRect(0,0,w,h)})}
function boardGeo(w,h,d,r=.016){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.005,bevelThickness:.004,bevelSegments:2,steps:1,curveSegments:4});g.translate(0,0,-d/2);return g}
function curvedPage(w,h,bend=.1,twist=.03){const pos=[],uv=[],idx=[],nx=14,ny=8;for(let iy=0;iy<=ny;iy++)for(let ix=0;ix<=nx;ix++){let u=ix/nx,v=iy/ny,x=w*(u-.5),y=h*(v-.5),z=bend*Math.sin(PI*u)+twist*Math.sin(PI*u)*(2*v-1);pos.push(x,y,z);uv.push(u,v)}for(let iy=0;iy<ny;iy++)for(let ix=0;ix<nx;ix++){let a=iy*(nx+1)+ix,b=a+1,d=a+nx+1,c=d+1;idx.push(a,b,d,b,c,d)}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function makePlane(w,h,mat,name){let m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.name=name;return m}
function matte(color,map,extra={}){return new THREE.MeshStandardMaterial({color,map:map||null,roughness:.88,metalness:0,...extra})}
export function createNautilusBook(image){
 const root=new THREE.Group(),book=new THREE.Group();root.name='NautilusBook';book.name='Book Body';root.add(book);
 const cover=tex(image),paper1=paperCanvas('printed',12),paper2=paperCanvas('printed',27),title=paperCanvas('title'),blank=paperCanvas('blank');
 const maps=[tex(paper1),tex(paper2),tex(title),tex(blank)];
 const pages=maps.map(t=>matte(0xffffff,t,{side:THREE.DoubleSide})),edge=tex(edgeCanvas()),cloth=tex(clothCanvas());
 const boardMat=matte(0x88b6be,cloth),leather=matte(0x739da6,cloth),coverMat=matte(0xffffff,cover,{side:THREE.DoubleSide,roughness:.89});
 const back=new THREE.Mesh(boardGeo(W,H,.032),boardMat);back.position.z=-DEPTH/2-.022;book.add(back);
 const edgeMat=matte(0xffefd0,edge);
 const block=new THREE.Mesh(new THREE.BoxGeometry(W-.058,H-.064,DEPTH-.026),[edgeMat,edgeMat,edgeMat,edgeMat,pages[3],pages[3]]);book.add(block);
 const spine=new THREE.Mesh(new THREE.BoxGeometry(.046,H+.007,DEPTH+.078),leather);spine.position.set(-W/2+.011,0,0);book.add(spine);
 const hinge=new THREE.Group();hinge.name='Opening cover';hinge.position.set(-W/2,0,DEPTH/2+.018);book.add(hinge);
 const board=new THREE.Mesh(boardGeo(W,H,.032),boardMat);board.position.x=W/2;hinge.add(board);
 const photo=makePlane(W-.009,H-.009,coverMat,'Original photographed cover');photo.position.set(W/2,0,.022);hinge.add(photo);
 const inside=makePlane(W-.026,H-.035,pages[2],'Inside front cover');inside.position.set(W/2,0,-.021);inside.rotation.y=PI;hinge.add(inside);
 const rightPage=makePlane(W-.066,H-.072,pages[3],'Destination page');rightPage.position.z=DEPTH/2+.008;book.add(rightPage);
 // Real printed page surfaces with curved geometry. Left binding is continuous.
 const leaves=[];
 for(let i=0;i<5;i++){
  const pivot=new THREE.Group();pivot.position.set(-W/2+.034,0,DEPTH/2+.014-i*.0035);book.add(pivot);
  const page=new THREE.Mesh(curvedPage(W-.068,H-.072,.042+.012*i,.015*(i%2?1:-1)),pages[i%2]);page.position.x=(W-.068)/2;page.position.z=.006;pivot.add(page);leaves.push(pivot)
 }
 // Subtle watery light behind the portal; no invented quotations.
 const cv=canvas(256,256,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,3,w/2,h/2,w/2);g.addColorStop(0,'rgba(197,251,249,1)');g.addColorStop(.24,'rgba(94,206,222,.85)');g.addColorStop(.52,'rgba(52,176,213,.28)');g.addColorStop(1,'rgba(43,156,198,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const glow=new THREE.Mesh(new THREE.PlaneGeometry(1.05,1.3),new THREE.MeshBasicMaterial({map:tex(cv),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));glow.position.set(0,0,DEPTH/2+.019);book.add(glow);
 const loose=[],geos=[curvedPage(.60,.90,.12,.08),curvedPage(.65,.94,.18,-.045),curvedPage(.58,.88,.08,.08),curvedPage(.74,1.08,.14,-.07)];
 for(let i=0;i<22;i++){let p=new THREE.Mesh(geos[i%4],pages[i%2]);root.add(p);loose.push(p)}
 const wipeGeo=curvedPage(1.90,2.77,.16,.09);
 const wipes=Array.from({length:3},(_,i)=>{const p=new THREE.Mesh(wipeGeo,pages[i%2]);root.add(p);return p});
 function pose(t,particles=1){
  const op=keyed(t,[[0,0],[1.08,0],[2.12,1],[4.92,1],[5.87,0],[7,0]]);
  const lift=keyed(t,[[0,0],[.15,0],[1.13,1],[2.14,.55],[4.88,.55],[5.85,.45],[6.36,0],[7,0]]);
  const shake=keyed(t,[[0,0],[.38,0],[.78,1],[1.48,1],[2.13,0],[7,0]]);
  // Closed book initially fits the photographed book. Open spread moves down
  // and scales to fit portrait phones while keeping page size readable.
  book.position.set(.32*op+Math.sin(t*35)*.034*shake,-.54*op+.07*lift+Math.sin(t*29)*.023*shake,.56*lift);
  book.rotation.set(-.19*op+.025*Math.sin(t*30)*shake,.028*Math.sin(t*33)*shake-.055*op,.045*Math.sin(t*28)*shake-.014*op);
  book.scale.setScalar(1-.47*op);hinge.rotation.y=-PI*.91*op;
  for(let i=0;i<leaves.length;i++){
   const flip=ease((t-1.48-i*.12)/(.69+i*.045)),close=ease((t-4.92-i*.045)/.74);
   const v=flip*(1-close);leaves[i].rotation.y=-PI*(.82+.016*i)*v*(.95+.05*Math.sin(t*5+i));leaves[i].rotation.x=.023*v*Math.sin(t*8+i);leaves[i].visible=op>.02;
  }
  glow.material.opacity=.15*ease((t-3.23)/.55)*(1-ease((t-4.50)/.52))+.27*ease((t-4.13)/.3)*(1-ease((t-4.66)/.34));
  glow.visible=glow.material.opacity>.001;
  for(let i=0;i<loose.length;i++){
   const start=1.5+.125*i+.13*rnd(i+420),life=1.8+.65*rnd(i+191),u=clamp((t-start)/life),on=t>=start&&t<=start+life;
   const a=i*2.399963+u*(4.1+.9*rnd(i+40)),r=.31+(.50+.74*rnd(i+7))*Math.sin(PI*u*.91),g=ease(u/.13),f=1-ease((u-.83)/.17);
   // Leaves spiral out from the book, framing rather than obscuring the wolf.
   loose[i].position.set(.25+r*Math.cos(a)-.24*u,-.49+r*Math.sin(a)*.84+.55*u,.20+.26*Math.sin(PI*u)+.16*rnd(i+88));
   loose[i].scale.setScalar(g*f*(.33+.26*rnd(i+12)));
   loose[i].rotation.set(.6*Math.sin(a*1.1)+u*3.1*(i%2?-1:1),.5*Math.cos(a)+u*2.4,.30*Math.sin(a*.9)+a*.48);
   loose[i].visible=on&&i<Math.ceil(loose.length*Math.max(.64,particles));
  }
  for(let i=0;i<wipes.length;i++){
   const start=4.57+i*.16,end=5.81+i*.08,u=clamp((t-start)/(end-start)),g=ease(u/.24),f=1-ease((u-.86)/.14);
   const side=i%2?1:-1;
   wipes[i].position.set(side*(1.60*(1-ease(u/.53))-1.55*ease((u-.66)/.34)),.1*Math.sin(u*PI)+.17*(i-1),.75+2.6*ease(u/.63));
   wipes[i].rotation.set(.15*Math.sin(u*PI),.64*(1-u)*side,.35*side-.12*u);wipes[i].scale.setScalar((.82+.14*i)*g*f);wipes[i].visible=t>=start&&t<=end;
  }
  book.updateMatrixWorld(true);
 }
 pose(0);
 return{root,book,hinge,rightPage,pose,pageCanvas:paper1,coverWidth:W,coverFrontZ:DEPTH/2+.04};
}
