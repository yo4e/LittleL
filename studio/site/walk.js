// First-person camera shared by the forest and the editor. Keep simulation time
// separate: a paused world is still walkable. No mouse lock or device sensors.
function mountWalk(canvas,host){
  const body=document.body,root=document.documentElement;
  function make(tag,id,html){
    const el=document.createElement(tag);el.id=id;el.innerHTML=html;
    canvas.parentElement.append(el);return el;
  }
  const toggle=make('button','walk','<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="14" cy="4" r="2"/><path d="m5 13 2-4 5-2 4 5 4 1M12 7l-2 7 5 3 1 5m-6-8-2 5-4 2"/></svg><span></span>');
  const info=make('div','walkInfo',''),pad=make('div','walkPad','<i></i>');
  info.hidden=pad.hidden=true;info.setAttribute('role','status');pad.setAttribute('aria-hidden','true');
  const keys=new Set(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
  let field,source,feet,last=0,dirty=false,timer,drag,stick,axisX=0,axisY=0;
  let elevation=0,stride=0,bounce=0;
  function labels(){
    const ja=root.lang==='ja',active=!!feet;
    toggle.setAttribute('aria-pressed',active);
    toggle.lastChild.textContent=active?(ja?'俯瞰':'Orbit'):(ja?'歩く':'Walk');
    const help=touch?(ja?'左のスティックで歩く · 画面をドラッグして見回す':'Left stick to walk · Drag to look'):
      (ja?'WASD で歩く · ドラッグで見回す · Shift で早歩き · Esc で戻る':'WASD to walk · Drag to look · Shift to run · Esc to return');
    toggle.title=active?(ja?'元の視点に戻る':'Return to the previous view'):help;
    pad.hidden=!active||!touch;
    if(active){
      info.textContent=help;
      canvas.setAttribute('aria-describedby','walkInfo');
    }else canvas.removeAttribute('aria-describedby');
  }
  function flash(message){
    clearTimeout(timer);info.textContent=message;info.hidden=false;
    timer=setTimeout(()=>info.hidden=true,4300);
  }
  function sync(){
    body.classList.toggle('walking',!!feet);
    labels();
    function link(href){
      const url=new URL(href);
      if(feet)url.searchParams.set('walk','1');else url.searchParams.delete('walk');
      return url.href;
    }
    for(const a of document.querySelectorAll('#tabs a'))a.href=link(a.href);
    if(/^https?:$/.test(location.protocol)&&link(location.href)!==location.href)
      history.replaceState(history.state,'',link(location.href));
  }
  function center(){
    stick=null;axisX=axisY=0;pad.firstChild.style.transform='';
  }
  function stop(){keys.clear();drag=null;center();last=0}
  function exit(){
    if(!feet)return;
    stop();feet=source=field=null;info.hidden=true;
    sync();host.exit();
  }
  function rebuild(scene){
    const old=field;
    source=scene;field=walkingGround(scene);
    if(feet&&old.kind===field.kind){
      const y=field.floor(feet.x,feet.z,feet.y);
      if(y!==null){feet.y=y;dirty=true;return true}
    }
    if(!field.start){
      exit();field=source=null;
      flash(root.lang==='ja'?'歩ける足場が見つかりません。':'No walkable surface found.');
      return false;
    }
    feet={...field.start};elevation=feet.y;stride=bounce=0;dirty=true;
    stop();return true;
  }
  function enter(){
    if(feet||body.classList.contains('edit'))return;
    const scene=host.scene();
    if(!scene||!rebuild(scene))return;
    host.enter();sync();flash(info.textContent);
  }
  toggle.onclick=()=>feet?exit():enter();
  new MutationObserver(labels).observe(root,{attributes:true,attributeFilter:['lang']});
  const keyboard=['w','a','s','d','q','e','shift','arrowup','arrowdown','arrowleft','arrowright','pageup','pagedown'];
  function suspended(){
    return document.hidden||document.querySelector('dialog[open]')||body.classList.contains('edit');
  }
  addEventListener('keydown',e=>{
    if(!feet||suspended()||e.altKey||e.metaKey||e.ctrlKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    const k=e.key.toLowerCase();
    if(k==='escape'){exit();return}
    if(!keyboard.includes(k))return;
    e.preventDefault();e.stopImmediatePropagation();keys.add(k);
  },true);
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  canvas.addEventListener('webglcontextlost',stop);
  function look(dx,dy){
    feet.yaw+=dx;feet.pitch=Math.max(-1.4,Math.min(1.36,feet.pitch+dy));dirty=true;
  }
  function steer(e){
    const rect=pad.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
    const len=Math.hypot(x,y),k=Math.max(0,Math.min(1,(len-5)/36))/(len||1);
    axisX=x*k;axisY=-y*k;
    pad.firstChild.style.transform='translate('+axisX*29+'px,'+(-axisY*29)+'px)';
  }
  pad.onpointerdown=e=>{
    if(!feet||stick!=null)return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);stick=e.pointerId;steer(e);
  };
  pad.onpointermove=e=>{if(e.pointerId===stick)steer(e)};
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===stick)center()};
  // Leave the existing orbit, zoom and editor handlers untouched outside Walk.
  canvas.addEventListener('pointerdown',e=>{
    if(!feet)return;
    e.stopImmediatePropagation();
    if(e.pointerType==='touch'&&!touch){touch=true;labels()}
    if(drag||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(!feet)return;
    e.stopImmediatePropagation();
    if(e.pointerId!==drag?.id)return;
    const gain=2.3/Math.max(440,Math.min(canvas.clientWidth,canvas.clientHeight));
    look((drag.x-e.clientX)*gain,(e.clientY-drag.y)*gain);
    drag.x=e.clientX;drag.y=e.clientY;
  },true);
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(ev,e=>{if(e.pointerId===drag?.id)drag=null},true);
  canvas.addEventListener('wheel',e=>{if(feet){e.preventDefault();e.stopImmediatePropagation()}},{capture:true,passive:false});
  function advance(dx,dz){
    const steps=Math.ceil(Math.hypot(dx,dz)/(.035*field.height));
    let moved=0;
    for(let i=0;i<steps;i++){
      const {x,y,z}=feet,nx=x+dx/steps,nz=z+dz/steps;
      const next=field.floor(nx,nz,y);
      if(next!==null){feet.x=nx;feet.y=next;feet.z=nz}
      else{
        const alongX=field.floor(nx,z,y);
        if(alongX!==null){feet.x=nx;feet.y=alongX}
        const alongZ=field.floor(feet.x,nz,feet.y);
        if(alongZ!==null){feet.z=nz;feet.y=alongZ}
      }
      moved+=Math.hypot(feet.x-x,feet.z-z);
    }
    return moved;
  }
  function tick(now){
    if(!feet)return false;
    const scene=host.scene();
    if(scene&&scene!==source&&!rebuild(scene))return false;
    if(suspended()){stop();return false}
    const dt=last?Math.min(.08,(now-last)/1000):0;
    last=now;
    const down=(...codes)=>+codes.some(k=>keys.has(k));
    const turn=down('arrowright')-down('arrowleft'),tilt=down('e','pageup')-down('q','pagedown');
    if(turn||tilt)look(turn*1.6*dt,tilt*1.2*dt);
    const f=down('w','arrowup')-down('s','arrowdown')+axisY,r=down('d')-down('a')+axisX;
    const scale=field.height/1.57;
    let moved=0;
    if((f||r)&&dt>0){
      const speed=(down('shift')?3.45:1.81)*scale*dt/Math.max(1,Math.hypot(f,r));
      const s=Math.sin(feet.yaw),c=Math.cos(feet.yaw);
      moved=advance((s*f+c*r)*speed,(-c*f+s*r)*speed);
      stride+=moved/scale;
    }
    const follow=1-Math.exp(-dt*21),before=elevation+bounce;
    elevation+=follow*(feet.y-elevation);
    bounce+=follow*((moved&&!reduce.matches?.017*scale*Math.sin(stride*2*Math.PI/.78):0)-bounce);
    const changed=dirty||moved>0||Math.abs(before-elevation-bounce)>.00001;
    dirty=false;return changed;
  }
  function view(time){
    const {x,z,yaw,pitch}=feet,k=Math.cos(pitch),b=field.bob;
    const y=elevation+field.height+bounce+(b?b[0]*Math.sin(time*2*Math.PI/b[1]):0);
    return [x,y,z,x+k*Math.sin(yaw),y+Math.sin(pitch),z-k*Math.cos(yaw)];
  }
  labels();
  if(new URL(location.href).searchParams.get('walk')==='1')enter();
  return {get active(){return !!feet},tick,view,exit,stop};
}
