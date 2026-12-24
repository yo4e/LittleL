// Shared by the background, the reflection pass and reflective materials.
// Coordinates, not the pixel grid, anchor all clouds and surface details.
export const environment=`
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

export const envMain=`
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
