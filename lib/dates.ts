import NepaliDate from 'nepali-date-converter';
import type {Language} from './types';
import {numeral} from './i18n';
export function kathmanduDay(date:Date):string {return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kathmandu',year:'numeric',month:'2-digit',day:'2-digit'}).format(date)}
export function dates(date:Date,lang:Language,neDigits:boolean){const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kathmandu',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date);const get=(kind:string)=>Number(parts.find(p=>p.type===kind)?.value);const local=new Date(get('year'),get('month')-1,get('day'),12);const ad=new Intl.DateTimeFormat(lang==='ne'?'ne-NP':'en-GB',{timeZone:'Asia/Kathmandu',dateStyle:'long',numberingSystem:'latn'}).format(date);let bs:string;try{bs=new NepaliDate(local).format('YYYY/MM/DD')}catch{bs=lang==='ne'?'मिति उपलब्ध छैन':'Date unavailable'}return {ad:numeral(ad,neDigits),bs:numeral(bs,neDigits)}}
export function secondsToKathmanduMidnight(now:number):number{const day=86400000,offset=20700000;return Math.ceil((day-((now+offset)%day+day)%day)/1000)}
