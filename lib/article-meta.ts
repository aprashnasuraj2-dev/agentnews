import type {Language} from './types';

export function formatNepalPublication(date:string,lang:Language,neDigits:boolean):string {
 const locale=lang==='ne'?'ne-NP':'en-GB';
 return new Intl.DateTimeFormat(locale,{
  timeZone:'Asia/Kathmandu',
  year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',
  hourCycle:'h23',numberingSystem:neDigits?'deva':'latn'
 }).format(new Date(date));
}
