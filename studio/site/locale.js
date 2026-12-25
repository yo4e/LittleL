// Only the initial chrome is bound. No user code, filenames or editor content
// is inspected or translated. Language changes never recreate the world.
function siteLocale(messages) {
  const button=document.getElementById('lang');
  const pref=languagePreference();
  let lang=pref.lang;
  const ja=new Map(Object.entries(messages).map(([key,value])=>[value,key]));
  const fixed=[],live=new Map();
  const strings=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
  while(strings.nextNode()){
    const node=strings.currentNode;
    if(node.parentElement.closest('script,style,pre,textarea,noscript'))continue;
    const original=node.data,english=original.trim();
    if(ja.has(english))fixed.push(()=>node.data=lang==='en'?original:original.replace(english,ja.get(english)));
  }
  for(const element of document.querySelectorAll('[title],[aria-label],meta[name="description"]')){
    for(const attr of ['title','aria-label','content']){
      const english=element.getAttribute(attr);
      if(ja.has(english))fixed.push(()=>{
        const value=lang==='en'?english:ja.get(english);
        element.setAttribute(attr,value);
        if(attr==='title'&&element.dataset.icon)element.setAttribute('aria-label',value);
      });
    }
  }
  function text(s){
    if(lang==='ja')return s;
    if(Object.hasOwn(messages,s))return messages[s];
    if(/^反映しました/.test(s))return s.replace('反映しました　rev ','Applied · rev ');
    if(/^\d+ 件の差分/.test(s))return s.replace(/(\d+).*/,'Applied $1 edits.');
    if(/^(未反映の下書き|反映済みの世界)を /.test(s))return s.replace(/^(未反映の下書き|反映済みの世界)を (\.[a-z]+) に書き出しました。 /,
      (_,what,ext)=>(what==='未反映の下書き'?'Draft':'World')+' saved as '+ext+' · ');
    return typeof englishError==='function'?englishError(s):s;
  }
  function write(node,s){
    live.set(node,s);
    node.textContent=text(s);
  }
  function update(){
    document.documentElement.lang=lang;
    for(const render of fixed)render();
    for(const [node,s] of live)node.textContent=text(s);
    const english=lang==='en';
    button.querySelector('span').textContent=english?'日本語':'English';
    button.lang=english?'ja':'en';
    button.setAttribute('aria-label',english?'日本語に切り替える':'Switch to English');
    button.title=button.getAttribute('aria-label');
    for(const link of document.querySelectorAll('#tabs a, #painterlyLink')){
      const url=new URL(link.href);
      url.searchParams.set('lang',lang);
      link.href=url.href;
    }
    pref.sync();
  }
  const api={text,write,syncURL:pref.sync,get english(){return lang==='en'}};
  button.onclick=()=>{
    lang=lang==='en'?'ja':'en';
    pref.save(lang);update();api.refresh?.();
  };
  update();
  return api;
}
