import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// The board and pieces are original procedural geometry; no external 3D assets.
const names='abcdefgh';
const profiles={
 p:[[0,0],[.28,0],[.32,.05],[.29,.11],[.23,.14],[.19,.2],[.13,.43],[.19,.49],[.18,.54],[.12,.57],[.14,.64],[.13,.72],[.08,.77],[0,.79]],
 r:[[0,0],[.31,0],[.33,.06],[.29,.13],[.23,.16],[.20,.55],[.27,.58],[.28,.66],[.25,.7],[0,.7]],
 n:[[0,0],[.31,0],[.33,.06],[.29,.13],[.23,.16],[.2,.25],[0,.25]],
 b:[[0,0],[.31,0],[.33,.06],[.29,.13],[.22,.16],[.15,.58],[.22,.63],[.2,.69],[.15,.72],[.12,.84],[0,.97]],
 q:[[0,0],[.32,0],[.34,.06],[.3,.13],[.23,.16],[.14,.65],[.25,.7],[.23,.77],[.29,.85],[.24,.92],[0,.92]],
 k:[[0,0],[.33,0],[.35,.06],[.3,.13],[.24,.16],[.16,.72],[.25,.77],[.23,.84],[.17,.9],[0,.92]],
};
function lathe(profile, mat){return new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),40),mat)}
function addPiece(type,color){
 const group=new THREE.Group();
 const material=new THREE.MeshStandardMaterial({color:color==='w'?0xe8d6b5:0x262a2b,metalness:color==='w'?.36:.65,roughness:color==='w'?.28:.25});
 const trim=new THREE.MeshStandardMaterial({color:color==='w'?0xa47e4e:0x7d6a53,metalness:.78,roughness:.26});
 const body=lathe(profiles[type],material);body.castShadow=true;body.receiveShadow=true;group.add(body);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.277,.017,8,48),trim);ring.rotation.x=Math.PI/2;ring.position.y=.12;group.add(ring);
 if(type==='n'){
  const shape=new THREE.Shape();shape.moveTo(-.18,.23);shape.lineTo(-.18,.40);shape.lineTo(-.27,.54);shape.lineTo(-.18,.74);shape.lineTo(.03,.85);shape.lineTo(.19,.82);shape.lineTo(.12,.72);shape.lineTo(.21,.58);shape.lineTo(.16,.35);shape.lineTo(.2,.23);shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:true,bevelThickness:.045,bevelSize:.04,bevelSegments:3,steps:1});geo.translate(0,0,-.085);
  const knight=new THREE.Mesh(geo,material);knight.castShadow=true;knight.rotation.y=color==='w'?0:Math.PI;group.add(knight);
 }
 if(type==='r'){for(let i=0;i<6;i++){const a=i*Math.PI/3;const tooth=new THREE.Mesh(new THREE.BoxGeometry(.10,.12,.105),material);tooth.position.set(Math.sin(a)*.21,.73,Math.cos(a)*.21);tooth.castShadow=true;group.add(tooth)}}
 if(type==='b'){const sphere=new THREE.Mesh(new THREE.SphereGeometry(.065,20,12),trim);sphere.position.y=.99;group.add(sphere)}
 if(type==='q'){for(let i=0;i<6;i++){const a=i*Math.PI/3;const sphere=new THREE.Mesh(new THREE.SphereGeometry(.047,16,12),trim);sphere.position.set(Math.sin(a)*.23,.94,Math.cos(a)*.23);group.add(sphere)}}
 if(type==='k'){const cross=new THREE.Group();const v=new THREE.Mesh(new THREE.BoxGeometry(.065,.27,.065),trim),h=new THREE.Mesh(new THREE.BoxGeometry(.2,.065,.065),trim);cross.add(v,h);cross.position.y=1.04;group.add(cross)}
 group.scale.setScalar(.78);return group;
}
function point(sq){return {x:names.indexOf(sq[0])-3.5,z:4.5-Number(sq[1])}}
export default function Board3D({fen,selected,legal,lastMove,onSquare}){
 const holder=useRef(null),state=useRef({}),previousFen=useRef(null),onSquareRef=useRef(onSquare);
 onSquareRef.current=onSquare;
 useEffect(()=>{
  const el=holder.current, scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(31,1,.1,100);camera.position.set(0,10.9,12.4);camera.lookAt(0,0,0);
  let renderer;
  try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});} catch {el.dataset.failed='true';return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;el.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe4d4be,0x27212a,1.9));
  const key=new THREE.DirectionalLight(0xffdfb1,3);key.position.set(-5,11,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-8;key.shadow.camera.right=8;key.shadow.camera.top=8;key.shadow.camera.bottom=-8;key.shadow.bias=-.0004;scene.add(key);
  const rim=new THREE.DirectionalLight(0x9faed5,1.4);rim.position.set(5,6,-7);scene.add(rim);
  const base=new THREE.Mesh(new THREE.BoxGeometry(8.6,.3,8.6),new THREE.MeshStandardMaterial({color:0x493225,metalness:.32,roughness:.35}));base.position.y=-.20;base.receiveShadow=true;base.castShadow=true;scene.add(base);
  const edge=new THREE.Mesh(new THREE.BoxGeometry(8.8,.09,8.8),new THREE.MeshStandardMaterial({color:0xa48259,metalness:.75,roughness:.25}));edge.position.y=-.32;scene.add(edge);
  const tiles=[], tileMaterial=[new THREE.MeshStandardMaterial({color:0xc8b394,roughness:.48,metalness:.1}),new THREE.MeshStandardMaterial({color:0x5a473d,roughness:.43,metalness:.13})];
  for(let rank=1;rank<=8;rank++)for(let file=0;file<8;file++){
   const square=names[file]+rank,pt=point(square);const tile=new THREE.Mesh(new THREE.BoxGeometry(.999,.04,.999),tileMaterial[(file+rank)%2===1?0:1].clone());tile.position.set(pt.x,-.02,pt.z);tile.receiveShadow=true;tile.userData.square=square;scene.add(tile);tiles.push(tile);
  }
  const pieces=new THREE.Group(),markers=new THREE.Group();scene.add(pieces,markers);
  const ray=new THREE.Raycaster(), mouse=new THREE.Vector2();
  const click=e=>{const rect=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(mouse,camera);const hit=ray.intersectObjects([...tiles,pieces],true)[0];if(hit)onSquareRef.current(hit.object.userData.square)};
  renderer.domElement.addEventListener('click',click);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let frame;const start=performance.now();const animate=now=>{frame=requestAnimationFrame(animate);pieces.children.forEach(piece=>{if(piece.userData.animation){const a=piece.userData.animation,t=Math.min(1,(now-a.start)/340),ease=1-Math.pow(1-t,3);piece.position.x=a.from.x+(a.to.x-a.from.x)*ease;piece.position.z=a.from.z+(a.to.z-a.from.z)*ease;piece.position.y=Math.sin(Math.PI*t)*.28;if(t===1)piece.userData.animation=null}});renderer.render(scene,camera)};frame=requestAnimationFrame(animate);
  state.current={scene,pieces,markers,tiles};
  return()=>{cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener('click',click);scene.traverse(obj=>{obj.geometry?.dispose();if(obj.material){(Array.isArray(obj.material)?obj.material:[obj.material]).forEach(m=>m.dispose())}});renderer.dispose();renderer.domElement.remove();state.current={}};
 },[]);
 useEffect(()=>{
  const {pieces,markers,tiles}=state.current;if(!pieces)return;
  while(pieces.children.length){const child=pieces.children[0];pieces.remove(child);child.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())})}
  while(markers.children.length){const m=markers.children[0];markers.remove(m);m.geometry.dispose();m.material.dispose()}
  const rows=fen.split(' ')[0].split('/');rows.forEach((row,i)=>{let f=0;for(const char of row){if(/\d/.test(char)){f+=Number(char);continue}const square=names[f]+(8-i),to=point(square),piece=addPiece(char.toLowerCase(),char===char.toUpperCase()?'w':'b');piece.position.set(to.x,0,to.z);piece.traverse(o=>{o.userData.square=square});if(previousFen.current!==fen && lastMove?.to===square){const from=point(lastMove.from);piece.position.set(from.x,0,from.z);piece.userData.animation={from,to,start:performance.now()}}pieces.add(piece);f++}});
  tiles.forEach(t=>{const sq=t.userData.square,light=(names.indexOf(sq[0])+Number(sq[1]))%2===1;let color=light?0xc8b394:0x5a473d;if(lastMove&&(lastMove.from===sq||lastMove.to===sq))color=light?0xc9b285:0x80694c;if(selected===sq)color=0xc5a36c;t.material.color.setHex(color)});
  previousFen.current=fen;
  legal.forEach(sq=>{const pt=point(sq),dot=new THREE.Mesh(new THREE.RingGeometry(.12,.17,32),new THREE.MeshBasicMaterial({color:0xe8c184,transparent:true,opacity:.9,side:THREE.DoubleSide}));dot.rotation.x=-Math.PI/2;dot.position.set(pt.x,.015,pt.z);markers.add(dot)});
 },[fen,selected,legal.join(','),lastMove?.from,lastMove?.to]);
 return <div className="three-board" ref={holder} aria-hidden="true"/>;
}
