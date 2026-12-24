import {camera,unit,sub,len,cross,rgb,Batch,sides,vertexCount} from '../space.mjs';
import {prefix,surface,volume,fullScreen} from './common.mjs';
import {environment,envMain} from './environment.mjs';
import {objectVertex} from './geometry.mjs';
import {objectFragment} from './materials.mjs';
import {Plants,plantVertex,plantFragment} from './plants.mjs';
import {lightPass,blurPass,composite} from './finish.mjs';
import {link,target,randomTexture} from './gpu.mjs';

function grainPhase(seed,id){
  // Depend on the persistent path, never the order of a draw or node index.
  let h=seed|0;
  for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);
  return ((h^h>>>16)&65535)/256;
}

export class RealRenderer{
  constructor(canvas){
    this.canvas=canvas;this.lite=false;
    const g=this.gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
    if(!g)throw Error('WebGL 2 required');
    this.maps={};this.resources=[];
    const keep=t=>{this.resources.push(t);return t};
    const make=(vs,fs,name)=>keep(link(g,prefix+vs,prefix+fs,name));
    try{
      this.models=make(volume+objectVertex,surface+volume+objectFragment,'Material');
      this.cover=make(plantVertex,surface+plantFragment,'Plants');
      this.background=make(fullScreen,surface+environment+envMain,'Sky and water');
      this.extract=make(fullScreen,lightPass,'Emission');
      this.blur=make(fullScreen,blurPass,'Bloom');
      this.finish=make(fullScreen,composite,'Composite');
      this.noise=keep(randomTexture(g,256,false));this.volume=keep(randomTexture(g,64,true));
      this.plants=keep(new Plants(g));
      this.buffer=g.createBuffer();this.keys=g.createBuffer();this.vao=g.createVertexArray();
      g.bindVertexArray(this.vao);
      for(let i=0;i<5;i++){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1)}
      g.bindVertexArray(null);
      this.bulbs=new Float32Array(24);this.tints=new Float32Array(18);
    }catch(error){this.dispose();throw error}
  }
  dispose(){
    const g=this.gl;
    for(const t of Object.values(this.maps))t.dispose();
    for(const res of this.resources)res.dispose();
    g.deleteVertexArray(this.vao||null);
    g.deleteBuffer(this.buffer||null);g.deleteBuffer(this.keys||null);
    this.resources=[];this.maps={};this.batch=null;
  }
  resize(name,w,h,color=true,depth=true){
    const t=this.maps[name];
    if(t&&(t.width!==w||t.height!==h)){t.dispose();delete this.maps[name]}
    return w&&h?(this.maps[name]??=target(this.gl,w,h,color,depth)):null;
  }
  prepare(scene,time,cam,height,aspect){
    const fresh=this.batch?.scene!==scene,g=this.gl;
    if(fresh){
      this.batch=new Batch(scene,this.batch?.stream);
      const b=this.batch;
      this.phase=new Float32Array(scene.nodes.length);
      this.keyStream=new Float32Array(b.count);
      this.emitters=[];
      scene.nodes.forEach((n,i)=>{
        if(!n.mat)return;
        this.phase[i]=grainPhase(scene.settings.seed,n.id);
        if(n.mat[1]===5)this.emitters.push({i,color:rgb(n.mat[0]),power:0,score:0});
      });
      g.bindBuffer(g.ARRAY_BUFFER,this.keys);
      g.bufferData(g.ARRAY_BUFFER,this.keyStream.byteLength,g.DYNAMIC_DRAW);
      if(!b.reuse){
        g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
        g.bufferData(g.ARRAY_BUFFER,b.stream.byteLength,g.DYNAMIC_DRAW);
      }
    }
    const b=this.batch,stats=b.update(time,cam,height,aspect,this.lite?.7:1.32);
    // Adjacent coaxial rods of very different heights can touch at their rims.
    // Keep round endcaps aligned when the broad part is in a finer bucket.
    this.rings=[6,12,24,48];
    if(!this.lite){
      let remaining=Math.max(0,1200000-stats.triangles);
      for(let i=2;i>=0;i--){
        const want=[12,48,48][i];
        const extra=4*(want-sides[i])*b.buckets[8+i].length;
        if(extra<=remaining){
          this.rings[i]=want;stats.triangles+=extra;remaining-=extra;
        }
      }
    }
    const stream=this.keyStream;
    let j=0,changed=false;
    for(const list of b.buckets)for(const i of list){
      const phase=this.phase[i];
      if(stream[j]!==phase){changed=true;stream[j]=phase}
      j++;
    }
    if(changed){
      g.bindBuffer(g.ARRAY_BUFFER,this.keys);
      g.bufferSubData(g.ARRAY_BUFFER,0,stream,0,j);
    }
    if(b.length){
      g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
      g.bufferSubData(g.ARRAY_BUFFER,b.begin*4,b.stream,b.begin,b.length);
    }
    for(const bulb of this.emitters){
      const i=bulb.i,m=b.transforms[i],s=b.data[i].scale;
      if(b.mask[i]||scene.nodes[i].kind==='tri'){bulb.score=0;continue}
      const radius=Math.min(1.3,Math.max(s[0]*Math.hypot(m[0],m[1],m[2]),s[1]*Math.hypot(m[3],m[4],m[5]),s[2]*Math.hypot(m[6],m[7],m[8])));
      bulb.power=radius*radius*3.6;
      bulb.score=bulb.power/(1+(m[9]-cam.eye[0])**2+(m[10]-cam.eye[1])**2+(m[11]-cam.eye[2])**2);
    }
    this.emitters.sort((a,b)=>b.score-a.score);this.bulbCount=0;
    for(const e of this.emitters){
      if(!e.score||this.bulbCount>=6)break;
      const k=this.bulbCount++,m=b.transforms[e.i];
      for(let axis=0;axis<3;axis++){
        this.bulbs[4*k+axis]=m[9+axis];
        this.tints[3*k+axis]=e.color[axis];
      }
      this.bulbs[4*k+3]=e.power;
    }
    this.plants.update(b,cam,height,aspect,time,this.lite);
    return {...stats,triangles:stats.triangles+this.plants.triangles,
      uploaded:b.length*4+(changed?j*4:0)+this.plants.uploaded,
      cpuArrays:b.scratch.byteLength+b.stream.byteLength+b.frames.byteLength+b.mask.byteLength+stream.byteLength+
        this.phase.byteLength+this.plants.cpu+this.bulbs.byteLength+this.tints.byteLength,
      gpuInstances:b.stream.byteLength+stream.byteLength+this.plants.bytes};
  }
  render(scene,time=0,view=scene.settings.view,pick=null){
    const g=this.gl,{width,height}=this.canvas;
    if(!width||!height||g.isContextLost())return;
    const aspect=width/height,q=scene.settings,water=q.ground?.[0]==='water';
    const cam=camera(view.slice(0,3),view.slice(3,6));
    const plane=q.ground?.[1]||0,light=unit(q.sun),center=q.view.slice(3);
    const sx=unit(cross(light,Math.abs(light[1])>.99?[1,0,0]:[0,1,0])),sy=cross(sx,light);
    const extent=Math.min(85,Math.max(8,len(sub(q.view.slice(0,3),center))*.86));
    const side=this.lite?0:1536;
    const scale=water&&!this.lite?Math.min(.74,1050/Math.max(width,height)):0;
    const w=scale?Math.max(1,Math.round(width*scale)):0,h=scale?Math.max(1,Math.round(height*scale)):0;
    const stats=this.prepare(scene,time,cam,height,aspect);
    const shadow=this.resize('shadow',side,side,false);
    const mirror=this.resize('mirror',w,h),below=this.resize('below',w,h);
    const beauty=this.resize('beauty',width,height);
    const bw=this.lite?0:Math.ceil(width/4),bh=this.lite?0:Math.ceil(height/4);
    const halo=this.resize('glow',bw,bh,true,false),temp=this.resize('temp',bw,bh,true,false);
    const sky=rgb(q.sky[0]),horizon=rgb(q.sky[1]),soil=rgb(q.ground?.[2]||'#000000');
    const bind=(unit,tex,type=g.TEXTURE_2D)=>{g.activeTexture(g.TEXTURE0+unit);g.bindTexture(type,tex||null)};
    const uniforms={light,sx,sy,center,sky,horizon,soil};
    const floats={extent,time,aspect,plane,texel:side?1/side:0,realSeed:q.seed%65536};
    const ints={terrain:water?2:q.ground?1:0,reflectOn:mirror?1:0,depthMap:0,mirror:1,belowColor:2,belowDepth:3,
      noiseMap:4,noiseCube:5,bulbCount:this.bulbCount};
    let draws=0;
    const use=({program,loc:v},pass,c)=>{
      g.useProgram(program);
      for(const k of ['eye','r','u','f'])if(v[k])g.uniform3fv(v[k],c[k]);
      for(const k in uniforms)if(v[k])g.uniform3fv(v[k],uniforms[k]);
      for(const k in floats)if(v[k])g.uniform1f(v[k],floats[k]);
      for(const k in ints)if(v[k])g.uniform1i(v[k],ints[k]);
      if(v.bulbs){g.uniform4fv(v.bulbs,this.bulbs);g.uniform3fv(v.tints,this.tints)}
      g.uniform1i(v.pass,pass);
    };
    const targetTo=t=>{
      g.bindFramebuffer(g.FRAMEBUFFER,t?.fb||null);
      g.viewport(0,0,t?.width||width,t?.height||height);
    };
    const draw=(pass,c,dest)=>{
      bind(0,pass===1?null:shadow?.depth);
      bind(1,pass===0?mirror?.color:null);bind(2,pass===0?below?.color:null);bind(3,pass===0?below?.depth:null);
      targetTo(dest);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT);
      if(pass===0||pass===2){
        g.bindVertexArray(null);use(this.background,pass,c);g.drawArrays(g.TRIANGLES,0,3);draws++;
      }
      g.bindVertexArray(this.vao);use(this.models,pass,c);
      const {loc}=this.models;
      let offset=0;
      for(let i=0;i<this.batch.buckets.length;i++){
        const count=this.batch.buckets[i].length;
        if(!count)continue;
        const kind=i>>2,s=kind===2?this.rings[i%4]:sides[i%4];
        g.uniform1i(loc.kind,kind);g.uniform1i(loc.sides,s);
        g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
        for(let j=0;j<4;j++)g.vertexAttribPointer(j,4,g.FLOAT,false,64,offset*64+j*16);
        g.bindBuffer(g.ARRAY_BUFFER,this.keys);g.vertexAttribPointer(4,1,g.FLOAT,false,4,offset*4);
        g.drawArraysInstanced(g.TRIANGLES,0,vertexCount(kind,s),count);
        offset+=count;draws++;
      }
      g.bindVertexArray(null);
      if(pass!==4&&this.plants.triangles){use(this.cover,pass,c);draws+=this.plants.draw(pass)}
    };
    g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
    bind(4,this.noise.tex);bind(5,this.volume.tex,g.TEXTURE_3D);
    if(pick){
      // Use the single-sample target so a boundary cannot blend two IDs.
      const [x,y]=pick,pixel=new Uint8Array(4);
      g.disable(g.DITHER);g.enable(g.SCISSOR_TEST);g.scissor(x,y,1,1);
      try{
        draw(3,cam,beauty);
        g.readPixels(x,y,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
      }finally{
        g.disable(g.SCISSOR_TEST);g.enable(g.DITHER);targetTo(null);
      }
      return pixel[2]===255?scene.nodes[pixel[0]+256*pixel[1]-1]?.id:null;
    }
    if(shadow)draw(1,cam,shadow);
    if(mirror){
      const flip=([x,y,z])=>[x,-y,z];
      const ref={eye:flip(cam.eye),f:flip(cam.f),r:flip(cam.r),u:flip(cam.u)};
      ref.eye[1]+=2*plane;draw(2,ref,mirror);draw(4,cam,below);
    }
    draw(0,cam,beauty);
    const screen=({program,loc},src,dest,dx,dy)=>{
      targetTo(dest);
      bind(0,src.color);g.useProgram(program);g.uniform1i(loc.beauty,0);
      if(loc.stepUV)g.uniform2f(loc.stepUV,dx,dy);
      if(loc.zMap){
        bind(1,beauty.depth);bind(2,halo?.color);
        g.uniform1i(loc.zMap,1);g.uniform1i(loc.glowMap,2);
        g.uniform1i(loc.lite,+this.lite);g.uniform1f(loc.aspect,aspect);
      }
      g.drawArrays(g.TRIANGLES,0,3);draws++;
    };
    g.disable(g.DEPTH_TEST);
    if(halo){
      screen(this.extract,beauty,halo);
      screen(this.blur,halo,temp,1/bw,0);
      screen(this.blur,temp,halo,0,1/bh);
    }
    screen(this.finish,beauty,null);
    g.enable(g.DEPTH_TEST);g.activeTexture(g.TEXTURE0);
    const targets=beauty.bytes+(below?.bytes||0)+(halo?.bytes||0)*2+this.noise.bytes+this.volume.bytes;
    return {...stats,draws,shadow:shadow?.bytes||0,reflection:mirror?.bytes||0,targets};
  }
}
