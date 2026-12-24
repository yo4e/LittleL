// The two sources are separate documents, both using the Little L 1 grammar.
// Keep the order of the two optional patches: their textual results differ
// even when they render the same thing. Undo restores the exact source.
function islandCatalog(original,detailed,patches,WorldType){
  const registry=new Map(),families={};
  function apply(source,patch){
    const copy=new WorldType(source);
    copy.apply(patch);
    return copy.source;
  }
  function family(model){
    if(families[model])return families[model];
    const day=model==='detailed'?detailed:original;
    const night=apply(day,patches.change),balloon=apply(day,patches.flight);
    const scenes={day,night,balloon,nightBalloon:apply(night,patches.flight),
      balloonNight:apply(balloon,patches.change)};
    for(const [key,text] of Object.entries(scenes)){
      registry.set(text,{model,key,night:key!=='day'&&key!=='balloon',
        flying:key!=='day'&&key!=='night'});
    }
    return families[model]=scenes;
  }
  function identify(source){
    if(!registry.has(source)){
      if(!families.original)family('original');
      if(!registry.has(source)&&!families.detailed)family('detailed');
    }
    return registry.get(source);
  }
  return {family,identify};
}
