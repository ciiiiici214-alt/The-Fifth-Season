import {mkdir,copyFile,cp,readFile,writeFile} from 'node:fs/promises';
const font = await readFile('PALMETTOV0.4TEST-REGULAR.OTF');
await writeFile('css/font.css', `/* Exact supplied PALMETTOV0.4TEST-REGULAR.OTF, embedded for file:// support. */\n@font-face { font-family: 'Palmetto'; src: url('data:font/otf;base64,${font.toString('base64')}') format('opentype'); font-weight: 400; font-style: normal; font-display: block; }\n`);
await mkdir('dist',{recursive:true});
await copyFile('index.html', 'dist/index.html');
for (const directory of ['css', 'js', 'assets']) {
  await cp(directory, `dist/${directory}`, { recursive: true });
}
await mkdir('dist/image', { recursive: true });
await import('./js/final-chapters.js');
for (const file of ['summer1.png', 'summer2.png', 'summer3.png', 'summer 4.png', 'summer 5.png', 'summer6.png',
  ...globalThis.FifthSeasonFinalChapters.files]) {
  await copyFile(`image/${file}`, `dist/image/${file}`);
}
console.log('Built static game in dist/');
