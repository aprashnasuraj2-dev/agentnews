import {agents,desks,publisher,bezier,packetScene,particlesAt,stateAt,type Point} from './timeline';
import type {AgentEvent,Language} from '@/lib/types';
export type Camera={zoom:number;x:number;y:number};
const width=1000,height=450;
const edges:ReadonlyArray<readonly [Point,Point]>=[...desks.map(d=>[d,agents[0]] as const),[agents[0],agents[1]],[agents[1],agents[2]],[agents[2],agents[3]],[agents[3],agents[4]],[agents[3],agents[5]],[agents[4],agents[6]],[agents[5],agents[6]],[agents[6],publisher]];
export class ArenaRenderer{
 private ctx:CanvasRenderingContext2D;
 private cssWidth=1;
 private cssHeight=1;
 private dpr=1;
 private font='sans-serif';
 constructor(private readonly canvas:HTMLCanvasElement){const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Canvas is unavailable');this.ctx=ctx;this.font=getComputedStyle(canvas).fontFamily}
 resize(w:number,h:number,quality:number){this.cssWidth=Math.max(1,w);this.cssHeight=Math.max(1,h);this.dpr=Math.min(quality,window.devicePixelRatio||1);const bw=Math.round(w*this.dpr),bh=Math.round(h*this.dpr);if(this.canvas.width!==bw||this.canvas.height!==bh){this.canvas.width=bw;this.canvas.height=bh}}
 draw(time:number,events:readonly AgentEvent[],lang:Language,camera:Camera,lowQuality:boolean){const c=this.ctx;const d=this.dpr;c.setTransform(d,0,0,d,0,0);c.fillStyle='#0c1929';c.fillRect(0,0,this.cssWidth,this.cssHeight);const scale=Math.min(this.cssWidth/width,this.cssHeight/height)*camera.zoom;c.translate(this.cssWidth/2+camera.x,this.cssHeight/2+camera.y);c.scale(scale,scale);c.translate(-width/2,-height/2);
 c.strokeStyle='#20364a';c.lineWidth=1;c.beginPath();for(let x=0;x<=width;x+=40){c.moveTo(x,0);c.lineTo(x,height)}for(let y=0;y<=height;y+=40){c.moveTo(0,y);c.lineTo(width,y)}c.stroke();
 c.save();c.translate(70,75);c.scale(1.8,1.6);c.beginPath();const border=[[0,38],[20,18],[43,27],[58,10],[77,28],[90,35],[108,53],[125,56],[149,77],[169,76],[190,95],[211,99],[234,117],[251,112],[271,130],[291,121],[315,143],[336,135],[359,152],[383,147],[419,169],[443,163],[470,181],[466,202],[443,208],[419,197],[391,207],[364,192],[344,194],[321,174],[295,173],[273,158],[252,158],[228,141],[205,134],[183,121],[160,113],[138,94],[114,90],[95,74],[73,70],[55,55],[27,52]];border.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle='#162d41';c.fill();c.strokeStyle='#36566b';c.stroke();c.restore();
 c.fillStyle='#8da3b9';c.font='12px '+this.font;c.textAlign='center';c.fillText(lang==='ne'?'नेपाल · सांकेतिक नक्सा':'NEPAL · schematic map',510,410);
 for(const [a,b] of edges){const m=bezier(a,b,.5);c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(2*m.x-(a.x+b.x)/2,2*m.y-(a.y+b.y)/2,b.x,b.y);c.strokeStyle='#52728d';c.setLineDash([6,5]);c.stroke();c.setLineDash([])}
 for(const [i,node] of desks.entries()){c.fillStyle='#213b52';c.fillRect(node.x-20,node.y-20,40,40);c.strokeStyle='#80b9ed';c.strokeRect(node.x-20,node.y-20,40,40);c.fillStyle='#80b9ed';c.font='bold 16px '+this.font;c.fillText(String(i+1),node.x,node.y+6)}
 for(const a of agents){const state=stateAt(a.id,time,events);const working=state==='working';const celebrate=state==='celebrating';const bounce=lowQuality?0:working?Math.sin(time/120)*3:celebrate?Math.sin(time/90)*5:Math.sin(time/700+a.x)*1.3;const y=a.y+bounce;c.save();c.translate(a.x,y);c.strokeStyle=a.color;c.lineWidth=working?3:1.5;c.fillStyle='#15283b';c.beginPath();c.roundRect(-31,-31,62,58,13);c.fill();c.stroke();c.fillStyle=a.color;c.beginPath();c.arc(-12,-7,working?5:4,0,Math.PI*2);c.arc(12,-7,working?5:4,0,Math.PI*2);c.fill();c.font='bold 19px '+this.font;c.fillText(a.icon,0,19);c.fillStyle='#e6edf5';c.font='bold 15px '+this.font;c.fillText(a.name[lang],0,48);if(working||celebrate){c.strokeStyle=a.color;c.globalAlpha=.4;c.beginPath();c.arc(0,0,39+Math.sin(time/180)*3,0,Math.PI*2);c.stroke();c.globalAlpha=1;c.fillStyle=a.color;c.font='bold 11px '+this.font;c.fillText(celebrate?(lang==='ne'?'सम्पन्न':'DONE'):(lang==='ne'?'कार्यरत':'WORKING'),0,-42)}c.restore()}
 for(const p of packetScene(time)){c.fillStyle=p.color;if(!lowQuality){c.shadowColor=p.color;c.shadowBlur=12}c.beginPath();c.arc(p.position.x,p.position.y,5,0,Math.PI*2);c.fill();c.shadowBlur=0}
 c.fillStyle='#203b3f';c.beginPath();c.roundRect(publisher.x-25,publisher.y-28,50,56,8);c.fill();c.strokeStyle='#78d5b2';c.stroke();c.fillStyle='#78d5b2';c.font='bold 24px '+this.font;c.fillText('✓',publisher.x,publisher.y+8);
 for(const p of particlesAt(time).slice(0,lowQuality?18:72)){c.globalAlpha=p.alpha;c.fillStyle=p.color;c.fillRect(p.x,p.y,3,3)}c.globalAlpha=1;
 }
}
