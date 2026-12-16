import {text as t,editorialText,type Text,type Page} from './types';

export const themes = ['hope','loss','migration','power','nature','justice','belonging'] as const;
export const moods = ['reflective','tender','solemn','resilient'] as const;
export type PoemTheme = typeof themes[number];
export type PoemMood = typeof moods[number];
export interface Poem {
  id: string;
  date: string;
  titleNe: string;
  titleEn?: string;
  linesNe: readonly string[];
  linesEn?: readonly string[];
  theme: PoemTheme;
  mood: PoemMood;
  inspiredByStoryIds: readonly string[];
  inspiration: Text;
  poetNote: Text;
  agentVersion: string;
  isDemo: boolean;
  launch?: boolean;
}
export const themeNames: Record<PoemTheme,Text> = {
  hope:t('आशा','Hope'),loss:t('वियोग','Loss'),migration:t('प्रवास','Migration'),
  power:t('शक्ति','Power'),nature:t('प्रकृति','Nature'),justice:t('न्याय','Justice'),belonging:t('आफ्नोपन','Belonging')
};
export const moodNames: Record<PoemMood,Text> = {
  reflective:t('चिन्तनशील','Reflective'),tender:t('कोमल','Tender'),solemn:t('गम्भीर','Solemn'),resilient:t('अडिग','Resilient')
};
export const kaviGuardrails = [
  t('हरेक कविता मौलिक सिर्जना हुनुपर्छ। विद्यमान प्रतिलिपि अधिकारयुक्त कविता, विशिष्ट कविको चिनिने शैली वा प्रसिद्ध पङ्क्तिको नक्कल गरिँदैन।','Write original poetry; never reproduce or closely imitate copyrighted poems, a specific poet’s distinctive style, or signature lines.'),
  t('कुनै वास्तविक व्यक्तिलाई नाम लिएर होच्याउने वा धर्म, जात, जातीयता वा लैङ्गिक पहिचानलाई निशाना बनाउने काम गरिँदैन।','Never target or mock real named individuals, religion, caste, ethnicity or gender.'),
  t('दुःखद घटना र पीडितको गरिमालाई सम्मान गरिन्छ; पीडालाई सनसनी वा मनोरञ्जनको साधन बनाइँदैन।','Treat tragedies and victims with dignity, without exploitation or sensationalism.'),
  t('एआईको लेखकीय परिचय, प्रकाशन मिति र सिर्जनात्मक सन्दर्भ स्पष्ट देखाइन्छ। कविता समाचारको सार वा तथ्यगत दाबी होइन।','Always display AI authorship, publication date and creative context. Poetry is not a news summary or factual claim.')
] as const;

const NEPAL_OFFSET=20700000;
export function kathmanduPoemDate(now=Date.now()):string {
  return new Date(now+NEPAL_OFFSET).toISOString().slice(0,10);
}
export type ArchiveQuery={theme?:PoemTheme;mood?:PoemMood;date?:string;page?:number;pageSize?:number;ids?:readonly string[]};
export interface PoemApi{
  today(signal?:AbortSignal):Promise<Poem|null>;
  archive(query?:ArchiveQuery,signal?:AbortSignal):Promise<Page<Poem>>;
  byId(id:string,signal?:AbortSignal):Promise<Poem|null>;
}
type LivePoem={id:string;published_date:string;title_ne:string;lines:string[];theme:string;mood:string;inspiration_ne:string;poet_note_ne:string;inspired_story_ids:string[];agent_version:string;is_demo?:number};
function mapPublishedPoem(p:LivePoem):Poem{return {id:p.id,date:p.published_date,titleNe:p.title_ne,linesNe:p.lines,theme:themes.includes(p.theme as PoemTheme)?p.theme as PoemTheme:'belonging',mood:moods.includes(p.mood as PoemMood)?p.mood as PoemMood:'reflective',inspiredByStoryIds:p.inspired_story_ids||[],inspiration:editorialText(p.inspiration_ne),poetNote:editorialText(p.poet_note_ne),agentVersion:p.agent_version,isDemo:Boolean(p.is_demo),launch:p.id==='launch-poem'}}
async function publishedPoems(signal?:AbortSignal):Promise<Poem[]>{try{const r=await fetch('/api/public/poems',{signal});if(!r.ok)throw new Error('snapshot missing');const data=await r.json() as {items:LivePoem[]};return data.items.filter(p=>!p.is_demo&&p.id!=='launch-poem').map(mapPublishedPoem)}catch(e){if(signal?.aborted)throw e;return []}}
export const poemApi:PoemApi={
 async today(signal){const all=await publishedPoems(signal);return all.find(p=>p.date===kathmanduPoemDate())||null},
 async archive(q={},signal){const all=(await publishedPoems(signal)).filter(p=>(!q.theme||p.theme===q.theme)&&(!q.mood||p.mood===q.mood)&&(!q.date||p.date===q.date)&&(!q.ids||q.ids.includes(p.id)));const size=Math.max(1,Math.min(28,q.pageSize||6)),pages=Math.max(1,Math.ceil(all.length/size)),page=Math.max(1,Math.min(pages,q.page||1));return {items:all.slice((page-1)*size,page*size),total:all.length,page,pageSize:size,pages}},
 async byId(id,signal){if(!/^poem_[a-z0-9_-]+$/.test(id))return null;try{const r=await fetch('/api/public/poem/'+encodeURIComponent(id),{signal});if(!r.ok)return null;const x=await r.json() as {poem:LivePoem};return x.poem?.id===id&&!x.poem.is_demo?mapPublishedPoem(x.poem):null}catch(e){if(signal?.aborted)throw e;return null}}
};
