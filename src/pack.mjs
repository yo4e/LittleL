// Included in the studio. The exported player carries the renderer and this
// single viewer function, without the editor, sample library or live bridge.
function player(source){
  const canvas=document.querySelector('canvas'),note=document.querySelector('p');
  try{
    const scene=compile(source);
    let renderer=new Renderer(canvas),view,running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    let time=0,last=0,dirty=true;
    const pointers=new Map(),buttons=document.querySelectorAll('button');
    const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
    const sum=(a,b,s)=>a.map((v,i)=>v+b[i]*s);
    function home(){
      const t=scene.settings.view.slice(3),d=sub(scene.settings.view.slice(0,3),t);
      view=[...sum(t,d,clamp(.92*innerHeight/innerWidth,1,2.75)),...t];dirty=true;
    }
    function move(dx,dy,factor,pan=false){
      const t=view.slice(3),e=view.slice(0,3),d=sub(e,t),a=Math.atan2(d[0],d[2])-dx*.006;
      const h=clamp(Math.atan2(d[1],Math.hypot(d[0],d[2]))+dy*.005,-1.54,1.54);
      if(pan){
        const c=camera(e,t),k=len(d)/innerHeight;
        const translate=p=>sum(sum(p,c.r,-dx*k),c.u,dy*k);
        view=[...translate(e),...translate(t)];
      }else{
        const r=clamp(len(d)*factor,.15,220),c=Math.cos(h);
        view=[...sum(t,[Math.sin(a)*c,Math.sin(h),Math.cos(a)*c],r),...t];
      }
      dirty=true;
    }
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
    canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
    canvas.onpointermove=e=>{
      const old=pointers.get(e.pointerId);if(!old)return;
      const p=[e.clientX,e.clientY],q=sub(p,old);pointers.set(e.pointerId,p);
      if(pointers.size>1){
        const b=[...pointers.values()].find(x=>x!==p);
        move(0,0,Math.max(4,len(sub(old,b)))/Math.max(4,len(sub(p,b))));
      }else move(...q,1,e.shiftKey||e.buttons===2);
    };
    canvas.onwheel=e=>{e.preventDefault();move(0,0,Math.exp(clamp(.0015*e.deltaY,-.33,.33)))};
    const play=()=>{buttons[0].textContent=running?'一時停止':'再生'};
    buttons[0].hidden=!scene.animated;
    buttons[0].onclick=()=>{running=!running;play();last=0;dirty=true};
    buttons[1].onclick=home;
    buttons[2].onclick=()=>{renderer.lite=!renderer.lite;buttons[2].textContent=renderer.lite?'標準':'軽量';dirty=true};
    function resize(){
      const s=Math.min(devicePixelRatio,2,Math.sqrt(2100000/(innerWidth*innerHeight)));
      canvas.width=Math.round(innerWidth*s);canvas.height=Math.round(innerHeight*s);
      dirty=true;
    }
    function frame(now){
      if(dirty||running&&scene.animated&&now-last>=31){
        if(last&&running)time+=Math.min(.1,(now-last)*.001);
        renderer.render(scene,time,view);dirty=false;last=now;
      }
      requestAnimationFrame(frame);
    }
    addEventListener('resize',resize);
    canvas.onwebglcontextlost=e=>e.preventDefault();
    canvas.onwebglcontextrestored=()=>{renderer=new Renderer(canvas);dirty=true};
    resize();home();play();requestAnimationFrame(frame);
  }catch(e){note.textContent=e.message}
}

export function pack(core,source){
  const data=JSON.stringify(source).replaceAll('<','\\u003c');
  const html=`<!doctype html><html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Little L · World</title>
<style>body{margin:0;background:#11252d;color:white;overflow:hidden}canvas{width:100vw;height:100dvh;touch-action:none;cursor:grab}nav,p{position:fixed;bottom:18px;right:18px}p{bottom:64px}nav{padding:5px;background:#102e3aca;border-radius:32px}button{font:13px system-ui;color:white;border:0;background:none;padding:10px 14px;cursor:pointer}button:hover{background:#fff2;border-radius:32px}</style>
<canvas></canvas><p></p><nav><button></button><button>視点を戻す</button><button>軽量</button></nav>
<script>"use strict";
${core}
(${player.toString()})(${data});
`;
  return html+'<'+'/script></html>\n';
}
