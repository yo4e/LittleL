function languagePreference(){
  const key='little-l.language',url=new URL(location.href);
  const requested=url.searchParams.get('lang');
  const site=/^https?:$/.test(location.protocol);
  let selected=document.documentElement.lang;
  function save(lang){
    selected=lang;
    if(site)try{localStorage.setItem(key,lang)}catch{}
  }
  if(requested==='en'||requested==='ja')save(requested);
  else if(site)try{selected=localStorage.getItem(key)||selected}catch{}
  function sync(scene,detailed=false,resetView=false){
    if(!site)return;
    const current=new URL(location.href);
    if((resetView||scene&&scene!=='harbor')&&current.searchParams.get('view')==='pier')current.searchParams.delete('view');
    if(scene)detailed?current.searchParams.set('model','detailed'):current.searchParams.delete('model');
    if(scene)scene==='harbor'?current.searchParams.delete('world'):current.searchParams.set('world',scene);
    if(selected==='ja'||current.searchParams.has('lang'))current.searchParams.set('lang',selected);
    if(location.href!==current.href)history.replaceState(history.state,'',current);
  }
  return {lang:selected==='ja'?'ja':'en',save,sync};
}
