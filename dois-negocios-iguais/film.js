// Dois negócios iguais — v2. Pure function of time: window.seek(t) repaints the whole frame, no clocks, no state.
// Layers per frame: shader background (supplied images warped + gradient-mapped to colour shades) → torn-paper collage
// → three.js glass stage → 2D UI → b-roll inserts → captions → transition.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js';
import * as ORB from './lib/engine.es.js';
import * as M from './models.js';
import {RoomEnvironment} from './lib/RoomEnvironment.js';

const W=1080,H=1920,TAU=Math.PI*2,CTRL=window.CONTROLES||{},T=window.TIMING,DUR=T.dur;
const ctrl=(k,d)=>CTRL[k]??d;
const C={pink:ctrl('rosa','#f30789'),lime:ctrl('lima','#d5ff22'),ink:'#0e0d12',paper:'#f6f1f2'};
const cv=document.querySelector('#film');let g=cv.getContext('2d',{alpha:false});
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,u)=>a+(b-a)*u,ramp=(t,a,b)=>clamp((t-a)/(b-a));
const out3=u=>1-Math.pow(1-clamp(u),3),inout=u=>{u=clamp(u);return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2};
const back=u=>{u=clamp(u);const c=1.9;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)};
const rng=a=>()=>{a|=0;a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const AMP=ctrl('movimento',1);
// fonts must be ready before models.js paints its canvas textures (tags, signs)
await Promise.all(['700 80px GS','600 44px GS','500 40px GS'].map(f=>document.fonts.load(f)));

// ---------- timeline from the trimmed voice ----------
const S=T.lines.map(l=>l.t);S.push(DUR);
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
// start time of the nth word in a line that begins with `w`
function wt(line,w,n=0){const ws=T.lines[line-1].words;let k=-1;for(const x of ws)if(norm(x[0]).startsWith(norm(w))&&++k===n)return x[1];return T.lines[line-1].voiceStart}
function we(line,w,n=0){const ws=T.lines[line-1].words;let k=-1;for(const x of ws)if(norm(x[0]).startsWith(norm(w))&&++k===n)return x[2];return T.lines[line-1].voiceStart}
const EV={
 qual:wt(1,'apresentacao')-.55, escolha:wt(1,'escolha'),
 produto:wt(2,'produto'), preco:wt(2,'preco'), mesmo2:wt(2,'mesmo',1),
 procurar:wt(3,'procurar'), vende:wt(3,'vende'), custa:wt(3,'custa'), pedir:wt(3,'pedir'),
 bate:wt(4,'bate'), olho:wt(4,'olho'), entende:wt(4,'entende'), tudo:wt(4,'tudo'),
 vitrine:wt(5,'vitrine'), ele:wt(5,'ele'), decidir:wt(5,'decidir'), contato5:wt(5,'contato'),
 pedro:wt(6,'pedro'), crio:wt(6,'crio'), mostrar:wt(6,'mostrar'), facilitar:wt(6,'facilitar'), contato6:wt(6,'contato'),
};
EV.final=T.voEnd-.2+ctrl('atraso_final',0);
window.EVENTOS=EV;

// ---------- 2D helpers ----------
function font(size,weight=700){return `${weight} ${size}px GS`}
function txt(s,x,y,size=60,color='#fff',weight=700,align='left',maxW){g.font=font(size,weight);g.fillStyle=color;g.textAlign=align;g.textBaseline='alphabetic';maxW?g.fillText(s,x,y,maxW):g.fillText(s,x,y)}
function rr(x,y,w,h,r,fill,stroke,lw=2){g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
// headline that lands word by word (y drop + slight overshoot); `at` = when the first word lands
function headline(words,x,y,size,color,at,t,step=.07,highlight){g.font=font(size);let cx=x;words.forEach((w,k)=>{const u=back(ramp(t,at+k*step,at+k*step+.32)),a=clamp(ramp(t,at+k*step,at+k*step+.12));const ww=g.measureText(w).width;if(a>0){g.save();g.globalAlpha=a;g.translate(cx,y+(1-u)*size*.55);if(highlight&&highlight.includes(k)){const hu=out3(ramp(t,at+k*step+.15,at+k*step+.45));rr(-10,-size*.86,(ww+20)*hu,size*1.08,10,C.lime)}txt(w,0,0,size,highlight&&highlight.includes(k)?C.ink:color);g.restore()}cx+=ww+size*.26})}
const images={},tinted={};
async function load(name,file){const im=new Image;im.src=file;await im.decode();images[name]=im;return im}
function tint(name,color){const im=images[name],c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,c.width,c.height);tinted[name]=c;return c}
// lime scribble drawn on with a left→right reveal; u in 0..1
function scribble(name,x,y,w,rot,u,alpha=1){const c=tinted[name];if(!c||u<=0)return;const h=w*c.height/c.width;g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=alpha;g.beginPath();g.rect(-w/2,-h/2,w*clamp(u),h);g.clip();g.drawImage(c,-w/2,-h/2,w,h);g.restore()}
function sticker(name,x,y,w,rot=0,alpha=1){const im=images[name];const h=w*im.height/im.width;g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=alpha;g.shadowColor='#1a00104d';g.shadowBlur=30;g.shadowOffsetY=14;g.drawImage(im,-w/2,-h/2,w,h);g.restore()}
function sparkle(x,y,r,rot,color=C.lime){g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=color;g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.16:r;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();g.fill();g.restore()}
// torn paper with seeded edges: black grain card (like the approved frames) or white paper
let dotsPattern,dotsInv;
function torn(x,y,w,h,ang,seed,style='black'){const r=rng(seed);g.save();g.translate(x,y);g.rotate(ang);g.beginPath();g.moveTo(-w/2,-h/2);
 for(let a=0;a<=w;a+=14)g.lineTo(-w/2+a,-h/2+r()*20);for(let a=0;a<=h;a+=14)g.lineTo(w/2-r()*18,-h/2+a);for(let a=w;a>=0;a-=14)g.lineTo(-w/2+a,h/2-r()*20);for(let a=h;a>=0;a-=14)g.lineTo(-w/2+r()*18,-h/2+a);g.closePath();
 g.shadowColor='#14000a66';g.shadowBlur=24;g.shadowOffsetY=10;g.fillStyle=style==='black'?'#0d0c10':C.paper;g.fill();g.shadowColor='transparent';
 g.clip();if(style==='black'){g.globalAlpha=.32;g.globalCompositeOperation='screen';g.fillStyle=dotsInv;g.fillRect(-w/2,-h/2,w,h)}else{g.globalAlpha=.16;g.globalCompositeOperation='multiply';g.fillStyle=dotsPattern;g.fillRect(-w/2,-h/2,w,h)}g.restore()}
function cursor(x,y,s=1,click=0){g.save();g.translate(x,y);g.scale(s,s);g.beginPath();g.moveTo(0,0);g.lineTo(10,91);g.lineTo(30,70);g.lineTo(52,105);g.lineTo(69,94);g.lineTo(46,59);g.lineTo(77,52);g.closePath();g.fillStyle='#fff';g.strokeStyle=C.ink;g.lineWidth=5;g.fill();g.stroke();if(click>0&&click<1){g.strokeStyle=C.lime;g.lineWidth=7;g.globalAlpha=1-click;g.beginPath();g.arc(0,0,18+80*click,0,TAU);g.stroke()}g.restore()}
function chip(s,x,y,u,rot=0,fill='#fff',ink=C.ink,size=44){if(u<=0)return;g.save();g.translate(x,y);g.rotate(rot);g.scale(back(u),back(u));g.font=font(size);const w=g.measureText(s).width;rr(-w/2-30,-size*.95,w+60,size*1.65,size*.8,fill);txt(s,0,size*.18,size,ink,700,'center');g.restore()}
function orb(t,x,y,size){const r=ORB.resolvePreset('searching',64);const fr=ORB.MODE_FRAMES[r.mode](size,t*r.speed,r.opts);g.save();g.translate(x-size/2,y-size/2);ORB.paintFrame(g,fr,true,{r:213,g:255,b:34});g.restore()}

// ---------- three.js: renderer shared by the background shader pass and the glass stage ----------
const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.15;
const hex=s=>{s=s.replace('#','');return new THREE.Vector3(parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255)};
const bgScene=new THREE.Scene(),bgCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const bgU={map:{value:null},dotsMap:{value:null},ia:{value:1},time:{value:0},frame:{value:0},warp:{value:.3},zoom:{value:1},rot:{value:0},keep:{value:0},grain:{value:.06},dots:{value:0},soft:{value:1.5},contrast:{value:1},center:{value:new THREE.Vector2()},drift:{value:new THREE.Vector2()},pm:{value:0},
 a0:{value:hex('#000000')},a1:{value:hex('#000000')},a2:{value:hex('#000000')},a3:{value:hex('#000000')},b0:{value:hex('#000000')},b1:{value:hex('#000000')},b2:{value:hex('#000000')},b3:{value:hex('#000000')}};
bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:bgU,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`precision highp float;varying vec2 vUv;uniform sampler2D map,dotsMap;uniform float ia,time,frame,warp,zoom,rot,keep,grain,dots,soft,contrast,pm;uniform vec2 center,drift;uniform vec3 a0,a1,a2,a3,b0,b1,b2,b3;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
 float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<5;k++){s+=a*n(p);p=p*2.03+17.1;a*=.5;}return s;}
 vec3 ramp4(vec3 c0,vec3 c1,vec3 c2,vec3 c3,float l){l=clamp(l,0.,1.);if(l<.35)return mix(c0,c1,l/.35);if(l<.7)return mix(c1,c2,(l-.35)/.35);return mix(c2,c3,(l-.7)/.3);}
 void main(){vec2 p=(vUv-.5)*vec2(.5625,1.);float c=cos(rot),s=sin(rot);p=mat2(c,-s,s,c)*p/zoom+center+drift*time;
  vec2 q=vec2(fbm(p*1.7+time*.12),fbm(p*1.7+vec2(4.7,2.3)-time*.1));vec2 r=vec2(fbm(p*1.7+3.*q+vec2(1.7,9.2)+time*.06),fbm(p*1.7+3.*q+vec2(8.3,2.8)-time*.05));p+=warp*(r-.5);
  vec3 col=texture2D(map,vec2(p.x/ia+.5,p.y+.5),soft).rgb;float l=dot(col,vec3(.299,.587,.114));l=clamp((l-.5)*contrast+.5,0.,1.);
  vec3 gm=mix(ramp4(a0,a1,a2,a3,l),ramp4(b0,b1,b2,b3,l),pm);gm=mix(gm,col,keep);
  float d=texture2D(dotsMap,gl_FragCoord.xy/vec2(620.)).r;gm*=mix(1.,.55+.45*d,dots);
  vec2 v=vUv-.5;gm*=1.-.55*dot(v,v);gm+=(h(gl_FragCoord.xy+frame*vec2(37.,17.))-.5)*grain;gl_FragColor=vec4(gm,1.);}`})));
const textures={};
function texFrom(name){const t=new THREE.Texture(images[name]);t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;textures[name]=t;return t}
// background looks: which supplied image, how it flows, and the two colour shades it drifts between
const P={
 pink:['#2a0016','#9e0052','#ee1287','#ff4fa6'], hot:['#3d0021','#c4006a','#f7158e','#ff62b0'], deep:['#14000b','#5c0031','#d1007a','#ff3d9c'],
 ink:['#050407','#1c1426','#4a2650','#b4307e'], violet:['#0a0610','#2a1238','#6d2a73','#e04aa0'],
 blush:['#7a0040','#f3168f','#ff9ccb','#fff4f8'], peach:['#8c1747','#ff4f8f','#ffb3c9','#fffaf2'],
 duo:['#0e0d12','#3b1030','#f30789','#ffe3f0'], duo2:['#0e0d12','#5a0f3e','#ff5aa8','#fff4f8'],
};
const LOOK={
 hook:{img:'halftone',pal:[P.hot,P.deep],warp:.16,zoom:1.25,dots:0,drift:[.004,.01],contrast:1.1,soft:2.5},
 twins:{img:'greenblur',pal:[P.pink,P.hot],warp:.35,zoom:.9,dots:.25,drift:[-.006,.004],contrast:1.3,soft:1.5},
 messy:{img:'smudge',pal:[P.ink,P.violet],warp:.9,zoom:1.05,dots:.15,drift:[.01,-.012],contrast:1.4,soft:1},
 phone:{img:'greengrad',pal:[P.violet,P.ink],warp:.6,zoom:.8,dots:.5,drift:[0,.03],contrast:1.6,soft:2},
 clean:{img:'greengrad',pal:[P.peach,P.blush],warp:.18,zoom:.75,dots:0,drift:[0,.008],contrast:1.2,soft:3},
 vitrine:{img:'holo',pal:[P.pink,P.hot],warp:.3,zoom:.9,dots:0,keep:.28,drift:[.006,.006],contrast:1.2,soft:1},
 computer:{img:'sparkhalf',pal:[P.deep,P.hot],warp:.25,zoom:.7,dots:0,drift:[0,-.01],contrast:1.5,soft:.5},
 keyboard:{img:'keyboard',pal:[P.duo,P.duo2],warp:.02,zoom:1.05,dots:0,drift:[0,0],contrast:1.25,soft:0,grain:.05},
 outro:{img:'shards',pal:[P.deep,P.pink],warp:.4,zoom:.85,dots:.18,drift:[-.004,.008],contrast:1.3,soft:1.2},
 final:{img:'greenblur',pal:[P.deep,P.hot],warp:.3,zoom:1.2,dots:.22,drift:[.004,-.006],contrast:1.4,soft:1.5},
};
function background(look,t,local,extra={}){const L=LOOK[look],u=bgU;u.map.value=textures[L.img];u.ia.value=images[L.img].width/images[L.img].height;u.time.value=local;u.frame.value=Math.round(t*30);
 u.warp.value=L.warp*AMP;u.zoom.value=(extra.zoom??L.zoom)*(1+.035*local*AMP);u.rot.value=extra.rot??0;u.keep.value=L.keep??0;u.grain.value=L.grain??.07;u.dots.value=L.dots;u.soft.value=L.soft;u.contrast.value=L.contrast;u.center.value.set(...(extra.center||[0,0]));u.drift.value.set(...L.drift);u.pm.value=.5+.5*Math.sin(local*.9);
 ['a0','a1','a2','a3'].forEach((k,i)=>u[k].value=hex(L.pal[0][i]));['b0','b1','b2','b3'].forEach((k,i)=>u[k].value=hex(L.pal[1][i]));
 renderer.render(bgScene,bgCam);g.drawImage(renderer.domElement,0,0)}

// glass stage (environment strips baked to PMREM, adapted from glass-product/demo/studio.js)
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-540,540,960,-960,1,6000);camera.position.set(0,0,2200);camera.lookAt(0,0,0);
const env=new THREE.Scene();env.background=new THREE.Color('#21151e');
function strip(w,h,p,col,k){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);env.add(m)}
strip(35,240,[-180,50,70],'#ffffff',4);strip(35,240,[180,30,-70],'#ffffff',4);strip(210,60,[0,200,30],'#fff3e9',2);strip(100,120,[0,20,-200],'#ff3196',2);strip(120,60,[-10,40,170],'#ffffff',.8);
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(env,0,1,1000).texture;
scene.add(new THREE.HemisphereLight('#ffffff','#754d6c',2));const key=new THREE.DirectionalLight('#ffffff',4);key.position.set(-300,700,1000);scene.add(key);const rim=new THREE.DirectionalLight('#ffb9e5',3);rim.position.set(500,300,-100);scene.add(rim);
const mat=(col,metal=0,rough=.24)=>new THREE.MeshStandardMaterial({color:col,metalness:metal,roughness:rough});
const glass=new THREE.MeshPhysicalMaterial({color:'#ffd9ef',metalness:.08,roughness:.12,transmission:.86,thickness:26,ior:1.46,dispersion:.6,clearcoat:1,side:THREE.DoubleSide});
const chrome=mat('#ece5eb',1,.18),white=mat('#f9f3f7',.15,.28),black=mat('#19171c',.15,.48);
function box(p,w,h,d,r,m,x=0,y=0,z=0){const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,r),m);o.position.set(x,y,z);p.add(o);return o}
function sphere(p,r,m,x,y,z){const o=new THREE.Mesh(new THREE.SphereGeometry(r,32,20),m);o.position.set(x,y,z);p.add(o);return o}
const stages=[];function stage(){const a=new THREE.Group();scene.add(a);stages.push(a);return a}
// fictional product: the detailed speaker from models.js, same in every scene
function speaker(p,s=1){const q=M.speaker();q.rotation.set(.12,-.24,0);q.scale.setScalar(s*.93);p.add(q);return q}
function texPlane(p,w,h,draw,z=30){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true}));m.position.z=z;p.add(m);return m}
const uT=(c,s,x,y,size,col='#fff',wt=700)=>{c.font=font(size,wt);c.fillStyle=col;c.fillText(s,x,y)},uR=(c,x,y,w,h,r,col)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
function pose(o,x,y,s=1,ry=0,rz=0,rx=0){o.position.set(x,y,0);o.scale.setScalar(Math.max(.001,s));o.rotation.set(rx,ry,rz)}
const PRECO=ctrl('preco','R$ 99'),PRODUTO=ctrl('produto','Caixa de som'),CONTATO=ctrl('contato','Quero pedir');

// S1–S4: perspective camera, room reflections and real shadows (models.js)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const pcam=new THREE.PerspectiveCamera(28,W/H,10,20000),envStrips=scene.environment,envRoom=pmrem.fromScene(new RoomEnvironment(),.04).texture;
const sun=new THREE.DirectionalLight('#fff5fa',3.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-1100,right:1100,top:1100,bottom:-1100,near:10,far:8000});sun.shadow.bias=-.0003;scene.add(sun,sun.target);
function ground(parent,opacity=.34){const m=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),new THREE.ShadowMaterial({opacity}));m.rotation.x=-Math.PI/2;m.receiveShadow=true;parent.add(m);return m}
function persp(on,cam){scene.environment=on?envRoom:envStrips;sun.visible=on;key.intensity=on?1.2:4;rim.intensity=on?2.2:3;if(on){pcam.position.set(...cam.pos);pcam.lookAt(...cam.at);pcam.updateProjectionMatrix()}}
// S1 twin storefronts
const s1Stage=stage(),shops=['LOJA A','LOJA B'].map(n=>{const q=M.storefront(n);s1Stage.add(q);return q});ground(s1Stage);
// S2 hero product that splits into two, price tags hanging from the ceiling
const s2Stage=stage(),peds=[0,1].map(()=>{const q=M.pedestal(230);s2Stage.add(q);return q}),spks=[0,1].map(()=>{const q=M.speaker();s2Stage.add(q);return q}),tags=[0,1].map(()=>{const q=M.priceTag(PRECO);s2Stage.add(q);return q});ground(s2Stage,.3);
// S3/S4 laptop whose screen is a live canvas (messy site, then clean site); a speaker pops out of the clean one
const scr=document.createElement('canvas');scr.width=1440;scr.height=900;const sx=scr.getContext('2d'),scrTex=new THREE.CanvasTexture(scr);scrTex.colorSpace=THREE.SRGBColorSpace;scrTex.anisotropy=8;
const lapStage=stage(),lap=M.laptop(scrTex);lapStage.add(lap);ground(lapStage,.3);const popSpk=M.speaker();lapStage.add(popSpk);
// S5 two phones (pull-back reveal)
const phones=stage(),phone=[];
for(let k=0;k<2;k++){const q=new THREE.Group();phones.add(q);box(q,420,990,45,45,chrome);box(q,401,969,49,38,glass);const p=speaker(q,.92);p.position.set(0,170,105);
 texPlane(q,380,910,c=>{uR(c,0,0,380,910,26,k?'#fff1f7':'#19171d');uR(c,110,8,160,22,10,'#151318');uT(c,k?'LOJA B':'LOJA A',24,90,26,k?C.pink:'#eee');
  if(k){uR(c,18,120,344,390,20,'#fbc7e0');uT(c,PRODUTO,25,570,32,'#19151b');uT(c,PRECO,25,644,66,'#19151b');uR(c,18,690,344,100,24,C.lime);uT(c,CONTATO+' ↗',62,755,33,'#1d2508');uT(c,'Contato em um toque.',25,850,24,'#71636c',500)}
  else{uR(c,18,120,344,390,20,'#ffffff10');for(let i=0;i<7;i++)uR(c,18,550+i*38,180+(i%3)*60,12,6,'#ffffff20');uT(c,'Novidades  |  Mais',24,854,22,'#aaa',500)}});phone.push(q)}
// S6 glass type for the CTA word
// brand close: sine-deformed glass blob, rebuilt from base positions on every seek (no state between frames)
const brand=stage(),blobGeo=new THREE.SphereGeometry(150,96,64),blobBase=blobGeo.attributes.position.array.slice();
const blob=new THREE.Mesh(blobGeo,new THREE.MeshPhysicalMaterial({color:'#ffd6ec',metalness:.05,roughness:.06,transmission:.92,thickness:120,ior:1.45,dispersion:1.2,iridescence:.6,clearcoat:1}));brand.add(blob);
function blobAt(t){const p=blobGeo.attributes.position.array;for(let i=0;i<p.length;i+=3){const x=blobBase[i]/150,y=blobBase[i+1]/150,z=blobBase[i+2]/150,k=1+.09*Math.sin(3*x+t*1.1)*Math.sin(3*y+t*1.4)*Math.sin(3*z+t*.8);p[i]=blobBase[i]*k;p[i+1]=blobBase[i+1]*k;p[i+2]=blobBase[i+2]*k}blobGeo.attributes.position.needsUpdate=true;blobGeo.computeVertexNormals()}

// ---------- b-roll content canvases ----------
const feed=document.createElement('canvas');feed.width=270;feed.height=1500;
{const c=feed.getContext('2d'),r=rng(42);uR(c,0,0,270,1500,0,'#141218');const blocks=['PROMO!!!','Aceite os cookies','Newsletter','Últimas notícias','Siga-nos','Baixe o app','Ofertas?','Categorias ▾','Blog','Login'];let y=20;
 for(let i=0;y<1480;i++){const h=60+Math.floor(r()*120);uR(c,10,y,250,h,10,i%5===0?'#e0158a':i%3?'#2a2631':'#3a3442');uT(c,blocks[i%blocks.length],22,y+34,i%5===0?24:18,i%5===0?'#fff':'#bbb',i%5===0?700:500);for(let k=0;k<3;k++)uR(c,22,y+46+k*14,120+r()*100,6,3,'#ffffff22');y+=h+12}}
const SCREEN={tl:[364,58],tr:[626,64],bl:[287,620]},CSCREEN={tl:[141,95],tr:[268,85],bl:[149,197]};
// map a w×h rectangle onto a quad (affine from three corners) in the current transform
function onQuad(q,w,h,draw){g.save();g.transform((q.tr[0]-q.tl[0])/w,(q.tr[1]-q.tl[1])/w,(q.bl[0]-q.tl[0])/h,(q.bl[1]-q.tl[1])/h,q.tl[0],q.tl[1]);g.beginPath();g.rect(0,0,w,h);g.clip();draw();g.restore()}

// ---------- scenes ----------
function hide(){stages.forEach(s=>s.visible=false)}
function stage3D(cam=camera){renderer.render(scene,cam);g.drawImage(renderer.domElement,0,0)}
function shadow(x,y,rx,ry){g.save();g.translate(x,y);g.scale(1,ry/rx);const q=g.createRadialGradient(0,0,0,0,0,rx);q.addColorStop(0,'#17000d77');q.addColorStop(1,'#17000d00');g.fillStyle=q;g.beginPath();g.arc(0,0,rx,0,TAU);g.fill();g.restore()}

// ---------- laptop screens (redrawn every frame from time only) ----------
function sR(x,y,w,h,r,c){sx.fillStyle=c;sx.beginPath();sx.roundRect(x,y,w,h,r);sx.fill()}
function sT(s,x,y,size,c,w=700,al='left'){sx.font=font(size,w);sx.fillStyle=c;sx.textAlign=al;sx.fillText(s,x,y)}
function messySite(l){const r=rng(77);sx.globalAlpha=1;sx.fillStyle='#ececec';sx.fillRect(0,0,1440,900);
 sx.fillStyle='#ff3b30';sx.fillRect(0,0,1440,46);sx.save();sx.beginPath();sx.rect(0,0,1440,46);sx.clip();const mq='★ MEGA PROMO ★ FRETE GRÁTIS* ★ SÓ HOJE ★ CUPOM NOVO10 ★ ATENDIMENTO 24H* ';for(let k=-1;k<4;k++)sT(mq,k*900-(l*260)%900,32,22,'#fff',700);sx.restore();
 sx.fillStyle='#fff';sx.fillRect(0,46,1440,74);sT('loja.com.br',30,98,34,'#2a5bd7',700);'INÍCIO  PRODUTOS▾  OFERTAS  NOVIDADES  MAIS▾  BLOG  SOBRE  AJUDA  LOJAS  MENU'.split('  ').forEach((s,k)=>sT(s,330+k*104,92,15,'#666',600));
 const sl=Math.floor(l/.7)%3;sR(30,140,900,300,10,['#ffd21f','#3fb6ff','#ff7a00'][sl]);sT(['LIQUIDA TOTAL','ATÉ 70% OFF','SÓ ESSA SEMANA'][sl],70,270,76,'#1b1b1b',700);sT('*consulte condições',72,320,22,'#333',500);
 sT('‹',44,310,60,'#0006');sT('›',890,310,60,'#0006');[0,1,2].forEach(k=>{sx.fillStyle=k===sl?'#222':'#0003';sx.beginPath();sx.arc(450+k*24,420,7,0,TAU);sx.fill()});
 for(let k=0;k<8;k++){const x=30+(k%4)*228,y=460+Math.floor(k/4)*210;sR(x,y,212,196,8,'#fff');sR(x+10,y+10,192,110,6,['#d9d9e3','#e7d8d0','#d0e2d6','#e3d0de'][k%4]);
  if(k===6){sR(x+70,y+40,72,56,14,'#2b2930');sR(x+64,y+50,10,36,4,'#1b1a1f');sR(x+138,y+50,10,36,4,'#1b1a1f')}else{sx.fillStyle='#0002';sx.beginPath();sx.arc(x+106,y+66,26+r()*10,0,TAU);sx.fill()}
  sT(['Produto','Ver mais','Novidade','Clique aqui'][k%4],x+12,y+148,17,'#333',600);sR(x+12,y+162,90+r()*80,8,4,'#0002');sT('consulte',x+12,y+188,13,'#999',500)}
 sR(960,140,450,420,10,'#fff');sT('MAIS VENDIDOS',984,182,20,'#e0115f',700);for(let k=0;k<6;k++){sR(984,200+k*56,44,44,6,'#ddd');sR(1040,208+k*56,200+r()*120,10,5,'#0002');sR(1040,228+k*56,120,8,4,'#0001')}
 sR(960,580,450,280,10,'#2a5bd7');sT('BAIXE NOSSO APP',990,650,34,'#fff',700);sT('e ganhe 5%* na 1ª compra',990,694,20,'#fff',500);sR(990,740,180,56,28,'#fff');sT('Baixar',1080,776,22,'#2a5bd7',700,'center');
 // popups pile up
 const p1=ramp(l,.2,.42),p2=ramp(l,.5,.7),p3=ramp(l,.8,1);
 if(p1>0){sx.fillStyle=`rgba(0,0,0,${.45*p1})`;sx.fillRect(0,0,1440,900);sx.save();sx.translate(720,430);const s=back(p1);sx.scale(s,s);sR(-300,-180,600,360,18,'#fff');sT('×',270,-140,40,'#999',500);sT('ASSINE NOSSA',0,-80,44,'#111',700,'center');sT('NEWSLETTER!',0,-28,44,'#e0115f',700,'center');sR(-240,20,480,64,10,'#eee');sT('seu melhor e-mail',-220,62,22,'#999',500);sR(-240,104,480,56,10,'#e0115f');sT('QUERO RECEBER',0,141,24,'#fff',700,'center');sx.restore()}
 if(p2>0){sx.save();sx.translate(0,110*(1-out3(p2)));sR(0,790,1440,110,0,'#1c1c22');sT('Usamos cookies para melhorar sua experiência. Ao continuar você concorda com…',40,852,20,'#ddd',500);sR(1060,815,160,56,10,'#e0115f');sT('Aceitar',1140,851,22,'#fff',700,'center');sR(1236,815,170,56,10,'#444');sT('Configurar',1321,851,22,'#fff',600,'center');sx.restore()}
 if(p3>0){sx.save();sx.translate(1340,700);const s=back(p3);sx.scale(s,s);sR(-250,-70,230,64,32,'#fff');sT('Precisa de ajuda?',-135,-29,19,'#333',600,'center');sx.fillStyle='#16a34a';sx.beginPath();sx.arc(30,0,42,0,TAU);sx.fill();sT('?',30,14,40,'#fff',700,'center');sx.restore()}
 scrTex.needsUpdate=true}
function cleanSite(t){const at=[EV.bate-.1,EV.olho-.05,EV.entende-.05],v=k=>out3(ramp(t,at[k],at[k]+.3));
 const gr=sx.createLinearGradient(0,0,1440,900);gr.addColorStop(0,'#fff8fb');gr.addColorStop(1,'#ffe6f1');sx.fillStyle=gr;sx.fillRect(0,0,1440,900);
 sT('LOJA B',80,96,36,'#19121a',700);sx.fillStyle=C.pink;sx.beginPath();sx.arc(232,84,8,0,TAU);sx.fill();['Produto','Entrega','Contato'].forEach((s,k)=>sT(s,820+k*150,92,22,'#5b4a55',600));sR(1250,58,150,52,26,C.lime);sT('Pedir',1325,92,22,'#182006',700,'center');
 sx.fillStyle='#ffd0e6';sx.beginPath();sx.arc(1080,500,290,0,TAU);sx.fill();sx.fillStyle='#ffe3f0';sx.beginPath();sx.arc(1080,500,210,0,TAU);sx.fill();
 const item=(k,draw)=>{const a=v(k);if(a<=0)return;sx.save();sx.globalAlpha=a;sx.translate(0,30*(1-a));draw();sx.restore()};
 sR(90,170,250,46,23,'#19121a');sT('Novo · em estoque',215,201,20,'#fff',600,'center');
 item(0,()=>{sT(PRODUTO,86,330,104,'#19121a',700);sT('Som que vai com você. Bateria de 12 h.',90,384,30,'#6b5864',500)});
 item(1,()=>{sT(PRECO,84,540,136,'#19121a',700);sT('no Pix ou em 3x sem juros',90,590,28,'#6b5864',500)});
 item(2,()=>{sR(86,640,470,108,54,C.lime);sT(CONTATO+'  ↗',321,708,40,'#182006',700,'center');sT('✓ Entrega em 24 h     ✓ Troca grátis',90,808,24,'#5b4a55',600)});
 // one-look checks on "tudo isso"
 [[50,300],[50,505],[50,694]].forEach(([x,y],k)=>{const c=ramp(t,EV.tudo+k*.09,EV.tudo+k*.09+.22);if(c>0){sx.save();sx.translate(x,y);sx.scale(back(c),back(c));sx.fillStyle=C.lime;sx.beginPath();sx.arc(0,0,24,0,TAU);sx.fill();sx.strokeStyle='#182006';sx.lineWidth=6;sx.lineCap='round';sx.beginPath();sx.moveTo(-10,0);sx.lineTo(-2,8);sx.lineTo(11,-8);sx.stroke();sx.restore()}});
 scrTex.needsUpdate=true}

function s1(t,l){ // hook: two identical storefronts, which one would you call?
 background('hook',t,l);
 torn(150,1830,700,330,-.08,11);torn(980,1760,520,420,.22,12);torn(-40,90,520,300,-.18,13);
 hide();s1Stage.visible=true;persp(true,{pos:[mix(-120,90,l/3.4),mix(760,640,l/3.4),mix(4000,3650,out3(l/3.4))],at:[0,220,0]});sun.position.set(-1300,2100,1700);
 for(let j=0;j<2;j++){const u=out3(ramp(t,-.3+j*.1,.5+j*.1)),dir=j?1:-1;shops[j].position.set(dir*(250+520*(1-u)),0,0);shops[j].rotation.y=-dir*(.2+.5*(1-u));shops[j].scale.setScalar(.98)}
 stage3D(pcam);
 headline(['Dois','negócios','iguais.'],70,330,88,'#fff',-.2,t);headline(['Qual','você','chamaria?'],70,440,88,C.ink,EV.qual,t,.08,[2]);
 scribble('scrib_04',840,590,300,.1,out3(ramp(t,EV.qual+.2,EV.qual+.8)));
 // indecisive cursor hops between the two shop windows
 if(t>EV.qual+.3){const k=Math.floor((t-EV.qual-.3)/.55),f=inout(((t-EV.qual-.3)/.55)%1),x0=k%2?760:300,x1=k%2?300:760;cursor(mix(x0,x1,f),mix(1060,1020,Math.sin(f*Math.PI)),1.05);
  chip('?',x1+80,960,ramp(t,EV.qual+.3+k*.55+.3,EV.qual+.3+k*.55+.5),.2,C.lime,C.ink,56)}
 sparkle(960,1480,64,t*.6);sparkle(110,720,38,-t*.5,'#fff');
}
function s2(t,l){ // one product spins alone, splits into two identical ones; price tags drop on "mesmo preço"
 background('twins',t,l);
 torn(-20,1760,560,400,.12,21);torn(1010,130,520,330,-.2,22);torn(1080,1700,420,520,-.3,23,'white');
 hide();s2Stage.visible=true;const sp=inout(ramp(t,EV.produto-.3,EV.produto+.3));
 persp(true,{pos:[0,mix(520,640,sp),mix(2700,3700,sp)],at:[0,mix(230,200,sp),0]});sun.position.set(-1100,2300,1500);
 const spin=-.7+l*1.1;
 for(let j=0;j<2;j++){const dir=j?1:-1,x=dir*250*sp,ss=mix(1.75,1.2,sp),ps=mix(1.45,1,sp);
  peds[j].position.set(x,0,0);peds[j].scale.set(ps,1,ps);spks[j].position.set(x,8+101*ss,0);spks[j].scale.setScalar(ss);spks[j].rotation.set(0,spin,0);
  const d=t-EV.mesmo2+.25-j*.07,drop=out3(ramp(d,0,.32)),sw=d>.32?.42*Math.exp(-3.2*(d-.32))*Math.sin(10*(d-.32)):0;
  tags[j].visible=d>0;tags[j].scale.setScalar(1.45);tags[j].position.set(x+dir*40,mix(1500,600,drop),190);tags[j].rotation.set(0,dir*.25,sw*dir)}
 stage3D(pcam);
 headline(['Mesmo','produto.'],70,330,92,'#fff',EV.produto-.15,t);headline(['Mesmo','preço.'],70,440,92,C.ink,EV.mesmo2-.12,t,.1,[1]);
 sparkle(940,1460,60,t*.5);sparkle(130,760,36,-t*.6,'#fff');
}
function laptopShot(cam,ry){hide();lapStage.visible=true;persp(true,cam);sun.position.set(-1200,2400,1800);lap.position.set(0,0,0);lap.scale.setScalar(.84);lap.rotation.y=ry}
function s3(t,l){ // first shop: a cluttered site where you have to hunt
 const inB=t>=EV.procurar-.05;
 if(!inB){background('messy',t,l);torn(980,1760,600,420,.25,31);torn(80,1820,520,300,-.1,32,'white');
  laptopShot({pos:[mix(260,120,l/1.5),mix(980,900,l/1.5),mix(3400,3050,out3(l/1.5))],at:[0,250,0]},mix(.24,.14,l/1.5));popSpk.visible=false;messySite(l);stage3D(pcam);
  headline(['Na','primeira,'],70,300,80,'#fff',S[2]-.05,t);headline(['você','precisa','procurar.'],70,395,80,C.lime,S[2]+.25,t);
  const pts=[[300,820],[720,900],[380,1040],[700,1120],[460,1240]],s=clamp(l/1.5)*4,k=Math.min(3,Math.floor(s)),f=s-k,x=mix(pts[k][0],pts[k+1][0],inout(f)),y=mix(pts[k][1],pts[k+1][1],inout(f));
  orb(t,x+90,y+150,110);cursor(x,y,1);
  return}
 // b-roll: hand on a phone scrolling an endless cluttered page, the three questions pop around it
 const b=t-EV.procurar;background('phone',t,b);
 torn(540,150,1200,260,-.03,33);
 const hx=560+30*Math.sin(b*1.4),hy=980,hs=1.38+.06*b,hr=-.06+.02*Math.sin(b*2);
 g.save();g.translate(hx,hy);g.rotate(hr);g.scale(hs,hs);g.translate(-358,-441);
 const scroll=(Math.sin(b*2.2)*.5+.5)*820+b*120;onQuad(SCREEN,270,600,()=>{g.drawImage(feed,0,-scroll%880)});
 g.drawImage(images.cut_hand_screen,0,0);g.restore();
 const q=[['O que vende?',EV.vende,250,560,-.08],['Quanto custa?',EV.custa,800,760,.07],['Como pedir?',EV.pedir,300,1330,-.05]];
 q.forEach(([s,at,x,y,r])=>chip(s,x,y,ramp(t,at-.08,at+.2),r,C.lime,C.ink,50));
 scribble('scrib_05',860,1330,230,.2,ramp(t,EV.pedir,EV.pedir+.4),.9);
 txt('procurar…',70,300,80,'#fff',700);
}
function s4(t,l){ // second shop: one look and it's all there; the product pops out of the screen
 background('clean',t,l);
 torn(-30,1780,560,360,.1,41,'white');torn(1060,120,480,300,-.22,42);
 laptopShot({pos:[mix(-200,-60,l/2.8),mix(900,820,l/2.8),mix(3300,2950,out3(l/2.8))],at:[0,260,0]},mix(-.2,-.1,l/2.8));cleanSite(t);
 const p=back(ramp(t,EV.bate-.15,EV.bate+.35));popSpk.visible=p>0;popSpk.position.set(mix(230,240,p),mix(330,440,p),mix(-300,300,p));popSpk.scale.setScalar(.25+.72*p);popSpk.rotation.set(.1,-.6+l*.7,0);
 stage3D(pcam);
 headline(['Na','segunda,'],70,300,80,'#fff',S[3]-.05,t);headline(['bateu','o','olho.','Entendeu.'],70,395,80,C.ink,EV.olho-.25,t,.07,[3]);
 sparkle(140,1500,60,t*.7);sparkle(950,1450,44,-t*.5,'#fff');
}
function s5(t,l){ // the site is the shop window
 const inB=t>=EV.vitrine-.04&&t<EV.ele-.06;
 if(inB){const b=t-EV.vitrine;background('computer',t,b);torn(540,1800,1250,300,.04,51);
  const s=1.85+.12*b;g.save();g.translate(540,980);g.rotate(-.04+.02*b);g.scale(s,s);g.translate(-230,-205);
  onQuad(CSCREEN,260,210,()=>{g.fillStyle='#fff1f7';g.fillRect(0,0,260,210);for(let i=0;i<8;i++){g.fillStyle=i%2?'#fff':C.pink;g.beginPath();g.moveTo(i*33,0);g.lineTo(i*33+33,0);g.lineTo(i*33+28,46);g.lineTo(i*33-5,46);g.closePath();g.fill()}
   rr(22,62,120,120,10,'#2b2930');rr(40,92,84,62,14,'#3c3843');rr(160,70,82,30,8,C.ink);txt(PRECO,201,94,20,'#fff',700,'center');rr(160,140,82,34,12,C.lime);txt('Pedir',201,163,18,C.ink,700,'center')});
  g.drawImage(images.cut_computer,0,0);g.restore();
  scribble('scrib_15',300,620,360,.2,ramp(b,.05,.4));sparkle(850,640,70,t);sparkle(220,1360,46,-t,'#fff');
  txt('vitrine',70,330,110,'#fff');return}
 background('vitrine',t,l);
 torn(1000,1790,560,400,-.2,52);torn(40,1820,480,280,.15,53,'white');torn(1010,110,420,260,-.2,54);
 hide();phones.visible=true;const pull=inout(ramp(l,0,1.1)),bob=Math.sin(l*1.1)*8*AMP;
 pose(phone[1],mix(0,238,pull),mix(-40,-120,pull)+bob,mix(1.3,.86,pull),-.13*pull,-.03*pull);pose(phone[0],mix(-900,-238,pull),-120-bob,.8,.13,.04);
 shadow(290,1400,230,34);shadow(790,1400,230,34);stage3D();
 headline(['Seu','site','é'],70,300,92,'#fff',S[4]+.15,t);headline(['a','sua','vitrine.'],70,405,92,C.ink,S[4]+.3,t,.07,[2]);
 // tap on the clear phone's contact button, then the conversation starts
 if(t>EV.ele){const cu=inout(ramp(t,EV.ele,EV.contato5-.1));const tapT=EV.contato5;cursor(mix(1030,792,cu),mix(1600,1268,cu),1.3,ramp(t,tapT,tapT+.5));
  const v=ramp(t,tapT+.12,tapT+.4);if(v>0){g.save();g.translate(760,1130);g.scale(back(v),back(v));rr(-280,-60,560,110,40,'#fff',C.ink,4);g.beginPath();g.moveTo(150,48);g.lineTo(190,90);g.lineTo(200,48);g.fillStyle='#fff';g.fill();txt(ctrl('mensagem','Oi! Quero fazer um pedido'),0,12,36,C.ink,700,'center');g.restore()}
  if(t>tapT+.45)chip('Conversa iniciada ✓',760,1520,ramp(t,tapT+.45,tapT+.7),0,C.lime,C.ink,36)}
 sparkle(120,1400,70,t*.6);
}
function s6(t,l){ // Pedro Borela (name + @ stay on screen to the end), what he builds, brand close
 const inB=t>=EV.crio-.04&&t<EV.mostrar-.08,fin=t>=EV.final;
 if(inB){const b=t-EV.crio;background('keyboard',t,b,{zoom:1.05+.05*b,center:[0,-.08]});
  // a site assembling in a glass window over the typing hands
  g.save();g.translate(540,800);const s=back(ramp(b,0,.3));g.scale(s,s);rr(-380,-300,760,600,34,'#ffffffd9','#fff',3);rr(-380,-300,760,64,[34,34,0,0],'#ffffff');[0,1,2].forEach(k=>{g.beginPath();g.arc(-340+k*30,-268,9,0,TAU);g.fillStyle=['#ff5f57','#febc2e','#28c840'][k];g.fill()});
  rr(-230,-290,460,44,22,'#f2e9ee');txt('pedroborela.dev',0,-259,24,'#5a4652',600,'center');
  const blocks=[[-340,-210,680,170,C.pink],[-340,-20,320,240,'#2b2930'],[0,-20,340,70,C.ink],[0,70,340,40,'#e8dde3'],[0,140,340,80,C.lime]];
  blocks.forEach(([x,y,w,h,c],k)=>{const v=out3(ramp(b,.15+k*.2,.35+k*.2));if(v>0){g.globalAlpha=v;rr(x,y+18*(1-v),w*mix(.6,1,v),h,16,c);g.globalAlpha=1}});
  if(b>.95)txt(PRECO,170,30,44,'#fff',700,'center');if(b>1.15)txt(CONTATO,170,192,34,C.ink,700,'center');g.restore();
  // name lockup stays during the b-roll
  txt(ctrl('nome','Pedro Borela'),76,300,84,'#fff');rr(76,336,470,74,37,C.lime);txt(ctrl('handle','@pedroborela.dev'),311,386,38,C.ink,700,'center');
  txt('Crio sites',70,1380,110,'#fff');return}
 background(fin?'final':'outro',t,l);
 torn(-10,1810,640,380,.06,61);torn(1010,150,520,330,-.25,62);torn(1050,1680,380,520,.2,63,'white');
 hide();
 // brand close: glass blob (the hero of pedroborela.dev) rises beside the name
 if(fin){const c=t-EV.final;brand.visible=true;blobAt(t);pose(blob,240,520+Math.sin(c*1.3)*10*AMP,1.3*back(ramp(c,0,.5)),.3*c,0,.15);stage3D()}
 const nIn=out3(ramp(t,S[5]-.05,S[5]+.3));
 g.save();g.translate(0,60*(1-nIn));g.globalAlpha=nIn;
 headline(['Eu','sou','o'],80,560,64,'#fff',S[5]+.05,t,.08);
 headline(['Pedro'],76,760,210,'#fff',EV.pedro-.05,t);headline(['Borela'],76,960,210,C.ink,EV.pedro+.12,t);
 g.restore();{const v=ramp(t,EV.pedro+.4,EV.pedro+.7);if(v>0){g.save();g.translate(360,1076);g.scale(back(v),back(v));rr(-280,-46,560,92,46,C.lime);txt(ctrl('handle','@pedroborela.dev'),0,17,46,C.ink,700,'center');g.restore()}}
 if(!fin){scribble('scrib_00',820,1180,300,-.25,ramp(t,EV.pedro+.4,EV.pedro+.8));
  // after the b-roll: what the sites do
  if(t>EV.mostrar-.08){chip('o que você oferece',540,1290,ramp(t,EV.mostrar-.08,EV.mostrar+.2),-.04,'#fff',C.ink,46);chip('↗ primeiro contato',600,1400,ramp(t,EV.facilitar-.3,EV.facilitar),.03,C.lime,C.ink,46)}
  sparkle(930,420,70,t*.6);return}
 const c=t-EV.final,v=out3(ramp(c,.25,.6));
 if(v>0){g.save();g.globalAlpha=v;g.translate(0,30*(1-v));txt(ctrl('linha_marca','dev full-stack · sites para negócios'),80,1235,48,'#fff',600);g.restore()}
 scribble('scrib_10',330,1290,500,0,ramp(c,.6,1.1));
 sparkle(960,300,64,t*.7);sparkle(560,610,34,-t*.9,'#fff');
}
const SCENES=[s1,s2,s3,s4,s5,s6];
function sceneAt(t){let i=0;while(i<5&&t>=S[i+1])i++;return i}
function renderScene(i,t){persp(false);SCENES[i](t,t-S[i])}

// ---------- captions (3-word chunks, active word in lime) ----------
function caption(t){if(ctrl('legendas',true)===false)return;const line=T.lines.find(l=>t>=l.voiceStart-.05&&t<=l.voiceStart+l.d+.12);if(!line)return;
 const ws=line.words;let j=ws.findIndex(w=>t>=w[1]-.03&&t<w[2]+.05);if(j<0)j=Math.max(0,ws.findLastIndex(w=>t>=w[1]));const a=Math.floor(j/3)*3,part=ws.slice(a,a+3);
 g.font=font(56);const ww=part.map(w=>g.measureText(w[0]).width),total=ww.reduce((p,q)=>p+q,0)+(part.length-1)*16;let x=540-total/2;
 const pop=back(ramp(t,part[0][1]-.04,part[0][1]+.14));g.save();g.translate(540,1585);g.scale(pop,pop);g.translate(-540,-1585);
 for(let k=0;k<part.length;k++){g.font=font(56);g.lineJoin='round';g.lineWidth=12;g.strokeStyle=C.ink;g.textAlign='left';g.strokeText(part[k][0],x,1605);txt(part[k][0],x,1605,56,k+a===j?C.lime:'#fff');x+=ww[k]+16}g.restore()}

// ---------- transitions ----------
const buf=document.createElement('canvas');buf.width=W;buf.height=H;const bg2=buf.getContext('2d',{alpha:false});
const buf3=document.createElement('canvas');buf3.width=W;buf3.height=H;const bg3=buf3.getContext('2d',{alpha:false});
function renderInto(ctx,i,t){const keep=g;g=ctx;renderScene(i,t);g=keep}
function transition(t){
 // 1→2 whip push with streaks
 let c=S[1],u=ramp(t,c-.16,c+.16);if(u>0&&u<1){renderInto(bg2,0,Math.min(t,c-.001));renderInto(bg3,1,Math.max(t,c));const p=inout(u);
  g.save();for(let k=3;k>=0;k--){g.globalAlpha=k?.14:1;g.drawImage(buf,-W*p+k*45,0);g.drawImage(buf3,W*(1-p)+k*45,0)}g.restore();return 'whip'}
 // 2→3 TV glitch
 c=S[2];u=ramp(t,c-.1,c+.22);if(u>0&&u<1){const f=Math.round(t*30),r=rng(900+f);for(let k=0;k<9;k++){const y=r()*H,h=30+r()*140,dx=(r()-.5)*220;g.drawImage(cv,0,y,W,h,dx,y,W,h)}
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=.5;g.drawImage(cv,14,0);g.restore();sticker('cut_tv',540+(r()-.5)*40,960,mix(980,760,u),(r()-.5)*.1,1-u*.6);return 'glitch'}
 // 3→4 iris open from the centre with a lime ring
 c=S[3];u=ramp(t,c,c+.32);if(u>0&&u<1){const r0=inout(u)*1200;renderInto(bg2,2,c-.001);g.save();g.beginPath();g.rect(0,0,W,H);g.arc(540,960,r0,0,TAU,true);g.clip();g.drawImage(buf,0,0);g.restore();g.strokeStyle=C.lime;g.lineWidth=26*(1-u)+4;g.beginPath();g.arc(540,960,r0,0,TAU);g.stroke();return 'iris'}
 // 5→6 torn black paper sweeps across
 c=S[5];u=ramp(t,c-.2,c+.2);if(u>0&&u<1){const x=mix(-900,1980,inout(u));torn(x,960,1500,2400,.12,77);return 'paper'}
 // b-roll cuts: one-frame white flash
 for(const b of [EV.procurar-.05,EV.vitrine-.04,EV.crio-.04,EV.mostrar-.08,EV.ele-.06,EV.final]){const v=ramp(t,b,b+.1);if(v>0&&v<1){g.save();g.globalAlpha=(1-v)*.55;g.fillStyle='#fff';g.fillRect(0,0,W,H);g.restore()}}
 return null}

function draw(t){t=clamp(t,0,DUR-1e-3);const i=sceneAt(t);renderScene(i,t);transition(t);caption(t);window.__lastFrame=t}

window.ready=(async()=>{
 await Promise.all(['700 80px GS','600 44px GS','500 40px GS'].map(f=>document.fonts.load(f)));
 await Promise.all([['halftone','assets/b3ac3b0ef2297002ad28a75edff1e1d4.jpg'],['greenblur','assets/684c8862a92bc8d3b662340bcd5899f2.jpg'],['smudge','assets/bae0715e2f70bdbd1af1431461dec987.jpg'],['greengrad','assets/5213612e8e4fe6449beea4e087272490.jpg'],['holo','assets/holo_crop.jpg'],['sparkhalf','assets/502ca38f11741508b983858048cf9f06.jpg'],['keyboard','assets/9b0d17bcba18ed01104db547746ce27f.jpg'],['shards','assets/200d105f5a2fbf90fdecdccc8f1fe825.jpg'],['star','assets/649180d3a43433915708e86a4733b9a4.jpg'],
  ['cut_hand_screen','assets/cut_hand_screen.png'],['cut_computer','assets/cut_computer.png'],['cut_tv','assets/cut_tv.png'],...['00','04','05','06','10','15'].map(k=>['scrib_'+k,`assets/scrib_${k}.png`])].map(([n,f])=>load(n,f)));
 ['halftone','greenblur','smudge','greengrad','holo','sparkhalf','keyboard','shards','star'].forEach(texFrom);bgU.dotsMap.value=textures.halftone;
 ['00','04','05','06','10','15'].forEach(k=>tint('scrib_'+k,C.lime));dotsPattern=g.createPattern(images.halftone,'repeat');{const c=document.createElement('canvas'),im=images.halftone;c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.filter='invert(1)';x.drawImage(im,0,0);dotsInv=g.createPattern(c,'repeat')}
 window.seek=draw;draw(0);return true})();
// preview only: audio clock drives seek
if(new URLSearchParams(location.search).has('play')){document.body.classList.add('preview');const audio=document.querySelector('#mix'),btn=document.querySelector('#play');btn.onclick=async()=>{await window.ready;if(audio.paused){await audio.play();btn.textContent='Ⅱ Pausar'}else{audio.pause();btn.textContent='▶ Reproduzir com som'}};(function play(){if(!audio.paused)window.seek(audio.currentTime);requestAnimationFrame(play)})();cv.onclick=()=>btn.click()}
