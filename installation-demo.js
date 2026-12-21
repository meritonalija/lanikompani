const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 surface;
uniform vec3 right,up,eye,center;
uniform vec4 motion;
uniform vec2 scale;
out vec3 N,local,world,view;
out vec2 uv;
void main(){
  local=position/140.0;
  world=local+motion.xyz;
  N=normal/30000.0;
  vec3 p=world-center;
  uv=surface;
  view=eye*1600.-p;
  float depth=dot(p,eye);
  gl_Position=vec4(vec2(dot(p,right),dot(p,up))*scale,-depth/600.,1.-depth/1600.);
}
`;
const fragment = `#version 300 es
precision highp float;
in vec3 N,local,world,view;
in vec2 uv;
uniform sampler2D lighting;
uniform vec4 motion;
uniform float material;
uniform vec3 eye;
out vec4 result;
float noise(vec3 v){
  vec3 q=fract(v*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z)-.5;
}
float panel(float v,float center,float halfwidth,float feather){
  return 1.-smoothstep(halfwidth-feather,halfwidth+feather,abs(v-center));
}
float studio(vec3 r,float rough){
  float strip=panel(r.x+.14*r.y,-.74,.195,rough+.025)*smoothstep(-.27,.21,r.y);
  float fill=panel(r.x+.075*r.y,-.22,.12,rough+.015)*panel(r.y,.245,.42,rough+.08);
  return .12+.20*r.y+.84*strip+.32*fill+1.45*smoothstep(.58-rough,.80+rough,r.y)+
    .8*panel(r.z-.19*r.y,.22,.11,rough+.015)*max(0.,r.x);
}
void main(){
  vec3 n=normalize(N),v=normalize(view);
  if(dot(n,v)<0.) n=-n;
  vec3 r=reflect(-v,n);
  float edge=1.-clamp(dot(n,v),0.,1.);
  float grain=noise(floor(local*3.7+0.1));
  float scale=max(.01,length(fwidth(local))*.55);
  if(material==3.){
    // Ground edge, polished arris and the large faces of each glass sheet.
    vec3 G=normalize(r+vec3(world.xy*.0013,0.));
    float box=panel(G.x-.27*G.y,-.754,.042,.014);
    float sky=smoothstep(-.33,.013,G.y-G.x*.06);
    float lightbox=panel(world.x-.46*world.y-170.*(eye.x-.8)-1.4*world.z,1.,26.,6.);
    float gap=panel(world.x-.46*world.y-170.*(eye.x-.8)-1.4*world.z,-15.,1.3,1.2);
    float fres=.04+.96*pow(edge,5.);
    float field=.68*studio(G,.032)+.59*box*sky+.36*sky;
    float grad=smoothstep(-120.,130.,world.y+.42*world.x);
    vec3 tint=mix(vec3(.22,.32,.39),vec3(.87,.93,.96),grad);
    if(abs(n.z)>.99){
      float spec=.052*field+fres*.23+.07*sky*lightbox*(1.-gap);
      result=vec4(mix(tint,vec3(.995,1.,1.),spec*2.),.038+.026*grad+spec);
    }else{
      float x=abs(mod(local.z+10.,20.)-10.);
      float bevel=smoothstep(1.44,1.99,x);
      float sheen=smoothstep(-.1,.3,G.x+G.z*.37)*.12;
      vec3 c=mix(vec3(.095,.16,.185),vec3(.65,.76,.785),.12*grad+.18*field+.04*grain+sheen);
      c+=.22*panel(local.y-.24*local.z,46.,28.,7.)*smoothstep(.55,1.3,x);
      result=vec4(mix(c,vec3(.91,.98,1.),bevel*.99),.98);
    }
    return;
  }
  bool endFace=uv.x<0.;
  float finish=uv.x< -1.5?.60:mix(.88,.98,n.y);
  float s=clamp(uv.y,0.,1.);
  float along=acos(1.-2.*s)/3.14159265;
  vec2 mapCoord=vec2(floor(max(uv.x,0.)/1024.)*26.+25.*along,mod(max(uv.x,0.),1024.));
  vec2 illum=texture(lighting,(mapCoord+.5)/vec2(textureSize(lighting,0))).rg;
  float light=endFace?finish:mix(illum.x,illum.y,motion.w);
  float rim=1.-smoothstep(0.,.23+.56*scale,(1.-s)*185.);
  float seam=(1.-smoothstep(0.,.27+.84*scale,s*156.));
  vec3 color;
  if(material==0.){
    float surface=mix(.78*light+.016, .985*light+.011, smoothstep(.24,.81,light));
    if(endFace)surface=uv.x< -1.5?.47:.891+.072*n.y;
    float tall=panel(r.x-.07*r.y,-.82,.13,.09);
    float key=smoothstep(-178.,95.,world.y+.40*world.x);
    if(!endFace)surface+=light*(.115*key-.047+.035*tall);
    float glow=studio(normalize(r+world*.0010),.23);
    float sheen=(.04+.185*pow(edge,3.))*glow;
    surface+=light*sheen;
    if(!endFace){
      surface+=rim*.104;
      surface-=seam*(.105+.07*motion.w);
    }
    surface+=.009*grain;
    color=surface*mix(vec3(.94,.966,1.035),vec3(1.,.999,.988),smoothstep(.16,.99,light));
  }else if(material==2.){
    color=vec3(.88,.944,1.)*(.027+.125*light+(.038+.11*edge*edge)*light*studio(r,.25)+.014*grain);
  }else{
    vec3 d=normalize(r+.0023*world);
    float brushed=noise(floor(vec3(local.z*8.,local.x*.023,local.y*5.)));
    float spec=studio(d,.092);
    float band=panel(.37*world.x+.87*world.y+world.z*.19,-62.,26.,23.);
    float steelLight=.5+.47*n.y+.24*n.x;
    float metal=(.347+.245*steelLight+.26*band+.41*spec)*light+.053*grain+.031*brushed+.041;
    if(endFace)metal=.808+.09*grain+.054*sin(.125*local.z);
    else metal+=.21*rim;
    color=metal*vec3(.902,.951,1.);
    if(material==4.){
      float z=abs(abs(local.z)-10.);
      float coord=local.x>local.y+7.5?local.x:local.y;
      float dotmask=length(vec2(mod(coord,2.2)-1.1,z-4.6)*vec2(.77,1.));
      if(!endFace&&abs(n.z)<.2)color*=.65*(.45+.55*smoothstep(.12,.32+scale*.4,dotmask));
    }
  }
  result=vec4(color,1.);
}
`;
const parts=[[0, 9972, "frame", 0, 0, 0], [9972, 9972, "frame", 0, 1, 0], [19944, 1116, "boxSteel", 1, 0, 1], [21060, 1116, "boxSteel", 1, 1, 1], [22176, 9276, "sash", 0, 0, 2], [31452, 9276, "sash", 0, 1, 2], [40728, 852, "channelSteel", 1, 0, 3], [41580, 852, "channelSteel", 1, 1, 3], [42432, 492, "outerSeal", 2, 0, 4], [42924, 492, "outerSeal", 2, 1, 4], [43416, 648, "centerSeal", 2, 0, 4], [44064, 648, "centerSeal", 2, 1, 4], [44712, 324, "innerSeal", 2, 0, 4], [45036, 324, "innerSeal", 2, 1, 4], [45360, 1362, "bead", 0, 0, 5], [46722, 1362, "bead", 0, 1, 5], [48084, 690, "outerLip", 2, 0, 6], [48774, 690, "outerLip", 2, 1, 6], [49464, 420, "innerLip", 2, 0, 7], [49884, 420, "innerLip", 2, 1, 7], [50304, 84, "glass", 3, 0, 8], [50388, 84, "glass", 3, 0, 9], [50472, 84, "glass", 3, 0, 10], [50556, 672, "spacer", 4, 0, 11], [51228, 192, "butyl", 2, 0, 11], [51420, 192, "butyl", 2, 0, 11], [51612, 672, "spacer", 4, 1, 11], [52284, 192, "butyl", 2, 1, 11], [52476, 192, "butyl", 2, 1, 11], [52668, 504, "secondary", 2, 0, 11], [53172, 672, "spacer", 4, 0, 12], [53844, 192, "butyl", 2, 0, 12], [54036, 192, "butyl", 2, 0, 12], [54228, 672, "spacer", 4, 1, 12], [54900, 192, "butyl", 2, 1, 12], [55092, 192, "butyl", 2, 1, 12], [55284, 504, "secondary", 2, 0, 12]];
// Coordinates in millimetres. Opposite sides use the same milled section.
const step=(t,lo,hi)=>{
  const u=Math.max(0,Math.min(1,(t-lo)/(hi-lo)));
  return u*u*(3-2*u);
};
function camera(t){
  const turn=step(t,.04,.96), reveal=step(t,.69,.995);
  const angle=.805+.125*turn+.231*reveal, el=.308-.16*turn;
  const sn=Math.sin(angle),cs=Math.cos(angle),u=Math.sin(el),v=Math.cos(el);
  const amount=.41*step(t,.055,.37)+.59*step(t,.49,.945);
  return {
    right:[cs,0,sn], up:[-sn*u,v,cs*u], eye:[sn*v,u,-cs*v],
    center:[-13-36*amount,-16-41*amount,-5-6*amount],
    width:420-86*amount, height:466-109*amount
  };
}
function pose(t,part){
  const [,,name,material,axis,group]=part;
  const steel=step(t,.035+axis*.028,.22+axis*.027);
  const joint=step(t,.20,.434);
  const spread=step(t,.405,.663);
  const seat=step(t,.636,.835);
  const bead=step(t,.825,.961);
  const frameGap=9*(1-step(t,.113,.29));
  const armGap=9*(1-step(t,.156,.31));
  const shoe=step(t,.145,.34),seals=step(t,.223,.42);
  let x=0,y=0,z=0,slide=0,bake=0;
  if(group<=1||group===4){
    slide=frameGap;
    if(group===1) slide+=70*(1-steel);
    if(group===4) slide+=(name==='centerSeal'?22:12)*(1-seals);
    bake=group===1?steel:.63*shoe+.37*joint;
  }else if(group<=7){
    x=30*(1-joint);y=x;z=11*(1-step(t,.295,.455));
    slide=armGap;
    if(group===3)slide+=57*(1-steel);
    if(group===5||group===7){
      const lift=2.65*(1-step(t,.961,.988));
      x+=lift;y+=lift;z+=52*(1-bead);
      slide+=4*(1-bead);
      bake=bead;
    }else {
      if(group===6)slide+=17*(1-seals);
      bake=group===3?steel:.26*shoe+.44*joint+.30*bead;
    }
  }else{
    x=30*(1-joint)+34*(1-seat);
    y=x;
    const layer=group===11?-.5:group===12?.5:group-9;
    z=11*(1-step(t,.295,.455))+9*(1-seat)+31*layer*(1-spread);
    bake=.54*spread+.46*seat;
  }
  if(axis===1)y+=slide;else x+=slide;
  return [x,y,z,bake];
}
const root = document.getElementById('installation-demo');
const select = q => root.querySelector(q);
const pin = select('.lk-cut'), canvas = select('canvas'), model = select('.lk-model');
const dimensions = [...root.querySelectorAll('.lk-dim g')];
const rail = select('.lk-rail i'), count = select('.lk-index');
const heading = select('#installation-heading'), description = select('.lk-copy p');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const labels = {
  sq: [
    ['Çeliku përforcues', 'Brenda kornizës vendoset një tub çeliku. Krahu i dritares ka përforcim në formë U.'],
    ['Korniza dhe krahu', 'Kur dritarja mbyllet, tri gomina izolojnë hapësirën mes kornizës dhe krahut.'],
    ['Xhami trefish', 'Tri fletë xhami nga 4 mm dhe dy hapësira nga 16 mm formojnë paketën prej 44 mm.'],
    ['Fiksimi i xhamit', 'Shiriti mbajtës vendoset nga brenda dhe e fikson xhamin mes dy gominave.'],
    ['Prerja e profilit', 'Korniza ka thellësi 82 mm. Në prerje shihen dhomat e PVC-së rreth përforcimit prej çeliku.']
  ],
  en: [
    ['Steel reinforcement','A closed steel section slides into the frame. A U-shaped section reinforces the opening sash.'],
    ['Frame and sash','When the window closes, three gaskets seal the gap between the frame and the sash.'],
    ['Triple glazing','Each pane is 4 mm thick. Two 16 mm spacers keep the three panes an equal distance apart.'],
    ['Securing the glass','The 44 mm unit sits in the sash. A glazing bead on the inside holds the glass between two gaskets.'],
    ['Profile cross-section','The frame is 82 mm deep. The cut ends reveal the PVC chambers surrounding the steel reinforcement.']
  ]
};
let index=-1, active=false, inView=false, loading=false, failed=false;
let render, frame=0, progress=NaN, wanted=0, previous=0, forceDraw=true;
const english=()=>document.documentElement.lang==='en';
function writeStage(stage){
  if(index===stage)return;
  const next=labels[english()?'en':'sq'][stage];
  count.textContent=active?'0'+(stage+1)+' / 05':'';
  heading.textContent=next[0];
  description.textContent=next[1];
  if(index>=0 && active && !reduce.matches && heading.animate){
    for(const el of [heading,description]){
      el.getAnimations().forEach(a=>a.cancel());
      el.animate([{opacity:.67,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:210,easing:'ease-out'});
    }
  }
  index=stage;
}
function language(){
  index=-1;
  select('.lk-system').textContent=english()?'82 MM PVC PROFILE':'PROFIL PVC 82 MM';
  select('img').alt=english()?'Cross-section of a triple-glazed PVC window':'Prerja e një dritareje PVC me tri fletë xhami';
  writeStage(active ? (Number.isFinite(progress)?chapter(progress):0) : 4);
}
const chapter=t=>t<.233?0:t<.43?1:t<.655?2:t<.874?3:4;
function dimension(g,a,b,above,opacity,high){
  g.style.opacity=opacity;
  if(opacity===0)return;
  const sign=above?-1:1;
  let y=(above?Math.min(a[1],b[1],high):Math.max(a[1],b[1]))+sign*12;
  y=Math.max(19,Math.min(height-20,y));
  const [p,label]=g.children;
  p.setAttribute('d',`M${a[0]},${a[1]+sign*4}V${y+sign*4}M${a[0]},${y}H${b[0]}M${b[0]},${b[1]+sign*4}V${y+sign*4}`);
  label.setAttribute('x',(a[0]+b[0])/2);
  label.setAttribute('y',y+(above?-8:17));
}
let width=0,height=0,lastInset=-1;
function overlay(t,cam,size){
    function screen(x,y,z){
      const p=[x-cam.center[0],y-cam.center[1],z-cam.center[2]];
      const dot=q=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
      const s=size/(1-dot(cam.eye)/1600);
      return [width/2+dot(cam.right)*s,height/2-dot(cam.up)*s];
    }
    dimension(dimensions[0],screen(71,-176.5,-61),screen(71,-176.5,21),false,step(t,.285,.33)*(1-step(t,.42,.475))+step(t,.892,.958));
    const [dx,dy,dz]=pose(t,parts[21]);
    dimension(dimensions[1],screen(71+dx,77.5+dy,-22+dz),screen(71+dx,77.5+dy,22+dz),true,step(t,.665,.715),screen(-70+dx,77.5+dy,22+dz)[1]);
}
// On browsers without WebGL, scrub through the same camera and assembly.
// Decode just the requested transparent view. There is no player or timer.
function lightRenderer(){
  const sheet=document.createElement('canvas');
  const ctx=sheet.getContext('2d');
  const sets=new Map();
  let pending=false, last=-1, target=0;
  sheet.setAttribute('aria-hidden','true');
  canvas.replaceWith(sheet);
  function load(n){
    const group=Math.min(3,Math.floor(n/18));
    if(!sets.has(group)){
      const url=new URL('profile-steps-'+group+'.bin',import.meta.url);
      sets.set(group,fetch(url).then(async response=>{
        if(!response.ok)throw Error(response.statusText);
        const bytes=await response.arrayBuffer();
        const offsets=new Uint32Array(bytes,0,group===3?20:19);
        const data=new Blob([bytes]);
        return Array.from(offsets.slice(0,-1),(off,i)=>data.slice(off,offsets[i+1],'image/webp'));
      }));
    }
    return sets.get(group).then(frames=>frames[n-group*18]);
  }
  async function paint(){
    if(pending)return;
    pending=true;
    try{
      while(last!==target){
        const id=target;
        const blob=await load(id);
        if(id!==target)continue;
        const img=new Image();
        const url=URL.createObjectURL(blob);
        try{
          img.src=url;await img.decode();
          const t=id/72,cam=camera(t),size=Math.min(width/cam.width,height/cam.height);
          const side=size*Math.max(cam.width,cam.height);
          if(sheet.width!==canvas.width||sheet.height!==canvas.height){
            sheet.width=canvas.width;sheet.height=canvas.height;
          }
          ctx.setTransform(sheet.width/width,0,0,sheet.height/height,0,0);
          ctx.clearRect(0,0,width,height);
          ctx.drawImage(img,(width-side)/2,(height-side)/2,side,side);
          overlay(t,cam,size);
          if(active)root.classList.add('lk-ready');
          last=id;
        }finally{URL.revokeObjectURL(url)}
      }
    }catch(e){fallback(e)}
    finally{pending=false}
  }
  return t=>{
    if(sheet.width!==canvas.width||sheet.height!==canvas.height)last=-1;
    target=Math.round(t*72);
    paint();
  };
}
function graphics(gl,bytes){
  const [vertices,indices,w,h]=new Uint32Array(bytes,0,4);
  const end=16+vertices*16+indices*2;
  if(end+w*h*2!==bytes.byteLength)throw Error('Incomplete model');
  const program=gl.createProgram();
  for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const U={};
  for(const key of ['motion','right','eye','up','center','scale','material','lighting'])U[key]=gl.getUniformLocation(program,key);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Int16Array(bytes,16,vertices*8),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(bytes,16+vertices*16,indices),gl.STATIC_DRAW);
  for(let n=0;n<3;n++){
    gl.enableVertexAttribArray(n);
    gl.vertexAttribPointer(n,n===2?2:3,gl.SHORT,false,16,n*6);
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,w,h,0,gl.RG,gl.UNSIGNED_BYTE,new Uint8Array(bytes,end));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(U.lighting,0);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0,0,0,0);
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL buffers unavailable');
  const solid=parts.filter(p=>p[3]!==3);
  const panes=parts.filter(p=>p[3]===3).reverse();
  function draw(part,t){
    gl.uniform4fv(U.motion,pose(t,part));
    gl.uniform1f(U.material,part[3]);
    gl.drawElements(gl.TRIANGLES,part[1],gl.UNSIGNED_SHORT,part[0]*2);
  }
  function paint(t){
    const cam=camera(t);
    const size=Math.min(width/cam.width,height/cam.height);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const k of ['right','eye','up','center'])gl.uniform3fv(U[k],cam[k]);
    gl.uniform2f(U.scale,2*size/width,2*size/height);
    for(const p of solid)draw(p,t);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    for(const p of panes)draw(p,t);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    overlay(t,cam,size);
    root.classList.add('lk-ready');
  }
  return paint;
}
function requestDraw(){if(!frame&&inView&&active)frame=requestAnimationFrame(update)}
function resize(){
  width=model.clientWidth;height=model.clientHeight;
  if(!width||!height||!render)return;
  const ratio=Math.min(Math.max(devicePixelRatio||1,1.4),2.5,Math.sqrt(1650000/width/height));
  const w=Math.round(width*ratio),h=Math.round(height*ratio);
  if(canvas.width!==w||canvas.height!==h){
    canvas.width=w;canvas.height=h;
    forceDraw=true;
  }
  requestDraw();
}
function update(time){
  frame=0;
  if(!active||!inView)return;
  const top=root.getBoundingClientRect().top;
  // Keep both the headline and the complete sample visible below the header.
  const inset=Math.min(96,Math.max(0,Math.round(top)));
  if(inset!==lastInset){
    pin.style.setProperty('--top-offset',inset+'px');
    lastInset=inset;
  }
  root.classList.toggle('lk-details',top < -12);
  wanted=Math.max(0,Math.min(1,-top/Math.max(1,root.offsetHeight-pin.offsetHeight)));
  const dt=Math.max(1,time-previous); previous=time;
  const old=progress;
  progress=(!Number.isFinite(old)||dt>85||Math.abs(old-wanted)>.23)?wanted:old+(wanted-old)*(1-Math.exp(-dt/32));
  if(Math.abs(progress-wanted)<.00024)progress=wanted;
  if(progress!==old||forceDraw){
    writeStage(chapter(progress));
    const boundaries=[0,.233,.43,.655,.874,1];
    const fraction=(progress-boundaries[index])/(boundaries[index+1]-boundaries[index]);
    rail.style.transform='scaleX('+Math.max(.025,(index+fraction)/5)+')';
    if(render&&width&&height){
      render(progress);
      forceDraw=false;
    }
  }
  if(progress!==wanted)requestDraw();
}
function configure(){
  active=!failed&&!reduce.matches;
  root.classList.toggle('lk-motion',active);
  root.classList.toggle('lk-ready',!!(active&&render));
  select('img').src=active?'corner-82-start.webp':'corner-82.webp';
  if(!active){
    root.classList.remove('lk-details');
    pin.style.removeProperty('--top-offset');
    lastInset=-1;
    rail.style.transform='';
  }
  forceDraw=true;
  progress=NaN;
  language();
  resize();
  if(active&&inView){loadModel();requestDraw()}
}
function fallback(err){
  console.warn('Profile cross-section:',err);
  failed=true;
  render=null;
  configure();
}
async function loadModel(){
  if(!active||loading||render)return;
  loading=true;
  try{
    const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});
    if(!gl||!window.DecompressionStream){render=lightRenderer();forceDraw=true;resize();return}
    const response=await fetch(new URL('corner-82.bin',import.meta.url));
    if(!response.ok)throw Error(response.statusText);
    const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    render=graphics(gl,bytes);
    forceDraw=true;
    resize();
  }catch(err){console.warn('Using lightweight views',err);render=lightRenderer();forceDraw=true;resize()}
  finally{loading=false}
}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();root.classList.remove('lk-ready');render=null});
canvas.addEventListener('webglcontextrestored',()=>{if(inView)loadModel()});
document.addEventListener('languagechange',language);
addEventListener('scroll',requestDraw,{passive:true});
addEventListener('pageshow',()=>{forceDraw=true;requestDraw()});
new ResizeObserver(resize).observe(model);
reduce.addEventListener('change',configure);
configure();
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting;
  if(inView){loadModel();forceDraw=true;requestDraw()}
},{rootMargin:'650px 0px'}).observe(root);
