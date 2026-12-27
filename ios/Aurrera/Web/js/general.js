// The family's General: built from the concept render (gray/orange, light bar, rack, Rotopax, Barrett).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildExtras } from './extras.js?v=20261227-0955';
const C=h=>new THREE.Color(h);
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const M=(o)=>new THREE.MeshStandardMaterial(o);
// Rider looks by family slot (1 Dad, 2 Mom, 3 Daughter, 4 Son). Names live in the family database, not here.
export const LOOKS={
 1:{shirt:'#3b4148',skin:'#d6a98a',hair:'#3a2a1e',scale:1,long:false,cap:'#36383c'},
 2:{shirt:'#2f7f86',skin:'#e2b598',hair:'#120e0b',scale:.96,long:true},
 3:{shirt:'#8a2e3b',skin:'#e2b598',hair:'#120e0b',scale:.94,long:true},
 4:{shirt:'#556070',skin:'#d6a98a',hair:'#6b4528',scale:.95,long:false}};
// Seating (Michael's rules): slot 2 rides shotgun unless driving, then slot 1.
// Back seats: slot 1 behind the driver when in back, otherwise slot 3.
export function seating(driver){
 const shot=driver===2?1:2;const back=[1,2,3,4].filter(s=>s!==driver&&s!==shot);
 // the family's default (Michael, Dec 21): Michael drives, Irene shotgun, Landon behind the driver, Payton back passenger side
 const behind=driver===1?4:back.includes(1)?1:(back.includes(3)?3:back[0]);const other=back.find(s=>s!==behind);
 return {driver,shot,behind,other}}
export function upgradeGeneral(G,p,dog){return G.upgrade(p,dog)}
export function buildGeneral(){
// ---------- the General ----------
const car=new THREE.Group();
const body=new THREE.Group();car.add(body);
const gray=M({color:'#5a5e64',roughness:.35,metalness:.55});
const black=M({color:'#17181a',roughness:.6,metalness:.2});
const blackGloss=M({color:'#121314',roughness:.3,metalness:.4});
const orange=M({color:'#e8621c',roughness:.35,metalness:.3});
const add=(geo,mat,x,y,z,par=body,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;par.add(m);return m};
const box=(w,h,d,mat,x,y,z,par,rx,ry,rz)=>add(new RoundedBoxGeometry(w,h,d,2,Math.min(Math.min(w,h,d)*.12,.025)),mat,x,y,z,par,rx,ry,rz);
const tube=(a,b,r,mat,par=body)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);const len=A.distanceTo(B);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,10),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize());m.castShadow=true;par.add(m);return m};

// side graphics
function sideTex(right,BODY='#5c6067',ACC='#e8621c'){return canvasTex(1240,320,(g,W,H)=>{
 const PX=z=>right?(1.95-z)*400:(z+1.15)*400, PY=y=>(1.22-y)*400;
 const poly=(pts,col)=>{g.fillStyle=col;g.beginPath();pts.forEach(([z,y],i)=>i?g.lineTo(PX(z),PY(y)):g.moveTo(PX(z),PY(y)));g.closePath();g.fill()};
 poly([[-1.15,1.22],[1.95,1.22],[1.95,.42],[-1.15,.42]],BODY);
 const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(255,255,255,.14)');gr.addColorStop(.35,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(0,0,0,.18)');g.fillStyle=gr;g.fillRect(0,0,W,H);
 poly([[-.95,.62],[1.12,.62],[1.12,.42],[-.95,.42]],'#16171a');
 poly([[-.45,.66],[.02,.66],[.09,.79],[-.36,.79]],ACC);
 poly([[.1,.68],[.62,.68],[.71,.92],[.2,.88]],ACC);
 poly([[.7,.7],[1.04,.7],[1.12,1.04],[.82,1.0]],ACC);
 poly([[-.25,.84],[.12,.95],[.12,1.0],[-.25,.89]],ACC);
 poly([[-.5,.63],[1.06,.66],[1.06,.685],[-.5,.655]],'#eeeeea');
 g.strokeStyle='rgba(20,20,22,.8)';g.lineWidth=3;for(const z of [-.6,.25,1.02]){g.beginPath();g.moveTo(PX(z),PY(1.17));g.lineTo(PX(z),PY(.63));g.stroke()}
 g.lineWidth=2;g.beginPath();g.moveTo(PX(-.6),PY(1.15));g.lineTo(PX(1.02),PY(1.15));g.stroke();
 poly([[-.32,1.04],[-.18,1.04],[-.18,1.0],[-.32,1.0]],'#2a2b2e');poly([[.5,1.04],[.64,1.04],[.64,1.0],[.5,1.0]],'#2a2b2e');
 /* Batch 25: no brand names on the stand-in General that shows while the real one loads (no logos or brand names on models) */
 const fx=PX(-.78)-30,fy=PY(1.0)-14;for(let i=0;i<7;i++){g.fillStyle=i%2?BODY:'#e9e9e4';g.fillRect(fx,fy+i*4,60,4)}g.fillStyle='#e9e9e4';g.fillRect(fx+(right?36:0),fy,24,16);
 g.globalCompositeOperation='destination-out';for(const z of [-1.48,1.48]){g.beginPath();g.arc(PX(z),PY(.38),.5*400,0,7);g.fill()}
 g.globalCompositeOperation='source-over';g.strokeStyle='#141516';g.lineWidth=34;for(const z of [-1.48,1.48]){g.beginPath();g.arc(PX(z),PY(.38),.5*400+16,Math.PI,2*Math.PI);g.stroke()}
})}
const sidePanels=[],sideCache={};for(const side of [-1,1]){const t=sideTex(side>0);const m=new THREE.Mesh(new THREE.PlaneGeometry(3.1,.8),new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.5,roughness:.35,metalness:.45,side:THREE.DoubleSide}));m.position.set(side*.74,.82,.4);m.rotation.y=side*Math.PI/2;m.castShadow=true;body.add(m);sidePanels.push([m,side>0]);sideCache['stock'+(side>0?'R':'L')]=t}
// tub, floor, bed
box(1.44,.32,3.5,black,0,.52,.15);
box(1.46,.08,1.0,black,0,.9,1.45);
box(1.5,.36,.1,gray,0,1.02,1.97);
for(const x of [-.55,.55]){const tl=box(.12,.2,.04,M({color:'#5a0a08',emissive:'#ff1a10',emissiveIntensity:.35,roughness:.2}),x,1.0,2.03);tl.userData.tail=1}
box(1.5,.18,.16,black,0,.72,2.02);
// front cowl / nose / hood
{const sh=new THREE.Shape([[1.0,.5],[2.0,.5],[2.08,.78],[2.0,.96],[1.62,1.06],[1.08,1.17],[1.0,1.12]].map(([u,v])=>new THREE.Vector2(u,v)));
 const ng=new THREE.ExtrudeGeometry(sh,{depth:1.36,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2});ng.rotateY(Math.PI/2);ng.translate(-.68,0,0);
 const nose=new THREE.Mesh(ng,gray);nose.castShadow=true;body.add(nose)}
for(const s of [-1,1]){box(.2,.2,.92,black,s*.73,.88,-1.5);box(.16,.12,.4,black,s*.73,.98,-1.05)}
const hoodTexOf=ACC=>canvasTex(512,512,(g,W,H)=>{g.fillStyle=ACC;g.fillRect(0,0,W,H);g.fillStyle='#161616';g.beginPath();g.moveTo(150,0);g.lineTo(362,0);g.lineTo(400,512);g.lineTo(112,512);g.fill();
 g.save();g.translate(256,300);g.rotate(-.08);for(let i=0;i<7;i++){g.fillStyle=i%2?'#161616':'#c2341f';g.fillRect(-90,-70+i*20,180+(i%3)*8,12)}g.fillStyle='#161616';g.fillRect(-90,-70,60,52);g.restore();
 g.fillStyle='rgba(0,0,0,.18)';for(let i=0;i<90;i++)g.fillRect(Math.random()*W,Math.random()*H,2,2)});
const hoodTex=hoodTexOf('#e8621c');sideCache.stockH=hoodTex;
const hood=new THREE.Mesh(new THREE.PlaneGeometry(1.32,.92),M({map:hoodTex,roughness:.35,metalness:.3}));hood.position.set(0,1.105,-1.52);hood.rotation.x=-Math.PI/2-.229;hood.castShadow=true;body.add(hood);
box(1.34,.24,.05,orange,0,.885,-2.05,body,.56);
const grilleTex=canvasTex(128,64,(g,W,H)=>{g.fillStyle='#0c0c0c';g.fillRect(0,0,W,H);g.strokeStyle='#3d3f42';g.lineWidth=2;for(let x=-64;x<W;x+=10){g.beginPath();g.moveTo(x,0);g.lineTo(x+64,H);g.stroke();g.beginPath();g.moveTo(x+64,0);g.lineTo(x,H);g.stroke()}});
box(.56,.2,.06,M({map:grilleTex,roughness:.6}),0,.7,-2.1);
box(1.38,.2,.1,black,0,.58,-2.06);
const headMat=M({color:'#1a1a1a',emissive:'#fff4e0',emissiveIntensity:.05,roughness:.15,metalness:.6});
for(const s of [-1,1])box(.3,.09,.06,headMat,s*.47,.76,-2.1,body,0,s*.3,0);
// bumper
const bm=black;tube([-.62,.55,-2.14],[.62,.55,-2.14],.03,bm);tube([-.62,.82,-2.12],[.62,.82,-2.12],.03,bm);
for(const x of [-.62,.62]){tube([x,.55,-2.14],[x,.82,-2.12],.03,bm);tube([x,.82,-2.12],[x*.8,.95,-1.98],.03,bm)}
const ledMat=M({color:'#222',emissive:'#ffffff',emissiveIntensity:0,roughness:.2});let ledFront=box(.5,.07,.06,ledMat,0,.68,-2.16);
box(.35,.14,.16,black,0,.48,-2.05);box(.04,.16,.02,M({color:'#f2c21b'}),0,.36,-2.15);
// windshield, posts, roof
let paneRef=null;
const glass=new THREE.MeshPhysicalMaterial({color:'#bcc6cc',transparent:true,opacity:.24,roughness:.05,metalness:0,side:THREE.DoubleSide});
// lower windshield, raked back toward the riders like the real General (Michael, Dec 20)
{const y0=1.17,z0=-1.08,y1=1.85,z1=-.75,L=Math.hypot(y1-y0,z1-z0),ang=Math.atan2(z1-z0,y1-y0);
const pane=new THREE.Group();paneRef=pane;pane.position.set(0,(y0+y1)/2,(z0+z1)/2);pane.rotation.x=ang;body.add(pane);
const ws=new THREE.Mesh(new THREE.BoxGeometry(1.38,L,.012),glass);pane.add(ws);
// dust on the windshield: heaviest along the bottom and the edges, a little haze over the rest (Batch 10)
glass.onBeforeCompile=sh=>{Object.assign(sh.uniforms,dirtU);dirtVS(sh);sh.fragmentShader=DIRT_GLSL+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  { float bot=1.-smoothstep(-${(L/2).toFixed(3)},${(L*.2).toFixed(3)},vDP.y); float edge=smoothstep(.45,.69,abs(vDP.x)); float dn=dN(vec3(vDP.x*9.,vDP.y*9.,0.))*.65+dN(vec3(vDP.x*31.,vDP.y*31.,3.))*.35;
    float gm=clamp((uDirt*(.3+.6*bot+.35*edge)*1.25-(1.-dn)*.62)*2.6,0.,1.)*smoothstep(0.,.06,uDirt); vec3 dc=mix(uDustC,uMudC,uWet);
    diffuseColor.rgb=mix(diffuseColor.rgb,dc,gm); diffuseColor.a=mix(diffuseColor.a,.86,gm*.8)+uDirt*.08; }`)};
glass.customProgramCacheKey=()=>'glassDirt';
const fr=M({color:'#141414',roughness:.4});for(const [w,h,x,y] of [[1.42,.035,0,L/2],[1.42,.035,0,-L/2],[.035,L,-.7,0],[.035,L,.7,0]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.03),fr);m.position.set(x,y,0);pane.add(m)}}
box(1.36,.1,.35,black,0,1.15,-1.05);
const post=(x,z,lean=0,top=1.86)=>tube([x,1.12,z],[x*.98,top,z+lean],.035,blackGloss);
const frontPosts=[];for(const s of [-1,1]){frontPosts.push(post(s*.7,-1.05,.31,1.84));post(s*.71,-.1);post(s*.71,.9)}
const roofMat=M({color:'#121314',roughness:.3,metalness:.4,transparent:true,opacity:1});
box(1.52,.05,1.78,roofMat,0,1.88,.12);box(1.52,.06,.12,roofMat,0,1.86,-.74);
for(const s of [-1,1])box(.06,.08,1.78,roofMat,s*.76,1.84,.12);
const barMat=M({color:'#1d1d1f',emissive:'#ffffff',emissiveIntensity:0,roughness:.2});
const lbHouse=box(1.12,.07,.08,black,0,1.97,-.7);const lightbar=box(1.08,.05,.02,barMat,0,1.97,-.745);
const lbFeet=[-1,1].map(s=>box(.03,.07,.06,black,s*.57,1.93,-.7));
for(const s of [-1,1]){box(.06,.04,.12,black,s*.8,1.2,-.95);box(.2,.12,.05,black,s*.92,1.22,-.98)}

// seats
const seatO=M({color:'#d9561a',roughness:.7}),seatK=M({color:'#1b1b1c',roughness:.8}),seatG=M({color:'#8d8f92',roughness:.7});
const seatPos=[[-.36,-.48],[.36,-.48],[-.36,.42],[.36,.42]];
seatPos.forEach(([x,z])=>{box(.46,.12,.46,seatK,x,.76,z);box(.46,.56,.1,seatK,x,1.08,z+.24,body,-.12);for(const s of [-1,1])box(.06,.5,.12,seatO,x+s*.21,1.06,z+.24,body,-.12);box(.36,.14,.11,seatG,x,1.33,z+.27,body,-.12)});
// steering wheel: black rim, three spokes, tan-trimmed hub (from Michael's photo of the General's wheel, no logo); turns with the slide pad
const swG=new THREE.Group();swG.position.set(-.36,1.13,-.82);swG.rotation.x=-.9;body.add(swG);const steerWheel=new THREE.Group();swG.add(steerWheel);
const wheel=add(new THREE.TorusGeometry(.17,.022,8,28),black,0,0,0,steerWheel);
for(const a of [Math.PI,0,-Math.PI/2]){const sp=add(new THREE.BoxGeometry(.15,.035,.02),black,Math.cos(a)*.09,Math.sin(a)*.09,0,steerWheel);sp.rotation.z=a}   // spokes at 3, 9 and 6 o'clock
add(new THREE.BoxGeometry(.075,.11,.022),M({color:'#c4844f',roughness:.7}),0,-.045,.012,steerWheel);add(new THREE.BoxGeometry(.055,.09,.026),black,0,-.045,.014,steerWheel);   // tan-trimmed plate on the 6 o'clock spoke
// rear cage rack
const rk=blackGloss;
for(const s of [-1,1]){tube([s*.66,.95,1.0],[s*.66,1.72,1.05],.028,rk);tube([s*.66,.95,1.92],[s*.66,1.72,1.92],.028,rk);tube([s*.66,1.72,1.05],[s*.66,1.72,1.95],.028,rk);tube([s*.66,1.3,1.0],[s*.66,1.3,1.92],.022,rk)}
tube([-.66,1.72,1.05],[.66,1.72,1.05],.028,rk);tube([-.66,1.72,1.95],[.66,1.72,1.95],.028,rk);
box(1.36,.03,.95,roofMat,0,1.76,1.5);
for(const s of [-1,1]){tube([s*.66,1.76,1.05],[s*.66,1.86,1.05],.02,rk);tube([s*.66,1.86,1.05],[s*.66,1.86,1.95],.02,rk);tube([s*.66,1.76,1.95],[s*.66,1.86,1.95],.02,rk)}
const net=M({color:'#e86a1c',roughness:.8});for(let i=0;i<5;i++){tube([-.6,1.79,1.1+i*.2],[.6,1.79,1.15+i*.19],.008,net);tube([-.55+i*.27,1.79,1.08],[-.5+i*.25,1.79,1.9],.008,net)}
const rotopax=(col,x)=>{const g=new THREE.Group();g.position.set(x,1.3,1.42);body.add(g);box(.14,.42,.52,M({color:col,roughness:.55}),0,0,0,g);const cap=add(new THREE.CylinderGeometry(.06,.06,.04,14),M({color:'#222'}),Math.sign(x)*.09,.02,0,g,0,0,Math.PI/2);box(.04,.08,.03,M({color:'#111'}),Math.sign(x)*.08,.22,.18,g)};
rotopax('#efeee8',-.77);rotopax('#c8201b',.77);
add(new THREE.CylinderGeometry(.055,.055,.42,14),M({color:'#151515',roughness:.4,metalness:.3}),-.62,1.38,.97);
// suspension springs
const springGeo=new THREE.TubeGeometry(new (class extends THREE.Curve{getPoint(t){return new THREE.Vector3(Math.cos(t*Math.PI*14)*.06,t*.42-.21,Math.sin(t*Math.PI*14)*.06)}})(),120,.012,6);
for(const [x,z] of [[-.5,-1.42],[.5,-1.42],[-.5,1.42],[.5,1.42]]){add(springGeo,orange,x,.62,z,body,0,0,x<0?.35:-.35);add(new THREE.CylinderGeometry(.025,.025,.5),M({color:'#c9c9c9',metalness:.9,roughness:.3}),x,.62,z,body,0,0,x<0?.35:-.35)}
// wheels
const tread=canvasTex(512,128,(g,W,H)=>{g.fillStyle='#1c1c1c';g.fillRect(0,0,W,H);g.fillStyle='#0b0b0b';for(let x=0;x<W;x+=32){g.fillRect(x,8,14,48);g.fillRect(x+16,72,14,48);g.fillRect(x+8,52,10,22)}});
tread.wrapS=THREE.RepeatWrapping;tread.repeat.set(2,1);
const tireSide=M({color:'#2b2b2b',roughness:.95});
const wheels=[];
for(const [x,z] of [[-.7,-1.48],[.7,-1.48],[-.7,1.48],[.7,1.48]]){const w=new THREE.Group();w.position.set(x,.38,z);car.add(w);const spin=new THREE.Group();w.add(spin);
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.385,.385,.29,40,1,false),[M({map:tread,roughness:.95,bumpMap:tread,bumpScale:2}),tireSide,tireSide]);tire.rotation.z=Math.PI/2;tire.castShadow=true;spin.add(tire);
 const rimF=new THREE.Mesh(new THREE.TorusGeometry(.31,.035,8,32),M({color:'#262626',roughness:.9}));rimF.rotation.y=Math.PI/2;rimF.position.x=Math.sign(x)*.136;spin.add(rimF);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.27,32),M({color:'#060606',roughness:.8}));rim.rotation.z=Math.PI/2;spin.add(rim);
 const spokeM=M({color:'#2a2b2d',roughness:.35,metalness:.6});for(let i=0;i<8;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(.035,.23,.05),spokeM);const a=i*Math.PI/4;s.position.set(Math.sign(x)*.135,Math.cos(a)*.12,Math.sin(a)*.12);s.rotation.x=-a;spin.add(s)}
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.04,16),spokeM);hub.rotation.z=Math.PI/2;hub.position.x=Math.sign(x)*.15;spin.add(hub);
 wheels.push({w,spin,front:z<0})}

// riders (stand-ins)
function person(x,z,shirt,skin,hair,scale,long,drive,cap){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);body.add(g);
 const sm=M({color:shirt,roughness:.85}),sk=M({color:skin,roughness:.7}),hm=M({color:hair,roughness:.9});
 add(new THREE.CapsuleGeometry(.17,.3,6,12),sm,0,1.07,.06,g,-.1);
 add(new THREE.CylinderGeometry(.05,.055,.1,10),sk,0,1.33,.04,g);
 add(new THREE.SphereGeometry(.11,20,14),sk,0,1.45,.02,g);
 if(cap){const cm=M({color:cap,roughness:.85});add(new THREE.SphereGeometry(.122,20,12,0,Math.PI*2,0,Math.PI*.5),cm,0,1.47,.02,g);const br=add(new THREE.CylinderGeometry(.11,.11,.015,20,1,false,-Math.PI/2,Math.PI),cm,0,1.475,-.07,g);br.scale.set(1,1,.9);add(new THREE.SphereGeometry(.112,16,10,0,Math.PI*2,Math.PI*.5,Math.PI*.2),hm,0,1.45,.03,g)}
 else add(new THREE.SphereGeometry(.118,20,14,0,Math.PI*2,0,Math.PI*.55),hm,0,1.465,.035,g,-.2);
 if(long){add(new THREE.CapsuleGeometry(.1,.26,4,12),hm,0,1.27,.09,g,.12);for(const s of [-1,1])add(new THREE.CapsuleGeometry(.04,.2,4,8),hm,s*.1,1.32,.04,g,0,0,s*.12)}
 for(const s of [-1,1]){if(drive){tube([s*.2,1.22,.08],[s*.16,1.12,-.2],.045,sm,g);tube([s*.16,1.12,-.2],[s*.13,1.15,-.34],.04,sk,g)}else{tube([s*.21,1.22,.08],[s*.23,1.0,-.04],.045,sm,g);tube([s*.23,1.0,-.04],[s*.16,.92,-.24],.04,sk,g)}
  tube([s*.1,.86,.05],[s*.1,.86,-.32],.07,M({color:'#2f3540',roughness:.9}),g);tube([s*.1,.86,-.32],[s*.1,.5,-.38],.06,M({color:'#2f3540',roughness:.9}),g)}
 return g}
// Barrett
const barrett=(()=>{const d=new THREE.Group();d.position.set(.05,-.12,1.46);d.scale.setScalar(1.12);body.add(d);
 const tan=M({color:'#c08a4e',roughness:.95}),blk=M({color:'#1d1915',roughness:.95});
 const seg=(a,b,r,m)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);const c=new THREE.Mesh(new THREE.CapsuleGeometry(r,A.distanceTo(B),6,14),m);c.position.copy(A).add(B).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize());c.castShadow=true;d.add(c);return c};
 seg([.22,1.03,0],[-.1,1.27,0],.165,tan);seg([.2,1.1,0],[-.07,1.33,0],.172,blk);
 for(const s of [-1,1]){const hh=add(new THREE.SphereGeometry(.15,16,12),tan,.2,1.02,s*.07,d);hh.scale.set(1.1,.9,.6);seg([-.12,1.16,s*.08],[-.15,.93,s*.08],.042,tan)}
 seg([-.1,1.3,0],[-.24,1.46,0],.09,tan);
 const head=add(new THREE.SphereGeometry(.105,18,14),tan,-.27,1.5,0,d);head.scale.set(1.1,.95,.9);
 add(new THREE.SphereGeometry(.07,12,10),blk,-.24,1.56,0,d);
 const mz=add(new THREE.CylinderGeometry(.034,.055,.16,12),blk,-.39,1.46,0,d,0,0,Math.PI/2+.15);
 add(new THREE.SphereGeometry(.025,10,8),M({color:'#080808',roughness:.3}),-.47,1.47,0,d);
 for(const s of [-1,1]){add(new THREE.ConeGeometry(.05,.15,8),blk,-.23,1.63,s*.06,d,s*.25,0,.2)}
 add(new THREE.BoxGeometry(.06,.01,.03),M({color:'#d9707a'}),-.43,1.41,0,d,0,0,.5);
 seg([.36,.98,0],[.55,.95,.12],.045,blk);return d})();
body.traverse(o=>{if(o.isMesh)o.castShadow=true});

// car lights (night)
const mkSpot=(x,y,z,ang,int)=>{const s=new THREE.SpotLight(0xfff4e2,0,160,ang,.55,1.4);s.position.set(x,y,z);s.target.position.set(x*.6,0,z-30);car.add(s,s.target);return s};
const spots=[mkSpot(-.5,.9,-2.05,.42,0),mkSpot(.5,.9,-2.05,.42,0),mkSpot(0,1.99,-.78,.75,0),mkSpot(0,.7,-2.2,.6,0)];
spots[2].target.position.set(0,0,-110);spots[2].angle=.46;spots[2].penumbra=.6;spots[2].distance=340;spots[2].decay=1.05;   // the roof light bar: a long beam far down the road (Michael, Dec 21)
spots[3].target.position.set(0,0,-18);
const tailGlow=new THREE.PointLight(0xff2010,0,2.6,2);tailGlow.position.set(0,.4,3.8);car.add(tailGlow);   /* Dec 27: behind and below the bumper, so the tail lights redden the ground behind without painting Barrett red in the bed */
const SEATS={driver:[-.36,-.5],shot:[.36,-.5],behind:[-.36,.4],other:[.36,.4]};
let riders=new THREE.Group();body.add(riders);
// the family's Meshy riders (Dec 21, from their photos): seated, set on the cushions; the hand-built stand-ins stay if a file is missing
let riderMesh=null;function setRiders(f){riderMesh=f;seat(curSlot)}
let curSlot=1;function seat(driverSlot){curSlot=driverSlot;body.remove(riders);riders=new THREE.Group();body.add(riders);
 const s=seating(driverSlot);
 for(const k of ['driver','shot','behind','other']){const L=LOOKS[s[k]];const m=riderMesh&&riderMesh(s[k],1.4*L.scale,k);
  if(m){const g=new THREE.Group();g.position.set(SEATS[k][0],.85-.6*L.scale,SEATS[k][1]+.04);m.castShadow=true;g.add(m);riders.add(g);continue}
  const g=person(SEATS[k][0],SEATS[k][1],L.shirt,L.skin,L.hair,L.scale,L.long,k==='driver',L.cap);body.remove(g);riders.add(g)}
 riders.traverse(o=>{if(o.isMesh){o.castShadow=true;floorCut(o)}})}
// Riders' boots stay inside the cab (Dec 26 fix): anything of a rider below the General's floor is not drawn, so feet never hang under
// the body in the low replay views. The seats and poses stay exactly as approved; the cut is a plane at the floor, carried with the body.
const FLOOR_Y=.62,floorU={uFloorN:{value:new THREE.Vector3(0,1,0)},uFloorD:{value:-1e9}};const _fp=new THREE.Vector3();
function floorUpd(){body.updateWorldMatrix(true,false);const e=body.matrixWorld.elements;floorU.uFloorN.value.set(e[4],e[5],e[6]).normalize();_fp.set(0,FLOOR_Y,0).applyMatrix4(body.matrixWorld);floorU.uFloorD.value=floorU.uFloorN.value.dot(_fp)}
function floorCut(m){m.onBeforeRender=floorUpd;if(!m.userData.floorOwn){m.material=Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone();m.userData.floorOwn=true}   /* own copies, so the same riders elsewhere are never cut */
 for(const mat of [].concat(m.material)){if(mat.userData.floorCut)continue;mat.userData.floorCut=true;const prev=mat.onBeforeCompile;
  mat.onBeforeCompile=(sh,r)=>{prev&&prev.call(mat,sh,r);Object.assign(sh.uniforms,floorU);sh.vertexShader='varying vec3 vFlW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vFlW=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader='uniform vec3 uFloorN;uniform float uFloorD;varying vec3 vFlW;\n'+sh.fragmentShader.replace('void main() {','void main() {\n if(dot(uFloorN,vFlW)<uFloorD)discard;')};
  const k0=mat.customProgramCacheKey?.bind(mat);mat.customProgramCacheKey=()=>(k0?k0():'')+'|floorcut';mat.needsUpdate=true}}
seat(1);
// paint schemes: stock gray/orange, and the Ikurriña (red, green and white) for finding every stone boy
const PAINTS={stock:['#5a5e64','#e8621c'],ikurrina:['#c8202a','#178a3c'],bday2:['#ece6dc','#1f9aa6'],bday3:['#16171a','#d6336c'],bday4:['#2b4f7a','#f2b632'],battleborn:['#22489a','#c8cdd3'],gold:['#b8902e','#1c1a17'],
 // Batch 23: basic colors anyone can pick (Michael, Dec 20: "customizable with basic colors"), and the paints badges earn
 black:['#18191b','#e8621c'],white:['#e9e7e1','#e8621c'],red:['#a8201b','#2b2b2d'],blue:['#25508e','#e8621c'],green:['#3c5a32','#e8621c'],sand:['#c4ad86','#5b4a39'],
 ice:['#5a5e64','#8fd6f2'],ghost:['#e6e8e4','#8c9298'],sunset:['#e8621c','#3b2b25'],geyser:['#1d8584','#9a4a22'],mustang:['#6b3e22','#e6d6b2'],rust:['#8c4a24','#4e3a2a']};
function paint(n){if(!PAINTS[n])n='stock';const p=PAINTS[n];gray.color.set(p[0]);orange.color.set(p[1]);paintU.uOn.value=n==='stock'?0:1;paintU.uBody.value.set(p[0]);paintU.uAcc.value.set(p[1]);
 for(const [m,right] of sidePanels){const k=n+(right?'R':'L');if(!sideCache[k])sideCache[k]=sideTex(right,p[0],p[1]);if(m.material.map!==sideCache[k]){m.material.map=sideCache[k];m.material.needsUpdate=true}}
 const hk=n+'H';if(!sideCache[hk])sideCache[hk]=hoodTexOf(p[1]);if(hood.material.map!==sideCache[hk]){hood.material.map=sideCache[hk];hood.material.needsUpdate=true}}
// lamp glow: soft halos on the headlights, the roof light bar and the bumper bar, shown when the lamps are on
const glowTex=canvasTex(128,128,(g,W,H)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.12,'rgba(255,250,235,.85)');r.addColorStop(.35,'rgba(255,236,200,.25)');r.addColorStop(1,'rgba(255,230,190,0)');g.fillStyle=r;g.fillRect(0,0,W,H)});
const glows=[];const glow=(x,y,z,sx,sy,col='#fff1d6')=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));sp.position.set(x,y,z);sp.scale.set(sx,sy,1);sp.visible=false;sp.renderOrder=5;body.add(sp);glows.push(sp);return sp};
for(const sx of [-1,1])glow(sx*.47,.76,-2.16,1.1,.75);
glow(0,1.97,-.8,2.3,.55,'#f4f7ff');glow(0,.68,-2.2,1.2,.4,'#f4f7ff');
// ---------- the Meshy General (Dec 21) ----------
// The Meshy body replaces the hand-built shell. Its own wheels, roof, windshield, antenna and steering wheel come off:
// the game's wheels roll and steer, the roof stays see-through, the locked windshield (one flat pane, lower, raked back)
// and the turning steering wheel stay, and so do the riders, Barrett, the lamps and the paint schemes.
// dust and mud that build up as you drive, washed partly off in creeks (Batch 10)
const dirtU={uDirt:{value:0},uWet:{value:0},uDustC:{value:new THREE.Color('#b9a17c')},uMudC:{value:new THREE.Color('#4b3a2a')}};
const DIRT_GLSL=`uniform float uDirt;uniform float uWet;uniform vec3 uDustC;uniform vec3 uMudC;varying vec3 vDP;float gDirt;float gPax=0.;
float dH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dH(i),dH(i+vec3(1,0,0)),f.x),mix(dH(i+vec3(0,1,0)),dH(i+vec3(1,1,0)),f.x),f.y),mix(mix(dH(i+vec3(0,0,1)),dH(i+vec3(1,0,1)),f.x),mix(dH(i+vec3(0,1,1)),dH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
function dirtVS(sh){sh.vertexShader='varying vec3 vDP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDP=position;')}
let meshy=null;const paintU={uBody:{value:new THREE.Color('#5a5e64')},uAcc:{value:new THREE.Color('#e8621c')},uOn:{value:0},uStripe:{value:0},uStripeY:{value:.93},uPin:{value:0},uSnake:{value:0},uGoldPax:{value:0}};
function upgrade(p,dogMesh,dogRig){if(meshy||!p)return false;RW.head=dogRig?.head||null;
 const S=2.1,Y=1.178,src=p.geo,pos=src.attributes.position,idx=src.index.array,keep=[];const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
 // the file is turned so the nose points -z: original x = z, original z = -x
 for(let i=0;i<idx.length;i+=3){a.fromBufferAttribute(pos,idx[i]);b.fromBufferAttribute(pos,idx[i+1]);c.fromBufferAttribute(pos,idx[i+2]);n.subVectors(c,b).cross(a.clone().sub(b)).normalize();
  const x=(a.z+b.z+c.z)/3,y=(a.y+b.y+c.y)/3,z=-(a.x+b.x+c.x)/3,nx=n.z,ny=n.y;
  if(((x+.71)**2+(y+.38)**2<.0441||(x-.70)**2+(y+.38)**2<.0441)&&Math.abs(z)>.255)continue;   // wheels
  if(y>.29&&x>-.38&&x<.55)continue;                                                       // cab roof
  if(x>.02&&x<.2&&Math.max(a.y,b.y,c.y)>.13&&Math.abs(z)>.25)continue;                     /* the middle side posts, cut off where the roof was, stood up as a black spike above the seats: they now end at the seat backs */
  if(x>-.5&&x<-.27&&y>-.01&&y<.36&&Math.abs(z)<.33&&Math.abs(nx)>.45)continue;            // upright windshield
  if(x>-.52&&x<-.25&&y>.02&&y<.4&&Math.abs(z)>.28&&Math.abs(z)<.45)continue;               // its upright A-pillars (the game's raked posts carry the locked pane)
  if(x<-.48&&y>.03)continue;                                                               // whip antenna
  if(Math.abs(x+.37)<.06&&Math.abs(y-.04)<.1&&Math.abs(z-.18)<.1)continue;                // its steering wheel
  if(x>.5&&y>.26&&Math.abs(z)<.34&&Math.abs(ny)>.55)continue;                              // white lid over the bed, so Barrett shows
  keep.push(idx[i],idx[i+1],idx[i+2])}
 // Dec 26 fix: cutting the windshield, posts, roof and antenna out of the file leaves a few loose slivers that float in the cab
 // (black shards by the windshield post, a spike above the seats). Drop every small piece that no longer touches the body.
 {const key=i=>Math.round(pos.getX(i)*400)+','+Math.round(pos.getY(i)*400)+','+Math.round(pos.getZ(i)*400);const id=new Map(),par=[];const f=k=>{while(par[k]!==k)k=par[k]=par[par[k]];return k};
  const vid=i=>{const k=key(i);let v=id.get(k);if(v===undefined){v=par.length;par.push(v);id.set(k,v)}return v};
  const tv=[];for(let t=0;t<keep.length;t+=3){const a=vid(keep[t]),b=vid(keep[t+1]),c=vid(keep[t+2]);tv.push(a,b,c);par[f(a)]=f(b);par[f(b)]=f(c)}
  const cnt=new Map(),ymax=new Map();for(let t=0;t<keep.length;t+=3){const r=f(tv[t]);cnt.set(r,(cnt.get(r)||0)+1);const y=Math.max(pos.getY(keep[t]),pos.getY(keep[t+1]),pos.getY(keep[t+2]));ymax.set(r,Math.max(ymax.get(r)??-9,y))}
  const out=[];let drop=0;for(let t=0;t<keep.length;t+=3){const r=f(tv[t]);if(cnt.get(r)<24&&ymax.get(r)>-.05){drop++;continue}out.push(keep[t],keep[t+1],keep[t+2])}
  keep.length=0;keep.push(...out);G0.slivers=drop}
 const geo=src.clone();geo.setIndex(keep);geo.scale(S,S,S);geo.translate(0,Y,0);geo.computeBoundingSphere();
 const mat=p.mat.clone();mat.side=THREE.DoubleSide;mat.metalness=Math.min(mat.metalness,.35);mat.roughness=Math.max(mat.roughness,.45);
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,paintU);sh.fragmentShader='uniform vec3 uBody;uniform vec3 uAcc;uniform float uOn;uniform float uStripe;uniform float uStripeY;uniform float uPin;uniform float uSnake;uniform float uGoldPax;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  { vec3 cc=diffuseColor.rgb; float mx=max(cc.r,max(cc.g,cc.b)),mn=min(cc.r,min(cc.g,cc.b)),sat=(mx-mn)/max(mx,1e-4); float lum=dot(cc,vec3(.2126,.7152,.0722));
    float org=smoothstep(.5,.75,sat)*step(cc.b*1.6,cc.g)*step(cc.g,cc.r*.8)*smoothstep(.04,.1,mx);
    float gry=(1.-smoothstep(.12,.28,sat))*smoothstep(.016,.04,mx)*(1.-smoothstep(.3,.55,mx));
    diffuseColor.rgb=mix(diffuseColor.rgb,uAcc*(lum/.2),org*uOn); diffuseColor.rgb=mix(diffuseColor.rgb,uBody*min(lum/.055,1.6),gry*uOn);
    /* Thread the Needle reward (Batch 25): one thin gold pinstripe along each side of the body panels */
    float ln=(1.-smoothstep(.006,.011,abs(vDP.y-uStripeY)))*smoothstep(.42,.5,abs(vDP.x))*(1.-smoothstep(1.55,1.75,abs(vDP.z)))*max(gry,org);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.66,.25),ln*uStripe);
    /* Dec 27 rewards. Picon Punch: two orange pinstripes either side of the gold one's line */
    float side=smoothstep(.42,.5,abs(vDP.x))*(1.-smoothstep(1.55,1.75,abs(vDP.z)))*max(gry,org);
    float pn=max(1.-smoothstep(.005,.009,abs(vDP.y-uStripeY-.03)),1.-smoothstep(.005,.009,abs(vDP.y-uStripeY+.03)))*side;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.42,.1),pn*uPin);
    /* Snake Dodger: snakeskin covers on the four seats (cushions and backs), the seat shapes unchanged */
    { float ax=abs(vDP.x); float inx=smoothstep(.1,.13,ax)*(1.-smoothstep(.62,.65,ax));
      float cu=(step(-.52,vDP.z)*step(vDP.z,-.02)+step(.22,vDP.z)*step(vDP.z,.72))*step(.8,vDP.y)*step(vDP.y,.98);
      float bk=(step(-.08,vDP.z)*step(vDP.z,.2)+step(.66,vDP.z)*step(vDP.z,.98))*step(.95,vDP.y)*step(vDP.y,1.62);
      float seat=inx*clamp(cu+bk,0.,1.)*(1.-smoothstep(.05,.14,mx))*uSnake;
      vec2 q=vec2(vDP.x*95.,(vDP.z+vDP.y)*95.); vec2 r=vec2(q.x+q.y,q.x-q.y)*.5; vec2 f=fract(r)-.5; float sc=smoothstep(.5,.36,max(abs(f.x),abs(f.y)));
      float n=dN(vec3(vDP.x*13.,(vDP.z+vDP.y)*9.,vDP.y*5.))*.7+dN(vec3(vDP.x*29.,(vDP.z+vDP.y)*21.,1.))*.3;
      float bl=smoothstep(.56,.6,n), ol=smoothstep(.5,.54,n)-bl;
      vec3 sk=mix(vec3(.2,.15,.09),vec3(.09,.06,.035),bl); sk=mix(sk,vec3(.025,.018,.012),clamp(ol,0.,1.)); sk*=.78+.22*sc;
      diffuseColor.rgb=mix(diffuseColor.rgb,sk,seat); }
    /* Can Collector at gold: the General's own two cans on the bed sides turn gold */
    { float px=step(.57,abs(vDP.x))*step(abs(vDP.x),.77)*step(1.25,vDP.y)*step(vDP.y,1.71)*step(1.27,vDP.z)*step(vDP.z,1.83)*smoothstep(.3,.45,lum)*uGoldPax; gPax=px;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.72,.3)*(.55+.6*lum),px); } }
  { float dn=dN(vDP*6.5)*.6+dN(vDP*21.)*.4; float low=1.-smoothstep(.45,1.5,vDP.y); float cov=uDirt*(.28+.95*low);
    gDirt=clamp((cov*1.3-(1.-dn)*.78)*3.2,0.,1.)*smoothstep(0.,.06,uDirt); vec3 dc=mix(uDustC,uMudC,uWet);
    diffuseColor.rgb=mix(diffuseColor.rgb,dc*(1.-.25*dn),gDirt*.8); }`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,1.-uWet*.45,gDirt);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=1.-gDirt; metalnessFactor=mix(metalnessFactor,.85,gPax);');
  Object.assign(sh.uniforms,dirtU);sh.fragmentShader=DIRT_GLSL+sh.fragmentShader;dirtVS(sh)};
 mat.customProgramCacheKey=()=>'generalPaintDirt';
 meshy=new THREE.Mesh(geo,mat);meshy.castShadow=true;meshy.receiveShadow=true;
 // hide the hand-built shell, keep what the game drives
 const keepSet=new Set([lbHouse,lightbar,...lbFeet,ledFront,...frontPosts]);const keepMat=new Set([roofMat,barMat,ledMat,headMat]);
 for(const o of [...body.children]){if(o===swG||o===riders||o===barrett||o===paneRef||o===G0.decor||o.isSprite||keepSet.has(o)||o.userData.tail)continue;if(o.isMesh&&keepMat.has(o.material)&&o.material!==roofMat)continue;o.visible=false}
 body.add(meshy);
 // see-through roof sized to the Meshy cage
 const roof=new THREE.Mesh(new THREE.BoxGeometry(1.6,.035,1.9),roofMat);roof.position.set(0,1.93,.2);body.add(roof);
 // lamps where the Meshy General has them
 lbHouse.position.set(0,1.98,-.8);lightbar.position.set(0,1.98,-.845);lbFeet.forEach((f,k)=>f.position.set((k?1:-1)*.57,1.94,-.8));glows[2].position.set(0,1.98,-.9);
 ledFront.position.set(0,.72,-2.03);glows[3].position.set(0,.72,-2.08);
 for(const o of body.children)if(o.isMesh&&o.material===headMat){o.position.set(Math.sign(o.position.x)*.52,.97,-1.93);o.visible=true}
 glows[0].position.set(-.52,.97,-1.98);glows[1].position.set(.52,.97,-1.98);
 for(const o of body.children)if(o.userData.tail){o.position.set(Math.sign(o.position.x)*.6,.98,1.99)}
 swG.position.set(-.38,1.24,-.8);
 // seats in the Meshy cab
 SEATS.driver[1]=-.3;SEATS.shot[1]=-.3;SEATS.behind[1]=.55;SEATS.other[1]=.55;seat(curSlot);
 // wheels to the Meshy wheel wells, a touch bigger to fill them
 for(const w of wheels){w.w.position.set(Math.sign(w.w.position.x)*.75,.38,w.front?-1.49:1.47);w.spin.scale.setScalar(1.09)}
 // Barrett, lying in the bed (the dog group keeps its place so the hop-out still works)
 if(dogMesh){for(const o of [...barrett.children])o.visible=false;dogMesh.scale.multiplyScalar(1.3/1.1/1.12);dogMesh.position.set((-.12-.05)/1.12,(1.27+.12)/1.12,(1.45-1.46)/1.12);dogMesh.rotation.y=Math.PI*.35;barrett.add(dogMesh)}
 if(RW.gog&&RW.head){barrett.updateMatrixWorld(true);RW.head.attach(RW.gog)}
 return true}
const setDirt=(d,wet=0,col)=>{dirtU.uDirt.value=d;dirtU.uWet.value=wet;if(col)dirtU.uDustC.value.set(col)};
// Batch 23 rewards on the General, each switched on by its driver under Extras: black wheels (Clean Run), an amber light bar
// (Night Owl), Barrett's red bandana (Good Boy) and dog goggles (Fetch! gold), and an orange whip flag on the rack (First Tracks)
const RW={};const rwMat={red:M({color:'#b3201c',roughness:.85}),gog:M({color:'#1a1c1e',roughness:.25,metalness:.4}),lens:M({color:'#3a7fa0',roughness:.1,metalness:.6,emissive:'#0d2a38'}),pole:M({color:'#202022',roughness:.5}),flag:M({color:'#f26a1b',roughness:.7,side:THREE.DoubleSide})};
const blackRim=M({color:'#0b0b0c',roughness:.22,metalness:.35});const wheelStock=new Map();
function setRewards(o={}){
 for(const w of wheels)w.spin.traverse(m=>{if(!m.isMesh||m.geometry.type==='CylinderGeometry'&&m.geometry.parameters.radiusTop>.3)return;if(!wheelStock.has(m))wheelStock.set(m,m.material);m.material=o.wheels?blackRim:wheelStock.get(m)});
 const amber=!!o.amber;barMat.emissive.set(amber?'#ffb032':'#ffffff');spots[2].color.set(amber?'#ffc061':'#ffffff');glows[2].material.color.set(amber?'#ffb54a':'#f4f7ff');
 if(!RW.band){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.ConeGeometry(.1,.15,3),rwMat.red);t.rotation.x=Math.PI;t.scale.z=.35;t.position.set(0,-.08,.1);g.add(t);const k=new THREE.Mesh(new THREE.TorusGeometry(.1,.022,6,18),rwMat.red);k.rotation.x=Math.PI/2;g.add(k);RW.band=g;barrett.add(g)}
 if(!RW.gog){const g=new THREE.Group();for(const sx of [-1,1]){const r=new THREE.Mesh(new THREE.TorusGeometry(.035,.012,6,14),rwMat.gog);r.position.x=sx*.04;g.add(r);const l=new THREE.Mesh(new THREE.CircleGeometry(.032,14),rwMat.lens);l.position.set(sx*.04,0,.004);g.add(l)}const st=new THREE.Mesh(new THREE.TorusGeometry(.07,.008,5,16,Math.PI),rwMat.gog);st.rotation.x=-Math.PI/2;st.position.z=-.04;g.add(st);RW.gog=g;barrett.add(g)}
 if(!RW.whip){const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.008,.012,1.6,6),rwMat.pole);p.position.y=.8;g.add(p);const f=new THREE.Mesh(new THREE.PlaneGeometry(.3,.2),rwMat.flag);f.position.set(0,1.48,.15);f.rotation.y=Math.PI/2;g.add(f);RW.whip=g;RW.flag=f;body.add(g)}
 if(RW.gog&&RW.gog.parent!==barrett){barrett.add(RW.gog);RW.gog.rotation.set(0,0,0)}
 const D=RW.pose||{band:[-.25,1.49,-.02],gog:[-.37,1.6,.08],whip:[-.66,1.92,1.86],ry:-.785};RW.gog.scale.setScalar(1.35);RW.band.position.set(...D.band);RW.gog.position.set(...D.gog);RW.whip.position.set(...D.whip);RW.band.rotation.y=RW.gog.rotation.y=D.ry;
 // Batch 24: Barrett's head turns now, so the goggles ride on it (put in place on the still pose first, then handed to the head)
 if(RW.head){barrett.updateMatrixWorld(true);RW.head.attach(RW.gog)}
 // Batch 25, Family Cup: the Cup flag on last week's winner's rack, and the rubber chicken on the light bar of whoever lost a call-out
 if(!RW.cupflag){const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.008,.011,1.25,6),rwMat.pole);p.position.y=.62;g.add(p);
  const cv=document.createElement('canvas');cv.width=256;cv.height=160;const c=cv.getContext('2d');const gr=c.createLinearGradient(0,0,256,160);gr.addColorStop(0,'#fff1c0');gr.addColorStop(.45,'#e9b949');gr.addColorStop(1,'#b07a22');c.fillStyle=gr;c.fillRect(0,0,256,160);
  c.fillStyle='#3a2410';c.beginPath();c.moveTo(96,30);c.lineTo(160,30);c.lineTo(156,70);c.quadraticCurveTo(128,98,100,70);c.closePath();c.fill();c.fillRect(121,90,14,20);c.fillRect(104,110,48,12);
  c.lineWidth=8;c.strokeStyle='#3a2410';c.beginPath();c.arc(94,48,13,Math.PI*.5,Math.PI*1.5);c.stroke();c.beginPath();c.arc(162,48,13,-Math.PI*.5,Math.PI*.5);c.stroke();c.strokeStyle='#7a4e14';c.lineWidth=8;c.strokeRect(4,4,248,152);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;const fm=new THREE.MeshStandardMaterial({map:t,roughness:.55,metalness:.15,side:THREE.DoubleSide});
  const f=new THREE.Mesh(new THREE.PlaneGeometry(.52,.325),fm);{const th=Math.PI/2-.6;f.rotation.y=th;f.position.set(-Math.cos(th)*.27,1.04,Math.sin(th)*.27)}   /* flies at an angle so it shows from the chase camera, not edge-on */g.add(f);car.add(g);RW.cupflag=g}
 if(!RW.chicken){const g=new THREE.Group();const yl=M({color:'#f2d335',roughness:.38}),rd=M({color:'#d8231f',roughness:.45}),og=M({color:'#f0821c',roughness:.45}),ey=M({color:'#141414',roughness:.3});
  const b=new THREE.Mesh(new THREE.SphereGeometry(.09,14,10),yl);b.scale.set(.85,.7,1.35);g.add(b);
  const n=new THREE.Mesh(new THREE.CylinderGeometry(.026,.036,.2,10),yl);n.position.set(0,.1,-.11);n.rotation.x=-.5;g.add(n);
  const h=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),yl);h.position.set(0,.2,-.17);h.scale.set(.85,1,1.15);g.add(h);
  const bk=new THREE.Mesh(new THREE.ConeGeometry(.024,.09,8),og);bk.position.set(0,.19,-.24);bk.rotation.x=-Math.PI/2;g.add(bk);
  for(const k of [0,1,2]){const cm=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),rd);cm.position.set(0,.25+k*.004,-.19+k*.025);g.add(cm)}
  const wt=new THREE.Mesh(new THREE.SphereGeometry(.015,8,6),rd);wt.position.set(0,.155,-.22);wt.scale.set(1,1.6,1);g.add(wt);
  for(const sx of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.009,6,5),ey);e.position.set(sx*.032,.215,-.19);g.add(e);const w=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),yl);w.scale.set(.25,.6,1.1);w.position.set(sx*.07,.01,.01);g.add(w);
   const l=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.09,6),og);l.position.set(sx*.03,-.06,.04);l.rotation.x=1.1;g.add(l)}
  const tl=new THREE.Mesh(new THREE.ConeGeometry(.035,.08,8),yl);tl.position.set(0,.05,.14);tl.rotation.x=-1.1;g.add(tl);
  g.traverse(m=>{if(m.isMesh)m.castShadow=true});g.position.set(.3,2.07,-.7);g.rotation.y=.25;g.scale.setScalar(1.05);car.add(g);RW.chicken=g}
 RW.cupflag.position.set(.66,1.92,1.86);RW.cupflag.visible=!!o.cupflag;RW.chicken.visible=!!o.chicken;
 paintU.uStripe.value=o.stripe?1:0;paintU.uPin.value=o.pin2&&meshy?1:0;paintU.uSnake.value=o.snake&&meshy?1:0;paintU.uGoldPax.value=o.goldpax&&meshy?1:0;RW.band.visible=!!o.bandana;RW.gog.visible=!!o.goggles;RW.whip.visible=!!o.whip;
 /* Dec 27: the rest of the badge rewards (js/extras.js) */
 if(!RW.ex)RW.ex=buildExtras({car,body,barrett,riders:()=>riders,RW});RW.ex.set(o,meshy)}
const G0={cooler:m=>{if(!RW.ex)RW.ex=buildExtras({car,body,barrett,riders:()=>riders,RW});RW.ex.setCooler(m)},car,body,wheels,steerWheel,glows,spots,tailGlow,barMat,ledMat,headMat,roofMat,barrett,seat,paint,upgrade,setRiders,setDirt,setRewards,RW,get dirt(){return dirtU.uDirt.value},get meshy(){return meshy},wheelR:()=>meshy?.42:.385};
return G0;
}
