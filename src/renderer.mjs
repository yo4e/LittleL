import {camera,unit,sub,len,cross,rgb,Batch,sides,vertexCount} from './space.mjs';
import {meshVertex,meshFragment,envVertex,envFragment} from './shaders.mjs';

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
export class Renderer{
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
