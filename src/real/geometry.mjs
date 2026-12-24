// Instanced shape generation, with optional procedural displacement.
export const objectVertex=`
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
