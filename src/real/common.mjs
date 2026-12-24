// Real uses the same camera, clip planes and coordinate system as Classic.
export const prefix=`#version 300 es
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

export const volume=`
uniform sampler3D noiseCube;
float field(vec3 p){
  vec3 v=fract(p);
  return textureLod(noiseCube,(floor(p)+v*v*(3.-2.*v)+.5)/64.,0.).r;
}
`;

export const surface=`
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
export const fullScreen=`
out vec2 clip;
void main(){
  clip=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(clip,1.,1.);
}
`;
