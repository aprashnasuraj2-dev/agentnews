import {mkdir,readFile} from 'node:fs/promises';
import sharp from 'sharp';

const output=new URL('../public/icons/',import.meta.url);
await mkdir(output,{recursive:true});
const mark=await readFile(new URL('../public/nepaliaiagent.svg',import.meta.url));
for(const [filename,size] of [['app-192.png',192],['app-512.png',512],['apple-touch-180.png',180]]){
 const shape=sharp(mark).resize(size,size);
 if(filename.startsWith('apple'))shape.flatten({background:'#101d31'});
 await shape.png().toFile(new URL(filename,output).pathname);
}
// Leave the mark inside the maskable icon's center safe zone with a full-bleed background.
const inset=await sharp(mark).resize(340,340).png().toBuffer();
await sharp({create:{width:512,height:512,channels:3,background:'#101d31'}})
 .composite([{input:inset,gravity:'centre'}]).png().toFile(new URL('maskable-512.png',output).pathname);
