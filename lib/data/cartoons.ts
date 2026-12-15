import {editorialText as t,type Cartoon} from '../types';
type Row=[number,Cartoon['motif'],string,string,string,string,string,string];
const rows:Row[]=[
[1,'budget','हिसाबको चस्मा','The ledger lens','खर्च देखियो, प्रमाण कहाँ?','Spending visible, evidence where?','चस्माले बजेटको देखिने अङ्क र नदेखिने प्रमाणबीचको दूरी जनाउँछ।','The lens represents the gap between visible budget numbers and missing evidence.'],
[2,'roads','रिबन र खाल्डो','Ribbon and pothole','उद्घाटनअघि बाटो पनि हेरौँ।','Look at the road before the ribbon.','रिबन औपचारिकता र खाल्डो मर्मतको चुनौती हो।','The ribbon represents ceremony; the pothole represents maintenance.'],
[8,'internet','साझा तार','Shared cable','तार साझा, जिम्मेवारी पनि।','Shared cable, shared responsibility.','दुई टावर र एउटा तारले वैकल्पिक मार्गको आवश्यकता देखाउँछन्।','Two towers and one cable symbolize the need for redundancy.'],
[22,'school','खुलेको पुस्तक','The open book','पाना होइन, बुझाइ गनौँ।','Count understanding, not pages.','खुला पुस्तक र प्रश्नचिह्न सिकाइको वास्तविक परिणामको प्रतीक हुन्।','An open book and question mark symbolize real learning outcomes.'],
[28,'water','थोपा र प्रतिवेदन','Drop and report','पानीलाई प्रतिवेदनले पुग्दैन।','Water needs more than reports.','थोपाले जलस्रोत र कागजले प्रशासनिक काम जनाउँछ।','The drop represents water resources; paper represents administrative work.'],
[10,'market','उकालो ग्राफ','The uphill graph','चुचुरो देखियो, बाटो कस्तो?','The summit is visible; what about the trail?','ग्राफ र पहाडले मूल्य परिवर्तन र सहभागिताको भिन्नता देखाउँछन्।','Graph and mountain contrast price movement with market participation.'],
[25,'clinic','दुईवटा पालो','Two queues','फोन र प्रत्यक्ष दुवैलाई ठाउँ।','Room for phone and walk-in patients.','दुई लाइनले सेवाका वैकल्पिक माध्यम जनाउँछन्।','Two queues symbolize alternative access channels.'],
[31,'tourism','झोला र हिसाब','The bag and the bill','फोहोरको शुल्कको हिसाब राखौँ।','Account for the waste fee.','झोला, पहाड र रसिदले पर्यटन खर्चको जिम्मेवारी देखाउँछन्।','Bag, mountain and receipt represent accountability for tourism costs.'],
[11,'energy','बत्ती र अङ्क','Lamp and numbers','अङ्कले मात्रै बत्ती बल्दैन।','Numbers alone do not light a lamp.','बत्ती वास्तविक सेवा र अङ्क बजारको प्रतीक हुन्।','The lamp represents actual service; numbers represent the market.'],
[20,'books','साँझको पुस्तकालय','Evening library','ढोका खुलोस्, बाटो पनि।','Open the door and the route.','पुस्तक र घडीले पहुँच र सेवा समयको सम्बन्ध देखाउँछन्।','Books and clock show the relationship between access and opening hours.'],
[17,'jobs','सीपको साँचो','The skills key','प्रमाणपत्रले ढोका खोल्न सकोस्।','May the certificate unlock a door.','साँचो सीपको मान्यता र ढोका रोजगारीको प्रतीक हो।','A key represents skills recognition; the door represents employment.'],
[34,'sport','खुला मैदान','The open field','अङ्कपत्र पनि खेलको भाग।','Score sheets are part of the game.','बल र अङ्कपत्रले निष्पक्ष छनोट देखाउँछन्।','Ball and score sheet symbolize fair selection.'],
[37,'film','टाढाको पर्दा','The distant screen','पर्दा सबैका लागि।','A screen for everyone.','पर्दा र टिकटले सांस्कृतिक पहुँचको प्रश्न उठाउँछन्।','Screen and ticket raise the question of cultural access.'],
[4,'trade','सीमाको पुल','The border bridge','सहमतिको पुलमा काम पनि चलोस्।','May the agreement bridge carry actual traffic.','पुल र बाकसले व्यापार कार्यान्वयनको क्षमता देखाउँछन्।','Bridge and boxes symbolize trade implementation capacity.'],
[30,'forest','छुटेको बाटो','The missing path','फोहोर छुट्याएपछि कहाँ?','Where does waste go after sorting?','तीन भाँडा र एउटै बाटोले अन्तिम व्यवस्थापनको चुनौती जनाउँछन्।','Three containers and one path symbolize downstream waste management.']
];
export const cartoons:Cartoon[]=rows.map(([id,motif,tn,te,cn,ce,sn,se],i)=>({id:'cartoon-'+(i+1),date:new Date(Date.UTC(2026,11,15-i)).toISOString().slice(0,10),storyId:'story-'+String(id).padStart(2,'0'),motif,title:t(tn,te),caption:t(cn,ce),symbolism:t(sn,se),demo:true}));
