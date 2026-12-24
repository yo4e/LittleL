// Extract emission separately from white paint. Blur in a smaller target
// before compositing so a lantern has a soft halo without washing out walls.
export const lightPass=`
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
export const blurPass=`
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

export const composite=`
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
