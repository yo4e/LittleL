// WebGL 2 core formats only. No external images or floating point extensions.
export function link(g,vertex,fragment,label){
  const program=g.createProgram(),shaders=[];
  try{
    for(const [stage,src] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
      const sh=g.createShader(stage);shaders.push(sh);
      g.shaderSource(sh,src);g.compileShader(sh);g.attachShader(program,sh);
    }
    g.linkProgram(program);
    if(!g.getProgramParameter(program,g.LINK_STATUS)){
      const details=shaders.map(s=>g.getShaderInfoLog(s)).join('\n');
      throw Error(label+' '+details+' '+g.getProgramInfoLog(program));
    }
    const loc={};
    for(let i=0;i<g.getProgramParameter(program,g.ACTIVE_UNIFORMS);i++){
      const name=g.getActiveUniform(program,i).name;
      loc[name.replace(/\[0\]$/,'')]=g.getUniformLocation(program,name);
    }
    return {program,loc,dispose(){g.deleteProgram(program)}};
  }catch(error){g.deleteProgram(program);throw error}
  finally{for(const shader of shaders)g.deleteShader(shader)}
}

export function target(g,width,height,withColor=true,withDepth=true){
  const fb=g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER,fb);
  function make(depth){
    const t=g.createTexture();
    g.bindTexture(g.TEXTURE_2D,t);
    g.texStorage2D(g.TEXTURE_2D,1,depth?g.DEPTH_COMPONENT24:g.RGBA8,width,height);
    for(const f of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,f,depth?g.NEAREST:g.LINEAR);
    for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE);
    g.framebufferTexture2D(g.FRAMEBUFFER,depth?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);
    return t;
  }
  const color=withColor?make(false):null,depth=withDepth?make(true):null;
  if(!color){g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)}
  const ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;
  g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,null);
  function dispose(){g.deleteTexture(color);g.deleteTexture(depth);g.deleteFramebuffer(fb)}
  if(!ok){dispose();throw Error('Real framebuffer unavailable')}
  // Nominal component bits, excluding any device-specific padding of D24.
  return {fb,color,depth,width,height,bytes:width*height*((color?4:0)+(depth?3:0)),dispose};
}

export function randomTexture(g,size,volume){
  const target=volume?g.TEXTURE_3D:g.TEXTURE_2D;
  let seed=0x84653028;
  const data=new Uint8Array(size*size*(volume?size:1));
  for(let i=0;i<data.length;i++){
    seed=Math.imul(seed,1664525)+1013904223|0;
    data[i]=seed>>>24;
  }
  const tex=g.createTexture();
  g.bindTexture(target,tex);
  if(volume)g.texImage3D(target,0,g.R8,size,size,size,0,g.RED,g.UNSIGNED_BYTE,data);
  else g.texImage2D(target,0,g.R8,size,size,0,g.RED,g.UNSIGNED_BYTE,data);
  for(const f of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(target,f,g.LINEAR);
  for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(target,a,g.REPEAT);
  if(volume)g.texParameteri(target,g.TEXTURE_WRAP_R,g.REPEAT);
  g.bindTexture(target,null);
  return {tex,bytes:data.byteLength,dispose(){g.deleteTexture(tex)}};
}
