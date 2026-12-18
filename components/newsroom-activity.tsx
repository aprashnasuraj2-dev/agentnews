'use client';
import {useEffect,useSyncExternalStore,useCallback,useState} from 'react';
import Link from 'next/link';
import {api} from '@/lib/api';
import {shortStoryPath} from '@/lib/social-preview.js';
import {finalRecordedHandoff} from '@/lib/recorded-handoff';
import {getArenaTrace,subscribeArenaTrace,restoreArenaTraces} from '@/lib/arena-cache';
import {EditorialReviewRecord} from './editorial-handoff';
import {NewsroomShare} from './story-share';
import {useEdition} from './preferences';
import type {AgentEvent} from '@/lib/types';
import {NewsroomFloor,type JournalEvent,type PendingWork} from './newsroom-floor';
export type Activity={id:string;agent:string;purpose:string;provider?:string|null;model?:string|null;started_at:number;finished_at?:number|null;status:string;valid_until?:number|null;actual_tokens?:number|null;latency_ms?:number|null;day?:string|null};
export type CourtStageTrace={stage:string;agent:string;provider:string;model:string;elapsed_ms:number;completed_at:number;first_round:number;round_count:number};
export type CourtRound={side:'for'|'against';stage:string;text_ne:string;evidence_ids:string[]};
export type CourtSource={article_id:string;outlet_name:string;headline_ne:string;url:string};
export type ActivitySnapshot={ok:boolean;generated_at:number;day:string;activity:Activity[];journal?:JournalEvent[];pending?:PendingWork[];court:{day:string;state:string;headline_ne:string|null;completed:number;rounds:CourtRound[];trace:CourtStageTrace[];sources:CourtSource[];next_attempt_at:number|null;reason:string|null};feeds:{enabled:number;last_success_at:number|null;tick_minutes:number;minimum_interval_minutes:number;max_feeds_per_tick:number}};
const desks=[['sankalak','सङ्कलक','Collector','inbox'],['lekhak','लेखक','Writer','pen'],['vishleshak','विश्लेषक','Analyst','chart'],['tathya','तथ्य','Fact desk','check'],['aalochak','आलोचक','Critic','search'],['sampadak','सम्पादक','Editor','check'],['kavi','कवि','Poet','pen'],['byangyakar','व्यङ्ग्यकार','Satirist','spark'],['chitrakar','चित्रकार','Illustrator','image'],['adhivakta','अधिवक्ता','Advocate','scale'],['pratibadi','प्रतिवादी','Opponent','scale'],['nyayadhish','न्यायाधीश','Judge','scale']] as const;
function Glyph({kind}:{kind:string}){const paths:Record<string,string>={inbox:'M3 5h18v14H3z M3 12h5l2 3h4l2-3h5',pen:'M4 20l4-1L20 7l-4-4L4 15z M13 6l5 5',chart:'M3 20V4 M3 20h18 M7 16l4-5 4 2 5-7',check:'M4 4h16v16H4z M8 12l3 3 5-6',search:'M15 15l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',spark:'M12 2l2 7 7 3-7 2-2 8-2-8-7-2 7-3z',image:'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M15 8h1',scale:'M12 3v18 M6 21h12 M4 7h16 M6 7l-4 7h8z M18 7l-4 7h8z'};return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]||paths.check}/></svg>}

const agentName=(id:string,ne:boolean)=>{const desk=desks.find(d=>d[0]===id);return desk?desk[ne?1:2]:id};
function RecordedHandoff({trace,events,headline,mini,storyId}:{trace:ReturnType<typeof getArenaTrace>;events:AgentEvent[];headline?:string;mini:boolean;storyId?:string}){
 const {lang}=useEdition(),ne=lang==='ne';
 const legacy=events.filter(e=>trace?.handoff||e.kind!=='critique');
 const pair=finalRecordedHandoff(legacy), subject=trace?.storyId||storyId;
 const [request,setRequest]=useState<'idle'|'loading'|'done'>('idle');
 const timestamp=trace?.recordedAt?new Date(trace.recordedAt):null;
 const date=timestamp?new Intl.DateTimeFormat(ne?'ne-NP':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kathmandu'}).format(timestamp):null;
 if(trace?.handoff)return <EditorialReviewRecord handoff={trace.handoff}/>;
 if(!pair)return mini?null:<aside className="newsroom-meta" aria-label={ne?'अभिलेखित कार्य':'Recorded activity'}>
  <p>{ne?'माथिको दृश्य उदाहरण हो, हाल चलिरहेको कामको प्रत्यक्ष प्रसारण होइन।':'The animation is illustrative, not a live feed of work.'}</p>
  <p>{request==='done'?(ne?'यस दृश्यका लागि प्रकाशनको कार्य अभिलेख भेटिएन।':'No published handoff was found for this view.'):(ne?'प्रकाशित कार्यको उपलब्ध अभिलेख हेर्न सक्नुहुन्छ।':'You can check for the latest available published handoff.')}</p>
  {request!=='done'&&<button type="button" className="outline" disabled={request==='loading'} onClick={()=>{setRequest('loading');void api.stories({pageSize:1}).finally(()=>setRequest('done'))}}>{request==='loading'?(ne?'अभिलेख खोज्दै…':'Checking the archive…'):(ne?'प्रकाशित कार्य हेर्नुहोस्':'Load the latest published handoff')}</button>}
 </aside>;
 return <aside className="newsroom-meta" aria-label={ne?'अन्तिम अभिलेखित हस्तान्तरण':'Last recorded handoff'}>
  <h3>{ne?'अन्तिम अभिलेखित हस्तान्तरण':'Last recorded handoff'}</h3>
  <p><strong>{agentName(pair.from.agent,ne)} → {agentName(pair.to.agent,ne)}</strong>{date&&<> · <time dateTime={timestamp!.toISOString()}>{date} NPT</time></>}</p>
  {subject&&(headline||trace?.headline)&&<p><Link href={shortStoryPath({id:subject},lang)} prefetch={false}><span lang="ne">{headline||trace?.headline}</span></Link></p>}
  <p>{ne?'प्रकाशित समाचारको अभिलेख हो; माथिको दृश्य प्रत्यक्ष प्रसारण होइन।':'From a published story’s record. The animation above is not live activity.'}</p>
  {!mini&&<details><summary>{ne?'प्रकाशनसम्मका अभिलेखित चरण':'Recorded steps to publication'}</summary><ol className="newsroom-log">{legacy.filter(e=>!e.demo&&e.id<=pair.to.id).map(e=><li key={e.id}><strong>{agentName(e.agent,ne)}:</strong> <span lang="ne">{e.message.ne}</span></li>)}</ol></details>}
 </aside>;
}
export function NewsroomActivity({mini=false,events,headline,storyId}:{mini?:boolean;events?:AgentEvent[];headline?:string;storyId?:string}){
 const {lang}=useEdition(),ne=lang==='ne';const read=useCallback(()=>getArenaTrace(storyId),[storyId]);const cached=useSyncExternalStore(subscribeArenaTrace,read,()=>null);
 useEffect(()=>{restoreArenaTraces()},[]);
 const recorded=(events?.some(e=>!e.demo)?events:cached?.events||[]).filter(e=>cached?.handoff||e.kind!=='critique');
 return <section className="newsroom-live" aria-label={ne?'समाचारकक्षको कार्यप्रवाह':'Newsroom activity'}><div className="newsroom-live-head"><div><span className="newsroom-kicker">{ne?'आलोचक · समाचारकक्ष':'Aalochak · Newsroom'}</span><h2>{ne?'ए आई एजेन्ट समाचारकक्ष':'AI Agent Newsroom'}</h2></div></div><NewsroomFloor ne={ne} headline={headline} mini={mini} events={recorded} traceHeadline={headline||cached?.headline} traceTime={cached?.recordedAt}/><RecordedHandoff trace={cached} events={recorded} headline={headline} mini={mini} storyId={storyId}/><NewsroomShare/></section>
}
export function RoleSummary({trace,ne}:{trace:CourtStageTrace[];ne:boolean}){return <div className="court-role-summary">{['adhivakta','pratibadi','nyayadhish'].map(id=>{const records=trace.filter(t=>t.agent===id);const d=desks.find(x=>x[0]===id)!;return <div key={id}><Glyph kind="scale"/><strong>{ne?d[1]:d[2]}</strong><small>{records.length?(ne?'तर्क प्रस्तुत':'Arguments recorded'):ne?'विवरण उपलब्ध छैन':'Details unavailable'}</small></div>})}</div>}

export function CourtActivity({published=false}:{published?:boolean}){const {lang}=useEdition(),ne=lang==='ne';return <section className="newsroom-live court-live-board" aria-label={ne?'आजको स्वतः सञ्चालित बहस':'Daily autonomous debate'}><div className="newsroom-live-head"><div><span className="newsroom-kicker">{ne?'दैनिक स्वतः सञ्चालित अदालत':'DAILY AUTONOMOUS COURT'}</span><h2>{ne?'बहसको कार्यप्रवाह':'How the debate proceeds'}</h2></div></div><NewsroomFloor ne={ne} courtOnly/><p className="newsroom-meta">{published?(ne?'तल प्रकाशित बहस र प्रमाण पढ्नुहोस्।':'Read the published debate and evidence below.'):(ne?'यो उदाहरण मात्र हो; प्रकाशित बहस होइन।':'This is an illustration, not a published debate.')}</p></section>}

