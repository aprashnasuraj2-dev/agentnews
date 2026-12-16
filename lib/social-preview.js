export const PUBLIC_ORIGIN='https://nepaliaiagent.pages.dev';
const topicIds={'story_313d9396a4bac50b800b':'parliament','story_8c2c17e514fb829f8402':'credit'};
export const THUMBNAIL_TOPICS=['national','international','tech','market','economy','employment','society','education','health','environment','tourism','sports','entertainment','opinion','parliament','credit','newsroom'];
export function socialTopic(story={}){
 const id=story.id||'',headline=typeof story.headline_ne==='string'?story.headline_ne:story.headline?.ne||'';
 if(topicIds[id])return topicIds[id];
 if(/प्रतिनिधिसभा|संसद्|संसदीय|अधिवेशन/.test(headline))return 'parliament';
 if(/कर्जा|ब्याजदर|बैंकिङ/.test(headline))return 'credit';
 const cat=story.category==='politics'?'national':story.category;
 return THUMBNAIL_TOPICS.includes(cat)?cat:'opinion';
}
export const socialImagePath=story=>'/og/'+socialTopic(story)+'.png';
export function shortStoryPath(story,lang='ne'){
 const id=String(story.id||'');
 if(/^story_[0-9a-f]{20}$/.test(id))return '/'+(lang==='en'?'e':'n')+'/'+id.slice(6);
 if(/^launch-[a-z]+$/.test(id))return '/'+(lang==='en'?'f':'l')+'/'+id.slice(7);
 return '/'+(lang==='en'?'en':'ne')+(id.startsWith('story-')?'/story/'+encodeURIComponent(id)+'/':'/story/read/?id='+encodeURIComponent(id));
}
export const shortStoryUrl=(story,lang='ne')=>PUBLIC_ORIGIN+shortStoryPath(story,lang);

export const normalizeStoryId=id=>/^[0-9a-f]{20}$/.test(String(id))?'story_'+id:String(id||'');
