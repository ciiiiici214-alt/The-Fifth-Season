(function (root) {
  'use strict';

  // Each platform follows a painted surface in the 1280px-wide artwork.
  const chapters = [
    {
      intro: 'Autum1.png',
      text: ['Chapter 4', 'The Autumn We Gathered Leaves', 'As autumn leaves fell, I wished we could walk a little slower together.'],
      stages: [
        { image: 'Autum2.png', start: [76, 572], exit: 1200,
          surfaces: [[20, 148, 510, 604], [148, 305, 604, 660], [305, 505, 660, 720],
            [505, 765, 720, 774], [765, 1040, 774, 808], [1040, 1260, 808, 819]],
          leaves: [[330, 640], [581, 708], [962, 776]],
          patches: [[418, 647, 67, 70, 490], [650, 740, 74, 56, 732]] },
        { image: 'Autum3.png', start: [95, 601], exit: 1190,
          surfaces: [[20, 648, 596, 624], [363, 742, 590, 530], [642, 925, 558, 565],
            [920, 1147, 627, 623], [1115, 1260, 605, 619]],
          leaves: [[275, 577], [720, 505], [1050, 595]], patches: [[274, 541, 101, 65]] },
        { image: 'Autum4.png', start: [86, 731], exit: 1205,
          surfaces: [[20, 1010, 731, 744], [710, 813, 648, 634], [835, 953, 513, 500],
            [1060, 1260, 739, 746], [1110, 1260, 595, 592]],
          leaves: [[314, 710], [774, 610], [1180, 717]], patches: [[728, 571, 47, 61], [240, 694, 59, 52]] },
        { image: 'Autum5.png', start: [75, 699], exit: 1208,
          surfaces: [[20, 285, 693, 715], [285, 520, 715, 704], [520, 806, 704, 696],
            [806, 1050, 696, 711], [1050, 1260, 711, 701]],
          leaves: [[278, 687], [659, 674], [1075, 683]], patches: [[508, 611, 115, 81]] }
      ]
    },
    {
      intro: 'Last1.png',
      text: ['Last Chapter', 'Parting Day', 'Snow falls again, and our footprints still lead onward, side by side.'],
      stages: [
        { image: 'Last2.png', start: [72, 635], exit: 1205,
          surfaces: [[20, 1260, 635, 632], [372, 789, 491, 487], [785, 1180, 487, 460]],
          leaves: [[325, 607], [695, 460], [1060, 448]],
          patches: [[147, 568, 52, 115, 204], [238, 594, 54, 79, 298]] },
        { image: 'Last3.png', start: [85, 613], exit: 1205,
          surfaces: [[20, 1260, 613, 607], [510, 644, 474, 474], [1057, 1165, 544, 544]],
          leaves: [[330, 584], [575, 446], [1110, 511]], patches: [[382, 551, 129, 65, 240]] },
        { image: 'Last4.png', start: [130, 413], exit: 1215,
          surfaces: [[95, 326, 410, 432], [326, 644, 432, 448], [644, 896, 448, 437],
            [896, 1090, 437, 402], [1090, 1260, 402, 356], [785, 885, 402, 402]],
          leaves: [[327, 405], [611, 423], [846, 377], [1130, 367]], patches: [[227, 374, 75, 53]] },
        { image: 'Last5.png', start: [65, 418], exit: 1160,
          surfaces: [[20, 375, 413, 443], [475, 633, 485, 486], [758, 1190, 506, 535]],
          leaves: [[287, 405], [820, 481], [952, 489]],
          patches: [[81, 374, 87, 54], [529, 413, 55, 69, 578]] },
        { image: 'Last6.png', start: [80, 680], exit: 1205,
          surfaces: [[20, 260, 681, 685], [260, 1000, 685, 685], [1000, 1260, 685, 677]],
          leaves: [[347, 658], [681, 645], [1050, 652]], patches: [[577, 633, 58, 60]] }
      ]
    }
  ];
  for (const chapter of chapters) {
    for (const stage of chapter.stages) {
      stage.speed = 150;
      stage.gravity = 920;
    }
  }
  const files = chapters.flatMap(chapter => [chapter.intro, ...chapter.stages.map(stage => stage.image)]);
  const jumpVelocity = -680;
  root.FifthSeasonFinalChapters = { chapters, files, jumpVelocity };
})(globalThis);
