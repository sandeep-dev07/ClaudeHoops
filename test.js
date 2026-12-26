const assert=require('node:assert/strict');
const {Game}=require('./physics');
const dt=1/180;
for (const width of [280,560,760]) {
 for (const [dx,dy] of [[0,0],[-120,100],[100,-100],[0,150]]) {
  const g=new Game(width,236);
  assert.ok(g.startAim());g.updateAim(dx,dy);assert.ok(g.shoot());
  const seen=new Set();
  for(let i=0;i<180*18;i++){g.step(dt);seen.add(g.phase);if(g.phase==='ready')break;}
  for(const state of ['flight','fetch','pickup','return','ready'])assert.ok(seen.has(state),width+' '+state);
  assert.ok(Math.abs(g.pet.x-g.home)<1);
  assert.ok(Math.abs(g.ball.x-g.hand().x)<1);
  assert.ok(g.startAim());g.cancelAim();assert.equal(g.phase,'ready');
 }
}
const g=new Game(560,236);g.startAim();g.shoot();
for(let i=0;i<180*4;i++)g.step(dt);
assert.equal(g.scored,true,'Default shot must score');
console.log('PASS: 12 varied shots, scoring, automatic retrieval, reset and cancelled aim.');

for(const width of [280,560,760]){
 const game=new Game(width,236), initial=game.home;
 game.setMove(1);
 for(let i=0;i<180*8;i++)game.step(dt);
 assert.ok(game.pet.x>initial,'Pet walks toward hoop');
 assert.equal(game.pet.x,game.rightLimit(),'Right boundary stops pet');
 assert.equal(game.home,game.pet.x);
 game.setMove(-1);
 for(let i=0;i<180*8;i++)game.step(dt);
 assert.equal(game.pet.x,game.leftLimit(),'Left boundary stops pet');
 assert.equal(game.pet.facing,-1);
 assert.equal(game.home,game.pet.x);
 game.setMove(1);
 for(let i=0;i<90;i++)game.step(dt);
 game.setMove(0);
 for(let i=0;i<60;i++)game.step(dt);
 const chosen=game.pet.x;
 for(let i=0;i<60;i++)game.step(dt);
 assert.equal(game.pet.x,chosen,'Releases stop movement');
 assert.ok(game.startAim());assert.equal(game.pet.facing,1);game.shoot();
 for(let i=0;i<180*18;i++){game.step(dt);if(game.phase==='ready')break;}
 assert.equal(game.phase,'ready');
 assert.equal(game.pet.x,chosen,'Pet returns to player-selected position');
 assert.ok(Math.abs(game.ball.x-game.hand().x)<1);
 game.resize(width+35,236);
 assert.ok(Math.abs(game.pet.x-game.home)<1);
}
console.log('PASS: forward/backward walking, boundaries, stop, aim facing, chosen return point and resizing.');



for(const width of [280,560,760]){
  const game=new Game(width,236);
  game.setMove(1);
  let minY=Infinity,maxY=-Infinity;
  for(let i=0;i<180;i++){game.step(dt);minY=Math.min(minY,game.ball.y);maxY=Math.max(maxY,game.ball.y);}
  assert.ok(maxY-minY>12,'Ball dribbles up and down during walking');
  game.setMove(0);
  for(let i=0;i<180;i++)game.step(dt);
  assert.equal(game.pet.speed,0,'Acceleration settles to zero after release');
  assert.equal(game.dribbleWeight,0,'Ball returns to hand at rest');
  game.setCrouch(true);
  for(let i=0;i<50;i++)game.step(dt);
  assert.ok(game.pet.crouch>.9,'Crouch animation reaches target');
  game.setCrouch(false);
  assert.ok(game.quickShot());
  let maxJump=0;
  for(let i=0;i<180*18;i++){
    game.step(dt);maxJump=Math.max(maxJump,game.jumpHeight());
    if(game.phase==='ready')break;
  }
  assert.ok(maxJump>12,'Jump shot visibly lifts pet');
  assert.equal(game.phase,'ready');
  for(const hold of [.12,.52,1.05]){
    assert.ok(game.startCharge());
    const weak=game.aim.vx;
    for(let i=0;i<Math.round(hold/dt);i++)game.step(dt);
    assert.ok(game.charge>0);
    assert.ok(game.aim.vx>weak,'Shot power increases on hold');
    assert.ok(game.trajectory().length>0);
    assert.ok(game.shoot());
    const spot=game.home;
    for(let i=0;i<180*18;i++){game.step(dt);if(game.phase==='ready')break;}
    assert.equal(game.phase,'ready','Charged shot retrieves ball');
    assert.equal(game.pet.x,spot);
    assert.ok(Number.isFinite(game.ball.y));
  }
  assert.ok(game.startCharge());game.cancelAim();assert.equal(game.charge,null);
}
console.log('PASS: dribbling, gradual acceleration/deceleration, crouch, jump shots, weak/medium/strong charge and retrieval across 3 widths.');
