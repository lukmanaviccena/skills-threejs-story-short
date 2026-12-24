// ================= SHOT: General Electric $40,000 cheque, 3.4 s (deterministic: window.__t = seconds) =================
const SHOT_LEN=3.4,TS=1.1,sm1=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ramp=(t,a,b)=>sm1((t-a)/(b-a)),V3=(x,y,z)=>new T.Vector3(x,y,z);
scene.add(camera);camera.near=.3;camera.updateProjectionMatrix();
// ---- ONE sun for every character: same direction as the building shadows (SUN). Lit side warm, shadow side cool violet (~22% darker), thin warm rim on the sun side ----
const SUNU={value:SUN.clone().normalize()};
function sunify(root){root.traverse(m=>{
 if(!m.isMesh||!m.material||m.material===shadowM||m.userData.sh)return;
 const g=m.geometry.type,round=g==='CircleGeometry'||(g==='PlaneGeometry'&&Math.abs(m.scale.x-m.scale.y)<.01*m.scale.x),mt=m.material.clone(),tx=!!mt.map,body=tx&&!round,sc=g==='CircleGeometry'?'.5':'1.';
 const key='sun'+(round?'R':'C')+(body?'B':'')+(tx?'T':'')+sc;mt.customProgramCacheKey=()=>key;
 mt.onBeforeCompile=sh=>{sh.uniforms.uSun=SUNU;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uSun;varying vec3 vSL;varying vec2 vLP;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\n vec3 ax_=normalize((modelMatrix*vec4(1.,0.,0.,0.)).xyz),ay_=normalize((modelMatrix*vec4(0.,1.,0.,0.)).xyz),az_=normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz);vSL=vec3(dot(uSun,ax_),dot(uSun,ay_),dot(uSun,az_));vLP=position.xy;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSL;varying vec2 vLP;')
   .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`{
  vec2 p=vLP*${sc}*2.;float fr=gl_FrontFacing?1.:-1.;vec3 n;
  ${round?'float r2=min(dot(p,p),.94);n=vec3(p,fr*sqrt(1.-r2));':'float px=clamp(p.x,-.97,.97);n=vec3(px,0.,fr*sqrt(1.-px*px));'}
  vec3 L=normalize(vec3(vSL.x*1.3,vSL.y,vSL.z));float d=dot(n,L);float lit=smoothstep(-.12,.5,d);
  vec3 tint=mix(vec3(.72,.77,.99),vec3(1.07,1.0,.88),lit);
  ${body?'tint*=mix(.88,1.,smoothstep(-1.,.5,p.y));':''}
  outgoingLight*=tint;
  ${tx?`float sg=vSL.x>=0.?1.:-1.,rs=.5+.5*smoothstep(0.,.4,abs(vSL.x));vec2 ts=vec2(1./256.,0.);
  float a5=texture2D(map,vUv+ts*5.*sg).a,a10=texture2D(map,vUv+ts*10.*sg).a;
  outgoingLight+=vec3(1.,.74,.42)*(1.-a10)*a5*diffuseColor.a*(.55*rs);`:''}
  gl_FragColor = vec4( outgoingLight, diffuseColor.a );}`)};
 m.material=mt})}
// ---- arms: shoulder -> elbow -> hand, coat sleeves + skin hands, posed by two angles (upper arm, forearm) ----
const ARM={hang:[.09,.13,1,1],hold:[.45,-2.35,1,1],throw:[2.7,3.0,1,1],up:[1.95,3.05,1,1],chin:[.2,-2.5,.8,1.34]};
// thinking pose from the real proportions: elbow down and slightly outward (upper arm foreshortened, the elbow is in front), forearm up in front of the body, hand just under the chin
function chinPose(o){const U=(o.hem-246)/2,sx=o.wt/2-8,a1=.2,s1=.8,L1=U*s1,ex=L1*Math.sin(a1),ey=-L1*Math.cos(a1),T=[(128+30)-(128+sx),248-236];   // T = where the mitten should sit (just under the chin), px from the shoulder
 const solve=(hx,hy)=>{const fx=hx-ex,fy=hy-ey;return{fx,fy,d:Math.hypot(fx,fy)}};let q=solve(T[0],T[1]);const h=[T[0]-22*q.fx/q.d,T[1]-22*q.fy/q.d];q=solve(h[0],h[1]);return[a1,Math.atan2(q.fx,-q.fy),s1,q.d/U]}
function mkArms(a){   // smooth painted sleeve ribbon (bends round the elbow, no joint discs) + mitten hand with a thumb
 const o=a.o,{k,X,Y}=common(o),U=Math.max(.3,(o.hem-246)*k)/2,W=(o.kind==='kid'?22:24)*k;
 a.arm=[-1,1].map(s=>({S:[X(128+s*(o.wt/2-8)),Y(248)],rb:limbMesh(a.r.root,'sleeve',o.coat,.05),mt:mittenMesh(a.r.root,o.skin,.58*k,.095),U,s,W}));
 a.r.arms.forEach(x=>x.visible=false)}
const mixA=(p,q,u)=>[0,1,2,3].map(i=>{const a=p[i]===undefined?1:p[i],b=q[i]===undefined?1:q[i];return a+(b-a)*u});
function armPose(a,t){const K=a.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const A=K[i],B=K[Math.min(i+1,K.length-1)],u=B.t>A.t?sm1((t-A.t)/(B.t-A.t)):0;
 a.arm.forEach(m=>{const side=m.s>0?'r':'l',p=mixA(A[side]||A.r,B[side]||B.r,u),L1=m.U*p[2],L2=m.U*p[3],th1=m.s*p[0],th2=m.s*p[1],
  E=[m.S[0]+L1*Math.sin(th1),m.S[1]-L1*Math.cos(th1)],H=[E[0]+L2*Math.sin(th2),E[1]-L2*Math.cos(th2)];
  m.rb.userData.set(m.S,E,H,m.W*1.02,m.W*.86,m.W*.72,m.W*.3);m.mt.userData.set(H,th2,m.s>0?1:-1)})}
ARM.tip=[1.85,2.85,1,1];ARM.hold=[.52,-2.15,1,1];
const B0=-60,F0=60,PIT=-2*Math.PI/180,CAM0=V3(3.0,1.6,-21.0),CAM1=V3(2.5,1.62,-21.7);
const dirB=b=>V3(Math.sin(b*Math.PI/180),0,-Math.cos(b*Math.PI/180)),rtB=V3(Math.cos(B0*Math.PI/180),0,Math.sin(B0*Math.PI/180));
const AXIS=V3(Math.sin(B0*Math.PI/180)*Math.cos(PIT),-Math.sin(PIT),-Math.cos(B0*Math.PI/180)*Math.cos(PIT));
const tanH0=Math.tan(F0/2*Math.PI/180)*.5625,atF=(xf,d)=>CAM0.clone().addScaledVector(dirB(B0),d).addScaledVector(rtB,(xf-.5)*2*tanH0*d);
const acts=[];
const CST=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(12,8,30,.62)');gr.addColorStop(.5,'rgba(12,8,30,.30)');gr.addColorStop(1,'rgba(12,8,30,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function actor(o,x,z,o2,t0,keys,opt){opt=opt||{};
 o.prop='none';const r=buildPerson(o),g=new T.Group(),sh=new T.Mesh(shadowGeo,shadowM);sh.rotation.x=-Math.PI/2;sh.scale.set(2.3,.3,1);
 const cs=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:CST,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));cs.userData.sh=true;cs.rotation.x=-Math.PI/2;{const kk=common(o).k;cs.scale.set(100*kk,42*kk,1)}cs.position.y=.03;   // soft contact shadow right under the feet
 g.add(sh,cs,r.root);scene.add(g);const y0=gY(x,z);g.position.set(x,y0,z);
 const a=Object.assign({g,r,o,x0:x,z0:z,y0,t0,hopH:0,dx:0,dz:0,sh,cs,keys},opt);
 if(o2){const {k,Y}=common(o),L=Array.isArray(o2)?o2:[{t:t0+.03,o:o2}];a.h1=r.root.children[1];a.fc=[{t:-9,m:a.h1}].concat(L.map(f=>{const m=part(r.root,drawHead(Object.assign({},o,f.o),false),256*k,256*k,0,Y(128),.031);m.visible=false;return{t:f.t,m}}))}
 mkArms(a);sunify(r.root);acts.push(a);return a}
const actUpd=(a,t)=>{
 if(a.fc){let j=0;while(j<a.fc.length-1&&t>=a.fc[j+1].t)j++;a.fc.forEach((f,i)=>f.m.visible=i===j)}
 const wk=a.walk?1-ramp(t,0,1.2):0,bob=wk>0?Math.abs(Math.sin(t*11))*.03*wk:0;
 a.g.position.set(a.x0+(a.wx||0)*wk,a.y0+bob,a.z0+(a.wz||0)*wk);a.cs.position.y=.03-bob;armPose(a,t);
 if(a.life){a.r.root.scale.y=1+.0075*Math.sin(6.2832*.32*t);a.r.root.rotation.z=.007*Math.sin(6.2832*.21*t+.8);a.r.root.position.x=.006*Math.sin(6.2832*.21*t+.8)}};

// Garrett Morgan on the left third (~40% of frame height), takes cheque at 1.6 s, tips bowler hat at 2.4 s
const HEROP=atF(.43,4.4);
const HERO=Object.assign(spec('man'),{skin:'#6b4026',coat:'#3a4a68',tie:'#b8342a',shirt:'#f6efdc',hc:'#26242a',hairc:'#17110d',lip:'#7e342b',look:[4,0],h:1.78,type:'suit',hat:'bowler',hair:'short',prop:'none',expr:'calm',glasses:false,stache:true,turn:2});
actor(HERO,HEROP.x,HEROP.z,[{t:1.6,o:{expr:'glad',turn:2}}],1.6,
 [{t:0,r:ARM.hang,l:ARM.hang},{t:1.3,r:ARM.hang,l:ARM.hang},{t:1.6,r:ARM.hold,l:ARM.hold},{t:2.35,r:ARM.hold,l:ARM.hold},{t:2.75,r:ARM.tip,l:ARM.hold},{t:3.4,r:ARM.tip,l:ARM.hold}],{life:true});

// Two General Electric businessmen walking in from the right (0..1.2 s) and stopping on the right third
const GE1P=atF(.78,4.6),GE2P=atF(.87,6.0);
const GE1=Object.assign(spec('man'),{coat:'#232730',hc:'#1c1c22',hat:'fedora',expr:'glad',turn:-2,h:1.76,type:'suit',stache:true});
const GE2=Object.assign(spec('man'),{coat:'#2a2d36',hc:'#1c1c22',hat:'bowler',expr:'calm',turn:-2,h:1.74,type:'suit'});
actor(GE1,GE1P.x,GE1P.z,null,0,[{t:0,r:ARM.hold,l:ARM.hold},{t:1.6,r:ARM.hold,l:ARM.hold},{t:1.95,r:ARM.hang,l:ARM.hang}],{walk:true,wx:rtB.x*2.6,wz:rtB.z*2.6,life:true});
actor(GE2,GE2P.x,GE2P.z,null,0,[{t:0,r:ARM.hang,l:ARM.hang}],{walk:true,wx:rtB.x*2.6,wz:rtB.z*2.6,life:true});

// Big paper cheque (1.2 m wide) clearly reading GENERAL ELECTRIC and $40,000
const cheque=(()=>{const c=cv(512,240),g=c.getContext('2d');
 rr(g,4,4,504,232,10,'#f6eed4',6,INK);rr(g,14,14,484,212,6,null,2,'#6b7a68');
 g.fillStyle='#1c2c44';g.font='bold 36px Georgia,serif';g.textAlign='center';g.fillText('GENERAL ELECTRIC',256,56);
 g.fillStyle='#1c4d2e';g.font='bold 78px Georgia,serif';g.fillText('$40,000',256,144);
 g.strokeStyle='#3a352c';g.lineWidth=3;g.beginPath();g.moveTo(46,192);g.lineTo(220,192);g.moveTo(290,192);g.lineTo(466,192);g.stroke();
 const m=new T.Mesh(new T.PlaneGeometry(1.2,.56),new T.MeshBasicMaterial({map:tex(c),side:T.DoubleSide}));
 scene.add(m);return m})();

// Garrett's T-signal pole visible behind them showing GO
const SIGP=atF(.48,8.2);
const sigG=new T.Group();sigG.position.set(SIGP.x,.04,SIGP.z);
{const wd=lam({color:0x6b4a2b}),ir=lam({color:0x2b2d2f}),bs=new T.Mesh(new T.CylinderGeometry(.42,.52,.26,12),ir);bs.position.y=.13;sigG.add(bs);
 const pl=new T.Mesh(new T.CylinderGeometry(.1,.13,3.5,10),wd);pl.position.y=1.85;sigG.add(pl);
 const cap=new T.Mesh(new T.BoxGeometry(.38,.16,.38),wd);cap.position.y=3.65;sigG.add(cap)}
const sigArm=(txt,bg,fg)=>{const c=cv(256,96),g=c.getContext('2d');rr(g,4,4,248,88,12,bg,6,INK);g.fillStyle=fg;g.font='bold 54px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,128,50);
 const m=new T.Mesh(new T.BoxGeometry(1.25,.46,.08),new T.MeshBasicMaterial({map:tex(c)}));m.position.x=.7;return m};
const goA=sigArm('GO','#2e6b42','#f7f1e0'),goB=sigArm('GO','#2e6b42','#f7f1e0'),goT=sigArm('GO','#2e6b42','#f7f1e0');
goA.position.y=3.4;goB.position.y=3.4;goB.rotation.y=Math.PI/2;goT.position.set(.62,3.75,0);sigG.add(goA,goB,goT);

function shotAt(t){
 for(const a of acts)actUpd(a,t);

 const u=sm1(t/SHOT_LEN);
 camera.position.lerpVectors(CAM0,CAM1,u);
 camera.fov=F0-2.5*u;camera.updateProjectionMatrix();
 camera.projectionMatrix.elements[9]=.22*(1-.15*u);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 camera.lookAt(camera.position.clone().add(AXIS));camera.updateMatrixWorld();

 for(const a of acts){const g=a.g,gx=g.position.x,gz=g.position.z;g.rotation.y=Math.atan2(camera.position.x-gx,camera.position.z-gz);
  const ps=g.rotation.y,dx=.45,dz=-.89,lx=dx*Math.cos(ps)-dz*Math.sin(ps),lz=dx*Math.sin(ps)+dz*Math.cos(ps);a.sh.rotation.z=Math.atan2(-lz,lx);a.sh.position.set(lx*1.15,.04-(g.position.y-a.y0),lz*1.15)}

 // Cheque: held by GE1 as he walks in, handed to Garrett at 1.6 s in the centre of the frame
 const tr=ramp(t,1.25,1.65),gePos=acts[1].g.position,midX=HEROP.x+(GE1P.x-HEROP.x)*.30,midZ=HEROP.z+(GE1P.z-HEROP.z)*.30;
 cheque.position.set(gePos.x+(midX-gePos.x)*tr,1.08-.16*tr,gePos.z+(midZ-gePos.z)*tr);
 cheque.position.addScaledVector(dirB(B0),-.32);
 cheque.rotation.y=Math.atan2(camera.position.x-cheque.position.x,camera.position.z-cheque.position.z);

 if(window.__cam){camera.position.set(...window.__cam.p);camera.fov=window.__cam.f||50;camera.updateProjectionMatrix();camera.lookAt(...window.__cam.l);camera.updateMatrixWorld()}
 pm.uniforms.cNear.value=.3;pm.uniforms.focus.value=4.0;pm.uniforms.range.value=38}
window.__K={drawHead,driverSpec,spec,buildPerson,buildSide,modelT,carriage,limbMesh,mittenMesh};
