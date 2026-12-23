/* Style C, White Fang — reusable net, particles and seven-second choreography.
   Model is Z-forward/Y-up; provide a ground-space holder and camera.
   Model animation and camera tracking are controlled by the caller. */
export const WOLF_CATCH_SECONDS=7;
export const WOLF_CATCH_CUES={howl:0,run:2.05,throw:3.47,contact:4.05,collar:5.35,cover:5.72,complete:7};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
// Camera-relative choreography on the floor, for the preview and future AR use.
// X/Z are in the ground anchor's coordinate system (Z-forward wolf). The flee
// path points exactly 45 degrees left of directly away from the player.
export function wolfCatchPlacement(t,viewYaw,viewDistance,portrait=false){
 const dx=Math.sin(viewYaw),dz=Math.cos(viewYaw),rx=dz,rz=-dx;
 const turn=smooth((t-1.80)/.53),travel=smooth((t-2.04)/1.75);
 const stop=smooth((t-3.79)/.45),reveal=smooth((t-5.08)/.55);
 const distance=2.55*travel-.13*stop;
 const ex=-(dx+rx)*Math.SQRT1_2*distance,ez=-(dz+rz)*Math.SQRT1_2*distance;
 const shift=portrait?.12:.65,fx=-rx*shift,fz=-rz*shift;
 const startYaw=viewYaw-1.19,escapeYaw=viewYaw-3*Math.PI/4;
 const escapeHeading=startYaw+(escapeYaw-startYaw)*turn;
 // Measure final angle to the actual viewer from the wolf's final position,
 // not just from the origin. This keeps the face exactly 45 degrees left.
 const finalYaw=Math.atan2(dx*viewDistance-fx,dz*viewDistance-fz)-Math.PI/4;
 return {x:ex*(1-reveal)+fx*reveal,z:ez*(1-reveal)+fz*reveal,
  yaw:escapeHeading+(finalYaw-escapeHeading)*reveal,scale:1-(portrait?.24:.07)*reveal,
  panX:ex*(1-reveal)*.65,panZ:ez*(1-reveal)*.65,reveal};
}
export class WolfCatchEffects{
 constructor(THREE,scene){
  this.T=THREE;this.scene=scene;this.N=13;const T=THREE,N=this.N;
  this.links=[];this.points=[];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;this.points.push(new T.Vector3());if(i+1<N&&j+1<N)this.links.push([k,k+N+1,false]);if(i+1<N&&j>0)this.links.push([k,k-N+1,false]);if(i+1<N&&(j===0||j===N-1))this.links.push([k,k+1,true]);if(j+1<N&&(i===0||i===N-1))this.links.push([k,k+N,true]);}
  const rope=new T.MeshStandardMaterial({color:0xa48254,roughness:.96,transparent:true});
  this.rope=rope;
  this.net=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6,1,true),rope,this.links.length);
  this.net.frustumCulled=false;this.net.castShadow=false;scene.add(this.net);
  this.knot=new T.InstancedMesh(new T.SphereGeometry(1,6,4),rope,this.points.length);
  this.knot.frustumCulled=false;scene.add(this.knot);this.net.visible=this.knot.visible=false;
  this.dummy=new T.Object3D();this.y=new T.Vector3(0,1,0);this.temp=new T.Vector3();
  // Small, soft, gold motes. No heavy postprocessing or screen-sized effects.
  const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');const g=c.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(255,251,210,1)');g.addColorStop(.12,'rgba(255,233,150,.95)');g.addColorStop(.43,'rgba(244,181,64,.55)');g.addColorStop(1,'rgba(255,193,65,0)');c.fillStyle=g;c.fillRect(0,0,64,64);
  const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;
  this.particleCount=96;this.pos=new Float32Array(this.particleCount*3);this.data=Array.from({length:this.particleCount},(_,i)=>({a:i*2.399963,dr:.35+((i*71)%163)/163*.9,y:.17+((i*37)%109)/109*1.35,phase:(i*17%47)/47}));
  this.geo=new T.BufferGeometry();this.geo.setAttribute('position',new T.BufferAttribute(this.pos,3));
  this.pm=new T.PointsMaterial({color:0xffdf8b,map:texture,size:.105,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true});this.motes=new T.Points(this.geo,this.pm);this.motes.frustumCulled=false;scene.add(this.motes);this.motes.visible=false;
 }
 reset(){this.net.visible=this.knot.visible=this.motes.visible=false;}
 update(t,holder,camera,quality=1){
  const T=this.T,N=this.N,throwStart=3.47,contact=4.05,fadeStart=5.02,fadeEnd=5.43;
  this.net.visible=this.knot.visible=t>=throwStart&&t<fadeEnd;
  holder.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  if(this.net.visible){
   const f=smooth((t-throwStart)/(contact-throwStart)),wrap=smooth((t-3.77)/.34),fade=1-smooth((t-fadeStart)/(fadeEnd-fadeStart));
   this.rope.opacity=fade;const q=camera.getWorldQuaternion(new T.Quaternion());
   const right=new T.Vector3(1,0,0).applyQuaternion(q),up=new T.Vector3(0,1,0).applyQuaternion(q),forward=new T.Vector3(0,0,-1).applyQuaternion(q);
   const from=camera.getWorldPosition(new T.Vector3()).addScaledVector(forward,.85).addScaledVector(up,-.46).addScaledVector(right,.15);
   const to=holder.localToWorld(new T.Vector3(0,1.39,.18));
   const center=from.lerp(to,f);const open=.18+.86*smooth((t-throwStart)/.33);
   // A billowing thrown mesh, then a soft drape over the wolf rather than a rigid cage.
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const u=i/(N-1)*2-1,v=j/(N-1)*2-1,k=j*N+i;
    const wave=.13*Math.sin(u*Math.PI*.8)*Math.cos(v*Math.PI*.8)*(1-f);
    const flight=center.clone().addScaledVector(right,u*open*.90).addScaledVector(up,v*open*.88).addScaledVector(forward,wave);
    const fore=v*1.39;const top=.99+.43*Math.exp(-(((fore-.74)/.53)**2));
    const high=.14+Math.max(0,1-u*u)**.80*(top-.14)-.30*smooth((v-.68)/.32)*Math.max(0,1-u*u);
    const droop=.023*Math.sin(u*11+v*7+t*9)*(1-smooth((t-contact)/.48));
    const drape=holder.localToWorld(new T.Vector3(u*(.69-.12*smooth((Math.abs(v)-.63)/.37)),high+droop,fore));
    this.points[k].copy(flight).lerp(drape,wrap);
   }
   for(let k=0;k<this.links.length;k++){
    const [ia,ib,border]=this.links[k],a=this.points[ia],b=this.points[ib],delta=this.temp.subVectors(b,a),len=delta.length();
    this.dummy.position.copy(a).lerp(b,.5);this.dummy.quaternion.setFromUnitVectors(this.y,delta.normalize());const r=(border?.008:.0046)*(.85+.15*fade);this.dummy.scale.set(r,len,r);this.dummy.updateMatrix();this.net.setMatrixAt(k,this.dummy.matrix);
   }
   this.net.instanceMatrix.needsUpdate=true;
   for(let i=0;i<this.points.length;i++){this.dummy.position.copy(this.points[i]);this.dummy.quaternion.identity();this.dummy.scale.setScalar(.0065);this.dummy.updateMatrix();this.knot.setMatrixAt(i,this.dummy.matrix)}this.knot.instanceMatrix.needsUpdate=true;
  }
  this.motes.visible=t>=4.94&&t<6.45;
  if(this.motes.visible){const p=clamp((t-4.94)/1.51),opacity=Math.sin(Math.PI*p)*.82,amount=Math.floor(this.particleCount*clamp(quality,.35,1));this.pm.opacity=opacity;this.geo.setDrawRange(0,amount);
   for(let i=0;i<amount;i++){const d=this.data[i],a=d.a+2*p+d.phase,r=d.dr*(.38+p*.96),loc=holder.localToWorld(new T.Vector3(Math.cos(a)*r,d.y+p*.58,Math.sin(a)*r));this.pos[i*3]=loc.x;this.pos[i*3+1]=loc.y;this.pos[i*3+2]=loc.z;}
   this.geo.attributes.position.needsUpdate=true;
  }
 }
 dispose(){for(const o of [this.net,this.knot,this.motes]){this.scene.remove(o);o.geometry.dispose()}this.rope.dispose();this.pm.map.dispose();this.pm.dispose()}
}
