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
// Little L 1. The input is data, never executable JavaScript.
const limits = Object.freeze({bytes:65536, lines:2048, depth:20, copies:1024, nodes:8192, ops:32});
const form=new Map(Object.entries({orb:3,box:3,rod:3,hoop:2,tri:9}));
const groups=new Set(['group','row','ring','scatter','def']);
const options=new Map(Object.entries({at:3,rot:3,scale:3,spin:3,bob:2,sway:2,near:1}));
const repeat=new Map([['ring',1],['row',3],['scatter',2]]);
const globals=new Map([['seed',1],['sun',3],['sky',2],['view',6],['water',2],['land',2],['mat',3]]);
const surfaces=['matte','rock','wood','leaf','metal','glow'];
const bad=(msg,n=0)=>{throw new Error((n?'L'+n+'  ':'')+msg)};
const sizeOf=s=>new TextEncoder().encode(s).length;
const isColor=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
function validID(s,n){
  if(!s||!(/^[A-Za-z][A-Za-z0-9_-]{0,47}$/).test(s))bad('IDが不正です '+(s||''),n);
  return s;
}
function number(x,n){
  if(!x||!(/^-?(?:\d+(?:\.\d*)?|\.\d+)$/).test(x)||Math.abs(+x)>10000||(+x!==0&&Math.abs(+x)<.000001))
    bad('数値を確認してください '+(x??'（不足）'),n);
  return +x;
}
function atom(s,n){
  const parts=s?.split(/[~:]/);
  if(!parts||parts.length>2)bad('引数を確認してください',n);
  const a=number(parts[0],n);
  if(parts.length===1)return a;
  const b=number(parts[1],n),rand=s.includes('~');
  if(rand&&a>b)bad('乱数の下限が上限を超えています',n);
  return {a,b,rand};
}
function randomUnit(text){
  let x=2166136261;
  for(let i=0;i<text.length;i++)x=Math.imul(x^text.charCodeAt(i),16777619);
  x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
}
function parse(source){
  if(typeof source!=='string'||source.length>limits.bytes||sizeOf(source)>limits.bytes)bad('入力は64 KiB以内です');
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(source))bad('制御文字は使えません');
  const lines=source.replace(/\r\n?/g,'\n').split('\n');
  if(lines.length>limits.lines)bad('行数の上限を超えました');
  const root={kind:'root',path:'',children:[],end:lines.length};
  const items=new Map([['',root]]),stack=[root],defs=new Map(),mats=new Map();
  const settings={seed:1,sky:['#4286ba','#ffefce'],sun:[-4,7,3],view:[6,4,10,0,1,0]};
  let header=false;
  for(let i=0;i<lines.length;i++){
    const n=i+1,line=lines[i].split('//',1)[0].trim();
    if(!line)continue;
    if(!header){
      if(!/^little\s+1$/.test(line))bad('先頭に little 1 が必要です',n);
      header=true;continue;
    }
    const [kind,...words]=line.split(/\s+/),parent=stack.at(-1);
    if(kind==='end'){
      if(words.length||stack.length===1)bad('余分な end または引数',n);
      stack.pop().end=i;continue;
    }
    if(kind==='edit'){
      if(parent!==root||words.length<2)bad('edit は世界直下で対象と変更を指定します',n);
      const target=words.shift(),path='@edit/'+target;
      if(items.has(path))bad('同じ個体の edit が重複しています',n);
      const override={kind,n,id:path,path,start:i,end:i,target,children:[]};
      for(let t=0;t<words.length;){
        const key=words[t++];
        if(key==='tint'&&!override.tint&&isColor(words[t]))override.tint=words[t++];
        else if(key==='move'&&!override.move)override.move=[0,1,2].map(()=>number(words[t++],n));
        else if(key==='hide'&&!override.hide)override.hide=true;
        else bad('edit の引数が不正です '+key,n);
      }
      items.set(path,override);continue;
    }
    const global=globals.has(kind);
    if((global||kind==='def')&&parent!==root)bad('世界直下だけで使えます '+kind,n);
    const id=global?(kind==='mat'?'@mat/'+validID(words[0],n):
      kind==='land'||kind==='water'?'@ground':'@'+kind):validID(words.shift(),n);
    const path=(parent===root?'':parent.path+'/')+id;
    if(items.has(path))bad('IDまたは設定が重複しています '+path,n);
    const node={kind,id,path,start:i,end:i,n,children:[],opts:{}};
    items.set(path,node);
    if(global){
      if(words.length!==globals.get(kind))bad('引数の数が違います '+kind,n);
      const color=x=>isColor(x)?x:bad('色は #rrggbb で指定します',n);
      if(kind==='mat'){
        if(!surfaces.includes(words[2]))bad('未知の質感 '+words[2],n);
        mats.set(words[0],[color(words[1]),surfaces.indexOf(words[2])]);
      }else if(kind==='seed'){
        if(!/^\d+$/.test(words[0])||+words[0]>2147483647)bad('seed が範囲外です',n);
        settings.seed=+words[0];
      }else if(kind==='sky')settings.sky=words.map(color);
      else if(id==='@ground')settings.ground=[kind,number(words[0],n),color(words[1])];
      else {
        const a=words.map(x=>number(x,n));
        if(kind==='sun'&&a[1]<=0)bad('sun のYは正の値です',n);
        if(kind==='view'&&Math.hypot(a[0]-a[3],a[2]-a[5])<.001)bad('視線が垂直か長さ0です',n);
        settings[kind]=a;
      }
      continue;
    }
    if(kind==='def')defs.set(id,node);else parent.children.push(node);
    let t=0;
    function read(count){return Array.from({length:count},()=>atom(words[t++],n))}
    if(form.has(kind)){
      node.paint=words[t++];node.args=read(form.get(kind));
    }else if(kind==='use')node.ref=validID(words[t++],n);
    else if(repeat.has(kind)){
      node.count=number(words[t++],n);
      if(!Number.isInteger(node.count)||node.count<1||node.count>limits.copies)bad('反復数が範囲外です',n);
      node.args=read(repeat.get(kind));
    }else if(!groups.has(kind))bad('未知の命令 '+kind,n);
    while(t<words.length){
      const name=words[t++];
      if(!options.has(name)||Object.hasOwn(node.opts,name)||kind==='def')bad('不明または重複した指定 '+name,n);
      node.opts[name]=read(options.get(name));
    }
    if(groups.has(kind)){
      stack.push(node);
      if(stack.length>limits.depth)bad('入れ子が深すぎます',n);
    }
  }
  if(!header)bad('little 1 が必要です');
  if(stack.length>1)bad('end が足りません',stack.at(-1).n);
  return {lines,items,root,defs,mats,settings};
}
function compile(source){
  const {items,root,defs,mats,settings}=parse(source);
  const visiting=new Set(),checked=new Map();
  function check(node,depth){
    if(depth>limits.depth)bad('参照が深すぎます',node.n);
    if(visiting.has(node))bad('循環参照 '+node.id,node.n);
    if(checked.has(node)){
      const h=checked.get(node);
      if(depth+h>limits.depth)bad("参照が深すぎます",node.n);
      return h;
    }
    let h=0;
    visiting.add(node);
    if(node.ref){
      if(!defs.has(node.ref))bad('未定義の形 '+node.ref,node.n);
      h=1+check(defs.get(node.ref),depth+1);
    }
    if(form.has(node.kind)&&!mats.has(node.paint)&&!isColor(node.paint))bad('未定義の材 '+node.paint,node.n);
    for(const child of node.children)h=Math.max(h,1+check(child,depth+1));
    visiting.delete(node);checked.set(node,h);return h;
  }
  check(root,0);for(const def of defs.values())check(def,0);
  let cost=0,animated=!!(settings.ground?.[0]==='water');
  const nodes=[];
  function charge(n,units=1){
    cost+=units;
    if(cost>limits.nodes)bad('展開上限を超えました',n);
  }
  function visit(list,parent,prefix,index,depth){
    for(const node of list){
      const {kind,n}=node,id=prefix+node.id;
      charge(n);
      if(depth>limits.depth)bad('展開が深すぎます',n);
      function values(name,args){
        return args.map((x,i)=>{
          if(typeof x==='number')return x;
          const value=x.rand?x.a+(x.b-x.a)*randomUnit(settings.seed+'/'+id+'/'+name+'/'+i):x.a+x.b*index;
          if(!x.rand&&Math.abs(value)<=Number.EPSILON*2*(Math.abs(x.a)+Math.abs(x.b*index)))return 0;
          if(Math.abs(value)>10000||(value!==0&&Math.abs(value)<.000001))bad('展開後の値が範囲外です',n);
          return value;
        });
      }
      const a=node.args?values('shape',node.args):[];
      const obj={id,parent,kind,a};
      for(const [name,args] of Object.entries(node.opts))obj[name]=values(name,args);
      if(obj.scale?.some(x=>x<=0)||obj.near?.[0]<=0||obj.bob?.[1]<=0||obj.sway?.[1]<=0)
        bad('倍率・距離・周期は正の値です',n);
      if(obj.spin||obj.bob||obj.sway)animated=true;
      if(form.has(kind)){
        if(kind!=='tri'&&a.some((x,i)=>x<=0&&!(kind==='rod'&&i===1&&x===0)))bad('寸法が不正です',n);
        if(kind==='tri'){
          const [x,y,z,u,v,w]=a.slice(3).map((q,j)=>q-a[j%3]);
          if(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)<1e-10)bad('三角形の面積が小さすぎます',n);
        }
        if(kind==='hoop'&&a[0]<=a[1])bad('管半径が大きすぎます',n);
        obj.mat=mats.get(node.paint)||[node.paint,0];
      }
      const at=nodes.push(obj)-1;
      if(node.count){
        charge(n,node.count);
        if(kind!=='row'&&a.some(x=>x<=0))bad('範囲は正の値です',n);
        for(let i=0;i<node.count;i++){
          const key=id+'['+i+']',rand=s=>randomUnit(settings.seed+'/'+key+'/'+s);
          const angle=kind==='ring'?360*i/node.count:kind==='scatter'?360*rand('r'):0;
          const theta=angle*Math.PI/180;
          const pos=kind==='row'?a.map(x=>i*x):kind==='ring'?[a[0]*Math.sin(theta),0,a[0]*Math.cos(theta)]:
              [(rand('x')-.5)*a[0],0,(rand('z')-.5)*a[1]];
          const j=nodes.push({id:key,kind:'copy',parent:at,at:pos,rot:[0,angle,0]})-1;
          visit(node.children,j,key+'/',i,depth+1);
        }
      }else if(!obj.mat)visit(node.ref?defs.get(node.ref).children:node.children,at,id+'/',index,depth+1);
    }
  }
  visit(root.children,-1,'',0,0);
  const byId=new Map(nodes.map(obj=>[obj.id,obj]));
  for(const op of items.values())if(op.kind==='edit'){
    const item=byId.get(op.target);
    if(!item)bad('編集対象がなくなりました '+op.target,op.n);
    if(op.tint){
      if(!item.mat)bad('tint は個別の形にのみ指定できます',op.n);
      item.mat=[op.tint,item.mat[1]];
    }
    if(op.move)item.at=op.move.map((x,i)=>x+(item.at?.[i]??0));
    if(op.hide)item.hidden=true;
  }
  // Stop multiplicative scales from overflowing a float or collapsing geometry.
  for(const obj of nodes){
    const p=nodes[obj.parent];
    obj.maxScale=(p?.maxScale??1)*(obj.scale?Math.max(...obj.scale):1);
    obj.minScale=(p?.minScale??1)*(obj.scale?Math.min(...obj.scale):1);
    if(obj.maxScale>10000||obj.minScale<.00001)bad('合成倍率が範囲外です '+obj.id);
  }
  return {settings,nodes,animated,bytes:sizeOf(source),paths:[...items.keys()].slice(1)};
}
function edit(source,operation){
  const {op,path,code}=operation??{};
  const {items,lines,root}=parse(source),node=items.get(path);
  if(!node)bad('指定したIDがありません '+path);
  if(!['add','set','remove'].includes(op)||node===root&&op!=='add')bad('操作が不正です');
  let block=[];
  if(op!=='remove'){
    if(typeof code!=='string'||code.length>limits.bytes)bad('code を確認してください');
    const part=parse('little 1\n'+code);
    const top=[...part.items.values()].filter(x=>x!==part.root&&x.path===x.id);
    if(top.length!==1||op==='set'&&node.id!==top[0].id)bad('一度に1項目、置換は同じIDにしてください');
    block=part.lines.slice(1);
  }
  if(op==='add'){
    if(node!==root&&!groups.has(node.kind))bad('追加先はブロックにしてください');
    const k=node===root&&lines.at(-1)===''?lines.length-1:node.end;
    lines.splice(k,0,...block);
  }else lines.splice(node.start,node.end-node.start+1,...block);
  return lines.join('\n');
}
class World {
  constructor(source){this.scene=compile(source);this.source=source;this.revision=0}
  snapshot(){return {revision:this.revision,source:this.source}}
  apply(change){
    if(change?.base!==this.revision)throw Object.assign(new Error('現在の版は '+this.revision+' です。再読してください'),{code:'CONFLICT'});
    const full=Object.hasOwn(change,'source');
    if(full===Object.hasOwn(change,'ops'))bad('source か ops の一方が必要です');
    let source=change.source;
    if(!full){
      if(!Array.isArray(change.ops)||!change.ops.length||change.ops.length>limits.ops)bad('操作数が範囲外です');
      source=change.ops.reduce(edit,this.source);
    }
    const next=compile(source);
    this.source=source;this.scene=next;this.revision++;
    return this.snapshot();
  }
}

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
const meshVertex=header+`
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
const meshFragment=header+surface+`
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
const envVertex=header+`
out vec2 clip;
void main(){
  clip=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(clip,1.,1.);
}
`;
const envFragment=header+surface+`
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




function pipeline(g,vert,frag){
  const program=g.createProgram();
  for(const [type,text] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]]){
    const s=g.createShader(type);g.shaderSource(s,text);g.compileShader(s);
    if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
    g.attachShader(program,s);g.deleteShader(s);
  }
  g.linkProgram(program);
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  const vars={};
  for(let i=0;i<g.getProgramParameter(program,g.ACTIVE_UNIFORMS);i++){
    const name=g.getActiveUniform(program,i).name;
    vars[name]=g.getUniformLocation(program,name);
  }
  return {program,vars};
}
function targetBuffer(g,width,height,depthOnly){
  const fb=g.createFramebuffer(),tex=g.createTexture();
  g.bindFramebuffer(g.FRAMEBUFFER,fb);
  g.bindTexture(g.TEXTURE_2D,tex);
  g.texStorage2D(g.TEXTURE_2D,1,depthOnly?g.DEPTH_COMPONENT16:g.RGB565,width,height);
  for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,depthOnly?g.NEAREST:g.LINEAR);
  for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
  g.framebufferTexture2D(g.FRAMEBUFFER,depthOnly?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
  let rb;
  if(depthOnly){g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)}
  else{
    rb=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,rb);
    g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,width,height);
    g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,rb);
  }
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer unavailable');
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null);
  return {fb,tex,width,height,bytes:width*height*(depthOnly?2:4),
    dispose(){g.deleteTexture(tex);g.deleteFramebuffer(fb);if(rb)g.deleteRenderbuffer(rb)}};
}
class Renderer{
  constructor(canvas){
    this.canvas=canvas;
    const g=this.gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
    if(!g)throw Error('WebGL 2 対応ブラウザで開いてください');
    this.objects=pipeline(g,meshVertex,meshFragment);
    this.background=pipeline(g,envVertex,envFragment);
    this.buffer=g.createBuffer();this.vao=g.createVertexArray();
    g.bindVertexArray(this.vao);
    for(let i=0;i<4;i++){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1)}
    g.bindVertexArray(null);
    g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
    this.lite=false;
  }
  dispose(){
    const g=this.gl;this.shadow?.dispose();this.reflection?.dispose();
    g.deleteVertexArray(this.vao);g.deleteBuffer(this.buffer);
    for(const q of [this.objects,this.background])g.deleteProgram(q.program);
  }
  render(scene,time=0,view=scene.settings.view,pick=null){
    const g=this.gl,{width,height}=this.canvas,aspect=width/height;
    if(!width||!height)return;
    const q=scene.settings,water=q.ground?.[0]==='water';
    const cam=camera(view.slice(0,3),view.slice(3,6));
    const ground=q.ground?.[1]||0,light=unit(q.sun),center=q.view.slice(3);
    const sx=unit(cross(light,Math.abs(light[1])>.99?[1,0,0]:[0,1,0])),sy=cross(sx,light);
    const extent=Math.min(65,Math.max(9,len(sub(q.view.slice(0,3),center))*.96));
    const side=this.lite?0:768,refl=water&&!this.lite;
    if((this.shadow?.width??0)!==side){
      this.shadow?.dispose();this.shadow=side?targetBuffer(g,side,side,true):null;
    }
    if(!!this.reflection!==refl){
      this.reflection?.dispose();this.reflection=refl?targetBuffer(g,512,320,false):null;
    }
    const shadow=this.shadow,mirror=this.reflection;
    const fresh=this.batch?.scene!==scene;
    if(fresh)this.batch=new Batch(scene,this.batch?.stream);
    const b=this.batch,stats=b.update(time,cam,height,aspect,this.lite?.58:1);
    g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
    if(fresh&&!b.reuse)g.bufferData(g.ARRAY_BUFFER,b.stream.byteLength,g.DYNAMIC_DRAW);
    if(b.length)g.bufferSubData(g.ARRAY_BUFFER,b.begin*4,b.stream,b.begin,b.length);
    let draws=0;
    const sky=rgb(q.sky[0]),horizon=rgb(q.sky[1]),soil=rgb(q.ground?.[2]||'#000000');
    function bind(unit,texture){g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,texture||null)}
    function use({program,vars:v},pass,c){
      g.useProgram(program);
      const set=(name,val)=>{if(v[name])g.uniform3fv(v[name],val)};
      for(const name of ['eye','f','r','u'])set(name,c[name]);
      set('light',light);set('sx',sx);set('sy',sy);set('center',center);
      set('sky',sky);set('horizon',horizon);set('soil',soil);
      const floats={extent,time,aspect,plane:ground,texel:side?1/side:0};
      const ints={pass,depthMap:0,mirror:1,terrain:water?2:q.ground?1:0,reflectOn:mirror?1:0};
      for(const k in floats)if(v[k])g.uniform1f(v[k],floats[k]);
      for(const k in ints)if(v[k])g.uniform1i(v[k],ints[k]);
    }
    const draw=(pass,c,dest)=>{
      bind(0,pass===1?null:shadow?.tex);bind(1,pass===0?mirror?.tex:null);
      g.bindFramebuffer(g.FRAMEBUFFER,dest?.fb||null);
      g.viewport(0,0,dest?.width||width,dest?.height||height);
      g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT);
      if(pass===0||pass===2){
        g.bindVertexArray(null);use(this.background,pass,c);
        g.drawArrays(g.TRIANGLES,0,3);draws++;
      }
      g.bindVertexArray(this.vao);use(this.objects,pass,c);
      let offset=0;
      for(let i=0;i<b.buckets.length;i++){
        const count=b.buckets[i].length;if(!count)continue;
        const kind=i>>2,s=sides[i%4];
        g.uniform1i(this.objects.vars.kind,kind);g.uniform1i(this.objects.vars.sides,s);
        for(let j=0;j<4;j++)g.vertexAttribPointer(j,4,g.FLOAT,false,64,offset+j*16);
        g.drawArraysInstanced(g.TRIANGLES,0,vertexCount(kind,s),count);
        offset+=count*64;draws++;
      }
      g.bindVertexArray(null);
    };
    if(pick){
      const [x,y]=pick,pixel=new Uint8Array(4);
      g.disable(g.DITHER);g.enable(g.SCISSOR_TEST);g.scissor(x,y,1,1);
      draw(3,cam,null);g.readPixels(x,y,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
      g.disable(g.SCISSOR_TEST);g.enable(g.DITHER);
      return pixel[2]===255?scene.nodes[pixel[0]+256*pixel[1]-1]?.id:null;
    }
    if(shadow)draw(1,cam,shadow);
    if(mirror){
      const flip=([x,y,z])=>[x,-y,z];
      const ref={eye:flip(cam.eye),f:flip(cam.f),r:flip(cam.r),u:flip(cam.u)};
      ref.eye[1]+=2*ground;draw(2,ref,mirror);
    }
    draw(0,cam,null);
    return {...stats,draws,uploaded:b.length*4,cpuArrays:b.scratch.byteLength+b.stream.byteLength+b.frames.byteLength+b.mask.byteLength,
      gpuInstances:b.stream.byteLength,shadow:shadow?.bytes||0,reflection:mirror?.bytes||0};
  }
}
export {World,compile,limits,Renderer};
