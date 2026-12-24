export const rad=Math.PI/180;
export const len=v=>Math.hypot(...v),unit=v=>{const l=len(v)||1;return v.map(x=>x/l)};
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
export const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
export function camera(eye,target,up=[0,1,0]){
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
export const shapes=['box','orb','rod','hoop','tri'];
export const sides=[6,12,24,48];
export function vertexCount(k,s){
  return [36,3*s*s,12*s,3*s*s,3][k];
}
// One packed affine record per submitted instance, no per-world vertex meshes.
export class Batch {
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
