// Detail stays in the object's local frame, in metres, so animated props
// carry their grain with them. The screen footprint fades out fine bands.
export const objectFragment=`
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
