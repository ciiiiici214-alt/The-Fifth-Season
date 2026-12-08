(function(root) {
  'use strict';
  const stages = [
    { image: 'spring2', surfaces: [[0,1280,728,728]], start:[180,728], leaves:[[700,690]] },
    { image: 'spring3', surfaces: [[0,280,615,615],[260,1040,590,500],[1040,1280,500,500]], start:[90,615], leaves:[[1090,467],[1130,467]] },
    { image: 'spring4', surfaces: [[0,1280,740,740],[250,960,600,730],[550,990,480,370]], start:[90,740], leaves:[[520,610],[920,350]] },
    { image: 'spring5', surfaces: [[0,1280,688,688]], start:[90,688], leaves:[[820,635]] },
    { image: 'spring6', surfaces: [[0,270,550,550],[330,480,615,615],[600,810,600,600],[925,1280,565,565]], start:[90,550], leaves:[[700,565],[1025,525]] }
  ];
  function step(player, direction, dt, stage) {
    const oldY=player.y;
    player.x=Math.max(20,Math.min((stage.width ?? 1280) - 20,player.x+direction*(stage.speed ?? 220)*dt));
    player.vy+=(stage.gravity ?? 1300)*dt; player.y+=player.vy*dt; player.grounded=false;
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
  const overlap = 112;
  const tileStride = tileWidth - overlap;
  const seamCenter = overlap / 2;
  let elevation = 0;
  const tiles = stages.map((stage, index) => {
    const y = index ? elevation - stage.surfaces[0][2] : 0;
    elevation = y + stage.surfaces.find(([, end]) => end === tileWidth)[3];
    return { x: index * tileStride, y, stage };
  });
  const surfaces = [];
  for (const [index, { x, y, stage }] of tiles.entries()) {
    for (const [a, b, c, d] of stage.surfaces) {
      const left = Math.max(a, index ? seamCenter : 0);
      const right = Math.min(b, index < tiles.length - 1 ? tileWidth - seamCenter : tileWidth);
      if (left >= right) continue;
      const surfaceY = position => y + c + (d - c) * (position - a) / (b - a);
      const fromY = surfaceY(left);
      const toY = surfaceY(right);
      const continuation = surfaces.find(surface =>
        fromY === toY && surface[1] === x + left && surface[2] === fromY && surface[3] === fromY);
      if (continuation) continuation[1] = x + right;
      else surfaces.push([x + left, x + right, fromY, toY]);
    }
  }
  const world = { width: tiles.at(-1).x + tileWidth, surfaces };
  const worldLeaves = tiles.flatMap(({ x, y, stage }, index) =>
    stage.leaves.map(([lx, ly], leaf) => ({ x: x + lx, y: y + ly, id: `${index}:${leaf}` })));

  function tileIndex(x) { return Math.max(0, Math.min(tiles.length - 1, Math.floor((x - seamCenter) / tileStride))); }

  function viewport(width, height) {
    const scale = Math.max(width / tileWidth, height / tileHeight);
    return { scale, width: width / scale, height: height / scale };
  }

  root.FifthSeasonSpring={stages,step,timeline,leafIds,tileWidth,tileHeight,overlap,tiles,world,worldLeaves,tileIndex,viewport};
})(globalThis);
