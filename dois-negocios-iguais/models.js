// Detailed product models for v2 scenes 1–4: speaker, storefront, laptop, price tag, pedestal.
// Everything is procedural (canvas textures, seeded noise); no GLTF, no randomness at render time.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js';

const rng=a=>()=>{a|=0;a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export const FONT=(s,w=700)=>`${w} ${s}px GS`;
function tex(c,{repeat,srgb=true}={}){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}return t}
// height canvas → tangent-space normal map (Sobel)
function normalFrom(hc,strength=2){const w=hc.width,h=hc.height,src=hc.getContext('2d').getImageData(0,0,w,h).data,out=canvas(w,h),o=out.getContext('2d'),img=o.createImageData(w,h);
 const H=(x,y)=>src[(((y+h)%h)*w+((x+w)%w))*4]/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(H(x+1,y-1)+2*H(x+1,y)+H(x+1,y+1))-(H(x-1,y-1)+2*H(x-1,y)+H(x-1,y+1)),dy=(H(x-1,y+1)+2*H(x,y+1)+H(x+1,y+1))-(H(x-1,y-1)+2*H(x,y-1)+H(x+1,y-1));
  let nx=-dx*strength,ny=-dy*strength,nz=1;const l=Math.hypot(nx,ny,nz);const i=(y*w+x)*4;img.data[i]=(nx/l*.5+.5)*255;img.data[i+1]=(ny/l*.5+.5)*255;img.data[i+2]=(nz/l*.5+.5)*255;img.data[i+3]=255}
 o.putImageData(img,0,0);return out}
const box=(w,h,d,r,m,seg=4)=>new THREE.Mesh(new RoundedBoxGeometry(w,h,d,seg,Math.min(r,Math.min(w,h,d)/2-.01)),m);
const at=(o,x=0,y=0,z=0)=>{o.position.set(x,y,z);return o};
const shadowy=o=>{o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});return o};

// ---------- shared materials ----------
// knit grille: staggered oval loops, like a woven speaker fabric
const knitH=canvas(256,256);{const c=knitH.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,256,256);for(let y=0;y<256;y+=16)for(let x=0;x<256;x+=12){const ox=(y/16)%2?6:0;const g=c.createRadialGradient(x+ox,y+8,0,x+ox,y+8,8);g.addColorStop(0,'#fff');g.addColorStop(.7,'#777');g.addColorStop(1,'#000');c.fillStyle=g;c.beginPath();c.ellipse(x+ox,y+8,5.5,8,0,0,Math.PI*2);c.fill()}}
const knitN=tex(normalFrom(knitH,3.2),{repeat:[11,8],srgb:false});
const knitA=canvas(256,256);{const c=knitA.getContext('2d'),r=rng(5);c.fillStyle='#1e1d22';c.fillRect(0,0,256,256);for(let i=0;i<2600;i++){c.fillStyle=r()<.5?'#2a2830':'#17161a';c.fillRect(r()*256,r()*256,2,2)}}
const knitTex=tex(knitA,{repeat:[11,8]});
export const MAT={
 fabric:new THREE.MeshPhysicalMaterial({map:knitTex,normalMap:knitN,normalScale:new THREE.Vector2(1.1,1.1),roughness:.96,sheen:.7,sheenColor:new THREE.Color('#6f6a78'),sheenRoughness:.55}),
 rubber:new THREE.MeshPhysicalMaterial({color:'#1b1a1f',roughness:.52,clearcoat:.25,clearcoatRoughness:.5}),
 chrome:new THREE.MeshStandardMaterial({color:'#e9e4ea',metalness:1,roughness:.16}),
 alu:new THREE.MeshStandardMaterial({color:'#cfcbd2',metalness:.9,roughness:.3}),
 aluDark:new THREE.MeshStandardMaterial({color:'#a9a5ad',metalness:.85,roughness:.38}),
 keys:new THREE.MeshStandardMaterial({color:'#17161a',roughness:.6}),
 black:new THREE.MeshStandardMaterial({color:'#0c0b0e',roughness:.35}),
 lacquer:new THREE.MeshPhysicalMaterial({color:'#f30789',roughness:.22,clearcoat:1,clearcoatRoughness:.08}),
 lacquerLight:new THREE.MeshPhysicalMaterial({color:'#ff8cc4',roughness:.3,clearcoat:1,clearcoatRoughness:.1}),
 glass:new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.03,transparent:true,opacity:.14,clearcoat:1,envMapIntensity:1.6}),
 plaster:new THREE.MeshStandardMaterial({color:'#f7c3da',roughness:.82}),
 plasterDark:new THREE.MeshStandardMaterial({color:'#e99bbd',roughness:.85}),
 concrete:new THREE.MeshStandardMaterial({color:'#e6dfe3',roughness:.9}),
 white:new THREE.MeshStandardMaterial({color:'#fbf7f9',roughness:.45}),
 leaf:new THREE.MeshStandardMaterial({color:'#9ccf12',roughness:.55}),
 lime:new THREE.MeshStandardMaterial({color:'#d5ff22',roughness:.4,emissive:'#5a6b00',emissiveIntensity:.2}),
};

// ---------- speaker ----------
function glyphTex(draw){const c=canvas(64,64),x=c.getContext('2d');x.strokeStyle=x.fillStyle='#d9d4dc';x.lineWidth=6;x.lineCap='round';draw(x);return tex(c)}
const GLYPHS=[x=>{x.beginPath();x.moveTo(18,32);x.lineTo(46,32);x.stroke()},x=>{x.beginPath();x.moveTo(22,18);x.lineTo(44,32);x.lineTo(22,46);x.closePath();x.fill()},x=>{x.beginPath();x.moveTo(18,32);x.lineTo(46,32);x.moveTo(32,18);x.lineTo(32,46);x.stroke()}].map(glyphTex);
const ringH=canvas(256,256);{const c=ringH.getContext('2d');for(let r=128;r>0;r-=2){const v=(Math.sin(r*.55)*.5+.5)*(r>40?1:.2);c.fillStyle=`rgb(${v*255|0},${v*255|0},${v*255|0})`;c.beginPath();c.arc(128,128,r,0,Math.PI*2);c.fill()}}
const ringN=tex(normalFrom(ringH,2.2),{srgb:false});
const radiatorMat=new THREE.MeshPhysicalMaterial({color:'#222026',roughness:.48,normalMap:ringN,clearcoat:.3});
const strapC=canvas(512,64);{const c=strapC.getContext('2d');c.fillStyle='#26242b';c.fillRect(0,0,512,64);for(let y=0;y<64;y+=4){c.fillStyle=y%8?'#2e2c33':'#1f1d23';c.fillRect(0,y,512,2)}c.strokeStyle='#d5ff22';c.lineWidth=3;c.setLineDash([12,9]);for(const y of [9,55]){c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke()}}
const strapMat=new THREE.MeshStandardMaterial({map:tex(strapC,{repeat:[3,1]}),roughness:.85});
export function speaker(){const g=new THREE.Group();
 g.add(box(292,200,132,58,MAT.fabric,8));
 for(const s of [-1,1]){g.add(at(box(26,206,138,46,MAT.rubber,6),s*141));
  const rad=new THREE.Mesh(new THREE.CylinderGeometry(56,58,6,64),radiatorMat);rad.rotation.z=Math.PI/2;g.add(at(rad,s*155));
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(20,20,8,48),MAT.chrome);cap.rotation.z=Math.PI/2;g.add(at(cap,s*157))}
 g.add(at(box(176,16,56,8,MAT.rubber),0,99,0));
 GLYPHS.forEach((t,i)=>{const b=at(box(34,10,34,6,MAT.rubber),-52+i*52,108,0);g.add(b);const d=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new THREE.MeshBasicMaterial({map:t,transparent:true,toneMapped:false}));d.rotation.x=-Math.PI/2;g.add(at(d,-52+i*52,113.2,0))});
 g.add(at(box(40,12,6,4,MAT.rubber),0,-70,66));g.add(at(box(22,3,3,1.2,MAT.chrome),0,-70,69.5));
 g.add(at(box(230,10,96,5,MAT.rubber),0,-101,0));
 // strap: flat band looping off the right cap
 const curve=new THREE.CatmullRomCurve3([[154,72,0],[192,96,0],[222,58,0],[220,10,0],[188,-8,0],[158,6,0]].map(p=>new THREE.Vector3(...p)));
 const st=new THREE.Mesh(new THREE.TubeGeometry(curve,80,6,10,false),strapMat);st.scale.z=3.2;g.add(st);
 return shadowy(g)}

// ---------- pedestal / turntable ----------
export function pedestal(r=300){const g=new THREE.Group();g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.02,70,96),MAT.lacquer),0,-35));g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(r*.96,r*.96,8,96),MAT.lacquerLight),0,4));g.add(at(new THREE.Mesh(new THREE.TorusGeometry(r*1.005,4,8,96),MAT.chrome),0,-2).rotateX(Math.PI/2));return shadowy(g)}

// ---------- price tag hanging on a string ----------
export function priceTag(text){const g=new THREE.Group(),c=canvas(300,460),x=c.getContext('2d');
 x.fillStyle='#fbf7f2';x.beginPath();x.moveTo(150,0);x.lineTo(300,90);x.lineTo(300,460);x.lineTo(0,460);x.lineTo(0,90);x.closePath();x.fill();
 x.fillStyle='#cfc4be';x.beginPath();x.arc(150,70,18,0,Math.PI*2);x.fill();x.fillStyle='#0e0d12';x.textAlign='center';x.font=FONT(46,600);x.fillText('R$',150,215);x.font=FONT(150);x.fillText(text.replace(/^R\$\s*/,''),150,355);
 x.font=FONT(26,600);x.fillStyle='#8a7f86';x.fillText('mesmo preço',150,420);
 const side=new THREE.MeshStandardMaterial({color:'#efe9e4',roughness:.8});
 const m=new THREE.Mesh(new THREE.BoxGeometry(150,230,2),[side,side,side,side,new THREE.MeshStandardMaterial({map:tex(c),transparent:true,alphaTest:.5,roughness:.75}),side]);g.add(at(m,0,-80,0)); // hole sits at the origin
 const line=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,150,6),new THREE.MeshStandardMaterial({color:'#1a1a1a',roughness:.6}));g.add(at(line,0,75,0));g.add(at(box(26,16,10,4,MAT.chrome),0,152,0));
 shadowy(g);line.castShadow=false;return g}

// ---------- storefront ----------
function stripeTex(){const c=canvas(512,64),x=c.getContext('2d');for(let i=0;i<16;i++){x.fillStyle=i%2?'#fff4f8':'#f30789';x.fillRect(i*32,0,32,64)}return tex(c)}
function scallopTex(){const c=canvas(512,64),x=c.getContext('2d');for(let i=0;i<16;i++){x.fillStyle=i%2?'#fff4f8':'#f30789';x.fillRect(i*32,0,32,30);x.beginPath();x.arc(i*32+16,30,16,0,Math.PI);x.fill()}return tex(c)}
function signTex(label){const c=canvas(512,128),x=c.getContext('2d');x.fillStyle='#141217';x.fillRect(0,0,512,128);x.fillStyle='#fff';x.font=FONT(72);x.textAlign='center';x.fillText(label,256,92);x.fillStyle='#d5ff22';x.beginPath();x.arc(452,64,12,0,Math.PI*2);x.fill();return tex(c)}
export function storefront(label){const g=new THREE.Group();
 g.add(at(box(470,26,320,8,MAT.concrete),0,-13,30));g.add(at(box(470,8,40,3,MAT.white),0,2,176));
 const W=420,F=0; // facade parts around a window (left) and a door (right)
 g.add(at(box(W,440,200,6,MAT.plaster),0,220,-110));                                       // body behind the front face
 g.add(at(box(30,300,34,4,MAT.plasterDark),-195,150,F));g.add(at(box(30,300,34,4,MAT.plasterDark),195,150,F));
 g.add(at(box(22,300,34,4,MAT.plasterDark),48,150,F));g.add(at(box(W,140,40,6,MAT.plaster),0,370,F));
 g.add(at(box(236,60,40,4,MAT.plasterDark),-72,30,F+4));                                    // sill
 // window: chrome frame, glass, lit interior with the product on a shelf
 const room=new THREE.Mesh(new THREE.BoxGeometry(236,240,150),new THREE.MeshStandardMaterial({color:'#f7d3e4',emissive:'#ff7fbd',emissiveIntensity:.22,side:THREE.BackSide,roughness:.9}));g.add(at(room,-72,180,-70));
 g.add(at(box(200,10,70,3,MAT.white),-72,120,-60));const mini=speaker();mini.scale.setScalar(.62);mini.rotation.y=.4;g.add(at(mini,-72,190,-50));
 const pane=new THREE.Mesh(new THREE.BoxGeometry(236,240,4),MAT.glass);g.add(at(pane,-72,180,F+6));
 for(const [w,h,x,y] of [[244,8,-72,302],[244,8,-72,58],[8,248,-192,180],[8,248,48,180],[6,240,-72,180]])g.add(at(box(w,h,8,2,MAT.chrome),x,y,F+10));
 // door
 g.add(at(box(124,262,10,4,new THREE.MeshPhysicalMaterial({color:'#3b1a33',roughness:.15,metalness:.4,clearcoat:1})),122,131,F-4));
 g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(4,4,90,12),MAT.chrome),84,140,F+8));
 // awning: striped half-pipe + scalloped valance
 const aw=new THREE.Mesh(new THREE.CylinderGeometry(58,58,440,40,1,true,0,Math.PI),new THREE.MeshStandardMaterial({map:stripeTex(),side:THREE.DoubleSide,roughness:.8}));aw.rotation.z=Math.PI/2;aw.rotation.y=0;g.add(at(aw,0,318,F+30));
 const val=new THREE.Mesh(new THREE.PlaneGeometry(440,40),new THREE.MeshStandardMaterial({map:scallopTex(),transparent:true,alphaTest:.5,side:THREE.DoubleSide,roughness:.8}));g.add(at(val,0,300,F+88));
 // sign + lamps
 const sign=new THREE.Mesh(new THREE.BoxGeometry(270,66,12),[0,1,2,3].map(()=>MAT.black).concat([new THREE.MeshBasicMaterial({map:signTex(label),toneMapped:false}),MAT.black]));g.add(at(sign,0,402,F+26));
 for(const x of [-195,195]){g.add(at(new THREE.Mesh(new THREE.SphereGeometry(13,20,14),new THREE.MeshStandardMaterial({color:'#fff6e8',emissive:'#ffd9a8',emissiveIntensity:1.6})),x,270,F+40))}
 // topiary
 g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(30,24,54,24),MAT.white),205,27,120));for(const [y,r] of [[82,34],[128,26],[164,18]])g.add(at(new THREE.Mesh(new THREE.SphereGeometry(r,24,16),MAT.leaf),205,y,120));
 const glow=new THREE.PointLight('#ffb3d6',1.4,700,1.4);g.add(at(glow,-72,200,40));
 return shadowy(g)}

// ---------- laptop ----------
export function laptop(screenTexture){const g=new THREE.Group();
 g.add(at(box(980,26,660,12,MAT.alu,6),0,13,0));
 g.add(at(box(860,4,320,4,MAT.aluDark),0,25,-70));
 const keyGeo=new RoundedBoxGeometry(50,9,50,2,7),keys=new THREE.InstancedMesh(keyGeo,MAT.keys,72),m4=new THREE.Matrix4();let k=0;
 for(let r=0;r<5;r++)for(let c=0;c<14;c++){m4.makeTranslation(-377+c*58,29,-200+r*58);keys.setMatrixAt(k++,m4)}
 m4.compose(new THREE.Vector3(0,29,90),new THREE.Quaternion(),new THREE.Vector3(6.4,1,1));keys.setMatrixAt(k++,m4);m4.makeTranslation(-377,29,90);keys.setMatrixAt(k++,m4);keys.count=k;g.add(keys);
 g.add(at(box(400,3,230,14,MAT.aluDark),0,27,200));
 const lid=new THREE.Group();lid.position.set(0,26,-326);g.add(lid);
 lid.add(at(box(980,640,18,18,MAT.alu,6),0,320,0));lid.add(at(new THREE.Mesh(new THREE.PlaneGeometry(950,612),MAT.black),0,322,-9.6).rotateY(Math.PI));
 const bez=new THREE.Mesh(new THREE.PlaneGeometry(952,614),MAT.black);bez.rotation.y=Math.PI;lid.add(at(bez,0,322,-9.7));
 const front=new THREE.Mesh(new THREE.PlaneGeometry(952,614),MAT.black);lid.add(at(front,0,322,9.4));
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(912,570),new THREE.MeshBasicMaterial({map:screenTexture,toneMapped:false}));lid.add(at(screen,0,326,9.6));
 lid.add(at(new THREE.Mesh(new THREE.CircleGeometry(4,16),MAT.chrome),0,622,9.6));
 lid.rotation.x=-.2;g.userData.lid=lid;g.userData.screen=screen;
 return shadowy(g)}
