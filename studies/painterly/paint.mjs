// Autumn light study. Use the same primitives, shadow pass and picking IDs
// as Classic. No extra plant geometry. Any leaf must be in the source.
import {meshVertex,meshFragment,envVertex,envFragment} from '../../src/shaders.mjs';

const brush=`
vec3 wash(vec3 col, float z){
  vec3 distanceBlue=mix(horizon,sky,.57);
  float k=1.-exp(-.007*max(0.,z-5.)-.025*max(0.,z-16.));
  vec3 c=mix(col,distanceBlue,.87*k);
  // Fine dry paper under the whole painting, not noise on each material.
  float paper=hash(gl_FragCoord.xy);
  return c+vec3(.018,.011,.004)+(paper-.5)*.022;
}
float daub(vec2 st){
  vec2 xy=vec2(st.x+.47*st.y,st.y-.28*st.x);
  return noise(xy*vec2(.64,1.43))*.69+noise(st*vec2(1.3,3.1))*.31-.5;
}
float stepsOfLight(float t){
  return .25*t+.42*smoothstep(.14,.34,t)+.33*smoothstep(.58,.79,t);
}
`;

const foliage=`
  form=vec3(length(m[0]),length(m[1]),length(m[2]));
  if(colZ.w==3.&&kind==1&&min(form.x,form.z)>.19){
    // Large, softly scalloped edges in local coordinates. The same vertex
    // displacement is used in all passes, including the shadow map.
    float seed=base.w*2.296;
    float a=sin(3.5*p.x+1.5*p.z+seed)*sin(p.z*4.2+p.y*1.9+seed);
    float b=cos(p.x*6.+p.y*3.1+seed)*cos(p.z*5.-seed);
    float d=sin(8.*p.z+seed+3.5*p.x)*cos(8.*p.x-4.*p.y+seed);
    p*=1.+.143*a+.102*b+.055*d;
    p.y+=.081*sin(p.x*3.5+seed)+.06*p.z;
  }
`;

const ink=`
  float z=length(eye-pos);
  vec3 q=local*form;
  // A slanted wash follows the object even in a moving bough.
  vec2 uv=vec2(q.x+.48*q.z+.15*q.y,q.y+.42*q.z)+vec2(1.18,.725)*mod(identity,127.);
  float mark=daub(uv*2.18),dry=daub(uv*9.);
  float shadowLight=shadow(pos,n);
  float sunVis=mix(.06,1.,smoothstep(.07,.95,shadowLight));
  float facing=dot(n,light);
  float facingEye=sat(dot(n,view));
  float rim=1.-smoothstep(.025,.27,facingEye);
  float t=stepsOfLight(sat(.19+.75*facing+.13*n.y+.23*mark+.08*dry))*sunVis;
  vec3 base=paint;
  vec3 shade=base*vec3(.58,.62,.75)+vec3(.058,.065,.108);
  vec3 sun=base*vec3(1.04,.975,.864)+vec3(.056,.037,.022);
  float reflected=.055*max(0.,-n.y);
  vec3 c=mix(shade,sun,t)+reflected*vec3(1.,.62,.22);
  if(style==3.){
    // Think in parent masses. The smallest ovals are already finished leaves.
    float large=smoothstep(.135,.315,min(form.x,form.z));
    float gold=smoothstep(.0,.27,base.r-base.b-.09)*(1.-smoothstep(.0,.18,base.g-base.r));
    vec3 dark=base*vec3(.58,.57,.63)+vec3(.035,.076,.08);
    dark=mix(dark,base*vec3(.66,.48,.46)+vec3(.112,.07,.105),gold);
    vec3 mid=base*vec3(.96,.88,.70)+vec3(.034,.052,.036);
    vec3 lit=mix(base*vec3(1.08,1.,.81)+vec3(.11,.10,.015),base*vec3(1.07,1.01,.84)+vec3(.135,.086,.036),gold);
    float blot=daub(uv*3.7)+.42*daub(uv*8.);
    float back=pow(sat(dot(-view,light)),3.);
    float volume=.42*facing+.19*n.y+.07*local.y+.22*sunVis+.13+.26*back;
    // Treat brush marks as patches of light across the entire cluster.
    vec2 uv2=vec2(q.x-.68*q.z,q.z-.5*q.y)+vec2(.316,.712)*mod(identity,143.);
    float facets=daub(uv2*5.4)+.37*daub(uv2*12.);
    volume+=large*(.47*blot+.28*mark+.295*facets);
    c=mix(dark,mid,.16+.84*smoothstep(.02,.19,volume));
    c=mix(c,lit,smoothstep(.49,.68,volume));
    float speck=daub(uv*6.9)+.53*facets;
    c+=large*vec3(.071,.067,.026)*smoothstep(.83,.94,volume);
    c+=large*vec3(.089,.081,.045)*(smoothstep(.17,.24,speck)-.72*smoothstep(.23,.33,-speck));
    c+=large*vec3(.055,.098,.032)*smoothstep(.08,.2,blot);
    c+=.08*rim*vec3(1.,.79,.28)*(.5+.5*sunVis);
    c+=.06*dry;
  }else if(style==5.){
    c=mix(paint*vec3(1.,.85,.68),vec3(1.,.906,.576),smoothstep(-.99,.88,local.y+.25*mark));
    c+=.062*smoothstep(.01,.23,mark)*vec3(1.,.72,.4);
  }else if(style==4.){
    c=mix(base*vec3(.67,.56,.65)+vec3(.029,.054,.075),sun,.21+.79*t);
    c+=vec3(.15,.094,.045)*smoothstep(.47,.72,n.y);
    c+=vec3(.3,.215,.18)*smoothstep(.85,.94,dot(reflect(-view,n),light))*sunVis;
    c+=.065*rim;
  }else if(style==0.&&kind==2&&distance(paint*255.,vec3(255.,246.,218.))<.5&&form.y>.45){
    // In this study only the bark swatch (#fff6da matte) gets these short marks.
    float a=atan(local.z,local.x);
    float h=q.y+.024*sin(a*3.+q.y*4.);
    vec2 bark=vec2(cos(a)*1.82+sin(a)*1.17+.7*sin(2.*a),h*19.)+mod(identity,77.);
    float split=noise(bark)+.12*noise(bark*2.1);
    float scar=smoothstep(.805,.862,split);
    c=mix(c,vec3(.28,.243,.275)+.19*t+.13*mark,.81*scar);
    c-=.09*smoothstep(.661,.806,split);
    c+=.055*mark;
  }else if(style==2.){
    c+=.08*mark+.047*dry;
    c+=.045*smoothstep(.18,.31,daub(uv*vec2(2.,17.)));
  }else{
    float washTone=.084*mark+.043*dry+.026*smoothstep(.03,.21,mark);
    c+=washTone;
    if(style==1.&&kind==0)c+=vec3(.087,.033,.0)*smoothstep(.27,.48,mark);
  }
  c+=vec3(.054,.037,.011)*rim*sunVis;
  frag=vec4(wash(c,z),1.);
}
`;

const meadow=`
      float s=noise(p.xz*.55);
      vec2 p1=p.xz+vec2(.2*s,.33*s);
      float moss=.43*daub(p1*vec2(.9,1.2))+.18*daub(p1*3.)+.08*daub(p1*14.);
      vec3 shade=vec3(.32,.48,.383),clear=soil*vec3(1.16,1.11,.89);
      c=mix(shade,clear,.20+.8*stepsOfLight(sat(.82*sh+.09+moss)));
      c+=vec3(.105,.086,.021)*smoothstep(.04,.15,moss);
      c+=vec3(.084,.08,.038)*smoothstep(.2,.34,daub(p1*8.));
      c=wash(c,t);
`;
function replace(s,a,b){
  if(!s.includes(a))throw Error('Classic shader interface changed');
  return s.replace(a,()=>b);
}
// Keep the nine depth reads. Weight each comparison continuously as the
// shadow crosses a texel boundary so the eaves cast one clean brush edge.
function feather(s){
  s=replace(s,'  float s=0.;\n  for(int y=-1;',`  float s=0.;
  vec2 subpixel=fract(a.xy/texel)-.5;
  for(int y=-1;`);
  s=replace(s,'    s+=step(a.z-.34*texel,z);',`    vec2 d=abs(vec2(x,y)-subpixel);
    vec2 w=mix(.75-d*d,.5*(1.5-d)*(1.5-d),step(vec2(.5),d));
    s+=w.x*w.y*step(a.z-.34*texel,z);`);
  return replace(s,'mix(s/9.,1.,','mix(s,1.,');
}
export const painted={
  meshVertex:replace(replace(meshVertex,'out vec3 pos,norm,local;', 'out vec3 pos,norm,local;flat out vec3 form;'),
    '  pos=base.xyz+m*p;',foliage+'  pos=base.xyz+m*p;'),
  meshFragment:replace(feather(meshFragment).split('  float day=daylight(),ao=shadow')[0],
    'in vec3 pos,norm,local;',brush+'uniform int kind;flat in vec3 form;\nin vec3 pos,norm,local;')+ink,
  envVertex,
  envFragment:replace(feather(envFragment),'in vec2 clip;',brush+'in vec2 clip;')
    .replace(/      float g=fb\(p\.xz[\s\S]*?(?=    \}else\{)/,()=>meadow)
};
