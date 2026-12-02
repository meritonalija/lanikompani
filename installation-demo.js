import * as T from './vendor/three/three.module.min.js';

const host=document.querySelector('#installation-demo');
function loadDemo(){init(host).catch(err=>{
  console.warn('Installation visualization:',err);
  host.classList.add('installation-unavailable');
  host.querySelector('.installation-controls').hidden=true;
  host.querySelector('.installation-status').textContent=document.documentElement.lang==='en'?'3D preview unavailable on this device.':'Pamja 3D nuk është e disponueshme në këtë pajisje.';
});}
if(host){const lazy=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){lazy.disconnect();loadDemo();}},{rootMargin:'240px'});lazy.observe(host);}
async function init(root){
  const view=root.querySelector('.installation-view');
  const status=root.querySelector('.installation-status');
  const title=root.querySelector('.installation-stage-title');
  const description=root.querySelector('.installation-stage-desc');
  const slider=root.querySelector('input');
  const play=root.querySelector('.installation-play');
  const step=root.querySelector('.installation-step');
  const en=()=>document.documentElement.lang==='en';
  const phases=[
    [0,'Hapësira e përgatitur','Prepared opening','Hapësira e murit para vendosjes së dritares.','The wall opening before the window is installed.'],
    [2.4,'Vendosja e kornizës','Positioning the frame','Korniza pozicionohet në hapësirë dhe nivelohet.','The frame is positioned and aligned in the opening.'],
    [5.6,'Fiksimi mekanik','Mechanical fixing','Pikat e fiksimit lidhin kornizën me murin.','Mechanical fixings connect the frame to the wall.'],
    [8.6,'Izolimi i nyjes','Joint insulation','Hapësira ndërmjet murit dhe kornizës mbushet me material izolues.','Insulation fills the joint between wall and frame.'],
    [11.7,'Mbrojtja e jashtme','Exterior sealing','Shiriti i jashtëm mbulon nyjen sipas zgjidhjes së montimit.','The exterior sealing tape covers the joint as specified.'],
    [14.9,'Krahët dhe xhami','Sashes and glazing','Vendosen elementet e xhamuara me tri fletë xhami.','The pre-glazed triple-pane sashes are fitted.'],
    [18.3,'Roleta e aluminit','Aluminium shutter','Vendosen kutia dhe udhëzuesit; lamelat zbresin në shina.','The housing and guides are installed; the slats travel down the rails.'],
    [23.3,'Rezultati përfundimtar','Final result','Dritare, dyer dhe roleta të integruara në objekt.','Windows, doors and shutters integrated into the building.']
  ];
  const total=28, clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const ease=(t,a,b)=>smooth((t-a)/(b-a));
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden','true');view.prepend(renderer.domElement);
  const scene=new T.Scene();scene.background=new T.Color('#a9c2d3');scene.fog=new T.Fog('#a9c2d3',35,100);
  const camera=new T.PerspectiveCamera(37,1,.04,130);
  const studio=new T.Scene();studio.background=new T.Color('#c5d5df');
  function lightPanel(w,h,x,y,z,color,intensity){
    const m=new T.MeshBasicMaterial({color,side:T.DoubleSide});m.color.multiplyScalar(intensity);
    const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.lookAt(0,1,0);studio.add(o);
  }
  lightPanel(30,12,0,12,15,'#dceeff',2.1);lightPanel(12,18,-15,8,-8,'#ffffff',2.5);
  lightPanel(30,8,0,-4,8,'#535d5b',.5);lightPanel(8,14,15,4,2,'#b9c5c8',.8);
  const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromScene(studio,.05);scene.environment=env.texture;scene.environmentIntensity=.65;pmrem.dispose();
  studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  scene.add(new T.HemisphereLight('#e8f3ff','#b8a696',1.35));
  const sun=new T.DirectionalLight('#fff2de',3.1);sun.position.set(-8,12,9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:40});sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;sun.target.position.set(0,2,0);scene.add(sun,sun.target);
  const fill=new T.DirectionalLight('#d9e8ff',.5);fill.position.set(8,6,-4);scene.add(fill);
  let seed=19;const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  function texture(kind){
    const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');
    if(kind==='brick'){
      ctx.fillStyle='#aaa49a';ctx.fillRect(0,0,512,512);
      for(let row=0;row<8;row++)for(let col=-1;col<4;col++){
        const x=col*128+(row%2)*64+3,y=row*64+3;
        const r=138+Math.floor(rnd()*50),g=65+Math.floor(rnd()*27),b=39+Math.floor(rnd()*21);
        ctx.fillStyle='rgb('+r+','+g+','+b+')';ctx.fillRect(x,y,122,58);
        ctx.fillStyle='rgba(255,230,200,.12)';ctx.fillRect(x+1,y+1,120,2);
        ctx.fillStyle='rgba(55,25,15,.18)';ctx.fillRect(x,y+55,122,3);
        for(let j=0;j<12;j++){ctx.fillStyle='rgba(57,25,15,.075)';ctx.fillRect(x+4+j*10,y+3,1,51);}
      }
    }else{
      ctx.fillStyle=kind==='ground'?'#858278':kind==='tape'?'#24282a':'#b4b3ac';ctx.fillRect(0,0,512,512);
    }
    for(let i=0;i<33000;i++){ctx.fillStyle=rnd()>.5?'rgba(255,255,255,.065)':'rgba(20,14,9,.075)';ctx.fillRect(rnd()*512,rnd()*512,1+rnd()*3,1+rnd()*2);}
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex;
  }
  const brickTex=texture('brick'),concreteTex=texture('concrete'),groundTex=texture('ground'),tapeTex=texture('tape');
  const mat=(color,roughness=.65,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  const metal=mat('#30353a',.31,.45),edge=mat('#454a4c',.4,.2),rubber=mat('#111517',.87),steel=mat('#a8aeb1',.25,.85);
  const foamMat=mat('#e8c783',.95),membrane=mat('#171c20',.95,0,{map:tapeTex}),floorMat=mat('#99918a',.8);
  const pane=new T.MeshPhysicalMaterial({color:'#a7c8d6',metalness:.05,roughness:.06,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.65,clearcoat:1,clearcoatRoughness:.08});
  const glassEdge=mat('#747f83',.3,.5);
  const shutterMat=mat('#42484c',.38,.4),shutterEdge=mat('#22282c',.55,.35);
  function box(parent,w,h,d,x,y,z,m,shadow=true){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;
  }
  function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function wall(w,h,d,x,y,z,kind='brick'){
    const base=kind==='brick'?brickTex:concreteTex;
    // Each face uses world-scaled UVs, so brick courses do not stretch between sections.
    const geom=new T.BoxGeometry(w,h,d),uv=geom.attributes.uv;
    const scales=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let i=0;i<uv.count;i++){const face=Math.floor(i/4),a=scales[face],u=uv.getX(i),v=uv.getY(i);uv.setXY(i,u*a[0]/(kind==='brick'?1.02:1.6),v*a[1]/(kind==='brick'?1.02:1.6));}
    const m=mat('#ffffff',.93,0,{map:base});const o=new T.Mesh(geom,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o;
  }
  // A consistent two-storey masonry shell, not a set of interchangeable images.
  const W=9.8,H=5.9,D=5.1,openingW=3.65;
  const bands=[{y:1.48,h:2.5},{y:4.34,h:2.04}],centres=[-2.42,2.42];
  const ground=groundTex.clone();ground.repeat.set(16,16);ground.needsUpdate=true;
  box(scene,65,.14,65,0,-.12,0,mat('#ffffff',.97,0,{map:ground}),false);
  box(scene,11,.16,6.7,0,.01,-1.85,mat('#aca9a0',.86));
  wall(W,.23,.4,0,.115,0,'concrete');
  for(const band of bands){
    const a=centres[0]-openingW/2,b=centres[0]+openingW/2,c=centres[1]-openingW/2,d=centres[1]+openingW/2;
    for(const [l,r] of [[-W/2,a],[b,c],[d,W/2]])wall(r-l,band.h,.32,(l+r)/2,band.y,0);
  }
  const lowTop=bands[0].y+bands[0].h/2,highBottom=bands[1].y-bands[1].h/2,highTop=bands[1].y+bands[1].h/2;
  wall(W,highBottom-lowTop,.37,0,(highBottom+lowTop)/2,0,'concrete');
  wall(W,H-highTop,.39,0,(H+highTop)/2,0,'concrete');
  wall(W,.23,.36,0,2.99,-D,'concrete');
  wall(.34,H,D,-W/2+.17,H/2,-D/2);wall(.34,H,D,W/2-.17,H/2,-D/2);
  wall(W,H,.32,0,H/2,-D);box(scene,W,.18,D,0,.25,-D/2,floorMat);
  wall(W+.25,.24,D+.28,0,3.04,-D/2,'concrete');wall(W+.55,.24,D+.55,0,H,-D/2,'concrete');
  // Dark interior surfaces, subtle floor details, and exterior sill profiles.
  for(let k=0;k<2;k++){
    const y=k?3.2:.36;
    box(scene,9.2,.025,4.5,0,y,-2.55,mat('#b6aba0',.88));
    box(scene,.13,2.6,4.4,0,y+1.3,-2.5,mat('#9d9990',.91));
    for(let j=0;j<5;j++)box(scene,8.9,.006,.012,0,y+.017,-.5-j*.8,mat('#827970',.9),false);
  }
  function rim(parent,w,h,bar,depth,z,m){
    box(parent,w,bar,depth,0,-h/2+bar/2,z,m);box(parent,w,bar,depth,0,h/2-bar/2,z,m);
    box(parent,bar,h-2*bar,depth,-w/2+bar/2,0,z,m);box(parent,bar,h-2*bar,depth,w/2-bar/2,0,z,m);
  }
  function cylinder(parent,r,h,x,y,z,m){
    const o=new T.Mesh(new T.CylinderGeometry(r,r,h,12),m);o.position.set(x,y,z);o.rotation.z=Math.PI/2;o.castShadow=true;parent.add(o);return o;
  }
  function makeBay(x,y,w,h,delay){
    const base=group(scene,x,y,0),frame=group(base),seals=group(base),sashes=group(base),shutter=group(base);
    const fw=w-.07,fh=h-.07,bar=.10,depth=.088;
    // Main frame: layered rebates, seal lip, mullion and sill.
    rim(frame,fw,fh,bar,depth,0,metal);rim(frame,fw-.035,fh-.035,.035,.016,.055,edge);rim(frame,fw-.13,fh-.13,.017,.018,.048,rubber);
    box(frame,.092,fh-.19,depth,0,0,0,metal);box(frame,.12,fh-.19,.015,0,0,.05,edge);
    box(frame,fw+.025,.035,.23,0,-fh/2+.012,.025,edge);
    const anchors=[];
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const yy=(i-1)*(fh/2-.27),g=group(frame,side*(fw/2-.09),yy,0);
      cylinder(g,.013,.20,side*.065,0,0,steel);cylinder(g,.026,.012,-side*.036,0,0,steel);
      box(g,.012,.024,.006,-side*.043,0,.011,rubber,false);anchors.push({g,side,x:g.position.x,i});
    }
    // Insulation strips progressively fill the perimeter, then the external membrane overlaps it.
    const foam=[],tapes=[];
    for(const side of [-1,1]){
      const f=group(seals,side*(w/2-.018),0,.072);
      box(f,.036,h-.035,.078,0,0,0,foamMat);foam.push({g:f,axis:'y',length:h-.035});
      const t=group(seals,side*(w/2-.015),0,.165);
      box(t,.115,h+.08,.009,0,0,0,membrane);tapes.push({g:t,axis:'y',length:h+.08});
    }
    for(const side of [-1,1]){
      const f=group(seals,0,side*(h/2-.018),.072);box(f,w-.07,.036,.078,0,0,0,foamMat);foam.push({g:f,axis:'x',length:w-.07});
      const t=group(seals,0,side*(h/2-.012),.165);box(t,w+.10,.115,.009,0,0,0,membrane);tapes.push({g:t,axis:'x',length:w+.10});
    }
    const sw=(fw-.22)/2,sh=fh-.20;
    for(const side of [-1,1]){
      const g=group(sashes,side*(sw/2+.032),0,0);
      rim(g,sw,sh,.078,.079,.011,metal);rim(g,sw-.035,sh-.035,.022,.013,.06,edge);rim(g,sw-.15,sh-.15,.014,.018,.046,rubber);
      rim(g,sw-.152,sh-.152,.015,.045,-.005,glassEdge);
      for(let j=0;j<3;j++)box(g,sw-.175,sh-.175,.004,0,0,-.020+j*.020,pane,false).renderOrder=3+j;
      // Handle on opening sash; hinge and hardware are on the interior-facing side.
      if(side===1){
        box(g,.037,.11,.018,-sw/2+.052,0,-.052,edge);
        box(g,.025,.13,.036,-sw/2+.052,-.048,-.078,steel);
        for(const yy of [-sh/2+.16,sh/2-.16])box(g,.036,.105,.035,sw/2-.035,yy,-.05,edge);
      }
    }
    // External roller shutter with cassette, guide rails and individually modeled slats.
    const housing=group(shutter),rails=group(shutter),slats=group(shutter);
    const top=h/2+.12,bottom=-h/2+.025,guideH=top-bottom-.12;
    box(housing,w+.18,.26,.27,0,top,.265,shutterMat);
    box(housing,w+.19,.025,.28,0,top+.12,.265,edge);
    box(housing,w+.19,.025,.28,0,top-.12,.265,shutterEdge);
    for(const side of [-1,1]){
      box(rails,.068,guideH,.09,side*(w/2-.024),(top-.12+bottom)/2,.232,metal);
      box(rails,.024,guideH,.013,side*(w/2-.047),(top-.12+bottom)/2,.28,rubber);
    }
    const slatH=.052,count=Math.floor(guideH/slatH),slatArray=[];
    for(let i=0;i<count;i++){
      const s=group(slats);
      box(s,w-.12,slatH-.003,.027,0,0,.245,shutterMat);
      box(s,w-.12,.004,.030,0,-slatH/2+.004,.245,shutterEdge,false);
      slatArray.push(s);
    }
    const bottomBar=box(slats,w-.11,.067,.043,0,0,.245,metal);
    return {base,frame,anchors,foam,tapes,sashes,housing,rails,slatArray,bottomBar,top:top-.13,slatH,count,delay};
  }
  const bays=[makeBay(2.42,bands[0].y,openingW,bands[0].h,0),makeBay(-2.42,bands[0].y,openingW,bands[0].h,.48),makeBay(2.42,bands[1].y,openingW,bands[1].h,.86),makeBay(-2.42,bands[1].y,openingW,bands[1].h,1.18)];
  function stretch(item,p){
    const {g,axis,length}=item;g.visible=p>.001;g.scale[axis]=Math.max(.001,p);g.position[axis]=-length*(1-p)/2;
  }
  function updateBay(b,time){
    const t=time-b.delay;
    const f=ease(t,2.4,5.15);b.frame.visible=f>.001;b.frame.position.z=(1-f)*1.05+.045;
    for(const a of b.anchors){const p=ease(t,5.6+a.i*.42,6.8+a.i*.42);a.g.visible=p>.001;a.g.position.x=a.x-a.side*(1-p)*.12;}
    b.foam.forEach((q,i)=>stretch(q,ease(t,8.6+i*.17,10.5+i*.16)));
    b.tapes.forEach((q,i)=>stretch(q,ease(t,11.7+i*.18,13.7+i*.15)));
    const s=ease(t,14.9,17.35);b.sashes.visible=s>.001;b.sashes.position.z=.046+(1-s)*.70;
    const r=ease(t,18.3,19.35),h=ease(t,19.1,20.1);b.rails.visible=r>.001;b.rails.position.z=(1-r)*.47;b.housing.visible=h>.001;b.housing.position.z=(1-h)*.62;
    // Slats are fed from the cassette into the guides, then retract halfway for the final view.
    const down=ease(t,20.15,22.15),up=ease(t,23.0,24.6),length=b.count*(down-.58*up);
    for(let i=0;i<b.count;i++){
      const sl=b.slatArray[i];sl.visible=length>i+.05;sl.position.y=b.top-(length-i-.5)*b.slatH;
    }
    b.bottomBar.visible=length>.15;b.bottomBar.position.y=b.top-length*b.slatH-.018;
  }
  let time=0,last=0,raf=0,visible=false,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,phase=-1,lang='';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  if(reduce.matches)time=total;
  function labels(){
    const index=phases.reduce((n,p,i)=>time>=p[0]?i:n,0),language=en()?'en':'sq';
    if(index!==phase||language!==lang){
      phase=index;lang=language;const p=phases[index];title.textContent=p[en()?2:1];description.textContent=p[en()?4:3];
      step.textContent=String(index+1).padStart(2,'0')+' / '+String(phases.length).padStart(2,'0');
      slider.setAttribute('aria-label',en()?'Installation timeline':'Ecuria e montimit');
    }
    play.textContent=playing?(en()?'Pause':'Ndalo'):(time>=total?(en()?'Replay':'Përsërite'):(en()?'Play':'Luaje'));
    play.setAttribute('aria-pressed',String(playing));
  }
  function draw(){
    bays.forEach(b=>updateBay(b,time));
    const aspect=camera.aspect||1,wide=Math.max(1,1.55/aspect),zoom=ease(time,1.3,3.5)*(1-ease(time,22.4,25.6));
    const full=new T.Vector3(5.5*wide,4.9*wide,17.7*wide),detail=new T.Vector3(4.05,2.55,6.65*Math.max(1,1.18/aspect));
    camera.position.copy(full).lerp(detail,zoom);
    camera.lookAt(new T.Vector3(0,2.9,-.8).lerp(new T.Vector3(2.42,1.63,.07),zoom));
    renderer.render(scene,camera);slider.value=String(time);labels();
  }
  function tick(now){raf=0;if(!visible||!playing||document.hidden)return;
    if(last)time+=Math.min(.08,(now-last)/1000);last=now;
    if(time>=total){time=total;playing=false;}
    draw();if(playing)raf=requestAnimationFrame(tick);
  }
  function start(){if(!raf&&visible&&playing&&!document.hidden){last=0;raf=requestAnimationFrame(tick);}}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
  function resize(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
  play.addEventListener('click',()=>{if(playing){playing=false;stop();}else{if(time>=total)time=0;playing=true;start();}draw();});
  slider.addEventListener('input',()=>{playing=false;stop();time=Number(slider.value);draw();});
  document.addEventListener('languagechange',labels);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
  reduce.addEventListener('change',()=>{if(reduce.matches){playing=false;stop();time=total;draw();}});
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();stop();playing=false;root.classList.add('installation-unavailable');status.hidden=false;status.textContent=en()?'3D preview unavailable.':'Pamja 3D nuk është e disponueshme.';});
  new ResizeObserver(resize).observe(view);new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else stop();},{threshold:.12}).observe(root);
  root.classList.add('installation-ready');status.hidden=true;resize();draw();
}
