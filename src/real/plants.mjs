// Leaf detail is a rendering layer. Each retained instance is a parent
// transform, never a list of expanded blades. IDs remain those of the .ll.
export const plantVertex=`
layout(location=0) in vec4 branchX;
layout(location=1) in vec4 branchY;
layout(location=2) in vec4 branchZ;
layout(location=3) in vec4 root;
layout(location=4) in vec2 detail;
out vec3 vPlantPos,vPigment;
out vec2 vLeaf;
flat out vec3 vOuter;
flat out float vFacing,vParent;
const float turn=6.28318530718;

// A spray has one tapering twig and four leaves. Use a different rotation
// of a progressive disk/sphere sequence on each crown. Additional detail
// appends to that sequence, so existing leaves keep their places.
vec3 botanicalRand(uint s){
  uvec3 x=s*uvec3(747796405u,1597334677u,2246822519u)+uvec3(11,31,47);
  x=(x^(x>>16u))*2246822519u;
  x=(x^(x>>13u))*3266489917u;
  return vec3(x^(x>>16u))*(1./4294967296.);
}
void main(){
  int shoot=gl_VertexID/27,corner=gl_VertexID%27;
  if(float(shoot)>=detail.x){gl_Position=vec4(2,2,2,1);return;}
  int pair=max(0,corner-3)/6;
  bool twig=corner<3,grass=detail.y==1.,fir=detail.y==2.;
  uint seed=uint(branchX.w),serial=seed+uint(shoot)*1234567u;
  vec3 variation=botanicalRand(serial),leaf=botanicalRand(serial+uint(pair+7));
  vec2 uv=fract(botanicalRand(seed^9076333u).xy+
    vec2(.75487766625,.56984029099)*float(shoot));
  float phi=turn*uv.x;
  vec3 radii=vec3(length(branchX.xyz),length(branchY.xyz),length(branchZ.xyz));
  vec3 axis=branchY.xyz/radii.y;
  vec3 spoke=branchX.xyz*cos(phi)+branchZ.xyz*sin(phi);
  vec3 radial=normalize(spoke);
  vec3 tangent=normalize(cross(radial,axis));
  float trunkWidth=min(radii.x,radii.z);
  float radius=min(trunkWidth,radii.y);
  float tuft=smoothstep(1.45,2.9,radii.y/trunkWidth);
  float spread=0.,breadth=.3;
  vec3 origin,tip;
  if(grass){
    // Flat leaf-colored cylinders act as lawns. Stay on the top cap.
    vec3 foot=spoke*(branchZ.w*sqrt(uv.y))+branchY.xyz;
    origin=root.xyz+foot-axis*.004;
    vOuter=axis;
    float tuftHeight=.72+.28*sin(foot.x*3.+sin(foot.y+foot.z*5.));
    spread=min(.087,trunkWidth*.2)*(.45+.73*variation.x)*tuftHeight;
    tip=axis*spread*.38;
    breadth=.094;
    tuft=1.;
  }else if(fir){
    float height=1.-sqrt(uv.y);
    vec3 sweep=spoke*mix(1.,branchZ.w,height);
    origin=root.xyz+branchY.xyz*height+sweep*.94;
    vOuter=normalize(radial+axis*.26);
    spread=min(.45,trunkWidth*.27)*(.54+.64*variation.y)*(1.-.64*height);
    tip=(radial-axis*(.24+.71*variation.z))*spread;
    breadth=.19;
    tuft=1.;
  }else{
    float lat=uv.y*2.-1.;
    vec3 shell=branchY.xyz*lat+spoke*sqrt(max(0.,1.-lat*lat));
    vOuter=normalize(radial*length(shell-axis*lat*radii.y)/trunkWidth+
      axis*lat*trunkWidth/radii.y);
    // Coherent lobes break up the silhouette without changing its center.
    float lobe=sin(5.*phi+lat*8.)*sin(2.*phi-13.*lat);
    float reach=.14+variation.x*.19+lobe*.067;
    origin=root.xyz+shell*.815;
    tip=shell*reach+axis*radius*(.12*tuft-.105*variation.y)+
      tangent*radius*(variation.z-.5)*.19;
    spread=min(.38,radius*.33)*(.63+.56*variation.z);
    breadth=mix(.335,.22,tuft);
  }
  // Grow only the newest sprays across a detail transition.
  float emerge=smoothstep(0.,max(1.,detail.x*.18),detail.x-float(shoot));
  float breeze=sin(dot(origin,vec3(1.53,.3,.98))+time*1.78)
       +.39*sin(dot(origin,vec3(2.1,-.5,.49))-time*3.16+variation.x);
  tip+=vec3(1.,.06,.26)*spread*breeze*(grass?.29:.145);
  vec3 pos;
  float soot;
  if(twig){
    pos=origin+(corner==2?tip:(corner==0?1.:-1.)*tangent*spread*.036);
    vLeaf=vec2(0.,0.);
    soot=grass?.62:.43;
    vFacing=.4;
  }else{
    int j=(corner-3)%6;
    float side=j==1?-1.:(j==4?1.:0.);
    float along=side!=0.?.405:(j==2||j==3?1.:0.);
    float angle=float(pair)*2.39996323+variation.y*turn;
    vec3 edge=normalize(cross(tangent,vOuter));
    vec3 wing=cos(angle)*tangent+sin(angle)*edge;
    vec3 direction=grass?normalize(axis+.58*wing+tip/spread):
      normalize(normalize(tip)+wing*(.65+leaf.x)+axis*(tuft*.77-.23));
    vec3 lateral=normalize(cross(direction,wing+.16*axis));
    vec3 normal=cross(lateral,direction);
    float size=spread*(.66+.58*leaf.y);
    vec3 petiole=tip*(.18+.255*float(pair));
    pos=origin+petiole+size*(direction*along+side*lateral*breadth
      +normal*(abs(side)*.14-along*along*.069));
    vLeaf=vec2(side,along);
    vFacing=abs(dot(normal,light));
    soot=(.73+.48*leaf.z)*(.85+.18*along);
  }
  pos=mix(origin,pos,emerge);
  uint color=uint(branchY.w);
  vec3 pigment=vec3(color>>16,(color>>8)&255u,color&255u)/255.;
  vPigment=pigment*soot*mix(vec3(.87,.93,1.06),vec3(1.27,1.09,.83),variation.x);
  vPlantPos=pos;
  vParent=root.w;
  vec3 ray=pos-eye;
  float z=dot(ray,f);
  gl_Position=pass==1?vec4(inSun(pos),1.):vec4(focal*dot(ray,r)/aspect,
    focal*dot(ray,u),((zf+zn)*z-2.*zf*zn)/(zf-zn),z);
}
`;

export const plantFragment=`
in vec3 vPlantPos,vPigment;
in vec2 vLeaf;
flat in vec3 vOuter;
flat in float vFacing,vParent;
void main(){
  if(pass==1){frag=vec4(1);return;}
  if(pass==2&&vPlantPos.y<plane)discard;
  if(pass==3){
    if(terrain!=0&&eye.y>plane&&vPlantPos.y<plane)discard;
    frag=vec4(mod(vParent,256.)/255.,floor(vParent/256.)/255.,1.,1.);return;
  }
  vec3 toEye=eye-vPlantPos;
  float sun=shadow(vPlantPos,vOuter);
  float incident=dot(vOuter,light);
  float transmit=pow(max(0.,-dot(normalize(toEye),light)),4.)*.46;
  float side=.42+.58*sat(.56+incident*.58);
  float direct=sun*(side*(.24+.35*vFacing)+transmit);
  vec3 ambient=vec3(.34,.38,.43)+vec3(.17,.16,.12)*(.5+.5*vOuter.y);
  vec3 col=vPigment*(ambient+vec3(1.07,1.,.79)*direct);
  // Subtle folds and midrib only appear when the blade spans several pixels.
  float nearLeaf=1.-smoothstep(.07,.5,fwidth(vLeaf.x));
  float rib=1.-smoothstep(.02,.07,abs(vLeaf.x));
  col*=1.+nearLeaf*(.11*rib+.068*sign(vLeaf.x));
  col*=mix(vec3(.36,.43,.64),vec3(1.),daylight());
  frag=vec4(fog(col,length(toEye)),1.);
}
`;

// Count sprays in powers of two for instancing. A node carries its fractional
// count for soft transitions at bucket boundaries. The next bucket still
// renders the exact same prefix. No per-leaf buffers are retained.
const plantStride=18, sprayLimit=12288;
function plantSeed(seed,id){
  let x=seed^2166136261;
  for(let i=0;i<id.length;i++)x=Math.imul(x^id.charCodeAt(i),16777619);
  return (x^(x>>>16))&0xffffff;
}
export class Plants {
  constructor(g){
    this.gl=g;
    this.buffer=g.createBuffer();
    this.vao=g.createVertexArray();
    g.bindVertexArray(this.vao);
    for(let i=0;i<5;i++){
      g.enableVertexAttribArray(i);
      g.vertexAttribDivisor(i,1);
    }
    g.bindVertexArray(null);
    this.groups=Array.from({length:12},()=>[]);
    this.bytes=this.cpu=this.triangles=this.uploaded=0;
  }
  dispose(){
    this.gl.deleteVertexArray(this.vao);
    this.gl.deleteBuffer(this.buffer);
    this.records=null;this.stream=null;this.batch=null;
  }
  index(batch){
    this.batch=batch;
    this.records=[];
    const {settings,nodes}=batch.scene;
    for(let i=0;i<nodes.length;i++){
      const n=nodes[i];
      if(n.mat?.[1]!==3||n.kind!=='orb'&&n.kind!=='rod')continue;
      // Avoid allocating records for physical leaves and non-canopy rods
      // that remain below the thresholds at any orientation or animation.
      const a=n.a;
      if(n.kind==='orb'){
        if(Math.min(...a)*n.maxScale<=.12||
           a[1]*n.maxScale<Math.max(a[0],a[2])*n.minScale*.24)continue;
      }else if(Math.max(a[0],a[1])*n.maxScale<=.25)continue;
      this.records.push({i,seed:plantSeed(settings.seed,n.id),wanted:0,type:0});
    }
    const size=this.records.length*plantStride;
    if(this.stream?.length!==size){
      const g=this.gl;
      this.stream=new Float32Array(size);
      this.cpu=this.bytes=this.stream.byteLength;
      g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
      g.bufferData(g.ARRAY_BUFFER,this.bytes,g.DYNAMIC_DRAW);
    }
  }
  update(batch,cam,height,aspect,time,lite){
    if(this.batch!==batch)this.index(batch);
    for(const bucket of this.groups)bucket.length=0;
    this.uploaded=this.triangles=0;
    if(!this.records.length)return;
    let demand=0;
    const {transforms,mask,data,scene}=batch;
    const edgeScale=1/Math.hypot(1,.472*aspect);
    for(const tree of this.records){
      const i=tree.i;
      tree.wanted=0;
      if(mask[i])continue;
      const m=transforms[i],shape=data[i],s=shape.scale;
      const a=Math.hypot(m[0],m[1],m[2])*s[0];
      const b=Math.hypot(m[3],m[4],m[5])*s[1];
      const c=Math.hypot(m[6],m[7],m[8])*s[2];
      const width=Math.min(a,c),radius=Math.max(a,b,c);
      const rod=scene.nodes[i].kind==='rod';
      if(rod){
        if(width>.25&&b<width*.3&&shape.ratio>-.5)tree.type=1;
        else if(width>.25&&b>width*1.23&&shape.ratio<-.64)tree.type=2;
        else continue;
      }else{
        // Small or flattened orbs are already individual leaves and petals.
        if(Math.min(width,b)<=Math.max(.12,radius*.15)||b<Math.max(a,c)*.24)continue;
      }
      const x=m[9]-cam.eye[0],y=m[10]-cam.eye[1],z=m[11]-cam.eye[2];
      const depth=x*cam.f[0]+y*cam.f[1]+z*cam.f[2];
      const across=Math.abs(x*cam.r[0]+y*cam.r[1]+z*cam.r[2])-depth*.472*aspect;
      const above=Math.abs(x*cam.u[0]+y*cam.u[1]+z*cam.u[2])-depth*.472;
      const edge=Math.max(across*edgeScale,above*.905,-depth);
      if(edge>radius*1.75)continue;
      const fade=Math.min(1,(1.75-edge/radius)*.92);
      const px=height*Math.sqrt(Math.max(a*c,a*b,b*c))/Math.max(radius,depth);
      const gain=tree.type===1?10:tree.type===2?2.4:8;
      // A large distant tree may still project over many pixels, but the
      // individual leaves eventually become smaller than a pixel.
      const resolution=Math.min(1,height/(42*Math.max(1,depth)));
      tree.wanted=fade*resolution*resolution*
        Math.min(tree.type===1?2048:768,Math.max(0,(px-4)*gain));
      demand+=tree.wanted;
    }
    const density=Math.min(lite?.35:1,sprayLimit*(lite?.32:1)/Math.max(1,demand));
    let first=this.stream.length,last=0,head=0;
    for(const tree of this.records){
      const count=tree.wanted*density;
      if(count<1)continue;
      const level=Math.ceil(Math.log2(count));
      this.groups[level].push(tree);
      this.triangles+=9*(1<<level);
    }
    const stream=this.stream;
    for(const group of this.groups)for(const tree of group){
      const {i}=tree,m=transforms[i],s=data[i].scale;
      for(let j=0;j<plantStride;j++){
        const axis=j>>2,k=j&3;
        const value=Math.fround(j===3?tree.seed:j===7?data[i].color:
          j===11?1+data[i].ratio:j===15?i+1:j===16?tree.wanted*density:
          j===17?tree.type:axis===3?m[9+k]:m[3*axis+k]*s[axis]);
        if(stream[head]!==value){
          first=Math.min(first,head);last=head+1;
          stream[head]=value;
        }
        head++;
      }
    }
    if(last>first){
      const g=this.gl;
      g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
      g.bufferSubData(g.ARRAY_BUFFER,first*4,stream,first,last-first);
      this.uploaded=(last-first)*4;
    }
  }
  draw(pass){
    if(!this.triangles||pass===4)return 0;
    const g=this.gl,stride=plantStride*4;
    g.bindVertexArray(this.vao);
    g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
    let offset=0,draws=0;
    for(let k=0;k<this.groups.length;k++){
      const count=this.groups[k].length;
      if(!count)continue;
      for(let j=0;j<5;j++)g.vertexAttribPointer(j,j<4?4:2,g.FLOAT,false,stride,offset+j*16);
      g.drawArraysInstanced(g.TRIANGLES,0,27*(1<<k),count);
      offset+=count*stride;
      draws++;
    }
    g.bindVertexArray(null);
    return draws;
  }
}
