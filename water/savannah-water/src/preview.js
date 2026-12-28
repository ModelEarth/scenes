// Shared procedural geometry for the two conceptual plant layouts.
// Coordinates are schematic meters; they do not identify an actual facility.
const colors={feed:'#3da8d3',filtered:'#8a9ce5',treated:'#55d8a1',residuals:'#f1a44f',steel:'#aabbb9',dark:'#365962',ground:'#b4b8a1'};
const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
const routes=[
  {id:'feed',color:colors.feed,points:[[-51,-4],[-34,-4],[-17,-4]]},
  {id:'filtered',color:colors.filtered,points:[[-17,-4],[-9,-4],[15,-4]]},
  {id:'treated',color:colors.treated,points:[[15,-4],[28,-4],[49,-4]]},
  {id:'residuals',color:colors.residuals,points:[[12,-4],[12,21],[28,21]]}
];
function mesh(layout){
  const verts=[];
  const face=(a,b,c,d,color,shade=1)=>{
    const col=rgb(color).map(v=>v*shade);
    for(const p of [a,b,c,a,c,d])verts.push(...p,...col);
  };
  function box(x,y,z,w,h,d,color){
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
    face([a,t,c],[a,t,e],[b,t,e],[b,t,c],color);
    face([a,y,c],[a,t,c],[b,t,c],[b,y,c],color,.73);
    face([a,y,e],[b,y,e],[b,t,e],[a,t,e],color,.85);
    face([a,y,c],[a,y,e],[a,t,e],[a,t,c],color,.68);
    face([b,y,c],[b,t,c],[b,t,e],[b,y,e],color,.9);
  }
  function tank(x,z,r,h,color){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,b=(i+1)*Math.PI/8,p=[x+r*Math.cos(a),h,z+r*Math.sin(a)],q=[x+r*Math.cos(b),h,z+r*Math.sin(b)];
      face([p[0],0,p[2]],p,q,[q[0],0,q[2]],color,.7+.23*Math.sin(a));
      face([x,h,z],p,q,[x,h,z],color);
    }
  }
  const pipe=(a,b,color)=>{const [x,z]=a,[u,v]=b;box((x+u)/2,.75,(z+v)/2,Math.abs(u-x)+.55,.55,Math.abs(v-z)+.55,color);};
  box(0,-1,0,110,1,74,colors.ground);
  box(-58,-1.1,0,16,1,74,'#357b86');
  for(let i=0;i<8;i++)box(-41,-.01,-33+i*9,2,.35,5,'#72916d');
  // Ground-level service apron and access road, with planted buffers around the facility.
  box(5,.01,29,90,.07,5,'#7b8985');
  for(let x=-39;x<49;x+=8)box(x,.09,29,3,.03,.13,'#d9d7b6');
  for(const z of [-29,-23,23])for(let x=-35;x<42;x+=11){
    box(x,0,z,.22,2.1,.22,'#6b6250');
    tank(x,z,1.25,2.8,'#658963');
  }
  tank(-34,-4,5,4,colors.feed);
  box(-24,0,-4,3.5,2.1,2.8,'#70898d');
  box(-24,2.1,-4,2.5,.16,2.2,'#c0ceca');
  tank(-17,-4,4.3,4,colors.filtered);
  box(3,0,-4,23,.5,21,colors.dark);
  for(let i=0;i<6;i++){
    box(-5+i*3,.5,-4,1.3,2.4,15,colors.filtered);
    box(-5+i*3,2.9,-4,1.8,.3,15,'#c4aa78');
    box(-5+i*3,3.2,-4,1.6,.16,14.7,colors.feed);
  }
  for(const x of [-6,0,6,12])box(x,.5,5,.65,2.4,.65,'#5b7679');
  tank(28,-4,6,5,colors.treated);
  box(41,0,-4,3.4,2.2,2.8,'#70898d');
  box(41,2.2,-4,2.7,.18,2.2,'#b5c3bc');
  tank(28,21,5,4,colors.residuals);
  for(const {points,color} of routes)for(let j=1;j<points.length;j++)pipe(points[j-1],points[j],color);
  if(layout==='roof'){
    verts.length=0;
    box(3,7.4,-4,23,.6,21,colors.steel);
    for(let x=-7;x<14;x+=3.5)box(x,7.98,-4,.12,.35,20,'#7f9697');
    box(3,3.75,-14.4,23,7.5,.3,'#aabbb9');
    for(let x=-7;x<14;x+=3.5)box(x,4.5,-14.2,2.1,1.4,.12,'#64868e');
    for(const x of [-8.25,14.25])for(const z of [-14,6])box(x,0,z,.5,7.4,.5,colors.steel);
    return verts;
  }
  for(let i=0;i<5;i++)box(37+i*2.8,0,27,1.5,1,4,'#7e9b67');
  return verts;
}
// Single renderer for overview, cutaway and guided views. GPU resources are allocated once.
const canvas=document.querySelector('#plant');
const status=document.querySelector('.status');
const feed=document.querySelector('#feed'),recovery=document.querySelector('#recovery');
const views={
  overview:{angle:-Math.PI/4,zoom:1,focus:[0,0],cut:false,title:'Site overview',desc:'Follow the feed through pretreatment and the filter hall, then see treated water and residuals separate.'},
  intake:{angle:-Math.PI/5,zoom:1.8,focus:[-31,-4],cut:false,title:'Intake and pretreatment',desc:'Raw water is conditioned before entering the reverse-osmosis filters.'},
  filters:{angle:-Math.PI/4,zoom:2.15,focus:[3,-4],cut:true,title:'Filter cutaway',desc:'The open roof reveals six illustrative filter beds. Water passes through granular media to remove remaining particles.'},
  treated:{angle:-Math.PI/4,zoom:1.7,focus:[28,-4],cut:true,title:'Treated water',desc:'Filtered water is disinfected before storage and distribution.'},
  residuals:{angle:-Math.PI/4,zoom:1.65,focus:[20,18],cut:true,title:'Residuals',desc:'The model groups filter backwash and other process losses into one illustrative residual stream.'}
};
let selected='overview',cut=false,animate=!matchMedia('(prefers-reduced-motion: reduce)').matches,tour=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let target={...views.overview},camera={...target,focus:[...target.focus]},flowTime=0,tourTime=0;
let flow={feed:4,recovery:.95,treated:3.8,residuals:.2};
const $=id=>document.getElementById(id);
function balance(){
  const f=Number(feed.value),r=Number(recovery.value)/100;
  flow={feed:f,recovery:r,treated:f*r,residuals:f*(1-r)};
  $('feedValue').textContent=f.toFixed(1)+' MGD';
  $('recoveryValue').textContent=Math.round(r*100)+'%';
  $('treated').textContent=flow.treated.toFixed(2)+' MGD';
  $('residuals').textContent=flow.residuals.toFixed(2)+' MGD';
  $('flow-feed').textContent=f.toFixed(2)+' MGD';
  $('flow-filtered').textContent=f.toFixed(2)+' MGD';
  $('flow-treated').textContent=flow.treated.toFixed(2)+' MGD';
  $('flow-residuals').textContent=flow.residuals.toFixed(2)+' MGD';
}
function selectView(name){
  selected=name;target={...views[name]};cut=target.cut;
  $('view-title').textContent=target.title;$('view-copy').textContent=target.desc;
  $('view-select').value=name;
  $('cutaway').setAttribute('aria-pressed',String(cut));
  $('cutaway').textContent=cut?'Restore roof':'Show cutaway';
}
function stopTour(){tour=false;$('tour').setAttribute('aria-pressed','false');$('tour').textContent='Guided tour';}
$('view-select').addEventListener('change',e=>{stopTour();selectView(e.target.value)});
$('cutaway').addEventListener('click',()=>{stopTour();cut=!cut;$('cutaway').setAttribute('aria-pressed',String(cut));$('cutaway').textContent=cut?'Restore roof':'Show cutaway'});
$('play').addEventListener('click',()=>{animate=!animate;$('play').setAttribute('aria-pressed',String(animate));$('play').textContent=animate?'Pause flow':'Play flow'});
$('play').setAttribute('aria-pressed',String(animate));$('play').textContent=animate?'Pause flow':'Play flow';
$('tour').addEventListener('click',()=>{if(tour)return stopTour();tour=true;tourTime=0;selectView('overview');$('tour').setAttribute('aria-pressed','true');$('tour').textContent='Stop tour'});
$('reset').addEventListener('click',()=>{stopTour();selectView('overview');feed.value=4;recovery.value=95;balance()});
for(const button of document.querySelectorAll('[data-scenario]'))button.addEventListener('click',()=>{
  const [f,r]=button.dataset.scenario.split(',');feed.value=f;recovery.value=r;balance();
});
feed.addEventListener('input',balance);recovery.addEventListener('input',balance);balance();
let pointer=null;
canvas.addEventListener('pointerdown',e=>{stopTour();canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,angle:target.angle}});
canvas.addEventListener('pointermove',e=>{if(pointer?.id===e.pointerId)target.angle=pointer.angle+(e.clientX-pointer.x)*.012});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{pointer=null});
function zoom(delta){stopTour();target.zoom=Math.max(.75,Math.min(3,target.zoom*delta));}
$('zoom-in').addEventListener('click',()=>zoom(1.2));$('zoom-out').addEventListener('click',()=>zoom(1/1.2));
canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','+','-','='].includes(e.key))return;e.preventDefault();stopTour();if(e.key==='ArrowLeft')target.angle-=.15;else if(e.key==='ArrowRight')target.angle+=.15;else zoom(e.key==='-'?1/1.2:1.2)});
function alongPath(points,t){
  let total=0;
  for(let i=1;i<points.length;i++)total+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
  let distance=t*total;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(distance<=length||i===points.length-1){const f=Math.min(1,distance/length);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];}
    distance-=length;
  }
}
async function render(){
  if(!navigator.gpu)throw Error('WebGPU unavailable. The map and simulation remain usable.');
  const adapter=await navigator.gpu.requestAdapter();if(!adapter)throw Error('WebGPU adapter unavailable.');
  const device=await adapter.requestDevice(),context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
  context.configure({device,format,alphaMode:'opaque'});
  const shader=device.createShaderModule({code:`
    struct Camera { angle:f32, zoom:f32, x:f32, z:f32, aspect:f32, pad0:f32, pad1:f32, pad2:f32 };
    @group(0) @binding(0) var<uniform> cam:Camera;
    struct Out{@builtin(position) pos:vec4f,@location(0) color:vec3f};
    @vertex fn vs(@location(0) p:vec3f,@location(1) c:vec3f)->Out{
      let dx=p.x-cam.x;let dz=p.z-cam.z;
      let u=dx*cos(cam.angle)+dz*sin(cam.angle);
      let v=-dx*sin(cam.angle)+dz*cos(cam.angle);
      var o:Out;let fit=min(1.0,cam.aspect/1.55);o.pos=vec4f(u*0.019*cam.zoom*fit/cam.aspect,(p.y+v*0.58)*0.022*cam.zoom*fit-0.03,0.52+(v-p.y)*0.003,1);o.color=c;return o;
    }
    @fragment fn fs(in:Out)->@location(0) vec4f{return vec4f(in.color,1);}
  `});
  const pipeline=device.createRenderPipeline({layout:'auto',vertex:{module:shader,entryPoint:'vs',buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x3'}]}]},fragment:{module:shader,entryPoint:'fs',targets:[{format}]},primitive:{topology:'triangle-list'},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}});
  const upload=data=>{const a=new Float32Array(data),buffer=device.createBuffer({size:a.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});device.queue.writeBuffer(buffer,0,a);return {buffer,count:a.length/6}};
  const plant=upload(mesh('site')),roof=upload(mesh('roof'));
  const uniforms=device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const bind=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:uniforms}}]});
  const markerData=new Float32Array(routes.length*9*6*6);
  const markerBuffer=device.createBuffer({size:markerData.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
  const markerColors=routes.map(r=>rgb(r.color).map(c=>Math.min(1,c+.28)));
  let depth=null,last=0,frameId=0,alive=true;
  function frame(now){
    if(!alive)return;
    const dt=Math.min(.05,(now-(last||now))/1000);last=now;
    if(animate)flowTime+=dt;
    if(tour){tourTime+=dt;if(tourTime>=7){tourTime=0;const names=Object.keys(views),next=names.indexOf(selected)+1;if(next===names.length)stopTour();else selectView(names[next]);}}
    const easing=reduced?1:1-Math.exp(-dt*6);
    camera.angle+=(target.angle-camera.angle)*easing;camera.zoom+=(target.zoom-camera.zoom)*easing;
    for(let i=0;i<2;i++)camera.focus[i]+=(target.focus[i]-camera.focus[i])*easing;
    const ratio=Math.min(2,devicePixelRatio||1),width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(!depth||canvas.width!==width||canvas.height!==height){depth?.destroy();canvas.width=width;canvas.height=height;depth=device.createTexture({size:[width,height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT});}
    device.queue.writeBuffer(uniforms,0,new Float32Array([camera.angle,camera.zoom,...camera.focus,width/height,0,0,0]));
    let offset=0;
    for(let k=0;k<routes.length;k++){
      const route=routes[k],amount=route.id==='filtered'?flow.feed:flow[route.id],speed=.045+amount*.012;
      for(let j=0;j<9;j++){
        const [x,z]=alongPath(route.points,(j/9+flowTime*speed)%1),s=.68;
        for(const [dx,dz] of [[-s,0],[0,-s],[s,0],[-s,0],[s,0],[0,s]]){
          markerData.set([x+dx,1.37,z+dz,...markerColors[k]],offset);offset+=6;
        }
      }
    }
    device.queue.writeBuffer(markerBuffer,0,markerData);
    const encoder=device.createCommandEncoder(),pass=encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),clearValue:{r:.055,g:.12,b:.14,a:1},loadOp:'clear',storeOp:'store'}],depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}});
    pass.setPipeline(pipeline);pass.setBindGroup(0,bind);pass.setVertexBuffer(0,plant.buffer);pass.draw(plant.count);
    if(!cut){pass.setVertexBuffer(0,roof.buffer);pass.draw(roof.count)}
    pass.setVertexBuffer(0,markerBuffer);pass.draw(markerData.length/6);pass.end();device.queue.submit([encoder.finish()]);
    frameId=requestAnimationFrame(frame);
  }
  device.lost.then(()=>{alive=false;cancelAnimationFrame(frameId);status.textContent='Graphics device interrupted. Reload to rebuild the model.'});
  frame(0);await device.queue.onSubmittedWorkDone();status.textContent='WebGPU · illustrative facility';
}
render().catch(e=>{status.textContent=e.message;});
