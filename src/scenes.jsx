import React,{useEffect,useRef} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import config,{asset} from './birthdayConfig.js';
import {useVoiceAction} from './VoiceControl.jsx';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function material(color,roughness=.55,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function mesh(g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o}
function box(w,h,d,m,x,y,z){return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z)}
function textureNoise(a,b){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=a;x.fillRect(0,0,256,256);for(let i=0;i<13000;i++){x.fillStyle=i%3?b:a;x.globalAlpha=.13+Math.random()*.45;x.fillRect(Math.random()*256,Math.random()*256,.3+Math.random()*2,.3+Math.random()*2)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function setup(el){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(el.clientWidth,el.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;el.appendChild(renderer.domElement);
 const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(38,el.clientWidth/el.clientHeight,.1,100);const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();
 scene.add(new THREE.HemisphereLight(0xfff0d7,0x361124,2.3));const key=new THREE.DirectionalLight(0xffe4da,3.8);key.position.set(4,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-7;key.shadow.camera.right=7;key.shadow.camera.top=7;key.shadow.camera.bottom=-7;key.shadow.bias=-.001;scene.add(key);const rim=new THREE.DirectionalLight(0xff8db4,2.8);rim.position.set(-4,3,-4);scene.add(rim);
 const floor=mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.34}),0,-.015,0);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const ro=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(w&&h){renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}});ro.observe(el);
 function dispose(){ro.disconnect();scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose()}}});scene.environment?.dispose();renderer.dispose();renderer.domElement.remove()}
 return {renderer,scene,camera,dispose};
}
function useScene(build,active,props){
 const host=useRef(null),api=useRef(null),activeRef=useRef(active),latest=useRef(props);activeRef.current=active;latest.current=props;
 useEffect(()=>{if(!host.current)return;let raf=0,closed=false,s;try{s=setup(host.current);api.current=build(s,host.current,latest);let prev=performance.now();const tick=now=>{if(closed)return;raf=requestAnimationFrame(tick);const dt=Math.min(.05,(now-prev)/1000);prev=now;if(activeRef.current){api.current.update?.(now/1000,dt,latest.current);s.renderer.render(s.scene,s.camera)}};raf=requestAnimationFrame(tick)}catch(e){console.error(e);latest.current.onError?.()}return()=>{closed=true;cancelAnimationFrame(raf);api.current?.dispose?.();s?.dispose();api.current=null}},[]);
 return [host,api];
}
function wedge(r,h,a,b){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(r*Math.cos(a),r*Math.sin(a));sh.absarc(0,0,r,a,b,false);sh.lineTo(0,0);const g=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:96});g.rotateX(-Math.PI/2);return g}
function cakeBuild({scene,camera,renderer},host,latest){
 camera.position.set(4.8,4.7,9.1);camera.lookAt(.65,.62,.1);
 const plate=mesh(new THREE.CylinderGeometry(2.1,2.05,.12,96),material(0xfaf0e7,.23),0,.08,0);scene.add(plate);const rim=mesh(new THREE.TorusGeometry(1.96,.025,8,96),material(0xe9be87,.22,.65),0,.16,0);rim.rotation.x=-Math.PI/2;scene.add(rim);
 const servingPlate=mesh(new THREE.CylinderGeometry(.93,.89,.11,64),material(0xfaf0e7,.25),2.85,.075,1.02);scene.add(servingPlate);
 const servingRim=mesh(new THREE.TorusGeometry(.85,.018,8,64),material(0xe9be87,.22,.65),2.85,.14,1.02);servingRim.rotation.x=-Math.PI/2;scene.add(servingRim);
 const cocoa=material(0xffffff,.96);cocoa.map=textureNoise('#8d4c24','#432616');const sponge=material(0xfff7e7,.88);sponge.map=textureNoise('#cba274','#8b603c');const cream=material(0xfff8e8,.72);cream.map=textureNoise('#fff1d6','#edd1b1');
 const a=-Math.PI*.68,b=-Math.PI*.34,slice=new THREE.Group(),cake=new THREE.Group();scene.add(cake,slice);
 const layers=[[.20,.19,sponge],[.39,.19,cream],[.58,.20,sponge],[.78,.23,cream],[1.01,.025,cocoa]];
 for(const [y,h,m] of layers){cake.add(mesh(wedge(1.51,h,b,a+Math.PI*2),m,0,y,0));slice.add(mesh(wedge(1.51,h,a,b),m,0,y,0))}
 // An artisan tiramisu: layered coffee sponge, cocoa, piped mascarpone,
 // sugar pearls and hand-shaped dark chocolate accents. Decorations belong
 // to the actual wedge they sit on, so they travel with the served slice.
 let seed=31;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const groupFor=angle=>{let n=angle;while(n>Math.PI)n-=Math.PI*2;while(n< -Math.PI)n+=Math.PI*2;return n>=a&&n<=b?slice:cake};
 const coords=(angle,r,y)=>v(Math.cos(angle)*r,y,-Math.sin(angle)*r);
 const pearl=material(0xe9a9bb,.27,.15),gold=material(0xd8af73,.25,.65),darkChocolate=material(0x422017,.48),piping=material(0xfff1d5,.44);
 // Fine cocoa dust follows the same cut geometry.
 const dustGeo=new THREE.SphereGeometry(.013,5,4),dustMat=material(0x6c361b,.92);
 const dust=[new THREE.InstancedMesh(dustGeo,dustMat,850),new THREE.InstancedMesh(dustGeo,dustMat,450)];
 const dummy=new THREE.Object3D(),counts=[0,0];
 for(let i=0;i<1150;i++){
  const angle=rand()*Math.PI*2-Math.PI,r=Math.sqrt(rand())*1.47,gi=groupFor(angle)===slice?1:0;if(counts[gi]>=dust[gi].instanceMatrix.count)continue;
  dummy.position.copy(coords(angle,r,1.041));dummy.scale.set(.5+rand()*.8,.22,.5+rand()*.8);dummy.rotation.y=rand()*Math.PI;dummy.updateMatrix();dust[gi].setMatrixAt(counts[gi]++,dummy.matrix);
 }
 dust.forEach((d,i)=>{d.count=counts[i];(i?slice:cake).add(d)});
 // Swirled whipped mascarpone rosettes with tiny blush and gold pearls.
 const rosetteGeo=new THREE.LatheGeometry([
  new THREE.Vector2(0,0),new THREE.Vector2(.105,0),new THREE.Vector2(.153,.028),new THREE.Vector2(.139,.072),
  new THREE.Vector2(.097,.125),new THREE.Vector2(.06,.157),new THREE.Vector2(.02,.192),new THREE.Vector2(0,.205)
 ],32);
 const pos=rosetteGeo.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),theta=Math.atan2(z,x),flute=1+.16*Math.cos(theta*7-y*22);pos.setXYZ(i,x*flute,y,z*flute)}rosetteGeo.computeVertexNormals();
 const pearlGeo=new THREE.SphereGeometry(.034,14,10);
 for(let i=0;i<25;i++){
  const theta=(i+.5)*Math.PI*2/25,g=groupFor(theta),p=coords(theta,1.27,1.04),r=mesh(rosetteGeo,piping,p.x,p.y,p.z);r.rotation.y=theta*.8;g.add(r);
  const p2=coords(theta,1.27,1.236);g.add(mesh(pearlGeo,i%3===0?gold:pearl,p2.x,p2.y,p2.z));
 }
 // Delicate cream shells around the foot of the cake, individually attached.
 const bottomShell=new THREE.SphereGeometry(.09,12,8);
 for(let i=0;i<60;i++){const theta=(i+.5)*Math.PI*2/60,p=coords(theta,1.49,.245),o=mesh(bottomShell,piping,p.x,p.y,p.z);o.scale.set(1,.68,.86);groupFor(theta).add(o)}
 // Three elegant chocolate curls near the back, and rose-gold birthday candles.
 const ribbonGeo=new THREE.TorusGeometry(.125,.025,8,23,Math.PI*1.64);
 for(let i=0;i<3;i++){const curl=mesh(ribbonGeo,darkChocolate,-.5+i*.42,1.135,-.86);curl.rotation.set(.43,0,-.6+i*.3);cake.add(curl)}
 const candles=[],wax=material(0xf6d5a8,.25,.45),wickMat=material(0x33221c,.8);
 for(let i=0;i<3;i++){
  const x=-.69+i*.68,z=-.45,y=1.27,candle=mesh(new THREE.CylinderGeometry(.047,.053,.49,24),wax,x,y,z);cake.add(candle);
  const points=[];for(let j=0;j<=60;j++){const t=j/60,ang=t*6*Math.PI;points.push(v(x+.052*Math.cos(ang),1.04+t*.468,z+.052*Math.sin(ang)))}
  cake.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),60,.008,6,false),pearl));
  cake.add(mesh(new THREE.CylinderGeometry(.009,.009,.05,8),wickMat,x,1.535,z));
  const flame=mesh(new THREE.SphereGeometry(.059,16,12),new THREE.MeshBasicMaterial({color:0xffd36b}),x,1.615,z);flame.scale.set(.72,1.65,.72);cake.add(flame);candles.push(flame);
  const lit=new THREE.PointLight(0xffbb57,.34,1.25,2);lit.position.set(x,1.64,z);cake.add(lit);
 }
 // Small edible chocolate name plaque on the uncut part of the top.
 const plaqueCanvas=document.createElement('canvas');plaqueCanvas.width=512;plaqueCanvas.height=216;const pg=plaqueCanvas.getContext('2d');
 const chocolate=pg.createLinearGradient(0,0,0,216);chocolate.addColorStop(0,'#623228');chocolate.addColorStop(1,'#331811');pg.fillStyle=chocolate;pg.fillRect(0,0,512,216);pg.strokeStyle='#d6b176';pg.lineWidth=8;pg.strokeRect(14,14,484,188);pg.font='italic 78px Georgia';pg.fillStyle='#f9dfb6';pg.textAlign='center';pg.textBaseline='middle';pg.fillText('Dharani',256,111);
 const plaqueTexture=new THREE.CanvasTexture(plaqueCanvas);plaqueTexture.colorSpace=THREE.SRGBColorSpace;
 const plaque=new THREE.Group();plaque.add(box(.88,.032,.37,darkChocolate,0,0,0));const plaqueFace=mesh(new THREE.PlaneGeometry(.86,.36),new THREE.MeshStandardMaterial({map:plaqueTexture,roughness:.57}),0,.019,0);plaqueFace.rotation.x=-Math.PI/2;plaque.add(plaqueFace);plaque.position.set(-.67,1.067,.39);plaque.rotation.y=.22;cake.add(plaque);
 // Premium cutlery: slim mirror-polished, rounded pastry blade with a fine
 // bevel, a sculpted ivory grip, rose-gold ferrule and flush rivets.
 const knife=new THREE.Group(),steel=material(0xe2e7e8,.17,.98),edgeSteel=material(0xf1f4f5,.095,1),handleMat=material(0xf6e3cc,.29,.05),roseGold=material(0xcd8f76,.19,.82);
 const bladeShape=new THREE.Shape();bladeShape.moveTo(-.19,0);bladeShape.lineTo(.14,0);bladeShape.quadraticCurveTo(.18,.38,.155,.82);bladeShape.quadraticCurveTo(.13,1.38,-.065,1.66);bladeShape.quadraticCurveTo(-.16,1.69,-.205,1.52);bladeShape.lineTo(-.205,.13);bladeShape.quadraticCurveTo(-.20,.025,-.19,0);
 const bladeGeo=new THREE.ExtrudeGeometry(bladeShape,{depth:.022,bevelEnabled:true,bevelThickness:.008,bevelSize:.009,bevelSegments:3,curveSegments:24});bladeGeo.rotateX(-Math.PI/2);knife.add(mesh(bladeGeo,steel));
 const edgeShape=new THREE.Shape();edgeShape.moveTo(-.202,.09);edgeShape.lineTo(-.202,1.51);edgeShape.quadraticCurveTo(-.17,1.64,-.103,1.66);edgeShape.lineTo(-.159,1.49);edgeShape.lineTo(-.166,.09);edgeShape.closePath();const edgeGeo=new THREE.ShapeGeometry(edgeShape);edgeGeo.rotateX(-Math.PI/2);knife.add(mesh(edgeGeo,edgeSteel,0,.031,0));
 const handle=mesh(new THREE.CapsuleGeometry(.112,.57,8,24),handleMat,0,.028,.405);handle.rotation.x=Math.PI/2;handle.scale.set(1.35,1,.76);knife.add(handle);
 const collar=mesh(new THREE.CylinderGeometry(.13,.125,.12,24),roseGold,0,.026,.072);collar.rotation.x=Math.PI/2;collar.scale.set(1.16,1,.8);knife.add(collar);
 const pommel=mesh(new THREE.CylinderGeometry(.102,.118,.07,24),roseGold,0,.026,.735);pommel.rotation.x=Math.PI/2;knife.add(pommel);
 for(let j=0;j<3;j++)knife.add(mesh(new THREE.CylinderGeometry(.025,.025,.009,16),roseGold,0,.145,.24+j*.19));
 scene.add(knife);const rest=v(2.65,.20,-.62);knife.position.copy(rest);
 const setKnife=(pos,yaw,roll)=>{knife.position.copy(pos);knife.quaternion.setFromAxisAngle(v(0,1,0),yaw).multiply(new THREE.Quaternion().setFromAxisAngle(v(0,0,1),roll));};
 const restYaw=-.64;setKnife(rest,restYaw,0);
 let elapsed=0,done=false;
 const ray=new THREE.Raycaster(),p=new THREE.Vector2();function pick(e){const r=renderer.domElement.getBoundingClientRect();p.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(p,camera);if(ray.intersectObject(knife,true).length){latest.current.onCut?.()}}renderer.domElement.addEventListener('click',pick);
 const radial=(ang,y,dist=1.61)=>v(Math.cos(ang)*dist,y,-Math.sin(ang)*dist);
 const yawA=Math.atan2(Math.cos(a),-Math.sin(a)),yawB=Math.atan2(Math.cos(b),-Math.sin(b));
 const yawC=(yawA+yawB)/2,roll=Math.PI/2;
 const keyframes=[
  [0,rest,restYaw,0],
  [.65,v(2.45,1.55,.75),yawB,roll],
  [1.1,radial(b,1.31),yawB,roll],
  [1.95,radial(b,.35),yawB,roll],
  [2.15,radial(b,.35),yawB,roll],
  [2.7,radial(b,1.38),yawB,roll],
  [3.25,radial(a,1.38),yawA,roll],
  [4.05,radial(a,.35),yawA,roll],
  [4.2,radial(a,.35),yawA,roll],
  [4.65,radial(a,.46,2.15),yawA,roll],
  [5.15,radial((a+b)/2,.165,2.1),yawC,0],
  [5.7,radial((a+b)/2,.165,1.47),yawC,0]
 ];
 const slideDelta=v(2.85,0,.13),support=keyframes.at(-1)[1].clone();
 const slideStart=5.7,slideEnd=7.5,releaseEnd=8.4;
 function pose(t){for(let i=1;i<keyframes.length;i++){const f=keyframes[i],p=keyframes[i-1];if(t<=f[0]){const k=smooth((t-p[0])/(f[0]-p[0]));setKnife(p[1].clone().lerp(f[1],k),p[2]+(f[2]-p[2])*k,p[3]+(f[3]-p[3])*k);return}}}
 return {update(t,dt,props){const fov=camera.aspect<1.35?Math.min(81,Math.max(38,38*1.35/camera.aspect)):38;if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}candles.forEach((f,i)=>f.scale.y=1.45+Math.sin(t*12+i)*.25);if(!props.cut)return;elapsed+=dt;const x=elapsed;
 if(x<slideStart){pose(x);return;}
 const k=smooth((x-slideStart)/(slideEnd-slideStart)),lift=.18*Math.sin(Math.PI*k);
 slice.position.copy(slideDelta.clone().multiplyScalar(k));slice.position.y=lift;
 const carried=support.clone().add(slideDelta.clone().multiplyScalar(k));carried.y+=lift;
 if(x<=slideEnd)setKnife(carried,yawC,0);
 else{const release=smooth((x-slideEnd)/(releaseEnd-slideEnd));carried.z+=1.2*release;carried.y+=.07*release;setKnife(carried,yawC-.22*release,0);}
 if(x>=releaseEnd&&!done){done=true;props.onDone?.()}
 },dispose(){renderer.domElement.removeEventListener('click',pick)}}
}
function CakeBackup({cut,onCut,onDone}){const [finished,F]=React.useState(false);useEffect(()=>{if(!cut)return;const id=setTimeout(()=>{F(true);onDone?.()},reduceMotion()?100:8650);return()=>clearTimeout(id)},[cut]);return <div className={'cake-photo-scene '+(cut?'is-cutting':'')+(finished?' is-served':'')}>
 <div className="cake-photo-stage">
 <div className="cake-photo-plate" aria-hidden="true"/>
 <img src={asset("cake-anim/whole.png")} className="cake-photo-body whole" alt="Whole tiramisu cake with three candles"/>
 <img src={asset("cake-anim/cut.png")} className="cake-photo-body cut" alt="Tiramisu after cutting"/>
 <div className="cake-slice-travel"><img src={asset("cake-anim/slice.png")} alt="Tiramisu slice"/></div>
 <button aria-label="Cut the tiramisu" disabled={cut} onClick={onCut} className="cake-knife-sprite"><img src={asset("cake-anim/knife.png")} alt="Polished pastry knife with ivory and rose-gold handle"/></button>
 </div></div>}
function reduceMotion(){return matchMedia('(prefers-reduced-motion: reduce)').matches}

export function CakeScene({active,cut,onCut,onDone}){const [fail,setFail]=React.useState(false);const [ref]=useScene(cakeBuild,active,{cut,onCut,onDone,onError:()=>setFail(true)});return <div className="three-stage cake-stage" ref={ref}>{fail&&<CakeBackup cut={cut} onCut={onCut} onDone={onDone}/>}</div>}
function photoPlane(path,width,height){const group=new THREE.Group();group.add(box(width+.12,height+.16,.07,material(0xfff0de,.48),0,0,0));const texture=new THREE.TextureLoader().load(path,tex=>{const aspect=tex.image.width/tex.image.height;const frameRatio=width/height;if(aspect>frameRatio){face.scale.y=frameRatio/aspect}else face.scale.x=aspect/frameRatio});texture.colorSpace=THREE.SRGBColorSpace;const face=mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}),0,.018,.041);group.add(face);group.userData.path=path;return group}
function galleryBuild({scene,camera,renderer},host,latest){camera.position.set(0,2.25,8.9);const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.5,0);controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=2.5;controls.maxDistance=15;controls.maxPolarAngle=Math.PI*.85;controls.minPolarAngle=.18;controls.enablePan=true;controls.autoRotate=false;controls.update();const paths=config.photos['3d-gallery'];const cards=paths.map((path,i)=>{const a=i/paths.length*Math.PI*2;const g=photoPlane(path,1.38,1.9);g.position.set(Math.sin(a)*2.5,1.6+Math.sin(a*2)*.22,Math.cos(a)*2.5);g.rotation.y=a;scene.add(g);return g});
 const ray=new THREE.Raycaster();let start=null;function down(e){start=[e.clientX,e.clientY,performance.now()]}function up(e){if(!start)return;let [x,y,t]=start;start=null;if(Math.hypot(e.clientX-x,e.clientY-y)>8||performance.now()-t>450)return;const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const h=ray.intersectObjects(cards,true)[0];if(h){let o=h.object;while(o&&!o.userData.path)o=o.parent;if(o)latest.current.onPhoto?.(o.userData.path)}}renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('dragstart',e=>e.preventDefault());
 return {update(){controls.update()},zoom(k){const off=camera.position.clone().sub(controls.target);off.setLength(Math.max(controls.minDistance,Math.min(controls.maxDistance,off.length()*k)));camera.position.copy(controls.target).add(off);controls.update()},rotate(angle){const off=camera.position.clone().sub(controls.target);off.applyAxisAngle(v(0,1,0),angle);camera.position.copy(controls.target).add(off);controls.update()},reset(){camera.position.set(0,2.25,8.9);controls.target.set(0,1.5,0);controls.update()},dispose(){controls.dispose();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointerup',up)}}}
function GalleryBackup({onPhoto,controlRef}){const [view,SV]=React.useState({y:0,x:0,z:1});const drag=useRef(null),pointers=useRef(new Map());let paths=config.photos['3d-gallery'];useEffect(()=>{controlRef.current={zoom:k=>SV(v=>({...v,z:Math.min(2.1,Math.max(.65,v.z/k))})),rotate:angle=>SV(v=>({...v,y:v.y-angle*180/Math.PI})),reset:()=>SV({y:0,x:0,z:1})};return()=>{controlRef.current=null}},[]);
 function down(e){const target=e.target.closest('button[data-path]');pointers.current.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.current.size===1)drag.current={x:e.clientX,y:e.clientY,total:0,path:target?.dataset.path};else if(drag.current){drag.current.total=50;drag.current.pinch=null}e.currentTarget.setPointerCapture(e.pointerId)}
 function move(e){if(!pointers.current.has(e.pointerId)||!drag.current)return;const old=pointers.current.get(e.pointerId);pointers.current.set(e.pointerId,[e.clientX,e.clientY]);const d=drag.current;if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];const len=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d.pinch)SV(v=>({...v,z:Math.min(2.1,Math.max(.65,v.z*len/d.pinch))}));d.pinch=len;return}const dx=e.clientX-old[0],dy=e.clientY-old[1];d.total+=Math.abs(dx)+Math.abs(dy);SV(v=>({...v,y:v.y+dx*.52,x:Math.max(-45,Math.min(45,v.x-dy*.3))}))}
 function up(e){const d=drag.current;pointers.current.delete(e.pointerId);if(!pointers.current.size){if(d&&d.total<8&&d.path)onPhoto(d.path);drag.current=null}}
 return <div className="backup-gallery" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{pointers.current.clear();drag.current=null}} onWheel={e=>SV(v=>({...v,z:Math.max(.65,Math.min(2.1,v.z-e.deltaY*.001))}))}><div className="backup-ring" style={{transform:'scale('+view.z+') rotateX('+view.x+'deg) rotateY('+view.y+'deg)'}}>{paths.map((p,i)=><button key={p} data-path={p} style={{transform:'rotateY('+(i*360/paths.length)+'deg) translateZ(var(--ring-radius))'}} onKeyDown={e=>{if(e.key==='Enter')onPhoto(p)}}><img src={p} alt={'Memory '+(i+1)} draggable="false"/></button>)}</div></div>}
export function GalleryScene({active,onPhoto,register}){const [fail,setFail]=React.useState(false);const [ref,api]=useScene(galleryBuild,active,{onPhoto,onError:()=>setFail(true)});const backup=useRef(null);useVoiceAction(register,"gallery",arg=>{const control=(fail?backup:api).current;if(!control)return "The gallery is preparing. Try again in a moment.";if(arg==="left"||arg==="right"){control.rotate((arg==="left"?1:-1)*Math.PI/4);return "Rotating "+arg+"."}if(arg==="in"||arg==="out"){control.zoom(arg==="in"?.83:1.2);return "Zooming "+arg+"."}control.reset();return "Gallery view reset."});return <><div ref={ref} className="three-stage gallery-stage">{fail&&<GalleryBackup onPhoto={onPhoto} controlRef={backup}/>}</div><div className="gallery-controls"><button onClick={()=>(fail?backup:api).current?.zoom(1.2)} aria-label="Zoom out">−</button><button onClick={()=>(fail?backup:api).current?.zoom(.83)} aria-label="Zoom in">+</button><button onClick={()=>(fail?backup:api).current?.reset()}>Reset view</button></div></>}
function giftBuild({scene,camera,renderer},host,latest){
 const start=v(4.3,3.5,6.2);camera.position.copy(start);camera.lookAt(0,.9,0);const base=new THREE.Group(),lid=new THREE.Group();scene.add(base,lid);
 const pink=material(0xc52c70,.34,.15),dark=material(0x700e3d,.38),gold=material(0xf6d5a8,.27,.65),inside=material(0xf5b4cc,.48);const w=2.1,h=1.79,t=.09;
 base.add(box(w,.12,w,pink,0,.09,0));for(let i of [-1,1]){base.add(box(t,h,w,pink,i*(w-t)/2,.12+h/2,0));base.add(box(w-2*t,h,t,pink,0,.12+h/2,i*(w-t)/2));base.add(box(.025,h-.09,w-.15,inside,i*(w/2-t-.015),.12+h/2,0));base.add(box(w-.23,h-.09,.025,inside,0,.12+h/2,i*(w/2-t-.015)))}
 for(let i of [-1,1]){base.add(box(.30,h,.025,gold,0,.12+h/2,i*(w/2+.016)));base.add(box(.025,h,.30,gold,i*(w/2+.016),.12+h/2,0))}
 lid.position.y=1.94;lid.add(box(2.26,.19,2.26,dark));lid.add(box(2.28,.025,.33,gold,0,.108,0));lid.add(box(.33,.025,2.28,gold,0,.108,0));
 // two looped metallic satin ribbon tubes
 for(let side of [-1,1]){const curve=new THREE.CatmullRomCurve3([v(0,.14,0),v(side*.55,.42,.08),v(side*.67,.57,0),v(side*.33,.38,-.10),v(0,.14,0)]);lid.add(mesh(new THREE.TubeGeometry(curve,32,.093,8,false),gold))}
 lid.add(mesh(new THREE.SphereGeometry(.16,24,12),gold,0,.18,0));
 const glow=new THREE.PointLight(0xffa5ce,0,7,2);glow.position.set(0,1.1,0);scene.add(glow);
 let elapsed=0,revealing=false,done=false;const ray=new THREE.Raycaster(),p=new THREE.Vector2();function pick(e){const r=renderer.domElement.getBoundingClientRect();p.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(p,camera);if(ray.intersectObjects([base,lid],true).length)latest.current.onOpen?.()}renderer.domElement.addEventListener('click',pick);const look=v(0,.9,0);
 return {update(t,dt,props){if(!props.open)return;elapsed+=dt;const x=elapsed;
 const lift=smooth(x/.9),aside=smooth((x-.75)/1.15);lid.position.set(2.55*aside,1.94+1.3*lift-2.9*smooth((x-1.7)/.85),-.35*aside);lid.position.y=Math.max(.14,lid.position.y);lid.rotation.z=-.35*aside;lid.rotation.y=.25*aside;glow.intensity=12*lift;
 if(x<2.8){camera.position.copy(start).lerp(v(0,5.7,.01),smooth((x-.7)/2.1));look.set(0,.9,0)}
 else if(x<3.5){camera.position.copy(v(0,5.7,.01)).lerp(v(0,2.05,.015),smooth((x-2.8)/.7));look.set(0,.4,0)} else if(x<4.05){camera.position.copy(v(0,2.05,.015)).lerp(v(0,2.8,3.75),smooth((x-3.5)/.55));look.set(0,1.55,0)}
 else {const k=smooth((x-4.05)/.7);camera.position.copy(v(0,2.8,3.75)).lerp(v(.15,3.4,6.3),k);look.set(0,1.55-.58*k,0);if(!revealing){revealing=true;props.onReveal?.()}}
 camera.lookAt(look)
 },dispose(){renderer.domElement.removeEventListener('click',pick)}}
}
function GiftPhotos({onDone}){const n=config.photos['gift-box'].length;useEffect(()=>{const t=setTimeout(()=>onDone?.(),n*3000+350);return()=>clearTimeout(t)},[]);return <div className="gift-foreground-photos" aria-label="Memories emerging from your gift">{config.photos['gift-box'].map((p,i)=><img key={p} src={p} alt={'Gift memory '+(i+1)} style={{animationDelay:(i*3)+'s'}}/>)}</div>}
function GiftBackup({open,onOpen,onDone}){const [phase,S]=React.useState(0);useEffect(()=>{if(!open)return;const a=setTimeout(()=>S(1),600),b=setTimeout(()=>S(2),1900);return()=>{clearTimeout(a);clearTimeout(b)}},[open]);return <div className={'gift-backup photographic-fallback phase-'+phase}><button aria-label="Open cube gift box" onClick={onOpen} disabled={open}><img src={asset("gift-closed.jpg")} alt="Royal Rose cube gift box"/><img src={asset("gift-open.jpg")} className="after" alt="Open gift box"/></button>{phase===2&&<GiftPhotos onDone={onDone}/>}</div>}
export function GiftScene({active,open,onOpen,onDone}){const [fail,setFail]=React.useState(false),[revealing,Reveal]=React.useState(false);const [ref]=useScene(giftBuild,active,{open,onOpen,onDone,onReveal:()=>Reveal(true),onError:()=>setFail(true)});return <div ref={ref} className={'three-stage gift-stage '+(revealing?'gift-revealing':'')}>{fail?<GiftBackup open={open} onOpen={onOpen} onDone={onDone}/>:revealing&&<GiftPhotos onDone={onDone}/>}</div>}
