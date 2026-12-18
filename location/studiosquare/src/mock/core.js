// Core WebGPU renderer shared by the mockups and the full build.
// Instanced tapered boxes (flat shaded from screen derivatives), procedural facades,
// point lights, blue-hour sky, per-channel haze, additive glow sprites and snow.
const WGSL_COMMON = /* wgsl */`
struct U{vp:mat4x4f,cam:vec4f,sun:vec4f,fog:vec4f,sunc:vec4f,top:vec4f,hor:vec4f,moon:vec4f,zone:vec4f,gr:vec4f,r0:vec4f,r1:vec4f,r2:vec4f,L:array<vec4f,128>}
@group(0)@binding(0) var<uniform> u:U;
fn h2(p:vec2f)->f32{return fract(sin(dot(p,vec2f(127.1,311.7)))*43758.5453);}
fn skyc(d:vec3f)->vec3f{
 let h=max(d.y,0.);
 var c=mix(u.hor.rgb,u.top.rgb,pow(h,.5));
 let s=max(dot(d,u.sun.xyz),0.);
 let lo=exp(-h*5.);
 c+=u.sunc.rgb*(pow(s,5.)*.55*lo*vec3f(1.,.62,.32)+pow(s,90.)*.9*vec3f(.55,.75,1.)+pow(s,1200.)*3.);
 return c;
}
fn zone(p:vec3f)->f32{return u.zone.y*smoothstep(u.zone.x+30.,u.zone.x-30.,p.x);}
fn fogit(c:vec3f,p:vec3f)->vec3f{
 let v=p-u.cam.xyz;let d=length(v);let dir=v/max(d,1e-3);
 let den=u.fog.w*d*(.45+.55*exp(-max(p.y,0.)*.05))+zone(p)*min(d/60.,1.);
 let T=exp(-den*vec3f(1.3,1.,.72));
 let s=max(dot(dir,u.sun.xyz),0.);
 let fc=u.fog.rgb+u.sunc.rgb*pow(s,7.)*.5*vec3f(1.,.6,.3);
 return c*T+fc*(1.-T);
}`;
const WGSL_SCENE = WGSL_COMMON + /* wgsl */`
const C=array<vec3f,8>(vec3f(-.5,0,-.5),vec3f(.5,0,-.5),vec3f(.5,1,-.5),vec3f(-.5,1,-.5),vec3f(-.5,0,.5),vec3f(.5,0,.5),vec3f(.5,1,.5),vec3f(-.5,1,.5));
const I=array<u32,36>(0,2,1,0,3,2,4,5,6,4,6,7,0,4,7,0,7,3,1,2,6,1,6,5,3,7,6,3,6,2,0,1,5,0,5,4);
struct VO{@builtin(position) p:vec4f,@location(0) wp:vec3f,@location(1) col:vec4f,@location(2) e:vec4f,@location(3) ly:f32}
@vertex fn vs(@builtin(vertex_index) vi:u32,@location(0) a:vec4f,@location(1) b:vec4f,@location(2) c:vec4f,@location(3) e:vec4f)->VO{
 var q=C[I[vi]];let t=1.-b.w*q.y;q.x*=t;q.z*=t;
 let s=q*b.xyz;let cr=cos(a.w);let sr=sin(a.w);
 let w=a.xyz+vec3f(s.x*cr+s.z*sr,s.y,-s.x*sr+s.z*cr);
 var o:VO;o.p=u.vp*vec4f(w,1.);o.wp=w;o.col=c;o.e=e;o.ly=s.y;return o;
}
@fragment fn fs(i:VO)->@location(0) vec4f{
 var n=normalize(cross(dpdx(i.wp),dpdy(i.wp)));let V=normalize(u.cam.xyz-i.wp);if(dot(n,V)<0.){n=-n;}
 var al=i.col.rgb;let m=i.col.w;var em=al*i.e.x;
 if(m>3.5&&m<4.5){return vec4f(fogit(em,i.wp),1.);}
 if(m>.5&&m<2.5&&abs(n.y)<.5){
  let a=select(i.wp.x,i.wp.z,abs(n.x)>.5);let gl=m<1.5;
  let cw=select(3.4,3.,gl);let fh=4.;
  let fu=fract(a/cw);let cell=vec2f(floor(a/cw),floor(i.ly/fh));let fv=fract(i.ly/fh);
  if(i.ly<4.6){
   if(fu>.05&&fu<.95&&i.ly>.5&&i.ly<3.6){let r=h2(cell+i.e.y);
    em=mix(vec3f(1.,.55,.25),vec3f(1.,.78,.5),r)*(.35+.45*r)*(.6+.4*smoothstep(.5,3.2,i.ly))*u.gr.w;if(fract(fu*2.)<.04){em*=.15;}al=vec3f(.02);}
  } else {
   let wx=select(.3,.1,gl);let wy=select(.28,.15,gl);
   if(fu>wx&&fu<1.-wx&&fv>wy&&fv<.9&&i.ly<i.e.z-1.){
    let r=h2(cell+i.e.y*7.);al=vec3f(.03,.035,.05);
    em=skyc(reflect(-V,n))*select(.08,.35,gl);
    if(r>u.zone.w){em+=mix(vec3f(1.,.62,.32),vec3f(.75,.82,1.),step(.95,r))*(.2+.5*fract(r*13.))*u.gr.w;}
    if(!gl&&abs(fu-.5)<.05&&fv>.3&&fv<.42){em+=vec3f(1.,.7,.3)*2.;}
   }
  }
 }
 let fr=smoothstep(.55,.9,n.y)*u.zone.z*step(m,3.5);
 al=mix(al,vec3f(.82,.86,.95),fr);
 if(m>4.5){em+=skyc(reflect(-V,n))*.12;}
 if(m>2.5&&m<3.5){let g=floor(i.wp.xz*24.);if(h2(g)>.997){em+=vec3f(.7,.8,1.)*.6;}}
 var li=u.top.rgb*(.55+.45*n.y)*.9+u.moon.w*vec3f(.55,.65,1.)*max(dot(n,u.moon.xyz),0.)+u.sunc.rgb*max(dot(n,u.sun.xyz),0.)*.35;
 let nl=i32(u.sun.w);
 for(var k=0;k<nl;k++){let A=u.L[k*2];let B=u.L[k*2+1];let l=A.xyz-i.wp;let d2=dot(l,l);
  let f=clamp(1.-d2/(A.w*A.w),0.,1.);
  if(f>0.){li+=B.rgb*B.w*f*f/(1.+d2)*(max(dot(n,l*inverseSqrt(d2)),0.)*.85+.15);}}
 return vec4f(fogit(al*li+em,i.wp),1.);
}
@vertex fn vsky(@builtin(vertex_index) vi:u32)->@builtin(position) vec4f{let x=f32(vi&1u)*4.-1.;let y=f32(vi>>1u)*4.-1.;return vec4f(x,y,1.,1.);}
@fragment fn fsky(@builtin(position) p:vec4f)->@location(0) vec4f{
 let uv=vec2f(p.x/u.r0.w*2.-1.,1.-p.y/u.r1.w*2.);
 let d=normalize(u.r2.xyz+uv.x*u.r0.xyz+uv.y*u.r1.xyz);
 var c=skyc(d);
 let g=floor(d.xy/max(.2,abs(d.z)+.2)*vec2f(380.,380.)+select(0.,500.,d.z>0.));
 let st=h2(g);if(st>.9965&&d.y>.08){c+=vec3f(.8,.85,1.)*(st-.9965)*280.*u.top.w*smoothstep(.08,.4,d.y);}
 let md=max(dot(d,u.moon.xyz),0.);c+=vec3f(.8,.85,.95)*(smoothstep(.99985,.9999,md)*2.+pow(md,300.)*.08)*u.moon.w;
 return vec4f(fogit(c,u.cam.xyz+d*900.),1.);
}
struct SO{@builtin(position) p:vec4f,@location(0) uv:vec2f,@location(1) c:vec4f}
@vertex fn vspr(@builtin(vertex_index) vi:u32,@location(0) a:vec4f,@location(1) b:vec4f)->SO{
 let Q=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1));let q=Q[vi];
 var p=a.xyz;let t=u.cam.w;
 if(b.w>.5&&b.w<1.5){let B=vec3f(70.,34.,70.);let c=u.cam.xyz;
  p=(fract(a.xyz+vec3f(sin(t*.4+a.y*40.)*.01,-t*.03*(1.+a.x*.6),cos(t*.3+a.z*30.)*.01)-c/B)-.5)*B+c;}
 let r=normalize(u.r0.xyz);let up=normalize(u.r1.xyz);
 let w=p+(r*q.x+up*q.y)*a.w;
 var o:SO;o.p=u.vp*vec4f(w,1.);o.uv=q;
 let d=length(p-u.cam.xyz);let T=exp(-u.fog.w*d*vec3f(1.3,1.,.72)-zone(p)*min(d/60.,1.));
 var c=b.rgb*T;if(b.w>.5&&b.w<1.5){c=b.rgb*(.25+.75*T)*smoothstep(1.,4.,d)*.6;}
 if(b.w>1.5&&b.w<2.5){c*=.75+.25*sin(t*9.+a.x*3.1+a.z*1.7);}
 o.c=vec4f(c,b.w);return o;
}
@fragment fn fspr(i:SO)->@location(0) vec4f{
 let r=dot(i.uv,i.uv);var a=exp(-r*5.)+exp(-r*40.)*1.5;
 if(i.c.w>.5&&i.c.w<1.5){a=smoothstep(1.,.2,r);}
 return vec4f(i.c.rgb*a,0.);
}
@group(0)@binding(1) var tx:texture_2d<f32>;
@vertex fn vpost(@builtin(vertex_index) vi:u32)->@builtin(position) vec4f{let x=f32(vi&1u)*4.-1.;let y=f32(vi>>1u)*4.-1.;return vec4f(x,y,0.,1.);}
@fragment fn fpost(@builtin(position) p:vec4f)->@location(0) vec4f{
 let ip=vec2i(p.xy);var c=textureLoad(tx,ip,0).rgb;
 var b=vec3f(0.);
 let sc=u.r1.w/360.;
 for(var k=1;k<13;k++){let a=f32(k)*2.4;let o=vec2i(vec2f(cos(a),sin(a))*sqrt(f32(k))*7.*sc);
  b+=max(textureLoad(tx,clamp(ip+o,vec2i(0),vec2i(i32(u.r0.w)-1,i32(u.r1.w)-1)),0).rgb-.8,vec3f(0))/f32(k);}
 c+=b*.12;
 c*=u.sunc.w;
 let l=dot(c,vec3f(.3,.59,.11));c=mix(c,c*u.gr.rgb*3.,clamp(1.-l*4.,0.,1.)*.35);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 let q=p.xy/vec2f(u.r0.w,u.r1.w)-.5;c*=1.-dot(q,q)*.7;
 return vec4f(pow(clamp(c,vec3f(0),vec3f(1)),vec3f(1./2.2)),1.);
}`;

async function makeRenderer(canvas, msg) {
  const fail = t => { if (msg) msg.textContent = t; return null; };
  if (!navigator.gpu) return fail('This scene needs WebGPU. Please open it in a current version of Chrome or Edge.');
  const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!ad) return fail('WebGPU is available but no graphics adapter was found.');
  const dev = await ad.requestDevice();
  const ctx = canvas.getContext('webgpu'), fmt = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device: dev, format: fmt, alphaMode: 'opaque' });
  const mod = dev.createShaderModule({ code: WGSL_SCENE });
  const UB = new Float32Array(64 + 512), ub = dev.createBuffer({ size: UB.byteLength, usage: 72 /*UNIFORM|COPY_DST*/ });
  const HDR = 'rgba16float', S = 4;
  const bgl = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: {} }] });
  const bgl2 = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: {} }, { binding: 1, visibility: 2, texture: { sampleType: 'unfilterable-float' } }] });
  const lay = dev.createPipelineLayout({ bindGroupLayouts: [bgl] });
  const ms = { count: S }, ds = (w, c) => ({ format: 'depth24plus', depthWriteEnabled: w, depthCompare: c });
  const v4 = (n, l) => ({ arrayStride: n * 16, stepMode: 'instance', attributes: [...Array(n)].map((_, i) => ({ shaderLocation: i, offset: i * 16, format: 'float32x4' })) });
  const pScene = dev.createRenderPipeline({ layout: lay, vertex: { module: mod, entryPoint: 'vs', buffers: [v4(4)] }, fragment: { module: mod, entryPoint: 'fs', targets: [{ format: HDR }] }, primitive: { cullMode: 'none' }, depthStencil: ds(true, 'less'), multisample: ms });
  const pSky = dev.createRenderPipeline({ layout: lay, vertex: { module: mod, entryPoint: 'vsky' }, fragment: { module: mod, entryPoint: 'fsky', targets: [{ format: HDR }] }, depthStencil: ds(false, 'less-equal'), multisample: ms });
  const add = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
  const pSpr = dev.createRenderPipeline({ layout: lay, vertex: { module: mod, entryPoint: 'vspr', buffers: [v4(2)] }, fragment: { module: mod, entryPoint: 'fspr', targets: [{ format: HDR, blend: add }] }, depthStencil: ds(false, 'less'), multisample: ms });
  const pPost = dev.createRenderPipeline({ layout: dev.createPipelineLayout({ bindGroupLayouts: [bgl2] }), vertex: { module: mod, entryPoint: 'vpost' }, fragment: { module: mod, entryPoint: 'fpost', targets: [{ format: fmt }] } });
  const bg = dev.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: ub } }] });
  let W = 0, H = 0, msT, dT, rT, bg2, boxB, nBox = 0, sprB, nSpr = 0;
  function size(w, h) {
    if (w === W && h === H) return; W = canvas.width = w; H = canvas.height = h;
    [msT, dT, rT].forEach(t => t && t.destroy());
    msT = dev.createTexture({ size: [w, h], format: HDR, sampleCount: S, usage: 16 });
    dT = dev.createTexture({ size: [w, h], format: 'depth24plus', sampleCount: S, usage: 16 });
    rT = dev.createTexture({ size: [w, h], format: HDR, usage: 20 });
    bg2 = dev.createBindGroup({ layout: bgl2, entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: rT.createView() }] });
  }
  const buf = a => { const b = dev.createBuffer({ size: Math.max(16, a.byteLength), usage: 40 /*VERTEX|COPY_DST*/ }); dev.queue.writeBuffer(b, 0, a); return b; };
  function scene(boxes, sprites, lights) {
    boxB && boxB.destroy(); sprB && sprB.destroy();
    boxB = buf(boxes); nBox = boxes.length / 16; sprB = buf(sprites); nSpr = sprites.length / 8;
    UB.set(lights.subarray(0, 512), 64); UB[23] = Math.min(64, lights.length / 8);
  }
  // cam {x,y,z,yaw,pitch,fov}; env: object of vec4 arrays
  const vp = new Float32Array(16);
  function render(cam, env, t) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const f = [sy * cp, sp, -cy * cp], r = [cy, 0, sy], up = [-sy * sp, cp, cy * sp];
    const ty = Math.tan((cam.fov || 1) / 2), asp = W / H, tx = ty * asp, n = .3, fa = 2000;
    const e = [cam.x, cam.y, cam.z], dt = a => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
    // view rows r, up, -f; projection (WebGPU depth 0..1)
    const A = 1 / tx, B = 1 / ty, C = fa / (n - fa), D = n * fa / (n - fa);
    const V = [r[0], up[0], -f[0], 0, r[1], up[1], -f[1], 0, r[2], up[2], -f[2], 0, dt(r), dt(up), -dt(f), 1];
    for (let c = 0; c < 4; c++) { const x = V[c * 4], y = V[c * 4 + 1], z = V[c * 4 + 2], w = V[c * 4 + 3]; vp[c * 4] = A * x; vp[c * 4 + 1] = B * y; vp[c * 4 + 2] = C * z + D * w; vp[c * 4 + 3] = -z; }
    UB.set(vp, 0); UB[16] = cam.x; UB[17] = cam.y; UB[18] = cam.z; UB[19] = t;
    const put = (o, v) => { UB[o] = v[0]; UB[o + 1] = v[1]; UB[o + 2] = v[2]; UB[o + 3] = v[3]; };
    UB[20] = env.sun[0]; UB[21] = env.sun[1]; UB[22] = env.sun[2];
    put(24, env.fog); put(28, env.sunc); put(32, env.top); put(36, env.hor); put(40, env.moon); put(44, env.zone); put(48, env.gr);
    put(52, [r[0] * tx, r[1] * tx, r[2] * tx, W]); put(56, [up[0] * ty, up[1] * ty, up[2] * ty, H]); put(60, [f[0], f[1], f[2], 0]);
    dev.queue.writeBuffer(ub, 0, UB);
    const ce = dev.createCommandEncoder();
    const p = ce.beginRenderPass({ colorAttachments: [{ view: msT.createView(), resolveTarget: rT.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 1] }], depthStencilAttachment: { view: dT.createView(), depthLoadOp: 'clear', depthStoreOp: 'discard', depthClearValue: 1 } });
    p.setBindGroup(0, bg);
    p.setPipeline(pScene); p.setVertexBuffer(0, boxB); p.draw(36, nBox);
    p.setPipeline(pSky); p.draw(3);
    p.setPipeline(pSpr); p.setVertexBuffer(0, sprB); p.draw(6, nSpr);
    p.end();
    const q = ce.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] });
    q.setPipeline(pPost); q.setBindGroup(0, bg2); q.draw(3); q.end();
    dev.queue.submit([ce.finish()]);
  }
  return { dev, size, scene, render };
}
