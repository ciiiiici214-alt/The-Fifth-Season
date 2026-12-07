import assert from 'node:assert/strict';
import '../js/spring.js';
const {stages,step,timeline}=globalThis.FifthSeasonSpring;
assert.deepEqual(timeline(4.999),{textVisible:false,finished:false});
assert.deepEqual(timeline(5),{textVisible:true,finished:false});
assert.deepEqual(timeline(9.999),{textVisible:true,finished:false});
assert.deepEqual(timeline(10),{textVisible:true,finished:true});
for(const [i,stage] of stages.entries()) {
  const player={x:stage.start[0],y:stage.start[1],vy:0,grounded:true};
  for(let frame=0;frame<2400&&player.x<1231;frame++) {
    const support=stage.surfaces.filter(([a,b,c,d])=>player.x>=a&&player.x<=b&&Math.abs(player.y-(c+(d-c)*(player.x-a)/(b-a)))<5);
    const edge=Math.max(...support.map(p=>p[1]));
    if(player.grounded&&edge-player.x<65){player.vy=-750;player.grounded=false;}
    step(player,1,1/120,stage);
    assert.ok(player.y<950,`Stage ${i+1} has a traversable jump route`);
  }
  assert.ok(player.x>=1230,`Stage ${i+1} exit is reachable`);
}
assert.equal(stages.length,5);
const {world} = globalThis.FifthSeasonSpring;
const traveler = {x:180,y:728,vy:0,grounded:true};
for(let frame=0;frame<6000&&traveler.x<world.width-50;frame++) {
  const support=world.surfaces.filter(([a,b,c,d])=>traveler.x>=a&&traveler.x<=b&&Math.abs(traveler.y-(c+(d-c)*(traveler.x-a)/(b-a)))<5);
  const edge=Math.max(...support.map(p=>p[1]));
  if(traveler.grounded&&edge-traveler.x<65){traveler.vy=-750;traveler.grounded=false;}
  step(traveler,1,1/120,world);
  assert.ok(traveler.y<1100,'Continuous route stays on the platforms');
}
assert.ok(traveler.x>=world.width-50,'One uninterrupted run reaches the final exit');
console.log('PASS: 5-second text reveal, 10-second transition and five traversable spring stages.');
