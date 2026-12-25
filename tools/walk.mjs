// Optional host for the public site. Keep the measured core, editor and
// world recipes byte-for-byte unchanged. Anchor replacements to unique hooks.
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../studio/site/'+name,import.meta.url),'utf8');
const controller=read('ground.js')+'\n'+read('walk.js');
const css=read('walk.css');

export function walking(html,studio,inject){
  const put=(before,after)=>{html=inject(html,before,after)};
  put('</style>\n<noscript>',`</style>\n<style id="walkCSS">\n${css}</style>\n<noscript>`);
  put('let modes;\n',controller+'\nlet walk,modes;\n');
  if(studio){
    put('  const motion=playing&&world.scene.animated;',`  if(walk.tick(now))redraw=true;
  const motion=playing&&world.scene.animated;`);
    put('  info=modes.render(world.scene,clock,view);',`  if(walk.active)view=walk.view(clock);
  info=modes.render(world.scene,clock,view);`);
    put('    requestAnimationFrame(tick);\n  }catch',`    orbitView=view;
    walk=mountWalk(canvas,{
      scene:()=>world.scene,
      enter(){orbitView=view.slice();pointers.clear();keys.clear();redraw=true},
      exit(){view=orbitView;keys.clear();redraw=true}
    });
    requestAnimationFrame(tick);
  }catch`);
    put('let walk,modes;','let walk,modes,orbitView;');
    put('view=presetView();redraw=true;',`view=presetView();redraw=true;
  if(walk?.active)orbitView=view.slice();`);
    put("$('home').onclick=home;", "$('home').onclick=()=>{walk.exit();home()};");
    put('function openEditor(on){',`function openEditor(on){
  if(on)walk?.exit();`);
    put('  if(name===active&&!alternate&&!flying){loadText();home();return}',`  if(name===active&&!alternate&&!flying){loadText();walk.exit();home();return}`);
  }else{
    put('  const scene=world.at(eye);',`  const first=walk?.active&&walk.view(seconds);
  if(first)eye=first.slice(0,3);
  const scene=world.at(eye);`);
    put('  info=modes.render(scene,seconds,[...eye,...target]);','  info=modes.render(scene,seconds,first||[...eye,...target]);');
    put('  if(move){',`  if(walk.tick(ms))dirty=true;
  if(move){`);
    put('  display();requestAnimationFrame(frame)}',`  display();
  walk=mountWalk(canvas,{
    scene:()=>world.scene,
    enter(){drag=move=null;msg.hidden=true;dirty=true},
    exit(){dirty=true}
  });
  requestAnimationFrame(frame)}`);
  }
  return html;
}

// The online player's self-contained HTML export gets the same controls.
// Serialize the two shared functions once, alongside the existing core.
export function walkingPlayer(html,embedded,inject){
  const put=(before,after)=>{html=inject(html,before,after)};
  const playerCSS=css.split('/* Forest.')[0]+`
body.player #walk,body.player #walkPad,body.player #walkInfo{box-sizing:border-box}
body.player #walk{cursor:pointer;left:18px;top:18px}
body.player:has(#mode) #walk{left:178px}
body.player #walkPad{bottom:18px;left:16px}
body.player.walking:has(#walkPad:not([hidden])) nav{max-width:calc(100% - 154px);justify-content:flex-end}
body.player button{touch-action:manipulation}
@media(max-width:430px){body.player:has(#mode) #walk{left:165px;height:37px}}
`;
  put('</style>\n<canvas></canvas><p>',playerCSS+'</style>\n<canvas></canvas><p>');
  if(embedded){
    put('(${player.toString()})','${walkingGround.toString()}\n${mountWalk.toString()}\n(${player.toString()})');
  }else{
    put('(function player(source){',controller+'\n(function player(source){');
  }
  put('buttons[1].onclick=home;', 'buttons[1].onclick=()=>{walk.exit();home()};');
  put('      if(modes?.lost){requestAnimationFrame(frame);return}',`      if(modes?.lost){requestAnimationFrame(frame);return}
      if(walk.tick(now))dirty=true;`);
  put('(modes||renderer).render(scene,time,view)','(modes||renderer).render(scene,time,walk.active?walk.view(time):view)');
  put('    resize();home();play();requestAnimationFrame(frame);',`    resize();home();play();
    document.body.classList.add('player');
    const walk=mountWalk(canvas,{scene:()=>scene,enter(){pointers.clear();dirty=true},exit(){dirty=true}});
    requestAnimationFrame(frame);`);
  return html;
}
