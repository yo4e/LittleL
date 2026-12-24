import {World,compile,parse} from './language.mjs';

// An optional host for a normal Little L file. Keep the recipe and the
// positions of static roots. Never keep the expanded World as an undo cache.
export class RangeWorld {
  constructor(source){this._index(new World(source))}
  snapshot(){return {revision:this.revision,source:this.source}}
  apply(change){
    const next=new World(this.source);
    next.revision=this.revision;
    next.apply(change);
    this._index(next);
    return this.snapshot();
  }
  _index(world){
    const {items}=parse(world.source),roots=new Map();
    for(const node of world.scene.nodes){
      if(node.parent!==-1||!node.near||node.bob)continue;
      const {start,end}=items.get(node.id);
      roots.set(node.id,{p:(node.at||[0,0,0]).map(Math.fround),
        d:node.near[0],blocks:[[start,end]],warm:false});
    }
    // Keep overrides in the master recipe. Omit them alongside their target,
    // including targets such as trees[1]/leaf, only in the render copy.
    for(const row of items.values())if(row.kind==='edit'){
      roots.get(row.target.split(/[\[/]/,1)[0])?.blocks.push([row.start,row.end]);
    }
    this.roots=[...roots.values()];
    this.source=world.source;this.revision=world.revision;
    this.view=world.scene.settings.view;this.fullCount=world.scene.nodes.length;
    this.scene=null;
  }
  // Batch still masks geometry exactly at near. Keep it warm until 10% farther
  // out, so a small movement back over the boundary doesn't trigger a rebuild.
  at(eye){
    let changed=false;
    for(const r of this.roots){
      const d=r.d*(r.warm?1.1:1),p=r.p;
      const warm=(p[0]-eye[0])**2+(p[1]-eye[1])**2+(p[2]-eye[2])**2<=d*d;
      if(warm!==r.warm){r.warm=warm;changed=true}
    }
    if(!this.scene||changed){
      const lines=this.source.replace(/\r\n?/g,'\n').split('\n');
      for(const r of this.roots)if(!r.warm){
        for(const [i,j] of r.blocks)lines.fill('',i,j+1);
      }
      this.scene=compile(lines.join('\n'));
    }
    return this.scene;
  }
}
