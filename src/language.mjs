// Little L 1. The input is data, never executable JavaScript.
export const limits = Object.freeze({bytes:65536, lines:2048, depth:20, copies:1024, nodes:8192, ops:32});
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
export function parse(source){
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
export function compile(source){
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
export class World {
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
