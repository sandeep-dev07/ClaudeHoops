(() => {
  const key='__unofficialHoopsController';
  if(globalThis[key]){globalThis[key].dispose();delete globalThis[key];return 'off';}
  const {Game}=globalThis.HoopsPhysics,{render}=globalThis.HoopsArt;
  const host=document.createElement('div');
  host.style.cssText='position:fixed;z-index:2147482000;pointer-events:none;display:none;contain:layout style;overflow:visible;';
  const shadow=host.attachShadow({mode:'closed'});
  const canvas=document.createElement('canvas');
  canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none;';
  const hit=document.createElement('button');
  hit.type='button';hit.setAttribute('aria-label','Left and right arrows to dribble; down to crouch; up to shoot; hold and release Space for shot power; click or drag to aim.');
  hit.style.cssText='position:absolute;pointer-events:auto;touch-action:none;cursor:grab;background:transparent;border:0;padding:0;color:transparent;outline-offset:2px;border-radius:8px;';
  shadow.append(canvas,hit);document.documentElement.append(host);
  const ctx=canvas.getContext('2d');
  let game=null,anchor=null,lastSearch=-Infinity,lastTime=0,raf=0,drag=null,disposed=false,dpr=1;
  const movementKeys=new Set();
  const valid=e=>{if(!e||!e.isConnected)return false;const r=e.getBoundingClientRect();return r.width>100&&r.height>12&&r.bottom>0&&r.top<innerHeight;};
  function findAnchor(){
    const editables=[...document.querySelectorAll('[contenteditable="true"],textarea,[role="textbox"]')].filter(valid);
    const candidates=editables.filter(e=>{const r=e.getBoundingClientRect();return r.width>=140&&r.bottom>innerHeight*.40;});
    candidates.sort((a,b)=>b.getBoundingClientRect().bottom-a.getBoundingClientRect().bottom);
    let e=candidates[0];if(!e)return null;
    const base=e.getBoundingClientRect();let best=e;
    // The composer shell is usually the closest wide rounded ancestor enclosing the editor.
    for(let i=0;i<7&&e.parentElement;i++){
      e=e.parentElement;const r=e.getBoundingClientRect();const s=getComputedStyle(e);
      if(r.width>Math.min(innerWidth*.94,1120)||r.height>Math.max(320,base.height+180))break;
      if(r.width>=base.width&&r.bottom>=base.bottom&&parseFloat(s.borderTopLeftRadius)>=8){best=e;break;}
      if(e.tagName==='FORM'){best=e;break;}
    }
    return best;
  }
  function layout(now){
    if(!valid(anchor)||now-lastSearch>750){anchor=findAnchor();lastSearch=now;}
    if(!anchor){host.style.display='none';return false;}
    const r=anchor.getBoundingClientRect(),w=Math.min(r.width,760),h=Math.min(236,Math.max(130,r.top-4));
    if(w<210||r.top<125){host.style.display='none';return false;}
    host.style.display='block';host.style.width=w+'px';host.style.height=h+'px';
    host.style.left=(r.left+(r.width-w)/2)+'px';host.style.top=(r.top-h+1)+'px';
    const ratio=Math.min(3,devicePixelRatio||1);
    if(!game||Math.abs(game.w-w)>.1||Math.abs(game.h-h)>.1||ratio!==dpr){
      dpr=ratio;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
      if(!game)game=new Game(w,h);else game.resize(w,h);
    }
    return true;
  }
  function frame(now){
    if(disposed)return;
    if(game){game.setMove((movementKeys.has('ArrowRight')?1:0)-(movementKeys.has('ArrowLeft')?1:0));game.setCrouch(movementKeys.has('ArrowDown'));}
    const dt=Math.min(.05,(now-lastTime)/1000||0);lastTime=now;
    if(layout(now)){
      // Substeps prevent a fast-moving ball tunneling through the rim.
      let rem=dt;while(rem>0){const step=Math.min(rem,1/180);game.step(step);rem-=step;}
      render(ctx,game);
      const on=game.phase==='ready'||game.phase==='aim';
      hit.style.display=on?'block':'none';hit.style.left=(game.pet.x-28)+'px';hit.style.top=(game.floor-82)+'px';hit.style.width='65px';hit.style.height='85px';
      hit.style.cursor=drag?'grabbing':'grab';
    }
    raf=requestAnimationFrame(frame);
  }
  hit.addEventListener('pointerdown',e=>{
    if(e.button!==0||!game?.startAim())return;
    e.preventDefault();hit.focus({preventScroll:true});movementKeys.clear();drag={id:e.pointerId,x:e.clientX,y:e.clientY};hit.setPointerCapture(e.pointerId);
  });
  hit.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)game.updateAim(e.clientX-drag.x,e.clientY-drag.y);});
  hit.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;game.updateAim(e.clientX-drag.x,e.clientY-drag.y);game.shoot();drag=null;});
  hit.addEventListener('pointercancel',()=>{drag=null;game?.cancelAim();});
  hit.addEventListener('lostpointercapture',()=>{if(drag){drag=null;game?.cancelAim();}});

  function stopMoving(){movementKeys.clear();game?.setMove(0);game?.setCrouch(false);if(game?.charge!==null&&game?.charge!==undefined)game.cancelAim();}
  function editing(e){
    const el=e.composedPath()[0];
    return el!==hit && el instanceof Element && !!el.closest('input,textarea,select,button,[contenteditable="true"],[role="textbox"],[role="combobox"]');
  }
  function keyDown(e){
    const key=e.code==='Space'?' ':e.key;
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing||editing(e)||!game||host.style.display==='none')return;
    if(key==='Escape'&&game.phase==='aim'){e.preventDefault();drag=null;game.cancelAim();return;}
    if(['ArrowLeft','ArrowRight','ArrowDown'].includes(key)&&game.phase==='ready'){
      e.preventDefault();movementKeys.add(key);return;
    }
    if(key==='ArrowUp'||key==='Enter'){
      if(key==='Enter'&&document.activeElement!==host)return;
      if(game.phase==='ready'){e.preventDefault();if(!e.repeat){movementKeys.clear();game.quickShot();}}
      return;
    }
    if(key===' '&&(game.phase==='ready'||game.charge!==null)){
      e.preventDefault();
      if(!e.repeat&&game.phase==='ready'){movementKeys.clear();game.startCharge();}
    }
  }
  function keyUp(e){
    const key=e.code==='Space'?' ':e.key;movementKeys.delete(key);
    if(key===' '&&game?.phase==='aim'&&game.charge!==null){e.preventDefault();if(editing(e))game.cancelAim();else game.shoot();}
  }
  document.addEventListener('keydown',keyDown,true);
  document.addEventListener('keyup',keyUp,true);
  window.addEventListener('blur',stopMoving);
  document.addEventListener('focusin',stopMoving);
  globalThis[key]={dispose(){disposed=true;stopMoving();cancelAnimationFrame(raf);document.removeEventListener('keydown',keyDown,true);document.removeEventListener('keyup',keyUp,true);window.removeEventListener('blur',stopMoving);document.removeEventListener('focusin',stopMoving);host.remove();},get game(){return game;}};
  const attached=layout(performance.now());raf=requestAnimationFrame(frame);
  return attached?'on':'waiting';
})();


