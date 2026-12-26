(() => {
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const approach=(x,y,d)=>x<y?Math.min(x+d,y):Math.max(x-d,y);
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  class Game {
    constructor(w=560,h=234) {
      this.w=w;this.h=h;this.floor=h-5;this.g=720;this.r=9.5;this.t=0;this.phase='ready';this.age=0;
      this.hoop={x:w-49,y:this.floor-70};this.home=clamp(w-365,this.leftLimit(),this.rightLimit());
      this.pet={x:this.home,facing:1,walk:0,lean:0,moving:false,speed:0,crouch:0,gait:0};
      this.ball={x:0,y:0,vx:0,vy:0,spin:0};
      this.net=0;this.scored=false;this.rest=0;this.aim=null;this.moveDirection=0;this.crouchHeld=false;
      this.dribbleWeight=0;this.dribbleClock=0;this.charge=null;this.pickPoint=null;this.fetchTarget=null;this.attachBall();
    }
    leftLimit(){return Math.max(32,this.hoop.x-410);}
    rightLimit(){return Math.max(this.leftLimit(),this.hoop.x-100);}
    resize(w,h) {
      const dx=w-this.w,dy=h-this.h;
      this.w=w;this.h=h;this.floor=h-5;this.hoop={x:w-49,y:this.floor-70};
      this.home=clamp(this.home+dx,this.leftLimit(),this.rightLimit());
      this.pet.x=clamp(this.pet.x+dx,18,w-18);
      this.ball.x=clamp(this.ball.x+dx,this.r,w-this.r);this.ball.y=clamp(this.ball.y+dy,this.r,this.floor-this.r);
      if(this.fetchTarget!==null)this.fetchTarget=clamp(this.fetchTarget+dx,18,w-18);
      if(this.pickPoint){this.pickPoint.x=clamp(this.pickPoint.x+dx,this.r,w-this.r);this.pickPoint.y=this.floor-this.r;}
      if(this.phase==='ready'||this.phase==='aim'){this.pet.x=this.home;this.attachBall();}
    }
    setMove(direction){this.moveDirection=clamp(direction,-1,1);}
    setCrouch(held){this.crouchHeld=!!held;}
    jumpHeight(){
      const t=this.phase==='windup'?this.age-.18:this.phase==='flight'?this.age+.20:-1;
      return t>0&&t<.44?350*t*(.44-t):0;
    }
    launchY(){return this.floor-65-350*.20*.24;}
    carry(){return {x:this.pet.x+this.pet.facing*22,y:this.floor-37+this.pet.crouch*9+Math.sin(this.t*9)*.5};}
    dribble(){
      const h=this.carry(),q=this.dribbleClock%1,k=q<.5?2*q:2*(1-q);
      return {x:h.x,y:lerp(h.y,this.floor-this.r,this.dribbleWeight*k*k)};
    }
    hand(){
      const p=this.pet,f=p.facing,held=this.carry();
      if(this.phase==='pickup'&&this.pickPoint){
        const u=clamp(this.age/.62,0,1),a=u<.5?smooth(u*2):smooth((1-u)*2);
        return {x:lerp(held.x,this.pickPoint.x,a),y:lerp(held.y,this.pickPoint.y,a)};
      }
      if(this.phase==='windup'){
        const a=smooth(clamp((this.age-.10)/.28,0,1));
        return {x:p.x+f*lerp(22,24,a),y:lerp(held.y,this.floor-65-this.jumpHeight(),a)};
      }
      if(this.phase==='ready'&&this.dribbleWeight>0){
        const b=this.dribble();return {x:b.x,y:Math.min(b.y,this.floor-17)};
      }
      return held;
    }
    attachBall(){
      const p=this.phase==='ready'?this.dribble():this.hand();
      this.ball.x=p.x;this.ball.y=p.y;
    }
    velocity(dx=0,dy=0,power=1){
      const x=this.pet.x+24,y=this.launchY(),tx=this.hoop.x,ty=this.hoop.y-6;
      const flight=clamp((tx-x)/275,.48,1.08);
      const vx=((tx-x)/flight+dx*.85)*power;
      const vy=((ty-y-.5*this.g*flight*flight)/flight+dy*1.25)*power;
      const cap=Math.max(120,Math.sqrt(2*this.g*Math.max(0,y-this.r-3)));
      return {vx:clamp(vx,70,510),vy:clamp(vy,-Math.min(590,cap),-65)};
    }
    startAim(){
      if(this.phase!=='ready')return false;
      this.setMove(0);this.setCrouch(false);this.pet.speed=0;this.pet.moving=false;this.pet.facing=1;
      this.dribbleWeight=0;this.home=this.pet.x;this.phase='aim';this.age=0;this.charge=null;
      this.aim=this.velocity();this.attachBall();return true;
    }
    updateAim(dx,dy){if(this.phase==='aim'&&this.charge===null)this.aim=this.velocity(dx,dy);}
    startCharge(){if(!this.startAim())return false;this.charge=0;this.aim=this.velocity(0,0,.72);return true;}
    cancelAim(){if(this.phase==='aim'){this.phase='ready';this.aim=null;this.charge=null;}}
    shoot(){
      if(this.phase!=='aim')return false;
      this.shot=this.aim;this.aim=null;this.charge=null;this.enter('windup');this.scored=false;this.rest=0;return true;
    }
    quickShot(){return this.startAim()&&this.shoot();}
    trajectory(){
      if(!this.aim)return [];
      const pts=[],x=this.pet.x+24,y=this.launchY();
      for(let t=.08;t<1.5;t+=.08){
        const a=x+this.aim.vx*t,b=y+this.aim.vy*t+.5*this.g*t*t;
        if(b>this.floor||a>this.w||a<0||b<0)break;pts.push({x:a,y:b});
      }
      return pts;
    }
    enter(s){this.phase=s;this.age=0;}
    walkTo(target,dt,max=140){
      const p=this.pet,dist=target-p.x;
      const desired=Math.sign(dist)*Math.min(max,Math.sqrt(2*800*Math.abs(dist)));
      p.speed=approach(p.speed,desired,800*dt);
      const dx=Math.sign(dist)*Math.min(Math.abs(dist),Math.abs(p.speed)*dt);
      p.x+=dx;
      if(Math.abs(dist)<.35||Math.abs(p.x-target)<.35){p.x=target;p.speed=0;return true;}
      p.facing=Math.sign(dist)||p.facing;p.moving=true;p.walk+=Math.abs(dx)*.092;return false;
    }
    step(dt){
      this.t+=dt;this.age+=dt;this.net*=Math.exp(-dt*4.2);
      const p=this.pet,b=this.ball,r=this.r,h=this.hoop,floor=this.floor;
      p.moving=false;
      const windCrouch=this.phase==='windup'?Math.sin(clamp(this.age/.18,0,1)*Math.PI):0;
      const desiredCrouch=this.phase==='ready'&&this.crouchHeld?1:this.phase==='aim'&&this.charge!==null?.50:windCrouch;
      p.crouch=approach(p.crouch,desiredCrouch,7.5*dt);
      if(this.phase==='ready'){
        const desired=this.moveDirection*(this.crouchHeld?46:110);
        p.speed=approach(p.speed,desired,(desired?670:970)*dt);
        const old=p.x;p.x=clamp(p.x+p.speed*dt,this.leftLimit(),this.rightLimit());
        if(p.x===this.leftLimit()&&p.speed<0||p.x===this.rightLimit()&&p.speed>0)p.speed=0;
        const dx=p.x-old;
        if(Math.abs(dx)>.001){p.facing=Math.sign(dx);p.moving=true;p.walk+=Math.abs(dx)*.10;}
        this.home=p.x;
        this.dribbleWeight=approach(this.dribbleWeight,p.moving?1:0,dt*(p.moving?6:4.5));
        this.dribbleClock+=dt*(2.1+Math.abs(p.speed)*.004);
        if(p.moving)b.spin+=dx*.022;
        this.attachBall();
      }else if(this.phase==='aim'){
        if(this.charge!==null){this.charge=Math.min(1,this.charge+dt/1.05);this.aim=this.velocity(0,0,.72+.56*this.charge);}
        this.attachBall();
      }else if(this.phase==='windup'){
        this.attachBall();
        if(this.age>=.38){
          b.x=p.x+24;b.y=this.launchY();b.vx=this.shot.vx;b.vy=this.shot.vy;b.spin=0;this.rest=0;
          this.enter('flight');
        }
      }else if(this.phase==='flight'){
        const lastY=b.y;
        b.y+=b.vy*dt+.5*this.g*dt*dt;b.vy+=this.g*dt;b.x+=b.vx*dt;b.spin+=b.vx*dt/r;
        if(b.x<r){b.x=r;b.vx=Math.abs(b.vx)*.55;}
        if(b.x>this.w-r){b.x=this.w-r;b.vx=-Math.abs(b.vx)*.55;}
        const boardX=h.x+20;
        if(b.y+r>h.y-47&&b.y-r<h.y+8&&b.x+r>boardX&&b.x-r<boardX+4&&b.vx>0){
          b.x=boardX-r;b.vx=-Math.abs(b.vx)*.65;this.net=Math.max(this.net,.13);
        }
        for(const rx of [h.x-14,h.x+14]){
          const dx=b.x-rx,dy=b.y-h.y,dist=Math.hypot(dx,dy),min=r+1.6;
          if(dist<min&&dist>.001){
            const nx=dx/dist,ny=dy/dist;b.x=rx+nx*min;b.y=h.y+ny*min;
            const dot=b.vx*nx+b.vy*ny;
            if(dot<0){b.vx-=1.58*dot*nx;b.vy-=1.58*dot*ny;this.net=Math.max(this.net,.23);}
          }
        }
        if(!this.scored&&lastY<h.y&&b.y>=h.y&&b.vy>0&&Math.abs(b.x-h.x)<12){
          this.scored=true;this.net=1;b.vx*=.70;b.vy*=.86;
        }
        if(b.y>=floor-r){
          b.y=floor-r;
          if(b.vy>38){b.vy*=-.49;b.vx*=.80;}else{b.vy=0;b.vx*=Math.exp(-dt*5.5);}
          if(Math.abs(b.vx)<8&&Math.abs(b.vy)<2)this.rest+=dt;else this.rest=0;
        }
        if(this.rest>.23||this.age>8){
          b.y=floor-r;b.vx=0;b.vy=0;this.fetchTarget=clamp(b.x+(b.x>=p.x?-19:19),18,this.w-18);this.enter('fetch');
        }
      }else if(this.phase==='fetch'){
        if(this.walkTo(this.fetchTarget,dt)){
          p.facing=b.x>=p.x?1:-1;this.pickPoint={x:b.x,y:b.y};this.enter('pickup');
        }
      }else if(this.phase==='pickup'){
        if(this.age>=.31)this.attachBall();
        if(this.age>=.62){this.pickPoint=null;this.enter('return');}
      }else if(this.phase==='return'){
        const arrived=this.walkTo(this.home,dt,130);this.attachBall();
        if(arrived){p.facing=1;this.enter('ready');this.attachBall();}
      }
      p.gait=approach(p.gait,p.moving?Math.min(1,Math.abs(p.speed)/80):0,dt*9);
      p.lean=approach(p.lean,p.moving?.11:0,dt*1.2);
    }
  }
  globalThis.HoopsPhysics={Game,clamp};
  if(typeof module!=='undefined')module.exports=globalThis.HoopsPhysics;
})();
