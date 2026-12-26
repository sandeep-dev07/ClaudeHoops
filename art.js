(() => {
  const {clamp}=globalThis.HoopsPhysics;
  const TAU=Math.PI*2;
  function path(c,xy,fill,stroke='#713e31',lw=.8){c.beginPath();xy.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
  function round(c,x,y,w,h,r,fill,stroke='#784232',lw=.8){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
  function gradient(c,x,y,x2,y2,stops){const g=c.createLinearGradient(x,y,x2,y2);stops.forEach(([p,color])=>g.addColorStop(p,color));return g;}
  function oval(c,x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();}
  function line(c,pts,color,w=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke();}
  function shadow(c,x,y,w,h){c.save();c.translate(x,y);c.scale(1,h/w);const g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,'rgba(0,0,0,.42)');g.addColorStop(1,'rgba(0,0,0,0)');oval(c,0,0,w,w,g);c.restore();}
  function joint(c,a,b,width,shade=0){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);c.save();c.translate(...a);c.rotate(Math.atan2(dy,dx)-Math.PI/2);
    const fill=gradient(c,-width/2,0,width/2,0,[[0,shade?'#9d4835':'#a8543b'],[.25,'#d7835e'],[.67,'#e69b72'],[1,'#ac593f']]);
    round(c,-width/2,-2,width,len+4,2.6,fill,'#713b2b',.65);
    line(c,[[-width/2+1,0],[-width/2+1,len-1]],'#f2b08a',.65);
    c.restore();
  }
  function body(c,x,y,w,h,r,depth){
    path(c,[[x+w-2,y+1],[x+w+depth,y+4],[x+w+depth,y+h-4],[x+w-2,y+h]],gradient(c,x+w,y,x+w+depth,y,[[0,'#b75b40'],[1,'#89412e']]));
    path(c,[[x+2,y+1],[x+depth,y-3],[x+w+depth,y+1],[x+w-2,y+3]],'#f0a980');
    const g=gradient(c,x,y,x+w,y+h,[[0,'#f0a17b'],[.36,'#df845d'],[1,'#ba6044']]);
    round(c,x,y,w,h,r,g,'#713d2f',.8);
    line(c,[[x+2,y+h-4],[x+2,y+4],[x+5,y+2],[x+w-4,y+2]],'#f8b893',.7);
    // tiny clay surface speckles, anchored to the body so they never flicker
    for(let i=0;i<42;i++){let px=x+3+((i*17.37)%(w-6)),py=y+3+((i*11.49)%(h-6));oval(c,px,py,.26,.22,i%3===0?'rgba(255,225,184,.20)':'rgba(105,49,30,.15)');}
  }
  function pet(c,g){
    const p=g.pet,f=p.facing,walking=g.phase==='fetch'||g.phase==='return'||p.moving,pickup=g.phase==='pickup';
    const stride=Math.sin(p.walk)*p.gait, bounce=Math.abs(stride)*1.8+Math.sin(g.t*2.6)*.35;
    const dip=pickup?Math.sin(clamp(g.age/.62,0,1)*Math.PI):p.crouch*.76;
    const wind=g.phase==='windup'?clamp(g.age/.38,0,1):0;
    const flight=g.phase==='flight'&&g.age<.42?Math.sin(g.age/.42*Math.PI):0;
    const lift=g.jumpHeight();
    shadow(c,p.x,g.floor+1,23-lift*.25,3);
    c.save();c.translate(p.x,g.floor-lift-bounce);c.scale(f,1);
    const shift=dip*5+p.lean*12, hipY=-19+dip*8, bodyY=-44+dip*10, headY=-69+dip*14;
    // legs, separately jointed
    for(const [side,phase] of [[-1,1],[1,-1]]){
      const sx=side*7+shift,kx=sx+stride*phase*4+dip*4,fx=side*7+stride*phase*9;
      const fy=-3-Math.max(0,stride*phase)*6;
      joint(c,[sx,hipY],[kx,(hipY+fy)/2],8,side<0?1:0);
      joint(c,[kx,(hipY+fy)/2],[fx,fy-2],7.6);
      round(c,fx-4,fy-3,12,5.4,1.4,gradient(c,fx,fy-3,fx,fy+3,[[0,'#eaa17b'],[1,'#a64f37']]),'#743b2d',.8);
    }
    // rear arm
    const rearShoulder=[-13+shift,bodyY+6],rearElbow=[-19+shift-stride*4,bodyY+15],rearHand=(g.phase==='aim'||g.phase==='windup')?[1+shift,bodyY+14-wind*17]:[-18+shift-stride*7,bodyY+25];
    joint(c,rearShoulder,rearElbow,7,1);joint(c,rearElbow,rearHand,6.5,1);
    oval(c,...rearHand,3.7,4,'#c66d4c');
    body(c,-13+shift,bodyY,26,26,3.5,3);
    // original pet's chest medallion, softly embossed
    oval(c,shift,bodyY+13,9.2,9.2,'#a85b45');
    oval(c,shift,bodyY+12.5,8.2,8.2,'#f6ddbf');
    for(let i=0;i<11;i++){let a=i*TAU/11;line(c,[[shift+Math.cos(a)*1.8,bodyY+12.5+Math.sin(a)*1.8],[shift+Math.cos(a)*6.3,bodyY+12.5+Math.sin(a)*6.3]],'#cc7755',1.25);}
    // head, neck, tilt while retrieving
    round(c,-4+shift,bodyY-4,8,6,1.5,'#ae6047');
    c.save();c.translate(shift,headY+12);c.rotate(dip*.23-wind*.10+p.lean*.4+Math.sin(g.t*2)*.025);
    body(c,-19,-12,38,25,4,4);
    const blink=(g.t%4.7)>4.56, delighted=g.scored&&g.phase!=='ready';
    for(const ex of [-9,8]){
      round(c,ex-2.6,-3,5.3,blink?1:6,1.2,'#3d2924',null);
      if(!blink)round(c,ex-.8,-2,1.5,1.4,.5,'#ffebce',null);
    }
    c.beginPath();c.moveTo(-3.7,5);c.quadraticCurveTo(1,delighted?12:9,5.7,5);if(delighted){c.closePath();c.fillStyle='#563126';c.fill();}else{c.strokeStyle='#563126';c.lineWidth=1.2;c.stroke();}
    c.restore();
    // front arm follows the held ball and raises it for the shot
    const shoulder=[13+shift,bodyY+6];
    let hand=[20+shift,bodyY+13];
    if(g.phase==='ready'||g.phase==='aim'||g.phase==='return'||g.phase==='windup'||pickup){
      const h=g.hand();hand=[(h.x-p.x)*f-3,h.y-(g.floor-lift-bounce)];
    }else if(g.phase==='flight'&&g.age<.42){hand=[23,-56-flight*7];}
    else if(walking)hand=[18+stride*7,bodyY+25];
    const elbow=[(shoulder[0]+hand[0])/2+3,(shoulder[1]+hand[1])/2+4];
    joint(c,shoulder,elbow,7.5);joint(c,elbow,hand,6.8);
    round(c,hand[0]-3.6,hand[1]-3.6,7.5,7.5,2.7,'#e38d65','#743b2d',.65);
    line(c,[[hand[0]+1,hand[1]-2],[hand[0]+1,hand[1]+1.5]],'#a95940',.65);
    c.restore();
  }
  function hoop(c,g,front=false){
    const {x,y}=g.hoop, floor=g.floor, pole=x+19, net=g.net;
    if(!front){
      shadow(c,pole,floor,19,3);
      oval(c,pole,floor-2,13,3.4,'#715240');
      oval(c,pole,floor-3.5,12,3.2,'#b1987b');
      round(c,pole-2.7,y-19,5.4,floor-y+16,2.2,gradient(c,pole-3,0,pole+3,0,[[0,'#8a7360'],[.45,'#d0bea1'],[1,'#79624e']]),'#705844',.6);
      path(c,[[x-3,y-45],[x+29,y-40],[x+29,y+4],[x-3,y-1]],'#80624e');
      path(c,[[x-5,y-46],[x+26,y-41],[x+26,y+2],[x-5,y-3]],gradient(c,x-5,y-46,x+26,y+2,[[0,'#fff2d9'],[1,'#c4ad8e']]),'#654c3e',1.3);
      path(c,[[x-1,y-41],[x+22,y-37],[x+22,y-3],[x-1,y-7]],'#f8e7cb','#b6a087',.7);
      line(c,[[x+2,y-28],[x+17,y-26],[x+17,y-10],[x+2,y-12],[x+2,y-28]],'#bb7458',1.7);
      // back half of the rim
      c.beginPath();c.ellipse(x,y,15,4,0,Math.PI,TAU);c.strokeStyle='#8c4c31';c.lineWidth=3;c.stroke();
    }else{
      const sway=Math.sin(g.t*19)*net*5,stretch=net*3.5;
      for(let i=0;i<=8;i++){
        const a=i/8,top=x-13+a*26,bottom=x-7+a*14+sway;
        line(c,[[top,y+1],[bottom+3,y+18+stretch]],'#c5b69e',.65);
        line(c,[[top,y+1],[bottom-3,y+18+stretch]],'#a99a85',.65);
      }
      c.beginPath();c.ellipse(x+sway,y+18+stretch,7,2,0,0,Math.PI);c.strokeStyle='#b4a58b';c.lineWidth=.85;c.stroke();
      c.beginPath();c.ellipse(x,y,15,4,0,0,Math.PI);c.strokeStyle='#dd8e62';c.lineWidth=2.6;c.stroke();
      c.beginPath();c.ellipse(x,y-.7,15,3,0,0,Math.PI);c.strokeStyle='#8d4932';c.lineWidth=.75;c.stroke();
    }
  }
  function ball(c,b,r,floor){
    if(b.y<floor-r-1)shadow(c,b.x,floor,Math.max(5,12-(floor-b.y)/23),2);
    c.save();c.translate(b.x,b.y);c.rotate(b.spin);
    const gr=c.createRadialGradient(-r*.4,-r*.55,r*.12,0,0,r);gr.addColorStop(0,'#ffc184');gr.addColorStop(.5,'#e59150');gr.addColorStop(1,'#aa4f31');
    c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=gr;c.fill();c.strokeStyle='#68382a';c.lineWidth=.8;c.stroke();c.clip();
    line(c,[[-r,0],[r,0]],'#77432c',.8);line(c,[[0,-r],[0,r]],'#77432c',.8);
    for(let s of [-1,1]){c.beginPath();c.moveTo(s*r*.70,-r);c.bezierCurveTo(-s*r*.20,-r*.25,-s*r*.20,r*.25,s*r*.70,r);c.strokeStyle='#77432c';c.lineWidth=.8;c.stroke();}
    for(let i=0;i<32;i++){let a=i*2.39996,d=r*Math.sqrt(i/32)*.92;oval(c,Math.cos(a)*d,Math.sin(a)*d,.25,.25,'#9f502c55');}
    c.restore();
  }
  function render(c,g){
    c.clearRect(0,0,g.w,g.h);
    hoop(c,g);
    const dots=g.trajectory();
    dots.forEach((p,i)=>oval(c,p.x,p.y,1.1,1.1,'rgba(207,151,112,'+(0.65*(1-i/(dots.length+3)))+')'));
    pet(c,g);ball(c,g.ball,g.r,g.floor);hoop(c,g,true);
  }
  globalThis.HoopsArt={render,pet,ball,hoop};
})();


