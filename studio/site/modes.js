// The site and Real exports use the same switch. No scene or camera state lives here.
// WebGL resources belong to just one active renderer, even after repeated switches.
function renderModes(canvas,current,install){
  const root=document.documentElement,embedded=!!window.LittleLReal;
  const group=document.createElement('div');
  group.id='mode';
  group.setAttribute('role','group');
  group.innerHTML='<button type="button" data-render="classic">Classic</button>'+
    '<button type="button" data-render="real"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M8.5 1Q9 8 16 8.5Q9 9 8.5 16Q8 9 1 8.5Q8 8 8.5 1Z M14 0Q14 3 17 3Q14 3 14 6Q14 3 11 3Q14 3 14 0Z"/></svg>Real</button>'+
    '<span role="status"></span>';
  const [classic,real,note]=group.children;
  canvas.parentElement.append(group);
  let selected=false,loading=false,lost=false,failed=false,task,serial=0,timer;
  function labels(){
    const ja=root.lang==='ja';
    group.setAttribute('aria-label',ja?'描画エンジン':'Renderer');
    classic.title=ja?'Classic · 標準描画':'Classic · Original rendering';
    real.title=ja?'Real · 高精細描画':'Real · Detailed rendering';
    const msg=lost?['Restoring graphics…','描画の復帰を待っています…']:
      loading?['Loading Real…','Real を読み込み中…']:
      failed?['Real unavailable. Using Classic.','Real を使えないため Classic で表示しています。']:null;
    note.textContent=msg?msg[+ja]:'';
  }
  function update(){
    root.dataset.render=selected?'real':'classic';
    classic.setAttribute('aria-pressed',!selected);
    real.setAttribute('aria-pressed',selected);
    real.setAttribute('aria-busy',loading);
    classic.disabled=lost;real.disabled=lost||loading;
    labels();
    if(embedded||lost)return;
    function link(href){
      const u=new URL(href);
      if(selected||loading)u.searchParams.set('render','real');
      else u.searchParams.delete('render');
      return u.href;
    }
    for(const a of document.querySelectorAll('#tabs a'))a.href=link(a.href);
    const url=link(location.href);
    if(url!==location.href&&/^https?:$/.test(location.protocol))history.replaceState(history.state,'',url);
  }
  function load(){
    if(window.LittleLReal)return Promise.resolve();
    if(embedded)return Promise.reject(Error('Missing embedded Real renderer'));
    return task??=new Promise((ok,fail)=>{
      const s=document.createElement('script');
      const timeout=setTimeout(()=>done(false),20000);
      function done(success){
        s.onload=s.onerror=null;clearTimeout(timeout);s.remove();
        if(success&&window.LittleLReal)ok();
        else fail(Error('Failed to load Real renderer'));
      }
      s.src='real.js';s.onload=()=>done(true);s.onerror=()=>done(false);
      document.head.append(s);
    }).finally(()=>{task=null});
  }
  function swap(useReal,restoring=false){
    const prev=current(),next=new (useReal?window.LittleLReal:Renderer)(canvas);
    next.lite=prev.lite;
    if(!restoring)prev.dispose();
    selected=useReal;install(next);
  }
  function fallback(error){
    console.warn('Little L · Real',error);
    if(selected)swap(false);
    loading=false;failed=true;update();
    clearTimeout(timer);timer=setTimeout(()=>{failed=false;labels()},4500);
  }
  async function choose(useReal){
    const request=++serial;
    failed=false;loading=useReal&&!selected;update();
    if(selected===useReal)return;
    if(useReal){
      try{await load()}
      catch(error){if(serial===request)fallback(error);return}
    }
    if(request!==serial||lost)return;
    try{swap(useReal);loading=false;update()}
    catch(error){fallback(error)}
  }
  classic.onclick=()=>choose(false);real.onclick=()=>choose(true);
  new MutationObserver(labels).observe(root,{attributes:true,attributeFilter:['lang']});
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;serial++;update();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    const resume=selected||loading;
    lost=false;swap(false,true);choose(resume);
  });
  choose(embedded||new URL(location.href).searchParams.get('render')==='real');
  return {
    get lost(){return lost},
    get real(){return selected},
    get loading(){return loading},
    render(...args){
      try{return current().render(...args)}
      catch(error){
        if(!selected)throw error;
        fallback(error);return current().render(...args);
      }
    }
  };
}
