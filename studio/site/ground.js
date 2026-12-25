// The walking controller is a viewer feature. Reuse the renderer's hierarchy
// transforms, never GPU buffers or a second mesh. Y is the height of the feet.
function walkingGround(scene){
  const nodes=scene.nodes,ids=new Set(nodes.map(n=>n.id));
  const kind=ids.has('pier/deck[0]/slat')&&ids.has('island/meadow')?'harbor':
    ids.has('clearing/office/walls')?'grove':ids.has('court/bowl/pool')?'garden':
    ids.has('stairs[0]/runner')&&ids.has('clock/heart')?'sands':'custom';
  const island=kind==='harbor',garden=kind==='garden';
  const height=island?.68:garden?1.2:1.57,scale=height/1.57;
  const step=island?.165:.31,r=.15*scale;
  const [type,level]=scene.settings.ground||[];
  const ground=type==='land'?level:null;
  const wet=type==='water'?level:-Infinity;
  const solids=[],frames=[],bob=garden&&nodes.find(n=>n.id==='court')?.bob;
  let pier;
  for(const n of nodes){
    const parent=n.parent<0?ident:frames[n.parent];
    if(!parent||n.hidden){frames.push(null);continue}
    const m=[];
    pose(m,n,parent,0);
    frames.push(m);
    const {id,kind:k,a}=n;
    if(id==='pier')pier=m;
    if(!n.mat||!['box','rod','orb'].includes(k))continue;
    // Only the central pavilion is connected. Its whole floor bobs together.
    if(garden&&!id.startsWith('court/'))continue;
    if(island&&/^(island\/(cliffs|ledge|rocks|flowers|base)|moored|afloat|flotilla|birds)/.test(id))continue;
    const box=k==='box',rod=k==='rod';
    const sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[6],m[8]),sy=m[4];
    if(sx<1e-6||sz<1e-6||sy<=0)continue;
    // Vertical primitives only. Slight lean is allowed for tree trunks.
    if(Math.hypot(m[3],m[5])>(rod?.19:.001)*sy)continue;
    const bottom=m[10]-(rod?0:sy*a[1]*(box?.5:1));
    const top=rod?bottom+sy*a[2]:2*m[10]-bottom;
    let w=sx*(box?a[0]/2:a[0]),d=sz*(box?a[2]/2:rod?a[0]:a[2]);
    if(!box&&!rod&&(top-bottom<height*.53||Math.min(w,d)<.08))continue;
    if(rod&&Math.min(w,d)<.046*scale)continue;
    if(ground!==null&&top<ground+.03)continue;
    if(island&&id.startsWith('pier/')&&!/^pier\/(deck|stair|pairs)/.test(id))continue;
    const meadow=island&&id==='island/meadow';
    const floor=meadow||box&&Math.min(w,d)>.048*scale||rod&&a[1]*Math.min(sx,sz)>.35*scale;
    const block=!meadow&&(top-bottom>step*.48||garden&&id.endsWith('/rail'));
    if(!floor&&!block)continue;
    // A truncated cylinder supports the feet at its top radius.
    solids.push({x:m[9],z:m[11],c:m[0]/sx,s:-m[2]/sx,w,d,box,top,bottom,floor,block,
      cap:rod?a[1]/a[0]:1,leanX:m[3]/sy,leanZ:m[5]/sy});
  }
  function inside(o,x,z,pad,cap=1){
    const dx=x-o.x,dz=z-o.z;
    const u=o.c*dx-o.s*dz,v=o.s*dx+o.c*dz;
    const w=o.w*cap+pad,d=o.d*cap+pad;
    return o.box?Math.abs(u)<=w&&Math.abs(v)<=d:(u/w)**2+(v/d)**2<=1;
  }
  // On the original island the short steps end inside the cliff. Connect
  // the last metre of planks to the meadow. Detailed has six physical steps.
  const ramp=island&&pier&&!ids.has('pier/stair[5]/tread');
  function floor(x,z,previous){
    let y=ground;
    if(ramp){
      const dx=x-pier[9],dz=z-pier[11],along=dx*pier[6]+dz*pier[8];
      if(Math.abs(dx*pier[0]+dz*pier[2])<.54&&along>=.32&&along<=1.6)
        y=.612+.518*Math.min(1,1.6-along);
    }
    for(const o of solids){
      if(!o.floor||o.top>previous+step||y!==null&&o.top<=y)continue;
      if(inside(o,x,z,.024*scale+.009,o.cap))y=o.top;
    }
    if(y===null||y<wet||Math.abs(previous-y)>step)return null;
    for(const o of solids){
      if(!o.block||o.bottom>=y+height*1.08||o.top<=y+step)continue;
      const h=Math.max(0,Math.min(o.top-o.bottom,y+height*.63-o.bottom));
      if(inside(o,x-o.leanX*h,z-o.leanZ*h,r))return null;
    }
    return y;
  }
  function at(x,y,z,yaw,pitch=0){
    const level=floor(x,z,y);
    return level===null?null:{x,y:level,z,yaw,pitch};
  }
  function entry(){
    if(island&&pier){
      const p=at(pier[9]+pier[6]*3.74,.612,pier[11]+pier[8]*3.74,
        Math.atan2(-pier[6],pier[8]),.15);
      if(p)return p;
    }
    if(kind==='grove')return at(4.24,0,9.1,-.48,.056);
    if(kind==='sands')return wet>0?at(0,2.02,5.98,0,.3):at(0,0,15.6,0,.19);
    if(garden)return at(2.82,2.62,.16,0,.14);
    // Edited worlds: try the author's starting position, then the ground
    // towards the target or a broad platform. Never grant a floor to water.
    const [x,,z,tx,,tz]=scene.settings.view;
    const yaw=Math.atan2(tx-x,z-tz);
    if(ground!==null)for(let i=0;i<=20;i++){
      const p=at(x+(tx-x)*i/20,ground,z+(tz-z)*i/20,yaw);
      if(p)return p;
    }
    let count=0;
    for(const o of solids)if(o.floor&&Math.min(o.w,o.d)>.5&&o.top>=wet){
      const p=at(o.x,o.top,o.z,yaw);
      if(p)return p;
      if(++count===32)break;
    }
    return null;
  }
  return {kind,height,start:entry(),floor,bob};
}
