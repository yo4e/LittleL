// Common procedural surface library. All shader inputs are numbers.
const header=`#version 300 es
precision highp float;
precision highp int;
uniform vec3 eye,f,r,u,light,center,sx,sy;
uniform float aspect,extent,time,plane;
uniform int pass;
const float focal=2.12, zn=.04,zf=550.;
vec3 inSun(vec3 p){
  vec3 q=p-center;
  return vec3(dot(q,sx),dot(q,sy),-.36*dot(q,light))/extent;
}
`;
const surface=`
uniform vec3 horizon,sky,soil;
uniform sampler2D depthMap;
uniform int terrain;
uniform float texel;
out vec4 frag;
float sat(float t){return clamp(t,0.,1.);}
float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
  vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
  return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y);
}
float fb(vec2 p){return .55*noise(p)+.27*noise(p*2.09)+.13*noise(p*4.17)+.05*noise(p*9.2);}
float shadow(vec3 p,vec3 n){
  if(texel<=0.)return 1.;
  vec3 a=inSun(p+n*texel*extent*1.27)*.5+.5;
  float e=max(abs(a.x-.5),abs(a.y-.5));
  if(e>=.5||a.z>.999||a.z<.001)return 1.;
  float s=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    float z=texture(depthMap,a.xy+vec2(x,y)*texel).x;
    s+=step(a.z-.34*texel,z);
  }
  return mix(s/9.,1.,smoothstep(.43,.5,e));
}
float daylight(){return smoothstep(.19,.84,dot(horizon,vec3(.31,.56,.13)));}
vec3 skyColor(vec3 d){
  float h=sqrt(sat(d.y*1.4)),day=daylight(),l=sat(dot(d,light));
  vec3 c=mix(horizon,sky,h);
  if(d.y>.005){
    vec2 p=d.xz/(d.y+.12);
    float cloud=fb(p*vec2(.65,1.44)+vec2(4.,.8));
    c=mix(c,mix(sky,vec3(1.,.996,.94),.85*day+.05),
      smoothstep(.47,.77,cloud)*.86*smoothstep(.02,.25,d.y));
    vec2 v=d.xy*340.+d.z*111.;
    float star=smoothstep(.995,1.,hash(floor(v)))*(1.-smoothstep(.0,.45,length(fract(v)-.5)));
    c+=star*(1.-day)*smoothstep(.0,.28,d.y);
  }
  c+=vec3(1.,.761,.462)*day*(.26*pow(l,9.)+.52*pow(l,127.));
  return mix(c,mix(vec3(.98,.99,1.),vec3(1.,.992,.86),day),smoothstep(.9988,.999,l));
}
vec3 fog(vec3 c,float z){
  return mix(c,horizon,1.-exp(-.011*max(0.,z-5.)));
}
`;
export const meshVertex=header+`
layout(location=0) in vec4 colX;
layout(location=1) in vec4 colY;
layout(location=2) in vec4 colZ;
layout(location=3) in vec4 base;
uniform int kind,sides;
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
export const meshFragment=header+surface+`
in vec3 pos,norm,local;
flat in float identity;
flat in vec3 paint;
flat in float style;
void main(){
  if(pass==1){frag=vec4(1);return;}
  if(pass==3){
    if(terrain!=0&&eye.y>plane&&pos.y<plane)discard;
    frag=vec4(mod(identity,256.)/255.,floor(identity/256.)/255.,1.,1.);return;
  }
  if(pass==2&&pos.y<plane)discard;
  vec3 n=normalize(norm),view=normalize(eye-pos);
  if(dot(n,view)<0.)n=-n;
  float day=daylight(),ao=shadow(pos,n);
  float diffuse=dot(n,light),sunny=sat(.85*diffuse+.15)*ao;
  vec3 col=paint;
  vec2 a=local.xy+local.z*vec2(.73,.44);
  if(style==1.){
    float stain=fb(a*6.)-.5;
    col*=1.+.32*stain+.085*(noise(a*88.)-.5);
  }else if(style==2.){
    float line=abs(sin(a.x*55.+4.*noise(a*4.)+local.y*2.));
    col*=.86+.14*line+.12*(noise(a*20.)-.5);
  }else if(style==3.){
    sunny+=.45*ao*max(0.,-diffuse);
    col*=.84+.2*sat(.45+local.y);
  }
  vec3 bounce=mix(vec3(.32,.40,.62),vec3(.60,.68,.76),day)+n.y*.102;
  vec3 direct=mix(vec3(.29,.41,.56),vec3(.64,.537,.34),day);
  vec3 c=col*(bounce+sunny*direct);
  float edge=pow(1.-sat(dot(n,view)),3.);
  c+=edge*(.04+.16*sunny)*horizon;
  if(style==4.){
    vec3 reflectance=reflect(-view,n);
    c=mix(c,col*(.4+.78*skyColor(reflectance)),.59);
    c+=vec3(1.,.945,.805)*ao*.78*pow(sat(dot(reflectance,light)),66.);
  }else if(style==5.){
    c=paint*(1.03+.27*max(0.,dot(view,n)));
  }
  frag=vec4(fog(c,length(eye-pos)),1.);
}
`;
export const envVertex=header+`
out vec2 clip;
void main(){
  clip=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(clip,1.,1.);
}
`;
export const envFragment=header+surface+`
in vec2 clip;
uniform sampler2D mirror;
uniform int reflectOn;
void main(){
  vec3 d=normalize(f*focal+clip.x*aspect*r+clip.y*u);
  vec3 c=skyColor(d);
  gl_FragDepth=1.;
  float t=(plane-eye.y)/min(-.0001,d.y);
  if(pass==0&&terrain!=0&&t>zn&&d.y<-.0001&&t<zf){
    vec3 p=eye+t*d;
    gl_FragDepth=clamp((1.-zn/(t*dot(d,f)))*zf/(zf-zn),0.,1.);
    float sh=shadow(p,vec3(0,1,0)),day=daylight();
    if(terrain==1){
      float g=fb(p.xz*.47)-.5;
      float grain=(noise(p.xz*70.)-.5)*(1.-smoothstep(4.,32.,t));
      c=soil*(1.+.28*g+.13*grain)*(.57+.43*sh)*(.54+.46*day);
    }else{
      vec2 flow=p.xz*vec2(1.32,4.1);
      float a=noise(flow+vec2(time*.38,time*.81));
      float b=noise(flow*2.1+vec2(.24,-.67)*time);
      float w=(a-.5)*.65+(b-.5)*.35;
      vec2 uv=clip*.5+.5+vec2(.012*(a-.5),.095*w)/max(1.,t*.072);
      vec3 refl=reflectOn==1?texture(mirror,clamp(uv,.002,.998)).rgb:skyColor(d*vec3(1,-1,1));
      float fresnel=pow(1.+d.y,3.);
      vec3 base=soil*(.71+.31*sh)*(.73+.27*day)+.093*w;
      c=mix(base,refl,.24+.63*fresnel);
      float sparkle=pow(sat(dot(reflect(d,normalize(vec3((b-.5)*.18,1.,.32*w))),light)),191.);
      c+=sh*vec3(1.,.86,.59)*sparkle+smoothstep(.3,.48,w)*.2;
    }
    c=mix(fog(c,t),c*.0+skyColor(d),smoothstep(150.,390.,t));
  }
  frag=vec4(c+(hash(gl_FragCoord.xy)-.5)*.009,1.);
}
`;
