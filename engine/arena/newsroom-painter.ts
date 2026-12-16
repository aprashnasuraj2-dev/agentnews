import {profiles,rooms,type RoleId,type RoomId,type Lang,type Profile,type SceneFrame} from './newsroom-model';

type Pt={x:number;y:number};
type Desk={id:RoleId;x:number;y:number;scale:number};
export type Layout={width:number;height:number;compact:boolean;desks:Desk[]};
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function roomLayout(room:RoomId,compact:boolean):Layout{
 const width=compact?530:1000,height=compact?790:620;
 const positions:Pt[]=room==='court'?(compact?[{x:265,y:305},{x:142,y:545},{x:388,y:545}]:[{x:500,y:286},{x:245,y:458},{x:755,y:458}]):room==='news'?(compact?[{x:145,y:265},{x:385,y:265},{x:145,y:455},{x:385,y:455},{x:145,y:650},{x:385,y:650}]:[{x:190,y:280},{x:500,y:280},{x:810,y:280},{x:190,y:462},{x:500,y:462},{x:810,y:462}]):(compact?[{x:145,y:302},{x:385,y:302},{x:145,y:563},{x:385,y:563}]:[{x:245,y:280},{x:755,y:280},{x:245,y:462},{x:755,y:462}]);
 return {width,height,compact,desks:rooms[room].roles.map((id,i)=>({id,...positions[i],scale:compact?1:1.05}))};
}
const palette={floor:'#303d40',wall:'#223c43',dark:'#101f26',wood:'#744939',cream:'#f1d7b0',gold:'#d6a765',muted:'#a9b9b7'};
function poly(c:CanvasRenderingContext2D,pts:number[][],fill:string,stroke?:string,width=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function line(c:CanvasRenderingContext2D,pts:number[][],stroke:string,width=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()}
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string,sw=1){const rad=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+rad,y);c.arcTo(x+w,y,x+w,y+h,rad);c.arcTo(x+w,y+h,x,y+h,rad);c.arcTo(x,y+h,x,y,rad);c.arcTo(x,y,x+w,y,rad);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function ellipse(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,fill:string,stroke?:string){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}
function label(c:CanvasRenderingContext2D,value:string,x:number,y:number,size:number,color:string,align:CanvasTextAlign='center',weight=600){c.font=weight+' '+size+'px "Noto Sans Devanagari", "Noto Sans", system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(value,x,y)}
function gradient(c:CanvasRenderingContext2D,x:number,y:number,x2:number,y2:number,stops:[number,string][]){const g=c.createLinearGradient(x,y,x2,y2);stops.forEach(([a,b])=>g.addColorStop(a,b));return g}
function dhaka(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,base='#924b54'){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=base;c.fillRect(x,y,w,h);for(let iy=0;iy<h+6;iy+=6){for(let ix=-6;ix<w+6;ix+=8){const xx=x+ix+(iy%12===0?0:4),yy=y+iy;poly(c,[[xx,yy],[xx+4,yy-3],[xx+8,yy],[xx+4,yy+3]],'#d5a875');line(c,[[xx+2,yy],[xx+4,yy-1],[xx+6,yy]],'#344b51',.8)}}c.restore()}
function mountainView(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lang:Lang){
 c.save();c.translate(x,y);c.scale(w/420,h/148);c.beginPath();c.rect(0,0,420,148);c.clip();
 c.fillStyle=gradient(c,0,0,0,148,[[0,'#315a75'],[.58,'#92b9c9'],[1,'#e2c9a6']]);c.fillRect(0,0,420,148);
 ellipse(c,338,26,18,18,'#f1d8ac');
 poly(c,[[0,95],[40,62],[72,77],[106,42],[142,82],[167,58],[212,96],[252,66],[279,80],[320,46],[359,75],[420,65],[420,148],[0,148]],'#8098a5');
 // The distinctive paired Gaurishankar summits, deliberately a stylized panorama.
 poly(c,[[31,117],[67,87],[92,74],[111,57],[137,16],[149,25],[166,57],[182,63],[200,35],[219,7],[228,20],[247,54],[263,65],[279,88],[312,106],[359,127],[0,127]],'#e8e9e4');
 poly(c,[[137,16],[149,25],[166,57],[182,63],[200,35],[219,7],[228,20],[247,54],[263,65],[279,88],[312,106],[359,127],[208,126],[209,100],[185,80],[167,82],[147,51]],'#9db3c1');
 poly(c,[[219,7],[214,35],[201,44],[198,67],[184,82],[210,104],[208,126],[154,113],[168,94],[160,72],[180,66],[200,35]],'#f6f1e9');
 poly(c,[[137,16],[135,43],[120,61],[123,75],[91,94],[68,112],[28,124],[154,113],[131,94],[146,78],[145,60]],'#f9f1e2');
 poly(c,[[248,56],[240,72],[263,88],[262,102],[291,112],[309,125],[341,128],[304,103],[279,88],[263,65]],'#748f9e');
 line(c,[[137,16],[149,25],[166,57],[182,63],[200,35],[219,7],[228,20],[247,54]],'#fff9e9',1.4);
 poly(c,[[0,111],[30,98],[75,114],[122,105],[162,126],[198,123],[237,109],[288,116],[332,102],[369,112],[420,96],[420,148],[0,148]],'#506f70');
 poly(c,[[0,134],[37,124],[79,138],[131,120],[176,132],[223,126],[285,141],[322,119],[376,132],[420,122],[420,148],[0,148]],'#344f4f');
 for(let i=0;i<10;i++){const xx=10+i*43,yy=138+(i%3)*3;line(c,[[xx,yy],[xx+24,yy-2]],'#8ca38a',1)}
 rect(c,12,7,139,18,3,'#112b36d9');label(c,lang==='ne'?'गौरीशंकर हिमाल':'GAURISHANKAR HIMAL',20,17,10,'#f5e8d3','left',700);
 c.restore();
}
function templeView(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lang:Lang){
 c.save();c.translate(x,y);c.scale(w/330,h/148);c.beginPath();c.rect(0,0,330,148);c.clip();
 c.fillStyle=gradient(c,0,0,0,148,[[0,'#496e7e'],[.61,'#c7b994'],[1,'#a38769']]);c.fillRect(0,0,330,148);
 poly(c,[[0,80],[53,46],[102,70],[141,33],[184,72],[246,43],[330,71],[330,148],[0,148]],'#5c7973');
 poly(c,[[0,93],[80,74],[130,94],[207,68],[267,89],[330,76],[330,148],[0,148]],'#466361');
 // A respectful, stylized view of the Dolakha Bhimeshwar courtyard/shrine and metal canopy.
 rect(c,27,99,276,49,4,'#9b8a78');for(let i=0;i<5;i++)line(c,[[24,108+i*9],[306,108+i*9]],'#7a6c5f',1);
 rect(c,98,63,152,55,2,'#624237');rect(c,108,69,132,49,2,'#b38458');
 for(let yy=73;yy<112;yy+=9){line(c,[[108,yy],[240,yy]],'#775442',.8);for(let xx=111+(yy%2)*6;xx<239;xx+=14)line(c,[[xx,yy],[xx,yy+6]],'#795640',.6)}
 poly(c,[[79,69],[102,42],[146,29],[174,23],[202,29],[249,42],[270,69],[249,76],[99,76]],'#3f3531','#b99766',1.5);
 poly(c,[[95,67],[115,43],[174,25],[233,43],[261,68]],'#b18b51');poly(c,[[174,25],[233,43],[261,68],[177,65]],'#805d36');
 for(let i=0;i<7;i++){const xx=108+i*20;line(c,[[174,30],[xx,65]],'#e1bb77',.7)}
 rect(c,94,69,165,6,1,'#dfb476','#614b38');
 [108,138,210,240].forEach(xx=>{rect(c,xx,76,5,43,1,'#47352e');rect(c,xx-2,76,9,4,0,'#d0ac73')});
 rect(c,149,76,49,43,2,'#2e2725');poly(c,[[149,78],[172,85],[198,78],[198,93],[172,102],[149,93]],'#973e38');line(c,[[149,78],[172,85],[198,78]],'#e6b868',1.5);
 // Courtyard bell and small columns; these are visual references, not literal site surveying.
 line(c,[[59,117],[59,57],[86,57],[86,80]],'#493d35',4);line(c,[[86,76],[86,85]],'#e2b56b',1);poly(c,[[81,84],[91,84],[94,96],[78,96]],'#b78d4d');ellipse(c,86,97,8,2,'#76583a');
 rect(c,273,91,7,28,1,'#5e5144');ellipse(c,276,86,8,8,'#bc935d');
 line(c,[[15,37],[70,52],[115,38]],'#e3ba75',1.1);for(let i=0;i<6;i++){const xx=20+i*16,yy=37+Math.sin(i*.8)*12;poly(c,[[xx,yy],[xx+9,yy+2],[xx+3,yy+12]],['#a94740','#e4ad63','#d2c7a1'][i%3])}
 rect(c,8,7,155,18,3,'#19353bcf');label(c,lang==='ne'?'दोलखा भीमेश्वर':'DOLAKHA BHIMESHWAR',17,17,10,'#f9e8ce','left',700);
 c.restore();
}
function windowFrame(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,view:(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lang:Lang)=>void,lang:Lang){
 rect(c,x-5,y-5,w+10,h+10,3,'#3b302c','#bc8d56',1.5);view(c,x,y,w,h,lang);c.strokeStyle='#59412e';c.lineWidth=4;c.strokeRect(x,y,w,h);line(c,[[x+w*.5,y],[x+w*.5,y+h]],'#49352b',3);line(c,[[x,y+h-12],[x+w,y+h-12]],'#604230',3);rect(c,x-10,y+h,w+20,8,1,'#946b46','#4b352c');
}
function wallAndFloor(c:CanvasRenderingContext2D,L:Layout,room:RoomId,lang:Lang){
 const {width:w,height:h,compact}=L,top=compact?190:184;
 c.fillStyle=gradient(c,0,0,0,h,[[0,'#253944'],[.28,'#334548'],[1,'#17282c']]);c.fillRect(0,0,w,h);
 // Warm local masonry and timber frames at the back of the room.
 rect(c,8,9,w-16,top-14,3,'#584b41','#8f7b60',1.2);
 for(let yy=18;yy<top;yy+=13){line(c,[[10,yy],[w-10,yy]],'#6a574966',1);for(let xx=10+(yy%2)*14;xx<w-10;xx+=30)line(c,[[xx,yy],[xx,yy+12]],'#6b584955',1)}
 const pad=compact?18:24,gap=compact?12:30,viewW=(w-pad*2-gap)*.58,second=w-pad*2-gap-viewW;
 windowFrame(c,pad,20,viewW,top-58,mountainView,lang);
 windowFrame(c,pad+viewW+gap,20,second,top-58,templeView,lang);
 rect(c,10,top-19,w-20,18,2,'#49372e','#a27c54',1);
 // Clearly distinguish this illustration from the actual office/location.
 label(c,lang==='ne'?'चरिकोट, दोलखा — सांकेतिक दृश्य':'CHARIKOT, DOLAKHA — ILLUSTRATED SETTING',w/2,top-10,compact?10:12,'#f4dcb7','center',700);
 c.fillStyle=gradient(c,0,top,0,h,[[0,'#526063'],[.45,'#3f4d50'],[1,'#253638']]);c.fillRect(10,top,w-20,h-top-12);
 for(let y=top+38;y<h;y+=compact?49:48)line(c,[[12,y],[w-12,y]],'#94a5a11b',1);
 for(let x=25;x<w;x+=70){line(c,[[w/2+(x-w/2)*.77,top],[x,h-12]],'#a2b1a11a',1)}
 // Woven runners and warm wood trim establish a local studio rather than a neon control board.
 const runnerX=w*.5- (compact?33:48),runnerW=compact?66:96;
 rect(c,runnerX,top+5,runnerW,h-top-29,3,'#513b36','#b58a58',1.1);
 rect(c,runnerX+5,top+10,runnerW-10,h-top-39,2,'#754a40');
 for(let y=top+22;y<h-38;y+=24){poly(c,[[w/2,y-8],[w/2+runnerW*.26,y],[w/2,y+8],[w/2-runnerW*.26,y]],'#c29c65');poly(c,[[w/2,y-4],[w/2+runnerW*.13,y],[w/2,y+4],[w/2-runnerW*.13,y]],'#374d4b')}
 rect(c,9,h-20,w-18,12,2,'#4e3a32','#947758');
 // Side planters, brass-toned lamps and stacked papers are part of the painted set.
 for(const xx of [23,w-23]){rect(c,xx-10,top+10,20,19,3,'#866247');line(c,[[xx,top+11],[xx,top-4]],'#557364',2);for(const k of [-1,1])ellipse(c,xx+k*7,top+1,7,3.5,'#7eaa87');}
 if(room==='court'){rect(c,w*.31,top+13,w*.38,23,3,'#593f39','#c0a06c');label(c,lang==='ne'?'प्रमाण र तर्क':'EVIDENCE & ARGUMENT',w/2,top+25,compact?12:14,'#f1d9ae','center',700)}
}
function deskShadow(c:CanvasRenderingContext2D,d:Desk){c.save();c.translate(d.x,d.y);c.scale(d.scale,d.scale);ellipse(c,0,51,91,20,'#0d1c2266');rect(c,-93,-42,186,103,9,'#66706b24','#80918b25');c.restore()}
function doc(c:CanvasRenderingContext2D,x:number,y:number,angle=0,fill='#f1ead7',sz=1){c.save();c.translate(x,y);c.rotate(angle);c.scale(sz,sz);rect(c,-14,-10,28,20,2,fill,'#a39375',.8);line(c,[[-9,-5],[9,-5]],'#61787a',1);line(c,[[-9,0],[5,0]],'#7c8c87',1);line(c,[[-9,5],[8,5]],'#61787a',1);c.restore()}
function screen(c:CanvasRenderingContext2D,p:Profile,x:number,y:number,active:boolean,t:number){
 rect(c,x-25,y-20,50,34,3,'#253139','#867962',1);rect(c,x-21,y-16,42,26,2,active?'#243e42':'#29383c');line(c,[[x,y+14],[x,y+20],[x-12,y+20],[x+12,y+20]],'#3e3733',2);
 const glow=active? p.color:'#92a49e';const wave=active?Math.floor(t*3)%4:0;
 if(p.action==='chart'){for(let i=0;i<5;i++)rect(c,x-15+i*7,y+6-(6+((i*3+wave)%5)*3),4,6+((i*3+wave)%5)*3,1,glow);line(c,[[x-16,y+5],[x-8,y-2],[x,y+1],[x+7,y-8],[x+15,y-11]],'#e0be79',1.2)}
 else if(p.action==='verify'){for(let i=0;i<3;i++){line(c,[[x-14,y-10+i*7],[x-11,y-7+i*7],[x-7,y-12+i*7]],i<=wave?glow:'#73817d',1.4);line(c,[[x-2,y-8+i*7],[x+13,y-8+i*7]],'#9baca4',.8)}}
 else if(p.action==='art'){poly(c,[[x-15,y+5],[x-4,y-7],[x+2,y-1],[x+10,y-11],[x+16,y+5]],glow);ellipse(c,x-11,y-11,2.8,2.8,'#dabb7d')}
 else if(p.action==='publish'||p.action==='judgment'){rect(c,x-11,y-12,22,20,1,'#b7bfa9');line(c,[[x-7,y-7],[x+7,y-7]],'#536661');line(c,[[x-7,y-3],[x+7,y-3]],'#536661');if(active)rect(c,x-7,y+1,14,5,1,'#a75c48')}
 else if(p.action==='critique'){for(let i=0;i<3;i++)line(c,[[x-14,y-10+i*7],[x+14,y-10+i*7]],i===wave%3?'#e49e83':'#96a7a0',1.1);line(c,[[x+4,y-3],[x+15,y-3]],'#f3ca7e',2)}
 else{for(let i=0;i<4;i++){line(c,[[x-15,y-10+i*6],[x-15+(i===wave&&active?11+Math.floor(t*13)%18:30-(i%2)*8),y-10+i*6]],i===wave?glow:'#829794',1.1)}}
}
function table(c:CanvasRenderingContext2D,d:Desk,p:Profile,active:boolean,t:number,lang:Lang,selected:boolean){
 c.save();c.translate(d.x,d.y);c.scale(d.scale,d.scale);
 if(active||selected){rect(c,-90,-41,180,101,10,active?'#edbf7330':'#e5ce9c18',active?p.color:'#ead0a2',active?1.8:1)}
 // Chair, brass lamp, wooden worktable and desk surface with depth.
 rect(c,-68,-34,41,50,9,'#262f34','#806447');rect(c,-64,-29,33,36,7,'#405054');
 poly(c,[[-88,5],[-76,-12],[75,-12],[91,5],[91,39],[-88,39]],'#775140','#45372f',1);
 poly(c,[[-88,5],[-76,-12],[75,-12],[91,5]],'#b88b61','#e0b585',1);
 rect(c,-88,5,179,28,2,'#7d523d','#b58a61',.8);rect(c,-80,30,10,16,1,'#50392e');rect(c,73,30,10,16,1,'#50392e');
 // Dhaka-inspired runner on worktable.
 dhaka(c,54,-8,23,13,'#84555a');
 // Distinct role instruments.
 screen(c,p,29,-19,active,t);
 doc(c,-9,0,-.07,'#efdfc0',.75);
 if(p.action==='source'){doc(c,-8,-3,.1,'#dbd7c2',.85);doc(c,-13,-6,-.08,'#e5caa9',.85)}
 if(p.action==='poem'){doc(c,1,-5,.1,'#f3e3c9',1);line(c,[[-4,-6],[5,-2]],'#a36a5d',1.4)}
 if(p.action==='art'){ellipse(c,-6,1,10,5,'#d2b88a');['#b75659','#497c91','#688c63'].forEach((v,i)=>ellipse(c,-12+i*6,0,2,2,v))}
 if(p.action==='judgment'||p.action==='argument'){doc(c,7,-1,.03,'#e9dac0',.9);rect(c,-8,-5,4,11,1,'#403b35')}
 // Small tea cup in the familiar local newsroom.
 ellipse(c,69,-2,5.5,4.5,'#d6b47b','#745a3d');ellipse(c,69,-3,3.5,2.5,'#755542');if(active){const yy=Math.sin(t*1.4)*2;line(c,[[69,-7],[67,-10+yy],[70,-13+yy]],'#e1dbc37a',.8)}
 // Name plate fixed to desk face, not a floating robot label.
 rect(c,-72,11,144,17,2,'#3c3432','#b49063',1);
 label(c,p.name[lang],0,20,p.id==='tathya'&&lang==='ne'?12:14,'#f5dfb9','center',700);
 ellipse(c,-77,19,3.2,3.2,active?p.color:'#9b9580');
 c.restore();
}
function person(c:CanvasRenderingContext2D,p:Profile,x:number,y:number,scale:number,active:boolean,walking:boolean,t:number,carry:boolean){
 c.save();c.translate(x,y);c.scale(scale,scale);const stride=walking?Math.sin(t*13)*5:0,bob=walking?Math.abs(Math.sin(t*13))*2.4:Math.sin(t*2+Object.keys(profiles).indexOf(p.id))*.55;
 ellipse(c,0,21,19,7,'#14202775');
 c.translate(0,-bob);
 // Feet and legs remain grounded; a small alternating stride drives departures.
 line(c,[[-7,7],[-8+stride,20]],'#282d33',7);line(c,[[7,7],[8-stride,20]],'#282d33',7);
 line(c,[[-10+stride,20],[-4+stride,20]],'#151d23',5);line(c,[[6-stride,20],[12-stride,20]],'#151d23',5);
 // Tailored Nepali clothing, practical office apparel, and varied shawls/waistcoats.
 poly(c,[[-18,-9],[-9,-17],[9,-17],[18,-9],[13,12],[-13,12]],p.clothes,'#3c302e',1);
 poly(c,[[-9,-16],[0,-7],[9,-16],[7,9],[-7,9]],'#e6cbae','#9c765c',.6);
 if(p.style==='shawl'||p.style==='bun'){poly(c,[[-18,-10],[-11,-18],[4,-11],[14,11],[7,15],[-8,-3]],p.style==='shawl'?'#bca1b0':'#c29c75');line(c,[[-11,-15],[9,14]],'#765454',1.5)}
 else{line(c,[[0,-7],[0,9]],'#6e5547',1);ellipse(c,0,0,1.3,1.3,'#d5b887');ellipse(c,0,6,1.3,1.3,'#d5b887')}
 // Role-specific arm gestures, including writing, pointing at evidence and carrying a document.
 const move=active&&!walking?Math.sin(t*(p.action==='draft'?10:p.action==='poem'?4.5:6))*3:stride*.4;
 const handY=walking?4:active?-1+move:7;
 line(c,[[-16,-8],[-22,3],[-14,handY]],p.clothes,7);line(c,[[16,-8],[22,3],[14,handY]],p.clothes,7);
 ellipse(c,-14,handY,3.4,3.5,p.skin);ellipse(c,14,handY,3.4,3.5,p.skin);
 if(active&&!walking){if(p.action==='argument'||p.action==='judgment')line(c,[[14,handY],[23,-12+move]],p.skin,3);else if(p.action==='poem'||p.action==='critique'||p.action==='art')line(c,[[14,handY],[20,handY-6]],'#dbbb78',1.6)}
 rect(c,-3,-20,6,7,2,p.skin);
 // Characterful faces: eyes, eyebrows, hair, glasses, and patterned Dhaka topis.
 if(p.style==='bun')ellipse(c,13,-33,6,7,p.hair);
 ellipse(c,0,-28,15,17,p.hair);
 ellipse(c,0,-25,12.8,14,p.skin);ellipse(c,-12,-26,2.3,4,p.skin);ellipse(c,12,-26,2.3,4,p.skin);
 if(p.style==='part'||p.style==='glasses'||p.style==='short'||p.style==='shawl'||p.style==='bun'){poly(c,[[-13,-29],[-14,-37],[-5,-44],[6,-43],[14,-35],[12,-29],[6,-35],[-3,-33],[-11,-35]],p.hair)}
 // Distinct traditional headwear silhouettes; visual styling does not assign an ethnicity to a role.
 switch(p.headwear){
 case 'dhaka':poly(c,[[-14,-33],[-14,-46],[-3,-50],[14,-46],[14,-33]],'#755257','#3e3435');c.save();c.beginPath();c.moveTo(-14,-33);c.lineTo(-14,-46);c.lineTo(-3,-50);c.lineTo(14,-46);c.lineTo(14,-33);c.closePath();c.clip();dhaka(c,-15,-52,30,20);c.restore();line(c,[[-14,-33],[14,-33]],'#d4aa7c',1);break;
 case 'shyade':rect(c,-16,-46,32,14,3,'#48433e','#2d2d2b');ellipse(c,0,-46,16,4,'#a7474e');rect(c,-16,-37,32,5,1,'#a84d52');line(c,[[-15,-39],[15,-39]],'#d4b66e',2);line(c,[[-15,-33],[15,-33]],'#65978c',1.7);for(let i=-11;i<=11;i+=8)poly(c,[[i,-44],[i+3,-41],[i,-39],[i-3,-41]],'#dfc27e');break;
 case 'shyamung':rect(c,-13,-57,26,25,3,'#8f403c','#3e3434');ellipse(c,0,-57,13,4,'#d7aa63');poly(c,[[-13,-50],[-8,-52],[0,-49],[8,-52],[13,-50],[13,-42],[-13,-42]],'#b98a52');for(let i=-9;i<=9;i+=6)poly(c,[[i,-47],[i+3,-45],[i,-43],[i-3,-45]],'#e7d49b');rect(c,-19,-39,38,9,4,'#48342c','#a98b68');line(c,[[-18,-35],[18,-35]],'#7f6751',1.5);break;
 case 'chatri':ellipse(c,0,-39,30,6,'#645c40');poly(c,[[-29,-39],[-18,-44],[-7,-53],[7,-53],[18,-44],[29,-39],[16,-35],[-16,-35]],'#c4a267','#745d3c');for(let i=-24;i<=24;i+=6)line(c,[[0,-51],[i,-39]],'#8f754b',.85);line(c,[[-29,-39],[-16,-35],[16,-35],[29,-39]],'#e5c68b',1.4);break;
 case 'paag':poly(c,[[-15,-33],[-17,-43],[-9,-53],[6,-54],[17,-45],[14,-33]],'#ad494a','#6c3737');line(c,[[-14,-38],[13,-47]],'#dc9c75',2.1);line(c,[[-15,-43],[7,-51]],'#e1b489',1.7);line(c,[[-5,-34],[15,-41]],'#e1b489',1.1);break;
 case 'paga':poly(c,[[-14,-33],[-15,-43],[-7,-49],[3,-54],[12,-45],[15,-33]],'#e0cfb3','#9e886a');poly(c,[[10,-41],[21,-39],[18,-25],[12,-33]],'#d3b995');line(c,[[-11,-41],[11,-38]],'#9d8c75',1.2);break;
 case 'bhadgaunle':poly(c,[[-14,-33],[-14,-46],[-2,-49],[14,-46],[14,-33]],'#2c3033','#161d22');line(c,[[-13,-34],[13,-34]],'#67605b',1.1);break;
 default:break;
 }
 line(c,[[-8,-29],[-4,-30]],'#513c34',1.15);line(c,[[4,-30],[8,-29]],'#513c34',1.15);
 const blink=active&&Math.floor(t*10+Object.keys(profiles).indexOf(p.id)*9)%49===0;
 if(blink){line(c,[[-7,-25],[-4,-25]],'#382d2a',1.2);line(c,[[4,-25],[7,-25]],'#382d2a',1.2)}else{ellipse(c,-5.5,-25,1.6,1.9,'#352c29');ellipse(c,5.5,-25,1.6,1.9,'#352c29')}
 if(p.style==='glasses'){rect(c,-10,-29,8.5,8,2,'#ffffff12','#342c2d',1);rect(c,1.5,-29,8.5,8,2,'#ffffff12','#342c2d',1);line(c,[[-1.5,-25],[1.5,-25]],'#342c2d',1)}
 line(c,[[0,-25],[-1,-21],[1,-21]],'#87583f',.9);line(c,[[-4,-17],[0,-16],[4,-17]],'#754b42',1.2);
 if(p.style==='bun'||p.style==='shawl')ellipse(c,0,-33,1.4,1.5,'#a64344');
 // Subtle agent status badge, rather than treating people as literal identities.
 rect(c,5,-6,4,5,1,'#dfd7bf');ellipse(c,7,-3,1.15,1.15,active?p.color:'#8f9b8e');
 if(carry)doc(c,18,1,.12,'#efdbb4',.95);
 c.restore();
}
function actor(d:Desk){return {x:d.x-44*d.scale,y:d.y-30*d.scale}}
function smooth(t:number){return t*t*(3-2*t)}
// Bounded corridor route around desks; no wall or desk clipping.
export function handoffPosition(a:Desk,b:Desk,progress:number):Pt{
 const start=actor(a),end=actor(b),laneA=a.y-79,laneB=b.y-79,corridor=Math.abs(a.x-b.x)>150?(a.x+b.x)/2:a.x+(a.x>300?-100:100),pts=Math.abs(a.y-b.y)<10?[start,{x:start.x,y:laneA},{x:end.x,y:laneB},end]:[start,{x:start.x,y:laneA},{x:corridor,y:laneA},{x:corridor,y:laneB},{x:end.x,y:laneB},end];const distances=pts.slice(1).map((p,i)=>Math.hypot(p.x-pts[i].x,p.y-pts[i].y));let left=smooth(clamp(progress,0,1))*distances.reduce((x,y)=>x+y,0);
 for(let i=0;i<distances.length;i++){const length=distances[i];if(left<=length||i===distances.length-1){const z=length?clamp(left/length,0,1):0;return {x:pts[i].x+(pts[i+1].x-pts[i].x)*z,y:pts[i].y+(pts[i+1].y-pts[i].y)*z}}left-=length}
 return end;
}
export class NewsroomPainter{
 readonly ctx:CanvasRenderingContext2D;
 private backdrop:HTMLCanvasElement|null=null;
 private layout:Layout;
 private pixelRatio=1;
 constructor(private canvas:HTMLCanvasElement,private room:RoomId,private lang:Lang,compact:boolean){const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas unavailable');this.ctx=ctx;this.layout=roomLayout(room,compact)}
 resize(cssWidth:number,compact:boolean,quality=1.35){
  this.layout=roomLayout(this.room,compact);const L=this.layout,ratio=clamp(cssWidth/L.width*quality,.65,1.7);this.pixelRatio=ratio;
  this.canvas.width=Math.round(L.width*ratio);this.canvas.height=Math.round(L.height*ratio);
  const base=document.createElement('canvas');base.width=this.canvas.width;base.height=this.canvas.height;const c=base.getContext('2d');if(c){c.setTransform(ratio,0,0,ratio,0,0);wallAndFloor(c,L,this.room,this.lang);L.desks.forEach(d=>deskShadow(c,d));this.backdrop=base}
 }
 draw(frame:SceneFrame,t:number,selected:RoleId|null,reduced=false){
  const c=this.ctx,L=this.layout;let from:Desk|undefined,to:Desk|undefined;
  c.setTransform(1,0,0,1,0,0);if(this.backdrop)c.drawImage(this.backdrop,0,0);else{c.fillStyle=palette.dark;c.fillRect(0,0,this.canvas.width,this.canvas.height)}
  c.setTransform(this.pixelRatio,0,0,this.pixelRatio,0,0);
  const returning=frame.phase==='work'&&frame.from!==null&&frame.from!==frame.to&&frame.progress*frame.step.seconds<1.8;
  if(frame.phase==='transfer'||returning){from=L.desks.find(d=>d.id===frame.from);to=L.desks.find(d=>d.id===frame.to)}
  // Paint back-to-front. Desks and people have visible physical depth.
  for(const d of [...L.desks].sort((a,b)=>a.y-b.y)){
   const p=profiles[d.id],working=frame.phase==='work'&&frame.to===d.id,receiving=frame.phase==='transfer'&&frame.to===d.id;
   if(d.id!==from?.id||reduced){const pos=actor(d);person(c,p,pos.x,pos.y,d.scale,working,false,reduced?0:t,false)}
   table(c,d,p,working||receiving,reduced?0:t,this.lang,selected===d.id);
  }
  if(from&&to&&!reduced){const pos=handoffPosition(from,to,returning?1-frame.progress*frame.step.seconds/1.8:frame.progress);person(c,profiles[from.id],pos.x,pos.y,from.scale,true,true,t,!returning);
    // The carried paper is visible in the moving agent's hand, not a generic light packet.
    ellipse(c,pos.x,pos.y+23,23,8,'#e9c17c24');
  }
  if(frame.phase==='rest'){const ed=L.desks.find(d=>d.id===frame.to);if(ed){c.save();c.translate(ed.x+66,ed.y-57);rect(c,-14,-12,28,23,3,'#d3b681','#6e563f');line(c,[[-6,-1],[-1,5],[7,-5]],'#495f4e',2);c.restore()}}
 }
}
