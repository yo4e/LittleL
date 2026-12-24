const el=id=>document.getElementById(id),canvas=document.querySelector('canvas');
const slider=document.querySelector('input'),msg=document.querySelector('output');
const world=new RangeWorld(recipe),start=world.view,target=start.slice(3),offset=sub(start.slice(0,3),target);
const homeLength=Math.min(15.5,len(offset)*Math.max(1,.62*innerHeight/innerWidth)),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const heading=Math.atan2(offset[0],offset[2]),pitch=Math.asin(offset[1]/len(offset));
let renderer,info,eye,move=null,drag=null,timer,blue=false,last=-100,dirty=true;
let distance=homeLength,yaw=heading,alt=pitch,seconds=0;
function note(text){
  clearTimeout(timer);msg.textContent=text;msg.hidden=false;
  timer=setTimeout(()=>msg.hidden=true,3000);
}
function position(d){distance=Math.max(8,Math.min(85,d));dirty=true}
function paint(){
  const id='mail/post/body';
  world.apply({base:world.revision,ops:[blue?
    {op:'remove',path:'@edit/'+id}:{op:'add',path:'',code:'edit '+id+' tint #297cff'}]});
  blue=!blue;dirty=true;
  el('paint').textContent=blue?'ポストを赤く':'ポストを青く';
  if(!world.at(eye).nodes.some(n=>n.id===id))note('色の変更を記録しました。近くに戻ってみてください。');
}
function display(){
  const w=innerWidth,h=innerHeight,k=Math.min(devicePixelRatio||1,Math.sqrt(1680000/w/h));
  if(canvas.width!==Math.round(w*k))canvas.width=Math.round(w*k);
  if(canvas.height!==Math.round(h*k))canvas.height=Math.round(h*k);
  const r=Math.cos(alt)*distance;
  eye=[target[0]+r*Math.sin(yaw),target[1]+Math.sin(alt)*distance,target[2]+r*Math.cos(yaw)];
  const scene=world.at(eye);
  info=renderer.render(scene,seconds,[...eye,...target]);
  const n=scene.nodes.length,num=x=>x.toLocaleString('en-US');
  el('nodes').textContent=num(n)+' / '+num(world.fullCount);
  document.querySelector('i').style.width=100*n/world.fullCount+'%';
  el('cpu').textContent=num(info.cpuArrays)+' B';el('gpu').textContent=num(info.gpuInstances)+' B';
  el('travel').textContent=distance>30?'近くに戻る':'遠ざかる';
  el('distance').textContent=distance.toFixed(1)+' m';slider.value=distance;
  dirty=false;
}
function frame(ms){
  if(move){
    const p=Math.max(0,Math.min(1,(ms-move.t)/1900)),smooth=p*p*(3-2*p);
    position(move.from+(move.to-move.from)*smooth);
    if(p>=1)move=null;
  }
  if(dirty||(!reduce&&world.scene?.animated&&ms-last>33)){
    if(!reduce&&last>0)seconds+=Math.min(.1,(ms-last)*.001);
    display();last=ms;
  }
  requestAnimationFrame(frame);
}
slider.oninput=()=>{move=null;position(+slider.value)};
el('paint').onclick=paint;
el('travel').onclick=()=>{
  const to=distance>30?homeLength:68;
  yaw=heading;alt=pitch;msg.hidden=true;
  if(reduce)position(to);else move={t:performance.now(),from:distance,to};
};
canvas.onwheel=e=>{e.preventDefault();move=null;position(distance*Math.exp(e.deltaY*(e.deltaMode?.05:.0015)))};
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
canvas.onpointermove=e=>{
  if(!drag)return;
  yaw-=(e.clientX-drag[0])*.006;
  alt=Math.max(.03,Math.min(1.4,alt+(e.clientY-drag[1])*.005));
  drag=[e.clientX,e.clientY];dirty=true;
};
addEventListener('resize',()=>dirty=true);
try{renderer=new Renderer(canvas);display();requestAnimationFrame(frame)}
catch(e){msg.textContent=e.message;msg.hidden=false;throw e}
