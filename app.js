import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const NAMES = ['Prédio 1', 'Prédio 2', 'Prédio 3', 'Prédio 4', 'Anfiteatro'];
const KEY = 'anchieta-ra-locations-v1';
const cameraVideo = document.querySelector('#camera');
const canvas = document.querySelector('#ar');
const status = document.querySelector('#message');
const nearest = document.querySelector('#nearest');
const dialog = document.querySelector('#config');
const configList = document.querySelector('#locations');
let locations = JSON.parse(localStorage.getItem(KEY) || 'null') || NAMES.map(name => ({ name, lat: null, lng: null }));
let current = null, heading = 0, pinModel, scene, groups = [], renderer, arCamera;

function save() { localStorage.setItem(KEY, JSON.stringify(locations)); renderConfig(); }
function meters(a, b) { const R=6371000, p=Math.PI/180, dLat=(b.lat-a.lat)*p, dLon=(b.lng-a.lng)*p; const x=Math.sin(dLat/2)**2+Math.cos(a.lat*p)*Math.cos(b.lat*p)*Math.sin(dLon/2)**2; return 2*R*Math.atan2(Math.sqrt(x),Math.sqrt(1-x)); }
function bearing(a, b) { const p=Math.PI/180, y=Math.sin((b.lng-a.lng)*p)*Math.cos(b.lat*p), x=Math.cos(a.lat*p)*Math.sin(b.lat*p)-Math.sin(a.lat*p)*Math.cos(b.lat*p)*Math.cos((b.lng-a.lng)*p); return Math.atan2(y,x); }
function makeLabel(text) { const c=document.createElement('canvas'); c.width=1024; c.height=180; const x=c.getContext('2d'); x.fillStyle='rgba(8,20,30,.92)'; x.roundRect(10,10,1004,160,30); x.fill(); x.fillStyle='#fff'; x.font='700 76px Arial'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,512,90); const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true})); s.scale.set(3.9,.69,1); s.position.y=3.3; return s; }
function buildScene() {
  renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  scene = new THREE.Scene(); arCamera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, .1, 1500); arCamera.position.y=1.6;
  new FBXLoader().load('assets/map_pin.fbx', model => { pinModel=model; pinModel.scale.setScalar(.018); pinModel.traverse(n=>{if(n.isMesh){n.castShadow=true;n.material=n.material.clone();}}); makePins(); }, undefined, () => { status.textContent='Não foi possível carregar o marcador 3D.'; });
  addEventListener('resize', resize); resize(); animate();
}
function makePins() { if(!pinModel || !scene) return; groups.forEach(g=>scene.remove(g)); groups=[]; locations.forEach(l=>{ if(l.lat==null) return; const g=new THREE.Group(), pin=pinModel.clone(true); g.add(pin,makeLabel(l.name)); scene.add(g); groups.push({data:l,group:g}); }); }
function resize() { if(!renderer) return; renderer.setSize(innerWidth,innerHeight,false); arCamera.aspect=innerWidth/innerHeight; arCamera.updateProjectionMatrix(); }
function animate() { requestAnimationFrame(animate); if(renderer) renderer.render(scene,arCamera); }
function updateAr() {
  if(!current) return;
  let best=null; groups.forEach(({data,group})=>{ const d=meters(current,data), b=bearing(current,data); group.position.set(d*Math.sin(b),0,-d*Math.cos(b)); group.rotation.y=heading*Math.PI/180; if(!best || d<best.d) best={data,d}; });
  const ready=locations.filter(x=>x.lat!=null).length; nearest.textContent=`Pontos configurados: ${ready}/5${best ? ` · mais próximo: ${best.data.name} (${Math.round(best.d)} m)` : ''}`;
}
function renderConfig() { configList.innerHTML=''; locations.forEach((loc,i)=>{ const row=document.createElement('div'); row.className='location'; const text=document.createElement('div'); text.innerHTML=`<strong>${loc.name}</strong><small>${loc.lat==null?'Sem coordenadas':`${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}`}</small>`; const b=document.createElement('button'); b.type='button'; b.className='secondary'; b.textContent='Gravar aqui'; b.onclick=()=>{ if(!current) return alert('Inicie a RA e permita o GPS antes de gravar.'); const tooClose=locations.some((x,j)=>j!==i&&x.lat!=null&&meters(current,x)<50); if(tooClose) return alert('Este ponto ficou a menos de 50 m de outro. Escolha a entrada correta do local.'); locations[i]={...loc,lat:current.lat,lng:current.lng}; save(); makePins(); }; row.append(text,b); configList.append(row); }); }
function requestOrientation() { if(typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission==='function') DeviceOrientationEvent.requestPermission().then(r=>{if(r==='granted') status.textContent='RA ativa. Aponte a câmera para os prédios.';}).catch(()=>{}); }
addEventListener('deviceorientationabsolute', e=>{ if(e.webkitCompassHeading!=null) heading=e.webkitCompassHeading; else if(e.alpha!=null) heading=360-e.alpha; updateAr(); }, true);
addEventListener('deviceorientation', e=>{ if(e.webkitCompassHeading!=null) { heading=e.webkitCompassHeading; updateAr(); } }, true);
document.querySelector('#start').onclick=async()=>{ try { requestOrientation(); await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}).then(s=>cameraVideo.srcObject=s); navigator.geolocation.watchPosition(p=>{current={lat:p.coords.latitude,lng:p.coords.longitude}; updateAr();}, e=>status.textContent='GPS indisponível: '+e.message,{enableHighAccuracy:true,maximumAge:1000}); buildScene(); document.querySelector('#start').hidden=true; status.textContent='RA ativa. Aponte a câmera para os prédios.'; } catch(e) { status.textContent='Permita câmera e localização. O site deve estar em HTTPS.'; } };
document.querySelector('#open-config').onclick=()=>{ renderConfig(); dialog.showModal(); };
document.querySelector('#export').onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(locations,null,2)],{type:'application/json'})); a.download='pontos-anchieta-ra.json'; a.click(); URL.revokeObjectURL(a.href); };
renderConfig();
