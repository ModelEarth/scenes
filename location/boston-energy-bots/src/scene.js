// Boston campus context uses real OSM geometry. The energy delivery system is an illustrative scenario.
const $=id=>document.getElementById(id);
const colors={brick:'#9f7361',glass:'#718e98',road:'#647476',path:'#c1b7a2',grass:'#76996b'};
const rgb=c=>c.slice(1).match(/../g).map(x=>parseInt(x,16)/255);
const route=MAP.roads.find(([kind,,pts])=>kind==='footway'&&pts[0][0]===7.07&&pts[0][1]===17.51)?.[2];
if(!route)throw Error('Mapped delivery path missing');
function geometry(){
 const v=[];
 function triangle(a,b,c,color,shade=1){const col=rgb(color).map(x=>x*shade);for(const p of [a,b,c])v.push(...p,...col)}
 function quad(a,b,c,d,color,shade=1){triangle(a,b,c,color,shade);triangle(a,c,d,color,shade)}
 function box(x,y,z,w,h,d,c){
  const a=x-w/2,b=x+w/2,f=z-d/2,e=z+d/2,t=y+h;
  quad([a,t,f],[a,t,e],[b,t,e],[b,t,f],c);
  quad([a,y,f],[a,t,f],[b,t,f],[b,y,f],c,.72);
  quad([a,y,e],[b,y,e],[b,t,e],[a,t,e],c,.86);
  quad([a,y,f],[a,y,e],[a,t,e],[a,t,f],c,.65);
  quad([b,y,f],[b,t,f],[b,t,e],[b,y,e],c,.9);
 }
 function strip(a,b,width,y,color){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*width/2,nz=dx/l*width/2;quad([a[0]+nx,y,a[1]+nz],[b[0]+nx,y,b[1]+nz],[b[0]-nx,y,b[1]-nz],[a[0]-nx,y,a[1]-nz],color)}
 function ring(p,h,color){
  // Ear clipping, with winding insensitive cross products. Buildings with incomplete polygons retain their mapped walls.
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const area=p.reduce((s,a,i)=>s+a[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*a[1],0),sign=Math.sign(area);
  const ids=p.map((_,i)=>i);
  while(ids.length>2){let found=false;
   for(let i=0;i<ids.length;i++){const a=p[ids[(i+ids.length-1)%ids.length]],b=p[ids[i]],c=p[ids[(i+1)%ids.length]];
    if(sign*cross(a,b,c)<=.00001)continue;
    if(ids.some(k=>p[k]!==a&&p[k]!==b&&p[k]!==c&&[cross(a,b,p[k]),cross(b,c,p[k]),cross(c,a,p[k])].every(n=>n*sign>0)))continue;
    triangle([a[0],h,a[1]],[b[0],h,b[1]],[c[0],h,c[1]],color);ids.splice(i,1);found=true;break;
   }if(!found)break;
  }
 }
 function building(p,h,color){ring(p,h,'#a5a79d');for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],h,b[1]],[a[0],h,a[1]],color,i%2?.8:.93)}}
 return {v,triangle,quad,box,strip,ring,building};
}
const campus=geometry(),buildings=geometry(),bot=geometry(),pack=geometry();
campus.box(0,-1,0,670,1,670,'#b8b8aa');
for(const [,p] of MAP.greens)campus.ring(p,.05,colors.grass);
for(const [kind,,p] of MAP.roads)for(let i=1;i<p.length;i++)campus.strip(p[i-1],p[i],['footway','path','pedestrian','cycleway'].includes(kind)?2.5:kind==='primary'?14:7,.11,kind==='footway'||kind==='path'?colors.path:colors.road);
for(const [name,h,,p] of MAP.buildings){buildings.building(p,h,name.includes('Science')||name.includes('Snell')?colors.glass:colors.brick);campus.ring(p,.08,'#9a9e94');}
for(let i=1;i<route.length;i++)campus.strip(route[i-1],route[i],.65,.22,'#e8c46d');
const start=route[0],end=route.at(-1);
// Proposed removable solar charging canopy at the start, a staging rack at the destination.
for(const dx of [-2.5,2.5])for(const dz of [-2,2])campus.box(start[0]+dx,0,start[1]+dz,.18,3.4,.18,'#c0ccc8');
campus.box(start[0],3.4,start[1],6,.18,4.6,'#324e65');
for(let i=-2;i<=2;i++)campus.box(start[0]+i,3.59,start[1],.84,.05,4.2,'#527b94');
campus.box(end[0]+2,0,end[1],1.1,1.65,2.5,'#5f7e82');
for(let i=0;i<4;i++)campus.box(end[0]+2,.18+i*.38,end[1]-1.26,1,.21,.08,'#c5d0cf');
// Friendly wheeled animal-shaped courier, silver server-rack battery sized 42 × 19 × 5 inches.
bot.box(0,.28,0,1.25,.46,1.65,'#e1b544');
for(const x of [-.69,.69])for(const z of [-.55,.55])bot.box(x,.08,z,.25,.55,.48,'#29383c');
bot.box(0,.72,.49,.87,.65,.66,'#d8a736');
for(const x of [-.3,.3]){bot.box(x,1.36,.44,.19,.34,.23,'#ac792c');bot.box(x,.98,.83,.12,.12,.04,'#b5f5db')}
bot.box(0,.87,.86,.34,.15,.13,'#26343b');bot.box(0,.58,-.92,.13,.24,.18,'#b98939');
pack.box(0,.77,-.31,42*.0254,5*.0254,19*.0254,'#ccd6d8');pack.box(0,.80,-.56,.20,.045,.02,'#78f0a7');
const distances=[0];for(let i=1;i<route.length;i++)distances.push(distances.at(-1)+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
function pose(distance){
 let i=1;while(i<distances.length-1&&distance>distances[i])i++;
 const a=route[i-1],b=route[i],t=(distance-distances[i-1])/(distances[i]-distances[i-1]);
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[0]-a[0],b[1]-a[1])];
}
let hour=14,cloud=.15,follow=false,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,clock=0,angle=-.8,zoom=1;
function balance(){
 const solar=48*Math.max(0,Math.sin((hour-6)/12*Math.PI))*(1-.85*cloud),demand=17+12*Math.exp(-((hour-19)**2)/6);
 // Illustrative instantaneous allocation, no battery SOC claim.
 $('time-value').textContent=Math.floor(hour)+':'+String(Math.round((hour%1)*60)).padStart(2,'0');
 $('cloud-value').textContent=Math.round(cloud*100)+'%';
 $('solar').textContent=solar.toFixed(1)+' kW';$('load').textContent=demand.toFixed(1)+' kW';$('surplus').textContent=Math.abs(solar-demand).toFixed(1)+' kW';$('surplus-label').textContent=solar>=demand?'Available for charging':'Grid shortfall';
}
$('hour').oninput=e=>{hour=Number(e.target.value);balance()};$('cloud').oninput=e=>{cloud=Number(e.target.value);balance()};
$('follow').onclick=()=>{follow=!follow;$('follow').textContent=follow?'Campus overview':'Follow courier';$('follow').setAttribute('aria-pressed',String(follow));$('detail-note').hidden=!follow;};
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Pause delivery':'Play delivery';$('play').setAttribute('aria-pressed',String(playing));};$('play').textContent=playing?'Pause delivery':'Play delivery';
$('reset').onclick=()=>{follow=false;clock=0;angle=-.8;zoom=1;$('hour').value=hour=14;$('cloud').value=cloud=.15;$('follow').textContent='Follow courier';$('follow').setAttribute('aria-pressed','false');$('detail-note').hidden=true;balance();};
$('zoom-in').onclick=()=>zoom=Math.min(2.5,zoom*1.2);$('zoom-out').onclick=()=>zoom=Math.max(.65,zoom/1.2);balance();
const canvas=$('scene');let drag=null;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,angle]};
canvas.onpointermove=e=>{if(drag)angle=drag[1]+(e.clientX-drag[0])*.012};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();angle+=e.key==='ArrowLeft'?-.15:.15}};
async function main(){
 if(!navigator.gpu)throw Error('WebGPU unavailable');
 const adapter=await navigator.gpu.requestAdapter();if(!adapter)throw Error('No WebGPU adapter');
 const device=await adapter.requestDevice(),ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();ctx.configure({device,format,alphaMode:'opaque'});
 const shader=device.createShaderModule({code:`
 struct U{angle:f32,scale:f32,x:f32,z:f32,aspect:f32,light:f32,bx:f32,bz:f32,heading:f32,mode:f32,pad0:f32,pad1:f32};
 @group(0) @binding(0) var<uniform> u:U;
 struct O{@builtin(position) pos:vec4f,@location(0) c:vec3f};
 @vertex fn vs(@location(0) p:vec3f,@location(1) c:vec3f)->O{
 var pos=p;
 if(u.mode>0.5){let co=cos(u.heading);let si=sin(u.heading);pos=vec3f(p.x*co+p.z*si+u.bx,p.y,p.z*co-p.x*si+u.bz);}
 let x=pos.x-u.x;let z=pos.z-u.z;let rx=x*cos(u.angle)+z*sin(u.angle);let rz=-x*sin(u.angle)+z*cos(u.angle);
 var o:O;let fit=min(1.0,u.aspect/1.45);o.pos=vec4f(rx*u.scale*fit/u.aspect,(pos.y+rz*.56)*u.scale*fit,.5+(rz-pos.y)*.0012,1);o.c=c*u.light;return o;}
 @fragment fn fs(o:O)->@location(0) vec4f{return vec4f(o.c,1);}
 `});
 const pipeline=device.createRenderPipeline({layout:'auto',vertex:{module:shader,entryPoint:'vs',buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x3'}]}]},fragment:{module:shader,entryPoint:'fs',targets:[{format}]},primitive:{topology:'triangle-list'},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}});
 function upload(g){const a=new Float32Array(g.v),b=device.createBuffer({size:a.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});device.queue.writeBuffer(b,0,a);return [b,a.length/6]}
 const meshes=[upload(campus),upload(bot),upload(pack),upload(buildings)],uniforms=meshes.map(()=>device.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})),binds=uniforms.map(buffer=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}}]}));
 let depth,last=0,id=0,alive=true;
 function frame(now){
  if(!alive)return;const dt=Math.min(.05,(now-(last||now))/1000);last=now;if(playing)clock+=dt;
  const length=distances.at(-1),cycle=clock%(length/1.8*2+8),out=cycle<length/1.8+4,d=Math.min(length,cycle*1.8),back=Math.max(0,length-(cycle-length/1.8-4)*1.8);
  const [x,z,h]=pose(out?d:back),heading=h+(out?0:Math.PI);
  const loaded=cycle<length/1.8;
  $('delivery-state').textContent=loaded?'Courier carrying a rack battery':out?'Battery staged at receiving rack':'Courier returning to solar station';
  const ratio=Math.min(2,devicePixelRatio||1),w=Math.round(canvas.clientWidth*ratio),hgt=Math.round(canvas.clientHeight*ratio);
  if(!depth||canvas.width!==w||canvas.height!==hgt){depth?.destroy();canvas.width=w;canvas.height=hgt;depth=device.createTexture({size:[w,hgt],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})}
  const scale=(follow?.32:.0032)*zoom,light=.35+.65*Math.max(0,Math.sin((hour-6)/12*Math.PI));
  const base=[angle,scale,follow?x:0,follow?z:0,w/hgt,light,x,z,heading,0,0,0];
  for(let i=0;i<4;i++){const a=[...base];a[9]=i===1||i===2?1:0;if(i===2&&!loaded){a[6]=end[0]+2;a[7]=end[1];a[8]=0;}device.queue.writeBuffer(uniforms[i],0,new Float32Array(a))}
  const encoder=device.createCommandEncoder(),pass=encoder.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),clearValue:{r:.04,g:.10,b:.12,a:1},loadOp:'clear',storeOp:'store'}],depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}});
  pass.setPipeline(pipeline);for(let i=0;i<4;i++){if(i===3&&follow)continue;pass.setBindGroup(0,binds[i]);pass.setVertexBuffer(0,meshes[i][0]);pass.draw(meshes[i][1])}pass.end();device.queue.submit([encoder.finish()]);id=requestAnimationFrame(frame);
 }
 device.lost.then(()=>{alive=false;cancelAnimationFrame(id);$('status').textContent='Graphics interrupted. Reload to rebuild.'});frame(0);await device.queue.onSubmittedWorkDone();$('status').textContent='WebGPU · mapped campus and illustrative delivery';
}
main().catch(e=>{$('status').textContent=e.message});
