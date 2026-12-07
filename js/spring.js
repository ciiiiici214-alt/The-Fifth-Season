(function(root) {
  'use strict';
  const stages = [
    { image: 'spring2', surfaces: [[0,1280,728,728]], start:[180,728], leaves:[[700,690]] },
    { image: 'spring3', surfaces: [[0,280,615,615],[260,1040,590,500],[1040,1280,500,500]], start:[90,615], leaves:[[1090,467],[1130,467]] },
    { image: 'spring4', surfaces: [[0,1280,740,740],[250,960,600,730],[550,990,480,370]], start:[90,740], leaves:[[520,610],[920,350]] },
    { image: 'spring5', surfaces: [[0,1280,688,688]], start:[90,688], leaves:[[820,635]] },
    { image: 'spring6', surfaces: [[0,270,560,560],[330,480,615,615],[600,810,600,600],[925,1280,565,565]], start:[90,560], leaves:[[700,565],[1025,525]] }
  ];
  function step(player, direction, dt, stage) {
    const oldY=player.y;
    player.x=Math.max(20,Math.min(1260,player.x+direction*220*dt));
    player.vy+=1300*dt; player.y+=player.vy*dt; player.grounded=false;
    const surfaces=stage.surfaces.filter(([a,b])=>player.x>=a&&player.x<=b)
      .map(([a,b,c,d])=>c+(d-c)*(player.x-a)/(b-a)).sort((a,b)=>a-b);
    for(const y of surfaces) if(oldY<=y+5&&player.y>=y&&player.vy>=0) {
      player.y=y;player.vy=0;player.grounded=true;break;
    }
  }
  function timeline(age) { return {textVisible:age>=5,finished:age>=10}; }
  const leafIds = stages.flatMap((stage, index) => stage.leaves.map((_, leaf) => `${index}:${leaf}`));
  root.FifthSeasonSpring={stages,step,timeline,leafIds};
})(globalThis);
