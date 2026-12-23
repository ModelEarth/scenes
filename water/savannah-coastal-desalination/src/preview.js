// Shared procedural geometry for the two conceptual plant layouts.
// Coordinates are schematic meters; they do not identify an actual facility.
const colors={feed:'#3da8d3',filtered:'#8a9ce5',product:'#55d8a1',brine:'#f1a44f',steel:'#aabbb9',dark:'#365962',ground:'#b4b8a1'};
const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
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
  if(layout==='linear'){
    tank(-34,-4,5,4,colors.feed);tank(-17,-4,4.3,4,colors.filtered);
    box(3,0,-4,23,8,21,colors.steel);
    for(let i=0;i<6;i++)box(-5+i*3,1,-4,1.3,2,15,colors.filtered);
    tank(28,-4,6,5,colors.product);tank(28,21,5,4,colors.brine);
    pipe([-51,-4],[-34,-4],colors.feed);pipe([-34,-4],[-17,-4],colors.feed);
    pipe([-17,-4],[-9,-4],colors.filtered);pipe([15,-4],[28,-4],colors.product);
    pipe([12,7],[12,21],colors.brine);pipe([12,21],[28,21],colors.brine);
    pipe([28,-4],[49,-4],colors.product);
  } else {
    tank(-31,-17,5,4,colors.feed);tank(-15,-17,4.2,4,colors.filtered);
    box(4,0,-12,24,.5,26,colors.dark);
    for(let i=0;i<6;i++){box(-6+i*4,.5,-12,1.5,2.7,21,colors.filtered);box(-6+i*4,3.2,-12,1.9,.3,21,'#dce5df');}
    tank(30,-17,6,5,colors.product);tank(5,22,6,4,colors.brine);
    pipe([-51,-17],[-31,-17],colors.feed);pipe([-31,-17],[-15,-17],colors.feed);
    pipe([-15,-17],[-8,-17],colors.filtered);pipe([16,-17],[30,-17],colors.product);
    pipe([4,1],[4,22],colors.brine);pipe([30,-17],[49,-17],colors.product);
  }
  for(let i=0;i<5;i++)box(37+i*2.8,0,27,1.5,1,4,'#7e9b67');
  return verts;
}
async function render(canvas,layout){
  if(!navigator.gpu)throw Error('WebGPU unavailable');
  const adapter=await navigator.gpu.requestAdapter();
  if(!adapter)throw Error('WebGPU adapter unavailable');
  const device=await adapter.requestDevice(),context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
  context.configure({device,format,alphaMode:'opaque'});
  const data=mesh(layout),projected=[];
  // Orthographic isometric camera, with depth so overlapping equipment occludes correctly.
  for(let i=0;i<data.length;i+=6){
    const [x,y,z,r,g,b]=data.slice(i,i+6);
    projected.push((x-z+5)*.0095, (y+(x+z)*.45)*.0175-.02, .52+(x+z-y)*.003,r,g,b);
  }
  const vertices=new Float32Array(projected),buffer=device.createBuffer({size:vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
  device.queue.writeBuffer(buffer,0,vertices);
  const shader=device.createShaderModule({code:`
    struct Out{@builtin(position) pos:vec4f,@location(0) color:vec3f};
    @vertex fn vs(@location(0) p:vec3f,@location(1) c:vec3f)->Out{var o:Out;o.pos=vec4f(p,1);o.color=c;return o;}
    @fragment fn fs(in:Out)->@location(0) vec4f{return vec4f(in.color,1);}
  `});
  const pipeline=device.createRenderPipeline({layout:'auto',vertex:{module:shader,entryPoint:'vs',buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x3'}]}]},fragment:{module:shader,entryPoint:'fs',targets:[{format}]},primitive:{topology:'triangle-list'},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}});
  const depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT});
  const encoder=device.createCommandEncoder(),pass=encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),clearValue:{r:.055,g:.12,b:.14,a:1},loadOp:'clear',storeOp:'store'}],depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}});
  pass.setPipeline(pipeline);pass.setVertexBuffer(0,buffer);pass.draw(vertices.length/6);pass.end();device.queue.submit([encoder.finish()]);
  await device.queue.onSubmittedWorkDone();
  canvas.closest('figure').querySelector('.status').textContent='Procedural WebGPU · schematic layout';
}
for(const canvas of document.querySelectorAll('canvas[data-layout]'))render(canvas,canvas.dataset.layout).catch(e=>{canvas.closest('figure').querySelector('.status').textContent=e.message;});
