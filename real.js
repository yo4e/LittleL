/*!
MIT License

Copyright (c) 2026 Yoshie Yamada

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
;(function installReal(host){
"use strict";
const rad=Math.PI/180;
const len=v=>Math.hypot(...v),unit=v=>{const l=len(v)||1;return v.map(x=>x/l)};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
function camera(eye,target,up=[0,1,0]){
  const f=unit(sub(target,eye)),r=unit(cross(f,up)),u=cross(r,f);
  return {eye,f,r,u};
}
// Affine columns x,y,z,translation. R = Y X Z, scale on local axes.
const zero=[0,0,0],ident=[1,0,0,0,1,0,0,0,1,0,0,0];
function pose(out,node,p,time){
  const rot=node.rot||zero,spin=node.spin||zero,at=node.at||zero;
  const wave=a=>a?a[0]*Math.sin(time*2*Math.PI/a[1]):0;
  const x=rad*(rot[0]+time*spin[0]),y=rad*(rot[1]+time*spin[1]),z=rad*(rot[2]+time*spin[2]+wave(node.sway));
  const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
  function column(i,u,v,w,k){
    out[i]=(p[0]*u+p[3]*v+p[6]*w)*k;
    out[i+1]=(p[1]*u+p[4]*v+p[7]*w)*k;
    out[i+2]=(p[2]*u+p[5]*v+p[8]*w)*k;
  }
  column(0,c*e+d*b*f,a*f,c*b*f-d*e,node.scale?.[0]??1);
  column(3,d*b*e-c*f,a*e,d*f+c*b*e,node.scale?.[1]??1);
  column(6,d*a,-b,c*a,node.scale?.[2]??1);
  column(9,at[0],at[1]+wave(node.bob),at[2],1);
  out[9]+=p[9];out[10]+=p[10];out[11]+=p[11];
}
function geometry({kind:k,a,mat}){
  let scale,ratio=0;
  if(k==='rod'){scale=[Math.max(a[0],a[1]),a[2],Math.max(a[0],a[1])];ratio=(a[1]-a[0])/scale[0]}
  if(k==='box')scale=a.map(x=>x*.5);
  if(k==='orb')scale=a;
  if(k==='hoop'){scale=[a[0],a[0],a[0]];ratio=a[1]/a[0]}
  if(k==='tri')scale=[1,1,1];
  return {scale,ratio,style:mat[1],color:parseInt(mat[0].slice(1),16)};
}
const shapes=['box','orb','rod','hoop','tri'];
const sides=[6,12,24,48];
function vertexCount(k,s){
  return [36,3*s*s,12*s,3*s*s,3][k];
}
// One packed affine record per submitted instance, no per-world vertex meshes.
class Batch {
  constructor(scene,previous){
    this.scene=scene;
    this.frames=new Float32Array(12*scene.nodes.length);
    this.transforms=scene.nodes.map((_,i)=>this.frames.subarray(i*12,i*12+12));
    this.data=scene.nodes.map(n=>n.mat?geometry(n):null);
    this.count=this.data.filter(Boolean).length;
    this.reuse=previous?.length===16*this.count;
    this.stream=this.reuse?previous:new Float32Array(16*this.count);
    this.scratch=new Float32Array(16);
    this.buckets=Array.from({length:20},()=>[]);
    this.mask=new Uint8Array(scene.nodes.length);
  }
  update(time,cam,height,aspect,quality=1){
    const {nodes}=this.scene,buckets=this.buckets;
    for(const b of buckets)b.length=0;
    let triangles=0,visible=0,dropped=0;
    for(let i=0;i<nodes.length;i++){
      const obj=nodes[i],par=obj.parent,m=this.transforms[i],data=this.data[i];
      if(obj.hidden||(par>=0&&this.mask[par])){this.mask[i]=1;continue}
      pose(m,obj,par<0?ident:this.transforms[par],time);
      const x=m[9]-cam.eye[0],y=m[10]-cam.eye[1],z=m[11]-cam.eye[2];
      if(obj.near&&x*x+y*y+z*z>obj.near[0]**2){this.mask[i]=1;dropped++;continue}
      this.mask[i]=0;
      if(!data)continue;
      const depth=x*cam.f[0]+y*cam.f[1]+z*cam.f[2];
      const radius=obj.maxScale*(obj.kind==='tri'?Math.hypot(...obj.a):len(data.scale));
      const px=height*quality*radius/Math.max(.03,depth);
      const project=v=>Math.abs(x*v[0]+y*v[1]+z*v[2]);
      const onScreen=depth+radius>0&&project(cam.r)<depth*.47*aspect+(1+aspect)*radius&&project(cam.u)<depth*.47+2*radius;
      // Off-camera objects can still cast shadows and appear in water.
      if(onScreen)visible++;
      const kind=shapes.indexOf(obj.kind);
      const requested=(kind===0||kind===4)?0:!onScreen||px<13?0:px<56?1:px<195?2:3;
      let lod=requested;
      while(lod&&triangles+vertexCount(kind,sides[lod])/3+(this.count-visible)*48>1000000)lod--;
      buckets[kind*4+lod].push(i);triangles+=vertexCount(kind,sides[lod])/3;
    }
    let cursor=0,first=this.stream.length,end=0;
    for(const bucket of buckets)for(const i of bucket){
      const m=this.transforms[i],d=this.data[i],a=nodes[i].a;
      const tri=nodes[i].kind==='tri',out=this.scratch,j=0;
      for(let axis=0;axis<3;axis++){
        if(tri){
          const p=k=>m[axis]*a[k]+m[3+axis]*a[k+1]+m[6+axis]*a[k+2];
          out[j+axis]=p(3)-p(0);out[j+4+axis]=p(6)-p(0);
          out[j+8+axis]=0;out[j+12+axis]=m[9+axis]+p(0);
        }else{
          out[j+axis]=m[axis]*d.scale[0];out[j+4+axis]=m[3+axis]*d.scale[1];
          out[j+8+axis]=m[6+axis]*d.scale[2];out[j+12+axis]=m[9+axis];
        }
      }
      out[j+3]=d.ratio;out[j+7]=d.color;out[j+11]=d.style;out[j+15]=i+1;
      for(let k=0;k<16;k++)if(out[k]!==this.stream[cursor+k]){
        this.stream.set(out,cursor);
        first=Math.min(first,cursor);end=cursor+16;break;
      }
      cursor+=16;
    }
    this.begin=first;this.length=Math.max(0,end-first);
    return {instances:cursor/16,visible,triangles,dropped,used:cursor*4};
  }
}

// Real uses the same camera, clip planes and coordinate system as Classic.
const prefix=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
uniform vec3 eye,f,r,u,light,center,sx,sy;
uniform float aspect,extent,time,plane,realSeed;
uniform int pass;
const float focal=2.12,zn=.04,zf=550.;
vec3 inSun(vec3 p){
  vec3 q=p-center;
  return vec3(dot(q,sx),dot(q,sy),-.36*dot(q,light))/extent;
}
`;

const volume=`
uniform sampler3D noiseCube;
float field(vec3 p){
  vec3 v=fract(p);
  return textureLod(noiseCube,(floor(p)+v*v*(3.-2.*v)+.5)/64.,0.).r;
}
`;

const surface=`
uniform vec3 horizon,sky,soil;
uniform sampler2D depthMap,noiseMap;
uniform int terrain;
uniform float texel;
out vec4 frag;
float sat(float t){return clamp(t,0.,1.);}
float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float ntex(vec2 p){
  vec2 f=fract(p);
  return textureLod(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.,0.).r;
}
float ftex(vec2 p){
  return .54*ntex(p)+.27*ntex(p*2.07)+.13*ntex(p*4.21)+.06*ntex(p*8.55);
}
float noise(vec2 p){return ntex(p);}
float fb(vec2 p){return ftex(p);}
float daylight(){return smoothstep(.19,.84,dot(horizon,vec3(.31,.56,.13)));}
vec3 fog(vec3 c,float z){
  float h=1.-exp(-.011*max(0.,z-3.5)-.012*max(z-26.,0.));
  vec3 air=mix(horizon,sky,.21);
  return mix(c,air,h);
}
// A rotated disk with a slope-aware bias. Tighten the filter in the cheap passes.
const vec2 taps[12]=vec2[12](
 vec2(-.215,.163),vec2(.215,-.366),vec2(.095,.475),vec2(-.457,-.329),
 vec2(.585,.04),vec2(-.512,.521),vec2(-.111,-.715),vec2(.54,.588),
 vec2(-.865,-.026),vec2(.706,-.543),vec2(-.293,.889),vec2(-.521,-.785));
float shadow(vec3 p,vec3 n){
  if(texel<=0.)return 1.;
  float nl=abs(dot(n,light));
  vec3 a=inSun(p+n*texel*extent*(1.8-1.5*nl))*.5+.5;
  float e=max(abs(a.x-.5),abs(a.y-.5));
  if(e>=.5||a.z>.999||a.z<.001)return 1.;
  float s=0.,rad=pass==0?1.67:1.25;
  float depth=a.z-texel*(.11+.39*(1.-nl));
  int count=pass==0?12:4;
  for(int i=0;i<12;i++){
    if(i>=count)break;
    float z=textureLod(depthMap,a.xy+taps[i]*texel*rad,0.).x;
    s+=smoothstep(-.12*texel,.08*texel,z-depth);
  }
  return mix(s/float(count),1.,smoothstep(.445,.5,e));
}
`;
const fullScreen=`
out vec2 clip;
void main(){
  clip=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(clip,1.,1.);
}
`;

// Shared by the background, the reflection pass and reflective materials.
// Coordinates, not the pixel grid, anchor all clouds and surface details.
const environment=`
const mat2 airTurn=mat2(.8,-.6,.6,.8);

// A pair of sheared cloud layers. Probe the thicker layer toward the light to
// approximate self-shadow. The projected wind field is shared across passes.
float cloudMass(vec2 p){
  vec2 q=p*1.13;
  return .54*ntex(q)+.255*ntex(airTurn*q*2.2+2.8)
         +.135*ntex(q*4.8-11.)+.07*ntex(airTurn*q*9.6);
}
float starField(vec2 p){
  vec2 id=floor(p);
  float magnitude=hash(id+19.25);
  vec2 off=vec2(hash(id),hash(-id-7.));
  vec2 v=fract(p)-mix(vec2(.17),vec2(.83),off);
  return smoothstep(.962,1.,magnitude)*exp(-dot(v,v)*115.);
}
vec3 skyColor(vec3 d){
  float day=daylight(),h=sat(d.y),sun=sat(dot(d,light));
  float amber=day*(1.-smoothstep(.06,.47,light.y));
  vec3 gold=mix(vec3(1.,.93,.75),vec3(1.,.53,.23),amber);
  vec3 low=mix(horizon,mix(sky,vec3(.97,.982,1.),.83),day*.51);
  vec3 high=sky*mix(vec3(.83,.9,.94),vec3(.63,.86,1.),day);
  vec3 c=mix(low,high,1.-exp(-4.4*h));
  c+=gold*(.17+.28*amber)*pow(sun,6.)*day;
  if(d.y>.001){
    if(day<.8){
      // Stereographic coordinates keep the stars continuous over the zenith.
      vec2 skyUV=d.xz/(1.+h);
      float band=exp(-pow(abs(dot(d,vec3(.59,-.68,-.41)))*4.,2.));
      float dust=ftex(skyUV*18.)*band;
      float sparks=starField(skyUV*114.)+.63*starField(airTurn*skyUV*247.);
      c+=(vec3(.64,.79,1.)*dust*.24+vec3(1.,.902,.82)*sparks)
           *(1.-smoothstep(.1,.8,day))*smoothstep(.02,.28,h);
    }
    vec2 layer=d.xz/(h+.115);
    vec2 w=layer+vec2(.0021,-.001)*time;
    float streak=ftex(airTurn*w*vec2(1.8,7.5)+.36*ntex(w*3.1));
    vec3 ice=mix(sky,vec3(1.,.97,.92),.09+.83*day);
    c=mix(c,ice,.39*smoothstep(.49,.77,streak)*smoothstep(.025,.42,h));

    vec2 p=(layer+vec2(.004,.001)*time)*1.18+vec2(1.81,9.12);
    p+=vec2(ntex(p*2.3),ntex(p*1.92+21.))*.18;
    float m=cloudMass(p);
    float detail=ftex(airTurn*p*13.);
    float density=m+.16*(detail-.5);
    float cover=smoothstep(.49,.62,density);
    // A darkened base, broken top and sunlit fringes give puffs depth.
    vec2 toward=light.xz-d.xz*light.y;
    float upstream=cloudMass(p+.19*toward);
    float exposure=sat(.72+2.5*(density-upstream)-1.28*(density-.56));
    float rim=smoothstep(.51,.57,density)*(1.-smoothstep(.57,.68,density));
    vec3 shade=mix(.48*sky+.26*horizon,vec3(.53,.65,.77),day*day);
    vec3 lit=mix(.64*horizon,gold*vec3(1.03,1.085,1.23),day);
    vec3 cloud=mix(shade,lit,exposure)+(.12*rim+.25*pow(sun,7.))*gold*day;
    cloud+=.07*day*(detail-.5);
    float alpha=cover*smoothstep(.014,.13,h)*(.24+.7*day);
    c=mix(c,cloud,alpha);
    float glow=(.22*pow(sun,28.)+.46*pow(sun,260.))*(1.-.68*alpha);
    c+=gold*day*glow*smoothstep(0.,.04,h);
    float disk=smoothstep(.999895,.999939,sun);
    c=mix(c,mix(vec3(.84,.93,1.),vec3(1.,.998,.92),day),disk*(1.-.87*alpha));
  }
  return c;
}
`;

const envMain=`
in vec2 clip;
uniform sampler2D mirror,belowColor,belowDepth;
uniform int reflectOn;

// World-space filtering lets grazing rays lose the smallest ripples first.
vec2 waveSlope(vec2 p,float footprint){
  mat2 wind=mat2(.872,.49,-.49,.872);
  vec2 x=wind*p;
  vec2 swell=vec2(sin(dot(p,vec2(2.1,3.5))-time*1.62),
                  sin(dot(p,vec2(-4.,5.7))-time*2.13));
  vec2 q=x+vec2(.039,.063)*swell;
  vec2 a=q*vec2(1.16,3.71)-time*vec2(.11,.86);
  vec2 b=(airTurn*q)*vec2(2.12,8.24)+time*vec2(.29,-1.37);
  vec2 c=q*vec2(7.74,19.84)-time*vec2(.62,2.13);
  vec2 e=(airTurn*q)*vec2(13.33,43.2)+time*vec2(.68,-3.3);
  vec2 v=vec2(ntex(a),ntex(a+43.))-.5;
  v+=.63*(vec2(ntex(b),ntex(b+11.))-.5)*(1.-smoothstep(.06,.28,footprint));
  v+=.38*(vec2(ntex(c),ntex(c+85.))-.5)*(1.-smoothstep(.021,.11,footprint));
  v+=.2*(vec2(ntex(e),ntex(e+57.))-.5)*(1.-smoothstep(.004,.062,footprint));
  v*=.5+.63*ntex(x*.72-vec2(.12,.19)*time);
  return (transpose(wind)*(v*vec2(.084,.108))+.011*swell)
         *(1.-smoothstep(.14,1.8,footprint));
}
float waterPath(vec2 uv,float t,float forward){
  float depth=texture(belowDepth,uv).r;
  if(depth>=.999999)return zf;
  float z=zn*zf/(zf-depth*(zf-zn));
  return max(0.,z/forward-t);
}
float web(vec2 p){
  vec2 warp=vec2(ntex(p*1.15+time*.36),ntex(p*1.11+17.-time*.32));
  float a=ntex((p+.44*warp)*2.45+vec2(.37,.14)*time);
  float b=ntex(airTurn*(p-.35*warp)*3.2-vec2(.21,.38)*time);
  float ridge=min(abs(a-.5),abs(b-.5));
  return 1.-smoothstep(.0,.086,ridge);
}
vec3 ocean(vec3 d,vec3 p,float t,float sh,float footprint){
  float day=daylight();
  vec2 slope=waveSlope(p.xz,footprint);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec2 uv=clip*.5+.5;
  vec3 reflected=reflect(d,n);
  float cosine=sat(-dot(n,d));
  float fresnel=.036+.964*pow(1.-cosine,5.);
  float raw=zf,dist=zf;
  vec3 reflectedCol,submerged=vec3(0.);
  if(reflectOn!=0){
    // Project the perturbed reflected ray into the mirrored camera. The small
    // blend toward the flat reflection keeps fine structures legible.
    vec3 rd=reflected*vec3(1.,-1.,1.);
    vec2 projected=vec2(dot(rd,r)/aspect,dot(rd,u))*focal/max(.3,dot(rd,f));
    vec2 delta=(projected-clip)*.5;
    vec2 mirrorUV=uv+clamp(delta*vec2(.28,.51),vec2(-.055,-.087),vec2(.055,.087));
    vec2 edge=min(uv,1.-uv);
    mirrorUV=mix(uv,mirrorUV,smoothstep(vec2(0.),vec2(.045,.062),edge));
    reflectedCol=texture(mirror,clamp(mirrorUV,.001,.999)).rgb;
    float forward=max(.1,dot(d,f));
    raw=waterPath(uv,t,forward);
    // Taper refraction in the last few centimetres so that the contact edge
    // neither pulls the sea bed over an object nor leaves a bright outline.
    vec2 offset=vec2(dot(n.xz,r.xz)/aspect,dot(n.xz,f.xz));
    vec2 bent=clamp(uv+offset*vec2(.16,.27)*smoothstep(.03,.64,raw),.001,.999);
    dist=waterPath(bent,t,forward);
    submerged=texture(belowColor,bent).rgb;
  }else{
    reflectedCol=skyColor(reflected);
  }

  // Beyond the visible submerged geometry, use a gently varying implicit
  // bottom. At oblique angles the longer optical path hides its fine detail.
  vec3 bentRay=refract(d,n,.75188);
  float depth=.83+4.9*smoothstep(.26,.78,ftex(p.xz*.137+4.));
  float bedPath=depth/max(-bentRay.y,.23);
  float thickness=min(dist,bedPath);
  vec2 bed=p.xz+bentRay.xz*thickness;
  float caustic=web(bed)+.34*web(bed*1.77-2.5);
  vec3 sand=vec3(.69,.83,.72)*(.79+.35*ftex(bed*1.72));
  vec3 floorCol=mix(sand,submerged,1.-smoothstep(bedPath-.42,bedPath,dist));
  floorCol*=mix(vec3(.32,.46,.55),vec3(1.),day)*(.59+.41*sh);
  floorCol+=vec3(.32,.39,.31)*caustic*sh*day*exp(-.58*thickness);
  vec3 trans=exp(-thickness*vec3(1.18,.56,.47));
  vec3 deep=soil*vec3(.79,.91,.96)*(.68+.32*day)*(.59+.41*sh);
  deep*=.83+.26*ntex(p.xz*.24+1.);
  vec3 water=mix(deep,floorCol,trans);
  float landscape=.21+.73*fresnel;
  vec3 c=mix(water,reflectedCol,landscape);

  // The sun path carries a sharp lobe and a wider skirt. Wind facets also
  // catch highlights from the brightest part of the overcast sky.
  float alignment=sat(dot(reflected,light));
  float glitter=pow(alignment,1350.)+.38*pow(alignment,162.);
  float skyGlint=smoothstep(.049,.084,dot(slope,vec2(.53,.848)));
  skyGlint*=smoothstep(.025,.35,cosine)*(1.-smoothstep(.48,.87,cosine));
  vec3 sunTint=mix(vec3(1.,.61,.32),vec3(1.,.957,.828),smoothstep(.1,.57,light.y));
  float shimmer=smoothstep(.048,.086,dot(slope,vec2(.76,.65))+.026*(ntex(p.xz*vec2(12.,47.)+.46*time)-.5));
  shimmer*=smoothstep(.03,.18,cosine)*(1.-smoothstep(.65,.92,cosine));
  c+=sunTint*(glitter*1.66+skyGlint*.39+shimmer*.47)*sh*day;

  if(raw<1.35){
    vec2 l=p.xz*6.2+vec2(.12,-.59)*time;
    float froth=ftex(l+2.4*slope);
    float edge=max(.02,.31+.084*sin(time*2.2+dot(p.xz,vec2(1.7,1.3)))+.62*(froth-.5));
    float rim=1.-smoothstep(.012,edge+.045,raw);
    float skirt=1.-smoothstep(.016,.25+1.58*edge,raw);
    float bubbles=smoothstep(.32,.70,ntex(l*4.7+.94*time));
    float foam=sat(.58*rim+skirt*(.58*bubbles+.48*smoothstep(.48,.65,froth)));
    c=mix(c,vec3(.93,.996,.975)*(.51+.49*sh)*(.38+.62*day),foam);
  }
  return c;
}

vec3 groundColor(vec3 p,float sh,float footprint){
  vec2 q=p.xz;
  float day=daylight();
  float green=smoothstep(.78,.967,soil.g/max(.05,soil.r));
  float broad=ftex(q*.51),pebble=ntex(q*29.4);
  float mottle=ftex(q*3.45+broad);
  float detail=1.-smoothstep(.013,.114,footprint);
  float grain=(ntex(q*121.)-.5)*(1.-smoothstep(.003,.037,footprint));
  vec3 color=soil*(.78+.31*broad+.15*mottle);
  if(green<1.){
    // Wind combs the loose sand into interrupted, parallel ripples.
    vec2 aligned=airTurn*q;
    float ridge=dot(aligned,vec2(2.45,32.41))+14.2*broad+3.1*mottle;
    float ripple=(.7*sin(ridge)+.3*sin(ridge*1.97))*(1.-smoothstep(.04,.19,footprint));
    color*=1.+(1.-green)*(.061*ripple+.22*grain+.11*(pebble-.5)*detail);
  }
  if(green>0.){
    float blades=ntex(airTurn*q*vec2(78.,25.)+mottle);
    vec3 tint=mix(vec3(.46,.71,.57),vec3(1.11,1.065,.92),smoothstep(.24,.74,broad*.48+mottle*.52));
    float tufts=smoothstep(.39,.71,blades);
    color*=mix(vec3(1.),tint*(1.+.44*grain+(.56*tufts-.23)*detail),green);
  }
  vec3 skylight=mix(.25*horizon+.22*sky,vec3(.52,.59,.74),day);
  vec3 sun=mix(vec3(.09,.12,.21),vec3(.59,.505,.36),day);
  return color*(skylight+sun*sh*(.68+.42*max(0.,light.y)));
}
void main(){
  vec3 d=normalize(f*focal+clip.x*aspect*r+clip.y*u);
  float t=(plane-eye.y)/min(-.0001,d.y);
  vec3 p=eye+t*d;
  float footprint=max(length(dFdx(p.xz)),length(dFdy(p.xz)));
  vec3 c;
  gl_FragDepth=1.;
  if(pass==0&&terrain!=0&&d.y<-.0001&&t>zn&&t<zf){
    gl_FragDepth=clamp((1.-zn/(t*dot(d,f)))*zf/(zf-zn),0.,1.);
    float sh=shadow(p,vec3(0,1,0));
    if(terrain==1)c=groundColor(p,sh,footprint);
    else c=ocean(d,p,t,sh,footprint);
    c=fog(c,t);
    if(t>100.)c=mix(c,skyColor(d),smoothstep(100.,390.,t));
  }else{
    c=skyColor(d);
  }
  frag=vec4(c+(hash(gl_FragCoord.xy)-.5)*.006,1.);
}
`;

// Instanced shape generation, with optional procedural displacement.
const objectVertex=`
layout(location=0) in vec4 colX;
layout(location=1) in vec4 colY;
layout(location=2) in vec4 colZ;
layout(location=3) in vec4 base;
layout(location=4) in float key;
uniform int kind,sides,terrain;
flat out float littoral;
flat out vec3 sizeV;
flat out mat3 basis;
flat out float phase;
out vec3 pos,norm,local;
flat out float identity;
flat out vec3 paint;
flat out float style;
const float tau=6.28318530718;
void main(){
  int a=gl_VertexID,j=a%6,cell=a/6;
  int i=int(j==1||j==4||j==5),k=int(j==2||j==3||j==5);
  mat3 m=mat3(colX.xyz,colY.xyz,colZ.xyz);
  vec3 p=vec3(0),n=vec3(0);
  float ratio=colX.w;
  if(kind==0){
    vec2 v=vec2(i,k)*2.-1.;float side=cell%2==0?-1.:1.;
    if(cell<2){p=vec3(side,v);n.x=side;}
    else if(cell<4){p=vec3(v.x,side,v.y);n.y=side;}
    else {p=vec3(v,side);n.z=side;}
  }else if(kind==4){
    p=vec3(float(a==1),float(a==2),0);n.z=1.;
  }else{
    float phi=tau*float(cell%sides+i)/float(sides);
    vec3 b=vec3(cos(phi),0,sin(phi));
    if(kind==1){
      float t=tau*float(cell/sides+k)/float(sides)-tau*.25;
      n=cos(t)*b+vec3(0,sin(t),0);p=n;
    }else if(kind==2){
      if(cell<sides){
        p=b*(1.+min(0.,k==0?-ratio:ratio));p.y=float(k);
        n=b-vec3(0,ratio,0);
      }else{
        int cap=int(j>=3);
        float t=tau*float(cell%sides+int(j%3==1))/float(sides);
        p=vec3(cos(t),0,sin(t))*(j%3==2?0.:1.+min(0.,cap==0?-ratio:ratio));
        p.y=float(cap);n.y=cap==0?-1.:1.;
      }
    }else{
      float t=tau*float(cell/sides+k)*2./float(sides);
      n=cos(t)*b+vec3(0,sin(t),0);p=b+ratio*n;
    }
  }
  sizeV=vec3(length(m[0]),length(m[1]),length(m[2]));
  phase=key;
  // Broad matte volumes that cross the water plane read as landforms.
  // This depends on geometry and material only, never a particular scene.
  littoral=0.;
  if(terrain==2&&colZ.w==0.&&(kind==1||kind==2)&&base.y<=plane&&base.y+sizeV.y>plane){
    littoral=smoothstep(.8,1.,m[1].y/sizeV.y)*smoothstep(1.05,1.52,min(sizeV.x,sizeV.z))*smoothstep(.64,1.,sizeV.y);
    if(littoral>0.){
      vec3 q=vec3(p.x,p.y*.42,p.z)+key;
      float a=field(q*2.5),b=field(q*6.7),c=field(q*15.3);
      float escarpment=a*.58+b*.26+c*.16;
      float ridge=1.-abs(2.*a-1.);
      p.y+=littoral*(.83*(escarpment-.52)+.25*(ridge-.64))*max(0.,p.y);
      p.xz*=1.+littoral*(escarpment-.55)*.25;
      if(kind==2)p.y-=littoral*.36*length(p.xz)*p.y;
    }
  }
  // Deform the shared shell in object space. Caps use exactly the same
  // function at their outer edge as side vertices in every pass.
  if(colZ.w==1.&&(kind==1||kind==2)){
    vec3 seed=vec3(key,1.3*key,key*.037);
    float rough=field(p*2.28+seed)-.5;
    float erosion=(field(p*.94+seed)-.5)*.23+.135*rough+.054*(field(p*6.+seed)-.5);
    if(kind==1){
      vec3 q=p*inversesqrt(sqrt(max(.001,dot(p*p,p*p))));
      p=mix(p,q,.57)*(1.+erosion);
    }else{
      p.xz*=1.+erosion*.83;
      p.y+=.105*erosion*min(1.,sizeV.x/sizeV.y);
    }
  }
  if(colZ.w==3.&&kind==1&&min(sizeV.x,min(sizeV.y,sizeV.z))>max(.12,.15*max(sizeV.x,max(sizeV.y,sizeV.z)))&&sizeV.y>=.24*max(sizeV.x,sizeV.z)){
    p*=.89+.14*(field(p*4.2+key)-.5)+.095*(field(p*9.+key)-.5);
  }
  basis=mat3(m[0]/max(.000001,sizeV.x),m[1]/max(.000001,sizeV.y),m[2]/max(.000001,sizeV.z));
  pos=base.xyz+m*p;
  local=p;
  norm=normalize(cross(m[1],m[2])*n.x+cross(m[2],m[0])*n.y+cross(m[0],m[1])*n.z);
  style=colZ.w;identity=base.w;
  uint hex=uint(colY.w);paint=vec3(hex>>16,(hex>>8)&255u,hex&255u)/255.;
  vec3 v=pos-eye;
  float z=dot(v,f);
  gl_Position=pass==1?vec4(inSun(pos),1.):vec4(focal*dot(v,r)/aspect,focal*dot(v,u),((zf+zn)*z-2.*zf*zn)/(zf-zn),z);
}
`;

// Detail stays in the object's local frame, in metres, so animated props
// carry their grain with them. The screen footprint fades out fine bands.
const objectFragment=`
in vec3 pos,norm,local;
flat in float identity,style,phase,littoral;
flat in vec3 paint,sizeV;
flat in mat3 basis;
uniform int kind;
uniform vec4 bulbs[6];
uniform vec3 tints[6];
uniform int bulbCount;
float sqr(float t){return t*t;}
float pow5(float t){return t*t*t*t*t;}
float band(float px,float f){return 1.-smoothstep(.18,.95,px*f);}
vec3 perturb(vec3 n,vec3 dx,vec3 dy,float h){
  vec3 tx=cross(dy,n),ty=cross(n,dx);
  float det=dot(dx,tx);
  vec3 gradient=sign(det)*(dFdx(h)*tx+dFdy(h)*ty);
  float k=max(abs(det),1.e-10);
  return normalize(n-gradient/max(k,1.4*length(gradient)));
}
// Annual rings around an off-axis heart, long fibres, knot and weathering.
vec3 timber(vec3 coord,float px,float wet,inout float relief,inout float rough){
  vec3 p=kind==2?coord.xzy:coord.zyx;
  if(kind==0&&sizeV.y>max(sizeV.x,sizeV.z))p=coord.xzy;
  if(kind==0&&sizeV.z>max(sizeV.x,sizeV.y))p=coord.xyz;
  float key=phase;
  vec2 grain=vec2(p.x+p.y*.38,p.z);
  float warp=ntex(vec2(grain.x*9.,grain.y*2.)+key)-.5;
  vec2 burl=grain-vec2(.13*(fract(key*.74)-.5),.83*(fract(key*.69)-.5));
  float knot=smoothstep(.57,.93,fract(key*.328))*exp(-dot(burl*vec2(31.,18.),burl*vec2(31.,18.)));
  p.xy+=vec2(warp*.018+burl.x*knot*2.2,.021*warp);
  float radial=length(p.xy+vec2(.081,.126)+.048*vec2(sin(key),cos(key)));
  float growth=radial*91.+.6*ntex(p.xy*28.+key)+.3*warp;
  float line=pow(.5+.5*sin(6.283*growth),4.)*band(px,94.);
  float narrow=ntex(vec2(growth*2.,p.z*7.)+key)-.5;
  float wide=ntex(vec2(growth*.28,p.z*1.6)+key*.5)-.5;
  float age=ftex(grain*vec2(36.,5.)+key);
  float hair=field(p*vec3(262.,454.,13.)+key)-.5;
  float pores=field(p*vec3(1150.,1150.,105.)+key)-.5;
  float split=smoothstep(.71,.87,narrow+.5)*smoothstep(.29,.81,age)*band(px,105.);
  relief=.0024*wide-.00047*line+.00091*narrow*band(px,185.)+.00044*hair*band(px,224.)-.002*split+.00029*pores*band(px,620.);
  rough=.55+.16*age-.22*wet;
  vec3 color=mix(paint,vec3(dot(paint,vec3(.34,.53,.13))),.14+.34*age);
  color+=vec3(.108,.092,.077)*age;
  return color*(.98+.38*wide-.25*line+.27*narrow*band(px,175.)-.54*split-.38*knot+.27*hair*band(px,190.)+.18*pores*band(px,550.));
}
// Veins follow the deformed volume. The same layers continue across edges.
vec3 mineral(vec3 p,float px,float wet,inout float relief,inout float rough){
  vec3 q=p+vec3(phase,.317*phase,.04*phase);
  float large=field(q*2.7),chip=field(q*13.);
  vec3 slab=q+vec3(.11*large,.17*large+.04*chip,.08*chip);
  float strata=field(slab*vec3(3.,22.,6.));
  float grain=field(q*72.),pits=field(q*218.);
  float edge=abs(field(slab*4.8)-.5);
  float vein=1.-smoothstep(.004,.032+min(.02,px),edge);
  float seam=1.-smoothstep(.003,.045,abs(field(slab*7.2+15.)-.52));
  float fine=band(px,48.),micro=band(px,184.);
  float v=.36*(large-.5)+.27*(chip-.5)+.22*(strata-.5)+.35*fine*(grain-.5)+.18*micro*(pits-.5);
  float fractured=kind==1||kind==2?1.:.39;
  relief=fractured*(.047*v-.012*seam*band(px,19.)+.004*vein+.0016*(pits-.5)*micro);
  rough=.84-.18*vein-.51*wet;
  return paint*(.97+v*fractured-.25*seam*fractured)
       +vec3(.18,.165,.142)*vein*fractured+vec3(.062,.019,-.021)*(strata-.5);
}
vec3 skyProbe(vec3 ray){
  vec3 upper=mix(horizon,sky,sqrt(sat(ray.y)));
  vec3 lower=mix(vec3(.11,.145,.17),soil,.35);
  vec3 env=mix(lower,upper,smoothstep(-.26,.055,ray.y));
  return env*(.83+.18*daylight())+.35*pow(sat(dot(ray,light)),10.);
}
void main(){
  if(pass==1){frag=vec4(1.);return;}
  if(pass==3){
    if(terrain!=0&&eye.y>plane&&pos.y<plane)discard;
    frag=vec4(mod(identity,256.)/255.,floor(identity/256.)/255.,1.,1.);return;
  }
  if((pass==2&&pos.y<plane)||(pass==4&&pos.y>plane))discard;
  vec3 dpdx=dFdx(pos),dpdy=dFdy(pos);
  vec3 n=normalize(norm),v=normalize(eye-pos);
  if(dot(n,v)<0.)n=-n;
  vec3 unbent=n;
  float px=max(length(dpdx),length(dpdy));
  if((style==1.||littoral>0.)&&(kind==1||kind==2)){
    vec3 facet=normalize(cross(dpdx,dpdy));
    if(dot(facet,n)<0.)facet=-facet;
    n=normalize(mix(n,facet,.67));
  }
  vec3 p=local*sizeV;
  float edge=0.;
  if(kind==0){
    // Shade a small rounded lip along the hard box boundaries.
    float radius=min(.028,.24*min(sizeV.x,min(sizeV.y,sizeV.z)));
    vec3 lip=max(vec3(0.),abs(p)-sizeV+radius);
    vec3 bevel=basis*(sign(local)*lip);
    if(dot(bevel,bevel)>1.e-12){
      vec3 soft=normalize(bevel);
      if(dot(soft,n)<0.)soft=-soft;
      edge=sat(2.7*(1.-dot(soft,n)));
      n=normalize(mix(n,soft,.92));
    }
  }
  vec3 x=p+phase;
  float day=daylight();
  float wet=terrain==2?1.-smoothstep(.025,.27,pos.y-plane-.15*(field(x*14.)-.5)):0.;
  float relief=0.,rough=.8,metal=0.,transmit=0.;
  vec3 base=paint;
  float patina=field(x*4.)-.5,grit=field(x*109.)-.5;
  float fine=band(px,72.),micro=band(px,350.);
  if(littoral>0.){
    vec3 hill=p*vec3(.58,.29,.58)+phase;
    float cliff=field(hill*3.8)*.6+field(hill*14.5)*.28+field(hill*52.)*.12;
    float green=smoothstep(.13,.53,n.y+.63*(cliff-.51))*smoothstep(.19,.97,pos.y-plane+cliff*.5);
    vec3 rock=paint*vec3(.73,.645,.61);
    vec3 shrub=paint*vec3(.34,.52,.405);
    shrub+=vec3(.077,.072,.017)*smoothstep(.38,.64,cliff);
    base=mix(base,mix(rock,shrub,green)*(.61+.78*cliff)+.057*cliff,littoral);
    relief=.082*(cliff-.5);
  }else if(style==2.){
    base=timber(p,px,wet,relief,rough);
    base=mix(base,base*1.14+.066,.6*edge);
  }else if(style==1.){
    base=mineral(p,px,wet,relief,rough);
  }else if(style==3.){
    float spots=field(x*33.)-.5;
    base=paint*(.96+.66*patina+.46*spots+.21*grit*fine);
    if(kind==1)base*=.89+.17*local.y;
    relief=.004*spots+.002*grit*fine;
    transmit=.39;rough=.67;
  }else if(style==4.){
    float scratch=field(x*vec3(18.,644.,21.))-.5;
    float stain=field(x*28.)-.5;
    metal=.78;rough=clamp(.245+.11*patina+.135*stain+.09*grit*fine-.076*edge,.14,.48);
    relief=.00039*stain+.000055*scratch*micro;
    base=paint*(1.+.06*patina+.13*scratch*micro+.057*stain)+edge*.075;
  }else if(style==5.){
    vec3 glow=paint*1.23+.19*pow(sat(dot(v,n)),2.);
    frag=vec4(fog(glow,distance(eye,pos)),0.);return;
  }else{
    float plaster=field(x*28.)-.5,dust=field(x*367.)-.5;
    float drip=field(x*vec3(35.,1.5,35.))-.5;
    relief=.0018*plaster+.0013*grit*fine+.00051*dust*micro;
    base*=.99+.12*patina+.072*plaster+.123*grit*fine+.11*dust*micro+.074*drip;
    base+=edge*.048;
    rough=.77+.1*grit;
    if(kind==4)transmit=.12;
  }
  if(pass==0)n=perturb(n,dpdx,dpdy,relief);
  base=clamp(base,0.,1.)*(1.-wet*.21);
  vec3 albedo=base*base;
  float vis=shadow(pos,unbent);
  float nl=sat(dot(n,light)),nv=max(.04,dot(n,v));
  vec3 h=normalize(light+v);
  float nh=sat(dot(h,n)),vh=sat(dot(h,v));
  vec3 refl=reflect(-v,n);
  float a=sqr(max(rough,.14)),a2=a*a;
  // GGX distribution, Smith masking and Schlick Fresnel approximation.
  vec3 f0=mix(vec3(.037+.033*wet),albedo,metal);
  vec3 F=f0+(1.-f0)*pow5(1.-vh);
  float D=a2/(3.14159*sqr(nh*nh*(a2-1.)+1.));
  float k=sqr(rough+1.)*.125;
  float G=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
  vec3 specular=F*D*G;
  vec3 sun=mix(vec3(.42,.52,.89),vec3(1.11,1.,.791),day);
  sun*=mix(.59,1.,day);
  vec3 bounce=mix(vec3(.19,.135,.099),vec3(.38,.52,.71),sat(.52+.52*n.y));
  bounce*=mix(vec3(.38,.42,.62),vec3(1.),day);
  vec3 radiance=albedo*((1.-.74*metal)*bounce+sun*(1.-.85*metal)*nl*vis);
  radiance+=specular*sun*nl*vis*2.75;
  radiance+=transmit*albedo*sun*max(0.,-dot(n,light))*(.5+.5*vis);
  vec3 env=skyProbe(refl);
  vec3 fresnel=f0+(max(vec3(1.-rough),f0)-f0)*pow5(1.-nv);
  radiance+=env*env*fresnel*(1.-.72*rough)*mix(.69,1.07,vis);
  // Bound local illumination to the six most prominent emissive shapes.
  if(pass==0)for(int i=0;i<6;i++){
    if(i>=bulbCount)break;
    vec3 dir=bulbs[i].xyz-pos;
    float d2=dot(dir,dir)+.0001;
    float strength=bulbs[i].w/(d2+bulbs[i].w);
    float rim=pow(sat(dot(refl,dir*inversesqrt(d2))),18.);
    radiance+=tints[i]*strength*(albedo*max(.0,dot(n,dir)*inversesqrt(d2))+.5*rim*fresnel);
  }
  // Film shoulder. The render targets are ordinary RGBA8 on WebGL 2.
  vec3 l=radiance*1.14;
  vec3 c=sqrt(max(vec3(0.),l*(1.+l*.19)/(1.+l*.74)));
  float distanceToEye=distance(pos,eye);
  vec3 air=fog(c,distanceToEye);
  if(littoral>0.){
    float haze=1.-exp(-.015*distanceToEye);
    vec3 tint=mix(sky,horizon,.62);
    air=mix(air,mix(c,tint,haze),littoral);
  }
  frag=vec4(air,1.);
}
`;

// Leaf detail is a rendering layer. Each retained instance is a parent
// transform, never a list of expanded blades. IDs remain those of the .ll.
const plantVertex=`
layout(location=0) in vec4 branchX;
layout(location=1) in vec4 branchY;
layout(location=2) in vec4 branchZ;
layout(location=3) in vec4 root;
layout(location=4) in vec2 detail;
out vec3 vPlantPos,vPigment;
out vec2 vLeaf;
flat out vec3 vOuter;
flat out float vFacing,vParent;
const float turn=6.28318530718;

// A spray has one tapering twig and four leaves. Use a different rotation
// of a progressive disk/sphere sequence on each crown. Additional detail
// appends to that sequence, so existing leaves keep their places.
vec3 botanicalRand(uint s){
  uvec3 x=s*uvec3(747796405u,1597334677u,2246822519u)+uvec3(11,31,47);
  x=(x^(x>>16u))*2246822519u;
  x=(x^(x>>13u))*3266489917u;
  return vec3(x^(x>>16u))*(1./4294967296.);
}
void main(){
  int shoot=gl_VertexID/27,corner=gl_VertexID%27;
  if(float(shoot)>=detail.x){gl_Position=vec4(2,2,2,1);return;}
  int pair=max(0,corner-3)/6;
  bool twig=corner<3,grass=detail.y==1.,fir=detail.y==2.;
  uint seed=uint(branchX.w),serial=seed+uint(shoot)*1234567u;
  vec3 variation=botanicalRand(serial),leaf=botanicalRand(serial+uint(pair+7));
  vec2 uv=fract(botanicalRand(seed^9076333u).xy+
    vec2(.75487766625,.56984029099)*float(shoot));
  float phi=turn*uv.x;
  vec3 radii=vec3(length(branchX.xyz),length(branchY.xyz),length(branchZ.xyz));
  vec3 axis=branchY.xyz/radii.y;
  vec3 spoke=branchX.xyz*cos(phi)+branchZ.xyz*sin(phi);
  vec3 radial=normalize(spoke);
  vec3 tangent=normalize(cross(radial,axis));
  float trunkWidth=min(radii.x,radii.z);
  float radius=min(trunkWidth,radii.y);
  float tuft=smoothstep(1.45,2.9,radii.y/trunkWidth);
  float spread=0.,breadth=.3;
  vec3 origin,tip;
  if(grass){
    // Flat leaf-colored cylinders act as lawns. Stay on the top cap.
    vec3 foot=spoke*(branchZ.w*sqrt(uv.y))+branchY.xyz;
    origin=root.xyz+foot-axis*.004;
    vOuter=axis;
    float tuftHeight=.72+.28*sin(foot.x*3.+sin(foot.y+foot.z*5.));
    spread=min(.087,trunkWidth*.2)*(.45+.73*variation.x)*tuftHeight;
    tip=axis*spread*.38;
    breadth=.094;
    tuft=1.;
  }else if(fir){
    float height=1.-sqrt(uv.y);
    vec3 sweep=spoke*mix(1.,branchZ.w,height);
    origin=root.xyz+branchY.xyz*height+sweep*.94;
    vOuter=normalize(radial+axis*.26);
    spread=min(.45,trunkWidth*.27)*(.54+.64*variation.y)*(1.-.64*height);
    tip=(radial-axis*(.24+.71*variation.z))*spread;
    breadth=.19;
    tuft=1.;
  }else{
    float lat=uv.y*2.-1.;
    vec3 shell=branchY.xyz*lat+spoke*sqrt(max(0.,1.-lat*lat));
    vOuter=normalize(radial*length(shell-axis*lat*radii.y)/trunkWidth+
      axis*lat*trunkWidth/radii.y);
    // Coherent lobes break up the silhouette without changing its center.
    float lobe=sin(5.*phi+lat*8.)*sin(2.*phi-13.*lat);
    float reach=.14+variation.x*.19+lobe*.067;
    origin=root.xyz+shell*.815;
    tip=shell*reach+axis*radius*(.12*tuft-.105*variation.y)+
      tangent*radius*(variation.z-.5)*.19;
    spread=min(.38,radius*.33)*(.63+.56*variation.z);
    breadth=mix(.335,.22,tuft);
  }
  // Grow only the newest sprays across a detail transition.
  float emerge=smoothstep(0.,max(1.,detail.x*.18),detail.x-float(shoot));
  float breeze=sin(dot(origin,vec3(1.53,.3,.98))+time*1.78)
       +.39*sin(dot(origin,vec3(2.1,-.5,.49))-time*3.16+variation.x);
  tip+=vec3(1.,.06,.26)*spread*breeze*(grass?.29:.145);
  vec3 pos;
  float soot;
  if(twig){
    pos=origin+(corner==2?tip:(corner==0?1.:-1.)*tangent*spread*.036);
    vLeaf=vec2(0.,0.);
    soot=grass?.62:.43;
    vFacing=.4;
  }else{
    int j=(corner-3)%6;
    float side=j==1?-1.:(j==4?1.:0.);
    float along=side!=0.?.405:(j==2||j==3?1.:0.);
    float angle=float(pair)*2.39996323+variation.y*turn;
    vec3 edge=normalize(cross(tangent,vOuter));
    vec3 wing=cos(angle)*tangent+sin(angle)*edge;
    vec3 direction=grass?normalize(axis+.58*wing+tip/spread):
      normalize(normalize(tip)+wing*(.65+leaf.x)+axis*(tuft*.77-.23));
    vec3 lateral=normalize(cross(direction,wing+.16*axis));
    vec3 normal=cross(lateral,direction);
    float size=spread*(.66+.58*leaf.y);
    vec3 petiole=tip*(.18+.255*float(pair));
    pos=origin+petiole+size*(direction*along+side*lateral*breadth
      +normal*(abs(side)*.14-along*along*.069));
    vLeaf=vec2(side,along);
    vFacing=abs(dot(normal,light));
    soot=(.73+.48*leaf.z)*(.85+.18*along);
  }
  pos=mix(origin,pos,emerge);
  uint color=uint(branchY.w);
  vec3 pigment=vec3(color>>16,(color>>8)&255u,color&255u)/255.;
  vPigment=pigment*soot*mix(vec3(.87,.93,1.06),vec3(1.27,1.09,.83),variation.x);
  vPlantPos=pos;
  vParent=root.w;
  vec3 ray=pos-eye;
  float z=dot(ray,f);
  gl_Position=pass==1?vec4(inSun(pos),1.):vec4(focal*dot(ray,r)/aspect,
    focal*dot(ray,u),((zf+zn)*z-2.*zf*zn)/(zf-zn),z);
}
`;

const plantFragment=`
in vec3 vPlantPos,vPigment;
in vec2 vLeaf;
flat in vec3 vOuter;
flat in float vFacing,vParent;
void main(){
  if(pass==1){frag=vec4(1);return;}
  if(pass==2&&vPlantPos.y<plane)discard;
  if(pass==3){
    if(terrain!=0&&eye.y>plane&&vPlantPos.y<plane)discard;
    frag=vec4(mod(vParent,256.)/255.,floor(vParent/256.)/255.,1.,1.);return;
  }
  vec3 toEye=eye-vPlantPos;
  float sun=shadow(vPlantPos,vOuter);
  float incident=dot(vOuter,light);
  float transmit=pow(max(0.,-dot(normalize(toEye),light)),4.)*.46;
  float side=.42+.58*sat(.56+incident*.58);
  float direct=sun*(side*(.24+.35*vFacing)+transmit);
  vec3 ambient=vec3(.34,.38,.43)+vec3(.17,.16,.12)*(.5+.5*vOuter.y);
  vec3 col=vPigment*(ambient+vec3(1.07,1.,.79)*direct);
  // Subtle folds and midrib only appear when the blade spans several pixels.
  float nearLeaf=1.-smoothstep(.07,.5,fwidth(vLeaf.x));
  float rib=1.-smoothstep(.02,.07,abs(vLeaf.x));
  col*=1.+nearLeaf*(.11*rib+.068*sign(vLeaf.x));
  col*=mix(vec3(.36,.43,.64),vec3(1.),daylight());
  frag=vec4(fog(col,length(toEye)),1.);
}
`;

// Count sprays in powers of two for instancing. A node carries its fractional
// count for soft transitions at bucket boundaries. The next bucket still
// renders the exact same prefix. No per-leaf buffers are retained.
const plantStride=18, sprayLimit=12288;
function plantSeed(seed,id){
  let x=seed^2166136261;
  for(let i=0;i<id.length;i++)x=Math.imul(x^id.charCodeAt(i),16777619);
  return (x^(x>>>16))&0xffffff;
}
class Plants {
  constructor(g){
    this.gl=g;
    this.buffer=g.createBuffer();
    this.vao=g.createVertexArray();
    g.bindVertexArray(this.vao);
    for(let i=0;i<5;i++){
      g.enableVertexAttribArray(i);
      g.vertexAttribDivisor(i,1);
    }
    g.bindVertexArray(null);
    this.groups=Array.from({length:12},()=>[]);
    this.bytes=this.cpu=this.triangles=this.uploaded=0;
  }
  dispose(){
    this.gl.deleteVertexArray(this.vao);
    this.gl.deleteBuffer(this.buffer);
    this.records=null;this.stream=null;this.batch=null;
  }
  index(batch){
    this.batch=batch;
    this.records=[];
    const {settings,nodes}=batch.scene;
    for(let i=0;i<nodes.length;i++){
      const n=nodes[i];
      if(n.mat?.[1]!==3||n.kind!=='orb'&&n.kind!=='rod')continue;
      // Avoid allocating records for physical leaves and non-canopy rods
      // that remain below the thresholds at any orientation or animation.
      const a=n.a;
      if(n.kind==='orb'){
        if(Math.min(...a)*n.maxScale<=.12||
           a[1]*n.maxScale<Math.max(a[0],a[2])*n.minScale*.24)continue;
      }else if(Math.max(a[0],a[1])*n.maxScale<=.25)continue;
      this.records.push({i,seed:plantSeed(settings.seed,n.id),wanted:0,type:0});
    }
    const size=this.records.length*plantStride;
    if(this.stream?.length!==size){
      const g=this.gl;
      this.stream=new Float32Array(size);
      this.cpu=this.bytes=this.stream.byteLength;
      g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
      g.bufferData(g.ARRAY_BUFFER,this.bytes,g.DYNAMIC_DRAW);
    }
  }
  update(batch,cam,height,aspect,time,lite){
    if(this.batch!==batch)this.index(batch);
    for(const bucket of this.groups)bucket.length=0;
    this.uploaded=this.triangles=0;
    if(!this.records.length)return;
    let demand=0;
    const {transforms,mask,data,scene}=batch;
    const edgeScale=1/Math.hypot(1,.472*aspect);
    for(const tree of this.records){
      const i=tree.i;
      tree.wanted=0;
      if(mask[i])continue;
      const m=transforms[i],shape=data[i],s=shape.scale;
      const a=Math.hypot(m[0],m[1],m[2])*s[0];
      const b=Math.hypot(m[3],m[4],m[5])*s[1];
      const c=Math.hypot(m[6],m[7],m[8])*s[2];
      const width=Math.min(a,c),radius=Math.max(a,b,c);
      const rod=scene.nodes[i].kind==='rod';
      if(rod){
        if(width>.25&&b<width*.3&&shape.ratio>-.5)tree.type=1;
        else if(width>.25&&b>width*1.23&&shape.ratio<-.64)tree.type=2;
        else continue;
      }else{
        // Small or flattened orbs are already individual leaves and petals.
        if(Math.min(width,b)<=Math.max(.12,radius*.15)||b<Math.max(a,c)*.24)continue;
      }
      const x=m[9]-cam.eye[0],y=m[10]-cam.eye[1],z=m[11]-cam.eye[2];
      const depth=x*cam.f[0]+y*cam.f[1]+z*cam.f[2];
      const across=Math.abs(x*cam.r[0]+y*cam.r[1]+z*cam.r[2])-depth*.472*aspect;
      const above=Math.abs(x*cam.u[0]+y*cam.u[1]+z*cam.u[2])-depth*.472;
      const edge=Math.max(across*edgeScale,above*.905,-depth);
      if(edge>radius*1.75)continue;
      const fade=Math.min(1,(1.75-edge/radius)*.92);
      const px=height*Math.sqrt(Math.max(a*c,a*b,b*c))/Math.max(radius,depth);
      const gain=tree.type===1?10:tree.type===2?2.4:8;
      // A large distant tree may still project over many pixels, but the
      // individual leaves eventually become smaller than a pixel.
      const resolution=Math.min(1,height/(42*Math.max(1,depth)));
      tree.wanted=fade*resolution*resolution*
        Math.min(tree.type===1?2048:768,Math.max(0,(px-4)*gain));
      demand+=tree.wanted;
    }
    const density=Math.min(lite?.35:1,sprayLimit*(lite?.32:1)/Math.max(1,demand));
    let first=this.stream.length,last=0,head=0;
    for(const tree of this.records){
      const count=tree.wanted*density;
      if(count<1)continue;
      const level=Math.ceil(Math.log2(count));
      this.groups[level].push(tree);
      this.triangles+=9*(1<<level);
    }
    const stream=this.stream;
    for(const group of this.groups)for(const tree of group){
      const {i}=tree,m=transforms[i],s=data[i].scale;
      for(let j=0;j<plantStride;j++){
        const axis=j>>2,k=j&3;
        const value=Math.fround(j===3?tree.seed:j===7?data[i].color:
          j===11?1+data[i].ratio:j===15?i+1:j===16?tree.wanted*density:
          j===17?tree.type:axis===3?m[9+k]:m[3*axis+k]*s[axis]);
        if(stream[head]!==value){
          first=Math.min(first,head);last=head+1;
          stream[head]=value;
        }
        head++;
      }
    }
    if(last>first){
      const g=this.gl;
      g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
      g.bufferSubData(g.ARRAY_BUFFER,first*4,stream,first,last-first);
      this.uploaded=(last-first)*4;
    }
  }
  draw(pass){
    if(!this.triangles||pass===4)return 0;
    const g=this.gl,stride=plantStride*4;
    g.bindVertexArray(this.vao);
    g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
    let offset=0,draws=0;
    for(let k=0;k<this.groups.length;k++){
      const count=this.groups[k].length;
      if(!count)continue;
      for(let j=0;j<5;j++)g.vertexAttribPointer(j,j<4?4:2,g.FLOAT,false,stride,offset+j*16);
      g.drawArraysInstanced(g.TRIANGLES,0,27*(1<<k),count);
      offset+=count*stride;
      draws++;
    }
    g.bindVertexArray(null);
    return draws;
  }
}

// WebGL 2 core formats only. No external images or floating point extensions.
function link(g,vertex,fragment,label){
  const program=g.createProgram(),shaders=[];
  try{
    for(const [stage,src] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
      const sh=g.createShader(stage);shaders.push(sh);
      g.shaderSource(sh,src);g.compileShader(sh);g.attachShader(program,sh);
    }
    g.linkProgram(program);
    if(!g.getProgramParameter(program,g.LINK_STATUS)){
      const details=shaders.map(s=>g.getShaderInfoLog(s)).join('\n');
      throw Error(label+' '+details+' '+g.getProgramInfoLog(program));
    }
    const loc={};
    for(let i=0;i<g.getProgramParameter(program,g.ACTIVE_UNIFORMS);i++){
      const name=g.getActiveUniform(program,i).name;
      loc[name.replace(/\[0\]$/,'')]=g.getUniformLocation(program,name);
    }
    return {program,loc,dispose(){g.deleteProgram(program)}};
  }catch(error){g.deleteProgram(program);throw error}
  finally{for(const shader of shaders)g.deleteShader(shader)}
}

function target(g,width,height,withColor=true,withDepth=true){
  const fb=g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER,fb);
  function make(depth){
    const t=g.createTexture();
    g.bindTexture(g.TEXTURE_2D,t);
    g.texStorage2D(g.TEXTURE_2D,1,depth?g.DEPTH_COMPONENT24:g.RGBA8,width,height);
    for(const f of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,f,depth?g.NEAREST:g.LINEAR);
    for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE);
    g.framebufferTexture2D(g.FRAMEBUFFER,depth?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);
    return t;
  }
  const color=withColor?make(false):null,depth=withDepth?make(true):null;
  if(!color){g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)}
  const ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;
  g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,null);
  function dispose(){g.deleteTexture(color);g.deleteTexture(depth);g.deleteFramebuffer(fb)}
  if(!ok){dispose();throw Error('Real framebuffer unavailable')}
  // Nominal component bits, excluding any device-specific padding of D24.
  return {fb,color,depth,width,height,bytes:width*height*((color?4:0)+(depth?3:0)),dispose};
}

function randomTexture(g,size,volume){
  const target=volume?g.TEXTURE_3D:g.TEXTURE_2D;
  let seed=0x84653028;
  const data=new Uint8Array(size*size*(volume?size:1));
  for(let i=0;i<data.length;i++){
    seed=Math.imul(seed,1664525)+1013904223|0;
    data[i]=seed>>>24;
  }
  const tex=g.createTexture();
  g.bindTexture(target,tex);
  if(volume)g.texImage3D(target,0,g.R8,size,size,size,0,g.RED,g.UNSIGNED_BYTE,data);
  else g.texImage2D(target,0,g.R8,size,size,0,g.RED,g.UNSIGNED_BYTE,data);
  for(const f of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(target,f,g.LINEAR);
  for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(target,a,g.REPEAT);
  if(volume)g.texParameteri(target,g.TEXTURE_WRAP_R,g.REPEAT);
  g.bindTexture(target,null);
  return {tex,bytes:data.byteLength,dispose(){g.deleteTexture(tex)}};
}

// Extract emission separately from white paint. Blur in a smaller target
// before compositing so a lantern has a soft halo without washing out walls.
const lightPass=`
in vec2 clip;
uniform sampler2D beauty;
out vec4 frag;
vec3 bright(vec2 q){
  vec4 c=texture(beauty,q);
  return c.rgb*mix(1.,.09*smoothstep(.89,1.,dot(c.rgb,vec3(.26,.62,.12))),c.a);
}
void main(){
  vec2 q=clip*.5+.5;
  vec2 h=1./vec2(textureSize(beauty,0));
  vec3 glow=bright(q-h)+bright(q+h)+bright(q+h*vec2(1.,-1.))+bright(q+h*vec2(-1.,1.));
  frag=vec4(glow*.25,1.);
}
`;
const blurPass=`
in vec2 clip;
uniform sampler2D beauty;
uniform vec2 stepUV;
out vec4 frag;
void main(){
  vec2 q=clip*.5+.5;
  vec3 c=texture(beauty,q).rgb*.2;
  for(int i=1;i<=4;i++){
    vec2 d=stepUV*(float(i)*2.-.55);
    float w=.169-.035*float(i-1);
    c+=w*(texture(beauty,q-d).rgb+texture(beauty,q+d).rgb);
  }
  frag=vec4(c,1.);
}
`;

const composite=`
in vec2 clip;
out vec4 frag;
uniform sampler2D beauty,glowMap,zMap;
uniform int lite;
float linearZ(vec2 uv){
  return zn*zf/(zf-texture(zMap,uv).r*(zf-zn));
}
vec3 point(vec2 uv){
  return vec3((uv*2.-1.)*vec2(aspect,1.)/focal,1.)*linearZ(uv);
}
float occlusion(vec2 q,vec2 pixel,float pattern){
  vec3 p=point(q);
  if(p.z>=100.)return 0.;
  vec3 a=point(q+vec2(pixel.x,0.))-p,b=p-point(q-vec2(pixel.x,0.));
  vec3 c=point(q+vec2(0.,pixel.y))-p,d=p-point(q-vec2(0.,pixel.y));
  vec3 n=-normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float zscale=p.z*pixel.y*2./focal;
  float rad=clamp(.54/zscale,3.,48.);
  float ao=0.;
  float phi=pattern*3.141593;
  vec2 dir=vec2(cos(phi),sin(phi));
  for(int i=0;i<20;i++){
    float t=(float(i)+.45)/20.;
    vec2 delta=round(dir*(1.7+t*t*rad));
    vec3 diff=point(q+delta*pixel)-p;
    float len2=dot(diff,diff);
    float bias=.098+.005*float(i);
    float cosTheta=dot(n,diff)*inversesqrt(max(len2,.0000001));
    ao+=max(.0,cosTheta-bias)*max(0.,1.-len2*1.9);
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return min(.56,ao*.088)*(1.-smoothstep(32.,100.,p.z));
}
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 antialias(vec2 q,vec2 pixel,vec3 col){
  // Subpixel edge filter, limited to high-contrast pixels.
  float m=luma(col);
  float nw=luma(texture(beauty,q-.7*pixel).rgb);
  float ne=luma(texture(beauty,q+vec2(.7,-.7)*pixel).rgb);
  float sw=luma(texture(beauty,q+vec2(-.7,.7)*pixel).rgb);
  float se=luma(texture(beauty,q+.7*pixel).rgb);
  float lo=min(m,min(min(nw,ne),min(sw,se)));
  float hi=max(m,max(max(nw,ne),max(sw,se)));
  if(hi-lo<max(.045,m*.135))return col;
  vec2 dir=vec2(sw+se-nw-ne,nw+sw-ne-se);
  float red=max(.00625,(nw+ne+sw+se)*.027);
  dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+red),-5.,5.)*pixel;
  vec3 along=(texture(beauty,q-.1667*dir).rgb+texture(beauty,q+.1667*dir).rgb)*.5;
  vec3 more=.5*along+.25*(texture(beauty,q-.5*dir).rgb+texture(beauty,q+.5*dir).rgb);
  float l=luma(more);
  return mix(col,l<lo||l>hi?along:more,.81);
}
void main(){
  vec2 q=clip*.5+.5;
  vec2 pixel=1./vec2(textureSize(beauty,0));
  vec4 raw=texture(beauty,q);
  float pattern=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 c=antialias(q,pixel,raw.rgb);
  if(lite==0){
    c*=1.-occlusion(q,pixel,pattern)*vec3(.9,.87,.82)*raw.a;
    vec3 halo=texture(glowMap,q).rgb;
    c+=halo*vec3(1.12,.96,.67)*(1.-c*.58);
  }
  float y=luma(c);
  c=mix(vec3(y),c,1.065);
  c+=.115*c*(1.-c)*(2.*c-1.);
  c*=1.-.082*smoothstep(.56,1.49,length(clip));
  frag=vec4(c+(pattern-.5)*.004,1.);
}
`;










function grainPhase(seed,id){
  // Depend on the persistent path, never the order of a draw or node index.
  let h=seed|0;
  for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);
  return ((h^h>>>16)&65535)/256;
}

class RealRenderer{
  constructor(canvas){
    this.canvas=canvas;this.lite=false;
    const g=this.gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
    if(!g)throw Error('WebGL 2 required');
    this.maps={};this.resources=[];
    const keep=t=>{this.resources.push(t);return t};
    const make=(vs,fs,name)=>keep(link(g,prefix+vs,prefix+fs,name));
    try{
      this.models=make(volume+objectVertex,surface+volume+objectFragment,'Material');
      this.cover=make(plantVertex,surface+plantFragment,'Plants');
      this.background=make(fullScreen,surface+environment+envMain,'Sky and water');
      this.extract=make(fullScreen,lightPass,'Emission');
      this.blur=make(fullScreen,blurPass,'Bloom');
      this.finish=make(fullScreen,composite,'Composite');
      this.noise=keep(randomTexture(g,256,false));this.volume=keep(randomTexture(g,64,true));
      this.plants=keep(new Plants(g));
      this.buffer=g.createBuffer();this.keys=g.createBuffer();this.vao=g.createVertexArray();
      g.bindVertexArray(this.vao);
      for(let i=0;i<5;i++){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1)}
      g.bindVertexArray(null);
      this.bulbs=new Float32Array(24);this.tints=new Float32Array(18);
    }catch(error){this.dispose();throw error}
  }
  dispose(){
    const g=this.gl;
    for(const t of Object.values(this.maps))t.dispose();
    for(const res of this.resources)res.dispose();
    g.deleteVertexArray(this.vao||null);
    g.deleteBuffer(this.buffer||null);g.deleteBuffer(this.keys||null);
    this.resources=[];this.maps={};this.batch=null;
  }
  resize(name,w,h,color=true,depth=true){
    const t=this.maps[name];
    if(t&&(t.width!==w||t.height!==h)){t.dispose();delete this.maps[name]}
    return w&&h?(this.maps[name]??=target(this.gl,w,h,color,depth)):null;
  }
  prepare(scene,time,cam,height,aspect){
    const fresh=this.batch?.scene!==scene,g=this.gl;
    if(fresh){
      this.batch=new Batch(scene,this.batch?.stream);
      const b=this.batch;
      this.phase=new Float32Array(scene.nodes.length);
      this.keyStream=new Float32Array(b.count);
      this.emitters=[];
      scene.nodes.forEach((n,i)=>{
        if(!n.mat)return;
        this.phase[i]=grainPhase(scene.settings.seed,n.id);
        if(n.mat[1]===5)this.emitters.push({i,color:rgb(n.mat[0]),power:0,score:0});
      });
      g.bindBuffer(g.ARRAY_BUFFER,this.keys);
      g.bufferData(g.ARRAY_BUFFER,this.keyStream.byteLength,g.DYNAMIC_DRAW);
      if(!b.reuse){
        g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
        g.bufferData(g.ARRAY_BUFFER,b.stream.byteLength,g.DYNAMIC_DRAW);
      }
    }
    const b=this.batch,stats=b.update(time,cam,height,aspect,this.lite?.7:1.32);
    // Adjacent coaxial rods of very different heights can touch at their rims.
    // Keep round endcaps aligned when the broad part is in a finer bucket.
    this.rings=[6,12,24,48];
    if(!this.lite){
      let remaining=Math.max(0,1200000-stats.triangles);
      for(let i=2;i>=0;i--){
        const want=[12,48,48][i];
        const extra=4*(want-sides[i])*b.buckets[8+i].length;
        if(extra<=remaining){
          this.rings[i]=want;stats.triangles+=extra;remaining-=extra;
        }
      }
    }
    const stream=this.keyStream;
    let j=0,changed=false;
    for(const list of b.buckets)for(const i of list){
      const phase=this.phase[i];
      if(stream[j]!==phase){changed=true;stream[j]=phase}
      j++;
    }
    if(changed){
      g.bindBuffer(g.ARRAY_BUFFER,this.keys);
      g.bufferSubData(g.ARRAY_BUFFER,0,stream,0,j);
    }
    if(b.length){
      g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
      g.bufferSubData(g.ARRAY_BUFFER,b.begin*4,b.stream,b.begin,b.length);
    }
    for(const bulb of this.emitters){
      const i=bulb.i,m=b.transforms[i],s=b.data[i].scale;
      if(b.mask[i]||scene.nodes[i].kind==='tri'){bulb.score=0;continue}
      const radius=Math.min(1.3,Math.max(s[0]*Math.hypot(m[0],m[1],m[2]),s[1]*Math.hypot(m[3],m[4],m[5]),s[2]*Math.hypot(m[6],m[7],m[8])));
      bulb.power=radius*radius*3.6;
      bulb.score=bulb.power/(1+(m[9]-cam.eye[0])**2+(m[10]-cam.eye[1])**2+(m[11]-cam.eye[2])**2);
    }
    this.emitters.sort((a,b)=>b.score-a.score);this.bulbCount=0;
    for(const e of this.emitters){
      if(!e.score||this.bulbCount>=6)break;
      const k=this.bulbCount++,m=b.transforms[e.i];
      for(let axis=0;axis<3;axis++){
        this.bulbs[4*k+axis]=m[9+axis];
        this.tints[3*k+axis]=e.color[axis];
      }
      this.bulbs[4*k+3]=e.power;
    }
    this.plants.update(b,cam,height,aspect,time,this.lite);
    return {...stats,triangles:stats.triangles+this.plants.triangles,
      uploaded:b.length*4+(changed?j*4:0)+this.plants.uploaded,
      cpuArrays:b.scratch.byteLength+b.stream.byteLength+b.frames.byteLength+b.mask.byteLength+stream.byteLength+
        this.phase.byteLength+this.plants.cpu+this.bulbs.byteLength+this.tints.byteLength,
      gpuInstances:b.stream.byteLength+stream.byteLength+this.plants.bytes};
  }
  render(scene,time=0,view=scene.settings.view,pick=null){
    const g=this.gl,{width,height}=this.canvas;
    if(!width||!height||g.isContextLost())return;
    const aspect=width/height,q=scene.settings,water=q.ground?.[0]==='water';
    const cam=camera(view.slice(0,3),view.slice(3,6));
    const plane=q.ground?.[1]||0,light=unit(q.sun),center=q.view.slice(3);
    const sx=unit(cross(light,Math.abs(light[1])>.99?[1,0,0]:[0,1,0])),sy=cross(sx,light);
    const extent=Math.min(85,Math.max(8,len(sub(q.view.slice(0,3),center))*.86));
    const side=this.lite?0:1536;
    const scale=water&&!this.lite?Math.min(.74,1050/Math.max(width,height)):0;
    const w=scale?Math.max(1,Math.round(width*scale)):0,h=scale?Math.max(1,Math.round(height*scale)):0;
    const stats=this.prepare(scene,time,cam,height,aspect);
    const shadow=this.resize('shadow',side,side,false);
    const mirror=this.resize('mirror',w,h),below=this.resize('below',w,h);
    const beauty=this.resize('beauty',width,height);
    const bw=this.lite?0:Math.ceil(width/4),bh=this.lite?0:Math.ceil(height/4);
    const halo=this.resize('glow',bw,bh,true,false),temp=this.resize('temp',bw,bh,true,false);
    const sky=rgb(q.sky[0]),horizon=rgb(q.sky[1]),soil=rgb(q.ground?.[2]||'#000000');
    const bind=(unit,tex,type=g.TEXTURE_2D)=>{g.activeTexture(g.TEXTURE0+unit);g.bindTexture(type,tex||null)};
    const uniforms={light,sx,sy,center,sky,horizon,soil};
    const floats={extent,time,aspect,plane,texel:side?1/side:0,realSeed:q.seed%65536};
    const ints={terrain:water?2:q.ground?1:0,reflectOn:mirror?1:0,depthMap:0,mirror:1,belowColor:2,belowDepth:3,
      noiseMap:4,noiseCube:5,bulbCount:this.bulbCount};
    let draws=0;
    const use=({program,loc:v},pass,c)=>{
      g.useProgram(program);
      for(const k of ['eye','r','u','f'])if(v[k])g.uniform3fv(v[k],c[k]);
      for(const k in uniforms)if(v[k])g.uniform3fv(v[k],uniforms[k]);
      for(const k in floats)if(v[k])g.uniform1f(v[k],floats[k]);
      for(const k in ints)if(v[k])g.uniform1i(v[k],ints[k]);
      if(v.bulbs){g.uniform4fv(v.bulbs,this.bulbs);g.uniform3fv(v.tints,this.tints)}
      g.uniform1i(v.pass,pass);
    };
    const targetTo=t=>{
      g.bindFramebuffer(g.FRAMEBUFFER,t?.fb||null);
      g.viewport(0,0,t?.width||width,t?.height||height);
    };
    const draw=(pass,c,dest)=>{
      bind(0,pass===1?null:shadow?.depth);
      bind(1,pass===0?mirror?.color:null);bind(2,pass===0?below?.color:null);bind(3,pass===0?below?.depth:null);
      targetTo(dest);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT);
      if(pass===0||pass===2){
        g.bindVertexArray(null);use(this.background,pass,c);g.drawArrays(g.TRIANGLES,0,3);draws++;
      }
      g.bindVertexArray(this.vao);use(this.models,pass,c);
      const {loc}=this.models;
      let offset=0;
      for(let i=0;i<this.batch.buckets.length;i++){
        const count=this.batch.buckets[i].length;
        if(!count)continue;
        const kind=i>>2,s=kind===2?this.rings[i%4]:sides[i%4];
        g.uniform1i(loc.kind,kind);g.uniform1i(loc.sides,s);
        g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
        for(let j=0;j<4;j++)g.vertexAttribPointer(j,4,g.FLOAT,false,64,offset*64+j*16);
        g.bindBuffer(g.ARRAY_BUFFER,this.keys);g.vertexAttribPointer(4,1,g.FLOAT,false,4,offset*4);
        g.drawArraysInstanced(g.TRIANGLES,0,vertexCount(kind,s),count);
        offset+=count;draws++;
      }
      g.bindVertexArray(null);
      if(pass!==4&&this.plants.triangles){use(this.cover,pass,c);draws+=this.plants.draw(pass)}
    };
    g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
    bind(4,this.noise.tex);bind(5,this.volume.tex,g.TEXTURE_3D);
    if(pick){
      // Use the single-sample target so a boundary cannot blend two IDs.
      const [x,y]=pick,pixel=new Uint8Array(4);
      g.disable(g.DITHER);g.enable(g.SCISSOR_TEST);g.scissor(x,y,1,1);
      try{
        draw(3,cam,beauty);
        g.readPixels(x,y,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
      }finally{
        g.disable(g.SCISSOR_TEST);g.enable(g.DITHER);targetTo(null);
      }
      return pixel[2]===255?scene.nodes[pixel[0]+256*pixel[1]-1]?.id:null;
    }
    if(shadow)draw(1,cam,shadow);
    if(mirror){
      const flip=([x,y,z])=>[x,-y,z];
      const ref={eye:flip(cam.eye),f:flip(cam.f),r:flip(cam.r),u:flip(cam.u)};
      ref.eye[1]+=2*plane;draw(2,ref,mirror);draw(4,cam,below);
    }
    draw(0,cam,beauty);
    const screen=({program,loc},src,dest,dx,dy)=>{
      targetTo(dest);
      bind(0,src.color);g.useProgram(program);g.uniform1i(loc.beauty,0);
      if(loc.stepUV)g.uniform2f(loc.stepUV,dx,dy);
      if(loc.zMap){
        bind(1,beauty.depth);bind(2,halo?.color);
        g.uniform1i(loc.zMap,1);g.uniform1i(loc.glowMap,2);
        g.uniform1i(loc.lite,+this.lite);g.uniform1f(loc.aspect,aspect);
      }
      g.drawArrays(g.TRIANGLES,0,3);draws++;
    };
    g.disable(g.DEPTH_TEST);
    if(halo){
      screen(this.extract,beauty,halo);
      screen(this.blur,halo,temp,1/bw,0);
      screen(this.blur,temp,halo,0,1/bh);
    }
    screen(this.finish,beauty,null);
    g.enable(g.DEPTH_TEST);g.activeTexture(g.TEXTURE0);
    const targets=beauty.bytes+(below?.bytes||0)+(halo?.bytes||0)*2+this.noise.bytes+this.volume.bytes;
    return {...stats,draws,shadow:shadow?.bytes||0,reflection:mirror?.bytes||0,targets};
  }
}

host.LittleLReal=RealRenderer;
host.LittleLRealSource=';('+installReal.toString()+')(globalThis);';
})(globalThis);
