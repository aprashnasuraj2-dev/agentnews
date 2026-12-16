import {leadScore} from './discovery';
import {sameReportEvent} from './reader-trust';
import {categories,type Category,type Story,type StoryCategory,type StoryScope} from './types';

const nepaliPlaces=/नेपाल(?:मा|को|का|की|ले|लाई|सँग|मै)?|नेपाली|काठमा(?:डौँ|डौं|ण्डौ|न्डु)|काठमाडौँ|माइतीघर|कोशी|कोसी|मधेश|बागमती|गण्डकी|लुम्बिनी|कर्णाली|सुदूरपश्चिम|पोखरा|विराटनगर|वीरगन्ज|जनकपुर|दोलखा|झापा|म्याग्दी|धादिङ|रुपन्देही|चितवन|नेपालगन्ज|धरान|धनगढी|डडेल्धुरा|सिन्धुपाल्चोक|रसुवा|गोरखा|अछाम|पर्सा|सप्तरी|बाँके|बर्दिया|सर्लाही|रौतहट|नवलपरासी|भक्तपुर|ललितपुर|सिंहदरबार|बालुवाटार|शीतलनिवास|रवि लामिछाने|बालेन शाह|शेरबहादुर देउवा|देउवा पक्ष|केपी शर्मा ओली|राष्ट्रिय स्वतन्त्र पार्टी|रास्वपा|संघीय संसद् सचिवालय|nepal(?:ese|i)?\b|kathmandu\b|pokhara\b|singha durbar\b/iu;
const worldPlaces=/युक्रेन|जेलेन्स्की|रुस(?:ले|को|मा|सँग)?|रूस|मस्को|किभ|कीभ|ट्रम्प|बाइडेन|(?:अमेरिका|अमेरिकी)|भारत(?:ीय|ले|को|मा|सँग)?|दिल्ली|पाकिस्तान|चीन(?:ी|ले|को|मा|सँग)?|बेइजिङ|इजरायल|गाजा|सिरिया|इरान|इराक|लेबनान|फ्रान्स|जर्मनी|जापान|टोकियो|कोरिया|अस्ट्रेलिया|अष्ट्रेलिया|फ्रेमन्टल|क्यानडा|ब्राजिल|बेलायत|बेलायती|लन्डन|सोमालिया|सोमाली|कोलम्बिया|कोलम्बियाली|अफगानिस्तान|म्यानमार|इन्डोनेसिया|फिलिपिन्स|भियतनाम|सिङ्गापुर|सिंगापुर|न्युजिल्यान्ड|न्युजिल्याण्ड|अर्जेन्टिना|भारतीय प्रिमियर लिग|पाकिस्तान सुपर लिग|आईपीएल|आइपिएल|थाइल्यान्ड|बङ्गलादेश|श्रीलङ्का|मलेसिया|साउदी|कतार|\b(?:ukraine|zelenskyy?|russia|trump|biden|united states|india|delhi|china|beijing|israel|gaza|iran|france|germany|japan|australia|fremantle|canada|london|united kingdom|bangladesh|qatar|somalia|colombia|afghanistan|new zealand|indian premier league|pakistan super league|ipl)\b/iu;

const wholePlace=(pattern:RegExp)=>new RegExp('(?:^|[^\\p{L}\\p{M}\\p{N}])(?:'+pattern.source+')(?:हरूले|हरूसँग|हरूमा|हरूका|हरूको|हरू|बाट|माथि|तर्फ|बीच|सँगै|सँग|सम्म|भरि|लाई|देखि|ले|मै|मा|का|को|की)?(?![\\p{L}\\p{M}\\p{N}])','iu');
const nePlace=wholePlace(nepaliPlaces),worldPlace=wholePlace(worldPlaces);
const neContext=wholePlace(/(?:काठमाडौँ|काठमाडौं|काठमाण्डौ|सिंहदरबार|शीतलनिवास|बालुवाटार)(?:स्थित)?|नेपालको संविधान|नेपाल सरकार|नेपाल राष्ट्र बैंक|सङ्घीय संसद सचिवालय|संघीय संसद् सचिवालय/u);

export function classifyStoryDesk(raw:string,headline:string,recordedScope?:string,reportedSummary?:string):{category:StoryCategory;scope:StoryScope}{
  const line=headline.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ');
  const ne=nePlace.test(line),world=worldPlace.test(line);
  // Some legacy headlines omit the country even when the public reporting names
  // a specific place or institution. Do not infer scope from a publisher's
  // domain, 'BBC Nepali', or the article's language.
  const context=raw==='politics'&&!ne&&!world?reportedSummary?.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' '):undefined;
  const contextScope=context&&neContext.test(context)?(worldPlace.test(context)?'cross-border':'nepal'):'unclassified';
  const supported=['nepal','world','cross-border','unclassified'] as const;
  const scope=supported.includes(recordedScope as StoryScope)?recordedScope as StoryScope:
    ne&&world?'cross-border':raw==='national'?'nepal':raw==='international'?'world':
    ne?'nepal':world?'world':contextScope;
  const category=raw==='politics'?(scope==='nepal'?'national':scope==='world'?'international':'politics'):
    categories.includes(raw as Category)?raw as Category:'other';
  return {category,scope};
}

export const HOMEPAGE_LEAD_MAX_AGE_MS=2*60*60*1000;
const clock=(s:Story)=>Date.parse(s.date);
const headlineKey=(s:Story)=>s.headline.ne.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').toLowerCase().trim();
export function geographicLane(s:Story):'nepal'|'world'|null{
  const scope=s.scope??classifyStoryDesk(s.category,s.headline.ne).scope;
  if(scope==='nepal'||scope==='world')return scope;
  if(scope==='cross-border'){
    // Cross-border coverage may take one slot when the published desk is explicit.
    // Otherwise keep it in its topic shelf rather than guessing the primary edition.
    return s.category==='national'?'nepal':s.category==='international'?'world':null;
  }
  return null;
}
const deskOrder:Category[]=['national','international','economy','society','health','education','tech','employment','environment','tourism','market','sports','entertainment','opinion'];
const byRecency=(a:Story,b:Story)=>clock(b)-clock(a)||a.id.localeCompare(b.id);
const samePlacement=(a:Story,b:Story)=>a.id===b.id||headlineKey(a)===headlineKey(b)||
  // A separately authored opinion is not a duplicate of the news it comments on.
  ((a.category==='opinion')===(b.category==='opinion')&&sameReportEvent(a,b));

export function newspaperFrontPage(items:Story[],now=Date.now()){
  const chronological=[...new Map(items.filter(s=>!s.demo&&!s.launch&&Number.isFinite(clock(s))).map(s=>[s.id,s])).values()].sort(byRecency);
  const chosen:Story[]=[];
  const used=(story:Story)=>chosen.some(other=>samePlacement(other,story));
  const claim=(story:Story)=>{chosen.push(story);return story};
  const recent=chronological.filter(s=>clock(s)>=now-72*3600e3&&clock(s)<=now+5*60e3);
  const coverage=(scope:'nepal'|'world')=>recent.filter(s=>s.category!=='opinion'&&geographicLane(s)===scope);
  const findLead=(scope:'nepal'|'world')=>{
    const eligible=coverage(scope).filter(s=>clock(s)>=now-HOMEPAGE_LEAD_MAX_AGE_MS&&clock(s)<=now);
    const newest=eligible[0]?clock(eligible[0]):now;
    const lead=eligible.slice().sort((a,b)=>leadScore(b,newest)-leadScore(a,newest)||byRecency(a,b)).find(s=>!used(s));
    return lead?claim(lead):null;
  };
  const nepal=findLead('nepal'),world=findLead('world');
  const reserveLatest=(scope:'nepal'|'world')=>{
    const candidate=coverage(scope).find(s=>!used(s)&&(
      !deskOrder.includes(s.category as Category)||chronological.some(other=>other.category===s.category&&!used(other)&&!samePlacement(other,s))
    ));
    return candidate?[claim(candidate)]:[];
  };
  const nepalLatest=reserveLatest('nepal'),worldLatest=reserveLatest('world');
  const desks=deskOrder.map(category=>{
    // Archive fallback comes from the same existing snapshot, never from a new request.
    const stories:Story[]=[];
    for(const story of chronological){
      if(stories.length>=3)break;
      if(story.category===category&&!used(story))stories.push(claim(story));
    }
    return {category,stories};
  });
  const takeRemaining=(rows:Story[],count:number)=>{
    const out:Story[]=[];
    for(const row of rows){if(out.length>=count)break;if(!used(row))out.push(claim(row))}
    return out;
  };
  // When a sparse edition's remaining items are already visible in the desk shelf,
  // do not manufacture a replacement just to fill the gap.
  const editions=[{scope:'nepal' as const,lead:nepal,latest:[...nepalLatest,...takeRemaining(coverage('nepal'),2-nepalLatest.length)].sort(byRecency)},{scope:'world' as const,lead:world,latest:[...worldLatest,...takeRemaining(coverage('world'),2-worldLatest.length)].sort(byRecency)}];
  const other=takeRemaining(recent.filter(s=>!geographicLane(s)),4);
  return {editions,desks,other,hasStories:chronological.length>0};
}
