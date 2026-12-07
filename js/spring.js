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
    player.x=Math.max(20,Math.min((stage.width ?? 1280) - 20,player.x+direction*220*dt));
    player.vy+=1300*dt; player.y+=player.vy*dt; player.grounded=false;
    const surfaces=stage.surfaces.filter(([a,b])=>player.x>=a&&player.x<=b)
      .map(([a,b,c,d])=>c+(d-c)*(player.x-a)/(b-a)).sort((a,b)=>a-b);
    for(const y of surfaces) if(oldY<=y+5&&player.y>=y&&player.vy>=0) {
      player.y=y;player.vy=0;player.grounded=true;break;
    }
  }
  function timeline(age) { return {textVisible:age>=5,finished:age>=10}; }
  const leafIds = stages.flatMap((stage, index) => stage.leaves.map((_, leaf) => `${index}:${leaf}`));
  const tileWidth = 1280;
  const tileHeight = 832;
  let elevation = 0;
  const tiles = stages.map((stage, index) => {
    const y = index ? elevation - stage.surfaces[0][2] : 0;
    elevation = y + stage.surfaces.find(([, end]) => end === tileWidth)[3];
    return { x: index * tileWidth, y, stage };
  });
  const world = {
    width: tiles.length * tileWidth,
    surfaces: tiles.flatMap(({ x,y,stage }) => stage.surfaces.map(([a,b,c,d]) => [x+a,x+b,y+c,y+d]))
  };
  const worldLeaves = tiles.flatMap(({ x, y, stage }, index) =>
    stage.leaves.map(([lx, ly], leaf) => ({ x: x + lx, y: y + ly, id: `${index}:${leaf}` })));

  function tileIndex(x) { return Math.max(0, Math.min(tiles.length - 1, Math.floor(x / tileWidth))); }

  root.FifthSeasonSpring={stages,step,timeline,leafIds,tileWidth,tileHeight,tiles,world,worldLeaves,tileIndex};
})(globalThis);
