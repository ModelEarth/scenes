// WebGPU renderer for City Holiday Celebrations.
// Instanced boxes, cylinders and spheres (each with taper and tilt), procedural facades and
// materials, a static light grid plus a few moving lights, glass, blue-hour sky with stars,
// per-channel haze, additive glow sprites and snow, and a dual-filter bloom chain.
// Instance layout (16 floats): pos.xyz yaw | size.xyz taper | rgb mat | emissive seed height w
// mat + 50 marks an indoor surface (no frost, warm ambient). w is the facade floor offset for
// buildings (mats 1 and 2), and otherwise a tilt about the part's local X axis.
// Mat 21 is blizzard snow: its height is sy times the snow depth (u.nd.w) plus 4 cm, and it drops out of sight at
// depth 0. Blizzard flakes (sprite kind 1.25) fall faster on the wind and show in proportion to u.r2.w.
const UDECL = `struct U{vp:mat4x4f,cam:vec4f,sun:vec4f,fog:vec4f,sunc:vec4f,top:vec4f,hor:vec4f,moon:vec4f,zone:vec4f,gr:vec4f,r0:vec4f,r1:vec4f,r2:vec4f,grid:vec4f,nd:vec4f,D:array<vec4f,32>}
@group(0)@binding(0) var<uniform> u:U;`;
const WCOMMON = UDECL + `
fn h2(p:vec2f)->f32{return fract(sin(dot(p,vec2f(127.1,311.7)))*43758.5453);}
fn n2(p:vec2f)->f32{let i=floor(p);let f=fract(p);let w=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2f(1,0)),w.x),mix(h2(i+vec2f(0,1)),h2(i+vec2f(1,1)),w.x),w.y);}
fn skyc(d:vec3f)->vec3f{
 let h=max(d.y,0.);
 var c=mix(u.hor.rgb,u.top.rgb,pow(h,.42));
 let s=max(dot(d,u.sun.xyz),0.);let lo=exp(-h*4.);
 let lo2=exp(-h*2.5);c+=u.sunc.rgb*(pow(s,8.)*.45*lo2*vec3f(1.,.62,.28)+pow(s,30.)*.7*lo*vec3f(1.,.5,.2)+pow(s,36.)*.5*lo*vec3f(.42,.62,1.)+pow(s,260.)*2.2*vec3f(.6,.78,1.)*lo+smoothstep(.99955,.9998,s)*vec3f(1.,.72,.45)*2.5+pow(s,600.)*1.5*vec3f(.7,.85,1.));
 return c;
}
fn zone(p:vec3f)->f32{return u.zone.y*smoothstep(u.zone.x+40.,u.zone.x-25.,p.x)*exp(-max(p.y,0.)/18.);}
fn pastz(p:vec3f)->f32{return smoothstep(-22.,-45.,p.x)*smoothstep(-130.,-80.,p.x)*exp(-max(p.y,0.)/22.)*.012;}
fn fogz(c:vec3f,p:vec3f,zk:f32)->vec3f{
 let v=p-u.cam.xyz;let d=length(v);let dir=v/max(d,1e-3);
 let den=u.fog.w*d*(.5+.5*exp(-max(p.y,0.)*.04));let zd=zone(p)*min(d/40.,1.)*zk;let pd=pastz(p)*min(d,60.)*zk;
 let T=exp(-den*vec3f(1.15,1.,.85)-zd*vec3f(.9,1.,1.12)-pd);
 let s=max(dot(dir,u.sun.xyz),0.);
 var fc=u.fog.rgb+u.sunc.rgb*pow(s,24.)*.25*vec3f(1.,.68,.34);
 fc=mix(fc,vec3f(.24,.26,.31),pd/(den+pd+zd+1e-4));fc=mix(fc,vec3f(.05,.05,.11),zd/(den+zd+pd+1e-4));
 return c*T+fc*(1.-T);
}
fn fogit(c:vec3f,p:vec3f)->vec3f{return fogz(c,p,1.);}`;
const WSCENE = WCOMMON + `
@group(0)@binding(1) var<storage,read> L:array<vec4f>;
@group(0)@binding(2) var<storage,read> G:array<u32>;
struct VO{@builtin(position) p:vec4f,@location(0) wp:vec3f,@location(1) n:vec3f,@location(2) col:vec4f,@location(3) e:vec4f,@location(4) ly:f32,@location(5) lo:vec3f}
@vertex fn vs(@location(0) a:vec4f,@location(1) b:vec4f,@location(2) c:vec4f,@location(3) e:vec4f,@location(4) q0:vec3f,@location(5) n0:vec3f)->VO{
 var q=q0;let t=1.-b.w*q.y;q.x*=t;q.z*=t;
 var s=q*b.xyz;var nn=n0/b.xyz;let m=c.w%50.;
 if(m>20.5&&m<21.5){s.y=q.y*(u.nd.w*b.y+.04)-select(0.,9.,u.nd.w<.002);}
 if(b.w!=0.&&abs(n0.y)<.9){let hn=normalize(n0.xz/b.xz);nn=vec3f(hn.x,b.w*.5*b.x/b.y,hn.y);}
 let bld=m>.5&&m<2.5;
 var lyo=0.;var tl=e.w;if(bld){lyo=e.w;tl=0.;}
 if(tl!=0.){let ct=cos(tl);let st=sin(tl);s=vec3f(s.x,s.y*ct-s.z*st,s.y*st+s.z*ct);nn=vec3f(nn.x,nn.y*ct-nn.z*st,nn.y*st+nn.z*ct);}
 let cr=cos(a.w);let sr=sin(a.w);
 let w=a.xyz+vec3f(s.x*cr+s.z*sr,s.y,-s.x*sr+s.z*cr);
 var o:VO;o.p=u.vp*vec4f(w,1.);o.wp=w;o.n=vec3f(nn.x*cr+nn.z*sr,nn.y,-nn.x*sr+nn.z*cr);o.col=c;o.e=e;o.ly=q.y*b.y+lyo;o.lo=q*b.xyz;return o;
}
struct LS{d:vec3f,s:vec3f}
fn pl(A:vec4f,B:vec4f,p:vec3f,n:vec3f,V:vec3f,sh:f32,o:ptr<function,LS>){
 let l=A.xyz-p;let d2=dot(l,l);let r2=A.w*A.w;if(d2>r2){return;}
 let f=1.-d2/r2;let at=B.w*f*f/(1.+d2);let ld=l*inverseSqrt(d2);let nd=dot(n,ld);
 (*o).d+=B.rgb*at*(max(nd,0.)*.88+.12);
 if(sh>0.&&nd>0.){let h=normalize(ld+V);(*o).s+=B.rgb*at*pow(max(dot(n,h),0.),sh)*(sh+8.)*.04;}
}
fn lights(p:vec3f,n:vec3f,V:vec3f,sh:f32)->LS{
 var o:LS;o.d=vec3f(0);o.s=vec3f(0);
 let g=u.grid;let cx=i32(floor((p.x-g.x)/g.z));let cz=i32(floor((p.z-g.y)/g.z));
 if(cx>=0&&cz>=0&&cx<i32(g.w)&&cz<i32(u.nd.y)){let base=u32(cz*i32(g.w)+cx)*24u;let cnt=G[base];
  for(var k=1u;k<=cnt;k++){let j=G[base+k]*2u;pl(L[j],L[j+1u],p,n,V,sh,&o);}}
 for(var k=0;k<i32(u.nd.x);k++){pl(u.D[k*2],u.D[k*2+1],p,n,V,sh,&o);}
 return o;
}
fn facade(i:VO,n:vec3f,V:vec3f,m:f32,al:ptr<function,vec3f>)->vec3f{
 var em=vec3f(0);
 let a=select(i.wp.x,i.wp.z,abs(n.x)>.5);let gl=m<1.5;
 let sv=fract(i.e.y*.618);let sw=fract(i.e.y*.37);let cw=select(2.9+sv*1.3,2.6+sv*1.,gl);let fh=3.6+sw*.9;
 let fu=fract(a/cw);let cell=vec2f(floor(a/cw),floor(i.ly/fh));let fv=fract(i.ly/fh);
 if(i.ly<4.6){
  if(fu>.05&&fu<.95&&i.ly>.5&&i.ly<3.6){let r=h2(cell+i.e.y);
   em=mix(vec3f(1.,.55,.25),vec3f(1.,.78,.5),r)*(.3+.4*r)*(.6+.4*smoothstep(.5,3.2,i.ly))*u.gr.w;if(fract(fu*2.)<.04){em*=.15;}*al=vec3f(.02);}
 } else {
  let wx=select(.22+.14*sw,.07+.06*sv,gl);let wy=select(.22+.1*sv,.12+.06*sw,gl);
  if(!gl&&fu>wx-.045&&fu<1.045-wx&&i.ly<i.e.z-1.&&((fv>wy-.07&&fv<wy)||(fv>.9&&fv<.97))){*al=vec3f(.52,.48,.43);}
  if(fu>wx&&fu<1.-wx&&fv>wy&&fv<.9&&i.ly<i.e.z-1.){
   let r=h2(cell+i.e.y*7.);*al=vec3f(.03,.035,.05);let rec=select(1.,.35,fv>.86||fu<wx+.035);
   em=skyc(reflect(-V,n))*select(.08,.3,gl);
   if(r>u.zone.w){var wc=mix(vec3f(1.,.48,.18),vec3f(1.,.76,.5),fract(r*31.));if(fract(r*53.)>.9){wc=vec3f(.72,.8,1.);}
    var b=(.08+.42*fract(r*13.))*u.gr.w*select(1.,.7,gl)*(.5+.65*smoothstep(wy,.9,fv));
    if(fract(r*7.)>.55&&abs(fu-.5)>.42-wx){b*=.35;wc*=vec3f(1.,.55,.45);}
    if(fract(r*5.)>.7&&fv<wy+.15&&abs(fu-.38-.24*fract(r*3.))<.07){b*=.1;}
    if(fv>.9-fract(r*17.)*.45){b*=.3;}if(gl&&fv<wy+.2){b*=.45;}
    em+=wc*b*rec;}
   if(gl&&(abs(fu-.5)<.012||abs(fv-.4)<.014)){em*=.08;*al=vec3f(.05,.055,.06);}
   if(!gl&&fract(r*29.)>.88&&abs(fu-.5)<.035&&fv>.3&&fv<.4){em+=vec3f(1.,.68,.3)*(1.6+.4*sin(u.cam.w*7.+r*40.));}
  }
 }
 return em;
}
@fragment fn fs(i:VO,@builtin(front_facing) ff:bool)->@location(0) vec4f{
 var n=normalize(i.n);if(!ff){n=-n;}
 let V=normalize(u.cam.xyz-i.wp);
 let mi=i.col.w;let indoor=mi>=49.5;let m=mi%50.;
 var al=i.col.rgb;var em=al*i.e.x;var sh=0.;var ks=0.;var fro=1.;
 if(m>3.5&&m<4.5){return vec4f(fogit(em,i.wp),1.);}
 if(m>10.5&&m<11.5){let q=vec2f(i.wp.z+i.wp.x,i.wp.y)*.12;let t=u.cam.w*.04;
  var c=mix(vec3f(.04,.08,.3),vec3f(1.,.55,.25),smoothstep(.1,1.,i.ly*.2+n2(q*2.+vec2f(t,0.))*.5-.2));
  c+=vec3f(.9,.95,1.)*step(.995,h2(floor(q*90.)))*step(2.4,i.ly);return vec4f(fogit(c*1.3,i.wp),1.);}
 if(m>.5&&m<2.5&&abs(n.y)<.5){em+=facade(i,n,V,m,&al);fro=0.;}
 if((m>2.5&&m<3.5)||(m>20.5&&m<21.5)){al*=.9+.1*n2(i.wp.xz*.4);if(h2(floor(i.wp.xz*26.))>.996){em+=vec3f(.7,.8,1.)*(.4+.4*sin(u.cam.w*2.+i.wp.x*9.));}}
 if(m>4.5&&m<5.5){sh=28.;ks=.55;al*=.75+.5*n2(i.wp.xz*vec2f(.3,1.5));let tz=abs(fract((i.wp.z+(n2(i.wp.xz*vec2f(.05,.2))-.5)*1.2)/1.75)-.5);let cu=smoothstep(4.,6.5,abs(i.wp.z-36.4));let sl=clamp(smoothstep(.4,.85,n2(i.wp.xz*vec2f(.15,.5))*.55+smoothstep(.05,.25,tz)*.35+n2(i.wp.xz*1.7)*.2)*.6+cu*.7,0.,1.)*u.zone.z;let bk=step(.1,al.g-al.r);al=mix(al,vec3f(.56,.58,.64),sl*.8*(1.-bk*.75));ks*=1.-sl*.6;fro=0.;}
 if(m>18.5&&m<19.5){sh=90.;ks=.9;fro=.4;}
 if(m>6.5&&m<7.5){sh=40.;ks=.45;em+=al*.04;fro=.2;}
 if(m>7.5&&m<8.5){sh=40.;ks=1.2;fro=.4;}
 if(m>8.5&&m<9.5){fro=.7;let s=floor(i.wp.x*5.+select(0.,.5,abs(n.y)<.5));al*=.75+.4*h2(vec2f(s,floor(i.wp.z*.6+h2(vec2f(s,1.))*3.)));sh=30.;ks=.12;}
 if(m>9.5&&m<10.5){let rw=floor(i.wp.z/.32);let q=vec2f(i.wp.x/.42+fract(rw*.5)*.5+h2(vec2f(rw,3.))*.3,i.wp.z/.32);let f=fract(q);let cl=floor(q);
  let j=min(min(f.x,1.-f.x)*.42,min(f.y,1.-f.y)*.32);al=vec3f(.33,.31,.33)*(.75+.5*h2(cl));
  if(j<.03){al*=.9;} sh=20.;ks=.15;fro=.7+.3*n2(i.wp.xz*.35);}
 if(m>11.5&&m<12.5){let g=fract(i.lo.xz*5.);if(min(g.x,g.y)<.3){al=vec3f(.015);}else{al=vec3f(.09,.075,.06);}fro=.6;}
 if(m>12.5&&m<13.5){sh=36.;ks=.55;al*=.88+.12*h2(vec2f(floor(i.ly*60.),0.));fro=0.;}
 if(m>13.5&&m<14.5){sh=50.;ks=.5;n=normalize(n+vec3f(sin(i.wp.x*3.+u.cam.w*1.7),0.,cos(i.wp.z*2.6+u.cam.w*1.3))*.05);
  let g=fract(i.lo.xz*vec2f(2.2,3.));if(min(g.x,g.y)<.05){al*=2.;}fro=.3;}
 if(m>19.5&&m<20.5){sh=18.;ks=.22;fro=.1;n=normalize(n+vec3f(n2(i.wp.xz*9.+i.wp.y*5.)-.5,0.,n2(i.wp.zx*8.-i.wp.y*4.)-.5)*.07);
  let g=fract((i.wp.xz+i.wp.y*.7)*vec2f(5.5));if(min(g.x,g.y)<.04){al*=1.3;}else{al*=.94+.12*h2(floor((i.wp.xz+i.wp.y*.7)*5.5));}
  em+=vec3f(.16,.2,.3)*pow(1.-max(dot(n,V),0.),2.5)*.55;}
 if(m>14.5&&m<15.5){n=normalize(vec3f(sin(i.wp.x*7.+u.cam.w*2.)*.06+sin(i.wp.z*13.-u.cam.w*3.)*.04,1.,cos(i.wp.x*11.-u.cam.w*2.5)*.05));
  sh=300.;ks=1.4;al=vec3f(.004,.007,.01);em+=skyc(reflect(-V,n))*.35;fro=0.;}
 if(m>15.5&&m<16.5){sh=90.;ks=.7;fro=0.;}
 if(m>21.5&&m<22.5){sh=10.;ks=.1;fro=0.;al*=.9+.2*n2(i.wp.xz*6.);} // velvet, sheltered from frost (the tree skirt)
 if(m>17.5&&m<18.5){al*=.65+.6*n2(i.lo.xz*4.+i.lo.y*3.);let fy=i.lo.y/max(i.e.z,.01);let nz=n2(i.wp.xz*3.+i.wp.y*2.)*.12;fro=select(.9*smoothstep(.3,.1,fy+nz),.8*smoothstep(.78,.95,fy+nz),i.e.y>.5);}
 if(m>16.5&&m<17.5){sh=70.;ks=.35;let tp=smoothstep(.05,0.,abs(n2(i.wp.xz*.06)-.5))+smoothstep(.04,0.,abs(n2(i.wp.zx*.09+7.)-.5))*.7;fro=select((.5+.35*n2(i.wp.xz*.3))*(1.-min(tp,1.)*.55*(.7+.3*h2(floor(i.wp.xz*3.)))),.35,indoor);if(indoor){ks=.9;sh=160.;}let c=fract(i.wp.xz*.5);if(min(c.x,c.y)<.012){al*=.85;}}
 if(indoor){fro=0.;}
 al=mix(al,vec3f(.8,.84,.93),smoothstep(.55,.9,n.y)*u.zone.z*fro);
 var li=u.top.rgb*(.6+.4*n.y)*select(1.,.3,indoor)+select(vec3f(0),vec3f(.05,.032,.018)*u.gr.w,indoor);
 if(!indoor){li+=u.moon.w*vec3f(.5,.6,1.)*max(dot(n,u.moon.xyz),0.)+u.sunc.rgb*max(dot(n,u.sun.xyz),0.)*.25;}
 let ls=lights(i.wp,n,V,sh);li+=ls.d;
 var sp=ls.s*ks;if(m>7.5&&m<8.5){sp*=al*2.5;}
 if(ks>0.){let f=pow(1.-max(dot(n,V),0.),4.);em+=skyc(reflect(-V,n))*ks*(.04+f*.45)*select(1.,.15,indoor);}
 return vec4f(fogit(al*li+em+sp,i.wp),1.);
}
@fragment fn fglass(i:VO,@builtin(front_facing) ff:bool)->@location(0) vec4f{
 var n=normalize(i.n);if(!ff){n=-n;}let V=normalize(u.cam.xyz-i.wp);
 let f=.05+.55*pow(1.-abs(dot(n,V)),5.);
 let ls=lights(i.wp,n,V,250.);
 let c=skyc(reflect(-V,n))*.5*f+ls.s*.6+i.col.rgb*.015;
 let a=clamp(f*.7+i.e.x,0.,1.);
 return vec4f(fogit(c/max(a,.01),i.wp)*a,a);
}
@vertex fn vsky(@builtin(vertex_index) vi:u32)->@builtin(position) vec4f{let x=f32(vi&1u)*4.-1.;let y=f32(vi>>1u)*4.-1.;return vec4f(x,y,1.,1.);}
@fragment fn fsky(@builtin(position) p:vec4f)->@location(0) vec4f{
 let uv=vec2f(p.x/u.r0.w*2.-1.,1.-p.y/u.r1.w*2.);
 let d=normalize(u.r2.xyz+uv.x*u.r0.xyz+uv.y*u.r1.xyz);
 var c=skyc(d);
 let az=atan2(d.x,d.z);let g=floor(vec2f(az*260.,d.y*400.));
 let st=h2(g);if(st>.9972&&d.y>.05){c+=vec3f(.8,.86,1.)*(st-.9972)*300.*u.top.w*smoothstep(.05,.35,d.y)*(.7+.3*sin(u.cam.w*3.+st*500.));}
 let md=max(dot(d,u.moon.xyz),0.);c+=vec3f(.85,.88,.95)*(smoothstep(.99975,.9999,md)*1.4+pow(md,200.)*.05)*u.moon.w*4.;
 return vec4f(fogz(c,u.cam.xyz+d*900.,.1),1.);
}
struct SO{@builtin(position) p:vec4f,@location(0) uv:vec2f,@location(1) c:vec4f}
@vertex fn vspr(@builtin(vertex_index) vi:u32,@location(0) a:vec4f,@location(1) b:vec4f)->SO{
 let Q=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1));let q=Q[vi];
 var p=a.xyz;let t=u.cam.w;var sz=a.w;var col=b.rgb;let k=b.w;
 if(k>.5&&k<1.5){let B=vec3f(60.,30.,60.);let c=u.cam.xyz;
  var v=vec3f(sin(t*.4+a.y*40.)*.012,-t*.022*(1.+a.x*.6),cos(t*.3+a.z*30.)*.012);
  if(k>1.1){v=vec3f(t*.09*(1.+a.y*.4)+sin(t*1.3+a.z*20.)*.02,-t*.11*(1.+a.x*.5),sin(t*.9+a.x*30.)*.025-t*.02);}
  let Bx=select(B,vec3f(28.,16.,28.),k>1.1);p=(fract(a.xyz+v-c/Bx)-.5)*Bx+c;}
 if(k>2.5){let ph=fract(t*select(.05,.5,k>3.5)+a.x*.37+a.z*.11);p+=vec3f(ph*ph*2.,ph*select(10.,1.2,k>3.5),-ph*1.5);sz*=1.+ph*3.;col*=(1.-ph)*smoothstep(0.,.1,ph);}
 let r=normalize(u.r0.xyz);let up=normalize(u.r1.xyz);
 let w=p+(r*q.x+up*q.y)*sz;
 var o:SO;o.p=u.vp*vec4f(w,1.);o.uv=q;
 let d=length(p-u.cam.xyz);let T=exp(-u.fog.w*d*vec3f(1.3,1.,.72)-zone(p)*min(d/40.,1.));
 var c=col*T;if(k>.5&&k<1.5){c=col*(.3+.7*T)*smoothstep(3.,7.,d)*(1.-u.nd.z);if(k>1.1){c=col*(.35+.65*T)*smoothstep(.8,2.5,d)*(1.-u.nd.z)*step(fract(a.x*17.3+a.z*5.7),u.r2.w);}}
 if(k>1.5&&k<2.5){c*=.78+.22*sin(t*11.+a.x*3.1+a.z*1.7)*sin(t*7.3+a.y*5.);}
 o.c=vec4f(c,k);return o;
}
@fragment fn fspr(i:SO)->@location(0) vec4f{
 let r=dot(i.uv,i.uv);var a=exp(-r*5.)+exp(-r*40.)*1.5;
 if(i.c.w>.5&&i.c.w<1.5){let q=i.uv*vec2f(1.,.6);a=exp(-dot(q,q)*4.5)*.95;}
 if(i.c.w>2.5){a=exp(-r*2.5)*.5;}
 return vec4f(i.c.rgb*a,0.);
}`;
const WPOST = UDECL + `
@group(0)@binding(1) var tA:texture_2d<f32>;
@group(0)@binding(2) var sm:sampler;
@group(0)@binding(3) var tB:texture_2d<f32>;
struct PO{@builtin(position) p:vec4f,@location(0) uv:vec2f}
@vertex fn vq(@builtin(vertex_index) vi:u32)->PO{let x=f32(vi&1u)*4.-1.;let y=f32(vi>>1u)*4.-1.;var o:PO;o.p=vec4f(x,y,0.,1.);o.uv=vec2f(x*.5+.5,.5-y*.5);return o;}
fn S(uv:vec2f)->vec3f{return textureSample(tA,sm,uv).rgb;}
@fragment fn fd0(i:PO)->@location(0) vec4f{let t=1./vec2f(textureDimensions(tA));
 var c=(S(i.uv+t*vec2f(-1,-1))+S(i.uv+t*vec2f(1,-1))+S(i.uv+t*vec2f(-1,1))+S(i.uv+t*vec2f(1,1)))*.25;
 c=min(c,vec3f(30.));let l=max(max(c.r,c.g),c.b);c*=max(l-.55,0.)/max(l,1e-4);return vec4f(c,1.);}
@fragment fn fd(i:PO)->@location(0) vec4f{let t=.5/vec2f(textureDimensions(tA));
 let c=S(i.uv)*4.+S(i.uv+t*vec2f(-1,-1))+S(i.uv+t*vec2f(1,-1))+S(i.uv+t*vec2f(-1,1))+S(i.uv+t*vec2f(1,1));return vec4f(c/8.,1.);}
@fragment fn fu(i:PO)->@location(0) vec4f{let t=.5/vec2f(textureDimensions(tA));
 var c=S(i.uv+t*vec2f(-2,0))+S(i.uv+t*vec2f(2,0))+S(i.uv+t*vec2f(0,-2))+S(i.uv+t*vec2f(0,2));
 c+=(S(i.uv+t*vec2f(-1,-1))+S(i.uv+t*vec2f(1,-1))+S(i.uv+t*vec2f(-1,1))+S(i.uv+t*vec2f(1,1)))*2.;return vec4f(c/12.,1.);}
@fragment fn fp(i:PO)->@location(0) vec4f{
 var c=textureLoad(tA,vec2i(i.p.xy),0).rgb;let b=textureSample(tB,sm,i.uv).rgb;
 c=(c+b*.3)*u.sunc.w;
 let l=dot(c,vec3f(.3,.59,.11));c=mix(c,l*u.gr.rgb*2.4,clamp(1.-l*5.,0.,1.)*.4);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 let q=i.uv-.5;c*=1.-dot(q,q)*.65;
 c=pow(clamp(c,vec3f(0),vec3f(1)),vec3f(1./2.2));
 c+=(fract(sin(dot(i.p.xy,vec2f(12.9898,78.233)))*43758.5453)-.5)/255.;
 return vec4f(c,1.);
}`;

// --- geometry: unit box, cylinder and sphere, y from 0 to 1, outward counter-clockwise triangles ---
function makeGeometry() {
  const v = [];
  const tri = (a, b, c, na, nb, nc) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    if (cx * (na[0] + nb[0] + nc[0]) + cy * (na[1] + nb[1] + nc[1]) + cz * (na[2] + nb[2] + nc[2]) < 0) { const t = b; b = c; c = t; const tn = nb; nb = nc; nc = tn; }
    v.push(...a, ...na, ...b, ...nb, ...c, ...nc);
  };
  const quad = (a, b, c, d, na, nb, nc, nd) => { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); };
  const counts = [];
  // box
  let s = v.length;
  const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const n of F) {
    const u = n[1] ? [1, 0, 0] : n[0] ? [0, 0, 1] : [1, 0, 0], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const P = (a, b) => [n[0] * .5 + u[0] * a + w[0] * b, .5 + n[1] * .5 + u[1] * a + w[1] * b, n[2] * .5 + u[2] * a + w[2] * b];
    quad(P(-.5, -.5), P(.5, -.5), P(.5, .5), P(-.5, .5), n, n, n, n);
  }
  counts.push((v.length - s) / 6);
  // cylinder
  s = v.length; const N = 20;
  for (let k = 0; k < N; k++) {
    const a0 = k / N * 6.2832, a1 = (k + 1) / N * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    quad([c0 * .5, 0, s0 * .5], [c1 * .5, 0, s1 * .5], [c1 * .5, 1, s1 * .5], [c0 * .5, 1, s0 * .5], [c0, 0, s0], [c1, 0, s1], [c1, 0, s1], [c0, 0, s0]);
    tri([0, 1, 0], [c0 * .5, 1, s0 * .5], [c1 * .5, 1, s1 * .5], [0, 1, 0], [0, 1, 0], [0, 1, 0]);
    tri([0, 0, 0], [c0 * .5, 0, s0 * .5], [c1 * .5, 0, s1 * .5], [0, -1, 0], [0, -1, 0], [0, -1, 0]);
  }
  counts.push((v.length - s) / 6);
  // sphere
  s = v.length; const A = 18, B = 11;
  const sp = (i, j) => { const th = j / B * Math.PI, ph = i / A * 6.2832; const n = [Math.sin(th) * Math.cos(ph), -Math.cos(th), Math.sin(th) * Math.sin(ph)]; return [n, [n[0] * .5, n[1] * .5 + .5, n[2] * .5]]; };
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
    const [n0, p0] = sp(i, j), [n1, p1] = sp(i + 1, j), [n2, p2] = sp(i + 1, j + 1), [n3, p3] = sp(i, j + 1);
    if (j > 0) tri(p0, p1, p2, n0, n1, n2);
    if (j < B - 1) tri(p0, p2, p3, n0, n2, n3);
  }
  counts.push((v.length - s) / 6);
  return { data: new Float32Array(v), counts, first: [0, counts[0], counts[0] + counts[1]] };
}

// --- renderer ---
const GRID = { x0: -112, z0: -76, cell: 4, nx: 56, nz: 40, cap: 24 };
async function makeRenderer(canvas, msg) {
  const fail = t => { if (msg) { msg.textContent = t; msg.hidden = false; } return null; };
  if (!navigator.gpu) return fail('This scene needs WebGPU, which this browser does not offer. Please open it in a current version of Chrome or Edge.');
  let ad; try { ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); } catch (e) { ad = null; }
  if (!ad) return fail('WebGPU is turned on, but no graphics adapter is available. Please check that hardware acceleration is enabled.');
  const ts = ad.features.has('timestamp-query');
  const dev = await ad.requestDevice({ requiredFeatures: ts ? ['timestamp-query'] : [] });
  dev.lost.then(i => fail('The graphics device was lost (' + i.message + '). Please reload the page.'));
  const ctx = canvas.getContext('webgpu'), fmt = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device: dev, format: fmt, alphaMode: 'opaque' });
  const mS = dev.createShaderModule({ code: WSCENE }), mP = dev.createShaderModule({ code: WPOST });
  for (const m of [mS, mP]) m.getCompilationInfo().then(ci => ci.messages.forEach(x => x.type === 'error' && console.error('WGSL ' + x.lineNum + ':' + x.linePos + ' ' + x.message)));
  const UB = new Float32Array(72 + 128), ub = dev.createBuffer({ size: UB.byteLength, usage: 72 });
  const LCAP = 640, LB = new Float32Array(LCAP * 8), lb = dev.createBuffer({ size: LB.byteLength, usage: 136 /*STORAGE|COPY_DST*/ });
  const GA = new Uint32Array(GRID.nx * GRID.nz * GRID.cap), gb = dev.createBuffer({ size: GA.byteLength, usage: 136 });
  const geo = makeGeometry(), gbuf = dev.createBuffer({ size: geo.data.byteLength, usage: 40 }); dev.queue.writeBuffer(gbuf, 0, geo.data);
  const HDR = 'rgba16float', SC = 4;
  const bgl = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: {} }, { binding: 1, visibility: 2, buffer: { type: 'read-only-storage' } }, { binding: 2, visibility: 2, buffer: { type: 'read-only-storage' } }] });
  const bglP = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: {} }, { binding: 1, visibility: 2, texture: {} }, { binding: 2, visibility: 2, sampler: {} }, { binding: 3, visibility: 2, texture: {} }] });
  const lay = dev.createPipelineLayout({ bindGroupLayouts: [bgl] }), layP = dev.createPipelineLayout({ bindGroupLayouts: [bglP] });
  const ms = { count: SC }, ds = (w, c) => ({ format: 'depth24plus', depthWriteEnabled: w, depthCompare: c });
  const inst = n => ({ arrayStride: n * 16, stepMode: 'instance', attributes: [...Array(n)].map((_, i) => ({ shaderLocation: i, offset: i * 16, format: 'float32x4' })) });
  const vgeo = { arrayStride: 24, attributes: [{ shaderLocation: 4, offset: 0, format: 'float32x3' }, { shaderLocation: 5, offset: 12, format: 'float32x3' }] };
  const blendAdd = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
  const blendPre = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } };
  const P = (o) => dev.createRenderPipeline(o);
  const pScene = P({ layout: lay, vertex: { module: mS, entryPoint: 'vs', buffers: [inst(4), vgeo] }, fragment: { module: mS, entryPoint: 'fs', targets: [{ format: HDR }] }, primitive: { cullMode: 'none' }, depthStencil: ds(true, 'less'), multisample: ms });
  const pGlass = P({ layout: lay, vertex: { module: mS, entryPoint: 'vs', buffers: [inst(4), vgeo] }, fragment: { module: mS, entryPoint: 'fglass', targets: [{ format: HDR, blend: blendPre }] }, primitive: { cullMode: 'none' }, depthStencil: ds(false, 'less'), multisample: ms });
  const pSky = P({ layout: lay, vertex: { module: mS, entryPoint: 'vsky' }, fragment: { module: mS, entryPoint: 'fsky', targets: [{ format: HDR }] }, depthStencil: ds(false, 'less-equal'), multisample: ms });
  const pSpr = P({ layout: lay, vertex: { module: mS, entryPoint: 'vspr', buffers: [inst(2)] }, fragment: { module: mS, entryPoint: 'fspr', targets: [{ format: HDR, blend: blendAdd }] }, depthStencil: ds(false, 'less'), multisample: ms });
  const pq = (e, f, blend) => P({ layout: layP, vertex: { module: mP, entryPoint: 'vq' }, fragment: { module: mP, entryPoint: e, targets: [{ format: f, blend }] } });
  const pD0 = pq('fd0', HDR), pD = pq('fd', HDR), pU = pq('fu', HDR, blendAdd), pPost = pq('fp', fmt);
  const smp = dev.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' });
  const bg = dev.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: { buffer: lb } }, { binding: 2, resource: { buffer: gb } }] });
  let qs, qr, qst = [], gpuMs = 0, wantGpu = false, onGpu = null;
  if (ts) { qs = dev.createQuerySet({ type: 'timestamp', count: 2 }); qr = dev.createBuffer({ size: 16, usage: 0x200 | 4 /*QUERY_RESOLVE|COPY_SRC*/ }); for (let i = 0; i < 3; i++) qst.push({ b: dev.createBuffer({ size: 16, usage: 1 | 8 /*MAP_READ|COPY_DST*/ }), busy: false }); }
  // static scene buffers
  let sBuf, sRange = [0, 0, 0, 0, 0, 0], gBuf, gRange = [0, 0, 0, 0, 0, 0], sprB, nSpr = 0, nL = 0;
  const DCAP = [2600, 2600, 2600], dBuf = dev.createBuffer({ size: (DCAP[0] + DCAP[1] + DCAP[2]) * 64, usage: 40 });
  const SDCAP = 2400, dSpr = dev.createBuffer({ size: SDCAP * 32, usage: 40 });
  const mk = a => { const b = dev.createBuffer({ size: Math.max(64, a.byteLength), usage: 40 }); dev.queue.writeBuffer(b, 0, a); return b; };
  const pack = shapes => { const n = shapes.reduce((s, a) => s + a.length, 0), f = new Float32Array(Math.max(16, n)), r = []; let o = 0; shapes.forEach(a => { f.set(a, o); r.push(o / 16, a.length / 16); o += a.length; }); return [f, r]; };
  function setStatic(S) {
    let f; [f, sRange] = pack(S.shapes); sBuf = mk(f);
    [f, gRange] = pack(S.glass); gBuf = mk(f);
    sprB = mk(S.sprites); nSpr = S.sprites.length / 8;
    nL = Math.min(LCAP, S.lights.length / 8); LB.set(S.lights.subarray(0, nL * 8));
    // light grid: each cell lists the lights whose radius reaches it
    GA.fill(0);
    for (let i = 0; i < nL; i++) {
      const x = LB[i * 8], z = LB[i * 8 + 2], r = LB[i * 8 + 3];
      const c0 = Math.max(0, Math.floor((x - r - GRID.x0) / GRID.cell)), c1 = Math.min(GRID.nx - 1, Math.floor((x + r - GRID.x0) / GRID.cell));
      const r0 = Math.max(0, Math.floor((z - r - GRID.z0) / GRID.cell)), r1 = Math.min(GRID.nz - 1, Math.floor((z + r - GRID.z0) / GRID.cell));
      for (let cz = r0; cz <= r1; cz++) for (let cx = c0; cx <= c1; cx++) {
        const px = Math.max(GRID.x0 + cx * GRID.cell, Math.min(x, GRID.x0 + (cx + 1) * GRID.cell)), pz = Math.max(GRID.z0 + cz * GRID.cell, Math.min(z, GRID.z0 + (cz + 1) * GRID.cell));
        if ((px - x) ** 2 + (pz - z) ** 2 > r * r) continue;
        const b = (cz * GRID.nx + cx) * GRID.cap; if (GA[b] < GRID.cap - 1) GA[b + 1 + GA[b]++] = i;
      }
    }
    dev.queue.writeBuffer(gb, 0, GA); dev.queue.writeBuffer(lb, 0, LB);
    return LB.subarray(0, nL * 8);
  }
  let W = 0, H = 0, msT, dT, rT, bl = [], bgPost, bgB = [];
  const passScene = { colorAttachments: [{ view: null, resolveTarget: null, loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 1] }], depthStencilAttachment: { view: null, depthLoadOp: 'clear', depthStoreOp: 'discard', depthClearValue: 1 } };
  const passPost = { colorAttachments: [{ view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] };
  if (ts) { passScene.timestampWrites = { querySet: qs, beginningOfPassWriteIndex: 0 }; passPost.timestampWrites = { querySet: qs, endOfPassWriteIndex: 1 }; }
  let passB = [];
  function size(w, h) {
    w = Math.max(64, w | 0); h = Math.max(64, h | 0); if (w === W && h === H) return; W = canvas.width = w; H = canvas.height = h;
    [msT, dT, rT, ...bl].forEach(t => t && t.destroy());
    msT = dev.createTexture({ size: [w, h], format: HDR, sampleCount: SC, usage: 16 });
    dT = dev.createTexture({ size: [w, h], format: 'depth24plus', sampleCount: SC, usage: 16 });
    rT = dev.createTexture({ size: [w, h], format: HDR, usage: 20 });
    bl = []; for (let k = 1; k <= 5; k++) bl.push(dev.createTexture({ size: [Math.max(1, w >> k), Math.max(1, h >> k)], format: HDR, usage: 20 }));
    const bgOf = (a, b) => dev.createBindGroup({ layout: bglP, entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: a.createView() }, { binding: 2, resource: smp }, { binding: 3, resource: b.createView() }] });
    passScene.colorAttachments[0].view = msT.createView(); passScene.colorAttachments[0].resolveTarget = rT.createView(); passScene.depthStencilAttachment.view = dT.createView();
    // downs: rT->b1 (threshold), b1->b2 ... b4->b5; ups: b5->b4 ... b2->b1 (additive)
    passB = []; const src = [rT, ...bl];
    for (let k = 0; k < 5; k++) passB.push({ p: k ? pD : pD0, bg: bgOf(src[k], src[k]), d: { colorAttachments: [{ view: bl[k].createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] } });
    for (let k = 4; k >= 1; k--) passB.push({ p: pU, bg: bgOf(bl[k], bl[k]), d: { colorAttachments: [{ view: bl[k - 1].createView(), loadOp: 'load', storeOp: 'store' }] } });
    bgPost = bgOf(rT, bl[0]);
  }
  const vp = new Float32Array(16);
  const put = (o, v) => { UB[o] = v[0]; UB[o + 1] = v[1]; UB[o + 2] = v[2]; UB[o + 3] = v[3]; };
  let draws = 0;
  // F: per-frame data { db: Float32Array (dynamic instances, three regions), dn: [boxes, cylinders, spheres], ds: Float32Array sprites, dsn, dl: Float32Array dynamic lights, dln, lights: modulated static lights }
  function render(cam, env, t, F) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const fx = sy * cp, fy = sp, fz = -cy * cp, rx = cy, ry = 0, rz = sy, ux = -sy * sp, uy = cp, uz = cy * sp;
    const ty = Math.tan((cam.fov || 1) / 2), tx = ty * W / H, n = .12, fa = 3000;
    const ex = cam.x, ey = cam.y, ez = cam.z;
    const A = 1 / tx, Bq = 1 / ty, C = fa / (n - fa), D = n * fa / (n - fa);
    const dr = -(rx * ex + ry * ey + rz * ez), du = -(ux * ex + uy * ey + uz * ez), df = -(fx * ex + fy * ey + fz * ez);
    // view matrix columns: (r.x,u.x,-f.x,0) (r.y,u.y,-f.y,0) (r.z,u.z,-f.z,0) (dr,du,-df,1)
    vp[0] = A * rx; vp[1] = Bq * ux; vp[2] = -C * fx; vp[3] = fx; vp[4] = A * ry; vp[5] = Bq * uy; vp[6] = -C * fy; vp[7] = fy;
    vp[8] = A * rz; vp[9] = Bq * uz; vp[10] = -C * fz; vp[11] = fz; vp[12] = A * dr; vp[13] = Bq * du; vp[14] = -C * df + D; vp[15] = df;
    UB.set(vp, 0); UB[16] = ex; UB[17] = ey; UB[18] = ez; UB[19] = t;
    UB[20] = env.sun[0]; UB[21] = env.sun[1]; UB[22] = env.sun[2];
    put(24, env.fog); put(28, env.sunc); put(32, env.top); put(36, env.hor); put(40, env.moon); put(44, env.zone); put(48, env.gr);
    UB[52] = rx * tx; UB[53] = ry * tx; UB[54] = rz * tx; UB[55] = W; UB[56] = ux * ty; UB[57] = uy * ty; UB[58] = uz * ty; UB[59] = H; UB[60] = fx; UB[61] = fy; UB[62] = fz; UB[63] = env.bliz || 0;
    UB[64] = GRID.x0; UB[65] = GRID.z0; UB[66] = GRID.cell; UB[67] = GRID.nx; UB[68] = Math.min(16, F.dln); UB[69] = GRID.nz; UB[70] = env.indoor || 0; UB[71] = env.snowD || 0;
    for (let i = 0, nl = Math.min(16, F.dln) * 8; i < nl; i++) UB[72 + i] = F.dl[i];
    dev.queue.writeBuffer(ub, 0, UB);
    dev.queue.writeBuffer(lb, 0, F.lights);
    let off = 0; for (let k = 0; k < 3; k++) { const c = Math.min(F.dn[k], DCAP[k]); if (c) dev.queue.writeBuffer(dBuf, off * 64, F.db, off * 16, c * 16); off += DCAP[k]; }
    const dsn = Math.min(F.dsn, SDCAP); if (dsn) dev.queue.writeBuffer(dSpr, 0, F.ds, 0, dsn * 8);
    const ce = dev.createCommandEncoder(); draws = 0;
    const p = ce.beginRenderPass(passScene);
    p.setBindGroup(0, bg);
    p.setPipeline(pScene); p.setVertexBuffer(1, gbuf);
    p.setVertexBuffer(0, sBuf); for (let k = 0; k < 3; k++) if (sRange[k * 2 + 1]) { p.draw(geo.counts[k], sRange[k * 2 + 1], geo.first[k], sRange[k * 2]); draws++; }
    p.setVertexBuffer(0, dBuf); off = 0; for (let k = 0; k < 3; k++) { const c = Math.min(F.dn[k], DCAP[k]); if (c) { p.draw(geo.counts[k], c, geo.first[k], off); draws++; } off += DCAP[k]; }
    p.setPipeline(pSky); p.draw(3); draws++;
    p.setPipeline(pGlass); p.setVertexBuffer(0, gBuf); for (let k = 0; k < 3; k++) if (gRange[k * 2 + 1]) { p.draw(geo.counts[k], gRange[k * 2 + 1], geo.first[k], gRange[k * 2]); draws++; }
    p.setPipeline(pSpr); p.setVertexBuffer(0, sprB); p.draw(6, nSpr); draws++;
    if (dsn) { p.setVertexBuffer(0, dSpr); p.draw(6, dsn); draws++; }
    p.end();
    for (const b of passB) { const q = ce.beginRenderPass(b.d); q.setPipeline(b.p); q.setBindGroup(0, b.bg); q.draw(3); q.end(); draws++; }
    passPost.colorAttachments[0].view = ctx.getCurrentTexture().createView();
    const q = ce.beginRenderPass(passPost); q.setPipeline(pPost); q.setBindGroup(0, bgPost); q.draw(3); q.end(); draws++;
    let st = null;
    if (ts && wantGpu) { for (let i = 0; i < qst.length && !st; i++) if (!qst[i].busy) st = qst[i]; if (st) { ce.resolveQuerySet(qs, 0, 2, qr, 0); ce.copyBufferToBuffer(qr, 0, st.b, 0, 16); } }
    SUB[0] = ce.finish(); dev.queue.submit(SUB);
    if (st) { st.busy = true; st.b.mapAsync(1).then(() => { const a = new BigUint64Array(st.b.getMappedRange()); const d = Number(a[1] - a[0]) / 1e6; st.b.unmap(); st.busy = false; if (d > 0 && d < 1000) { gpuMs = d; if (onGpu) onGpu(d); } }).catch(() => { st.busy = false; }); }
  }
  const SUB = [null];
  return {
    dev, size, setStatic, render, ts, DCAP, SDCAP,
    get gpuMs() { return gpuMs; }, get draws() { return draws; }, get W() { return W; }, get H() { return H; },
    set wantGpu(v) { wantGpu = v; }, set onGpu(f) { onGpu = f; },
  };
}
