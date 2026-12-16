// Nepal hour begins at UTC minute 15. No repeated collection during the writing window.
export const NEWS_CRON='15,25,35,45,55 * * * *';
export function newsroomPhase(ms){
 const m=new Date(ms).getUTCMinutes(),minute=(m+45)%60;
 return {minute,collect:minute===0,publish:minute>=10&&minute<=40&&minute%10===0};
}
export const MAX_NEWS_PER_TICK=2;
// Reserve admission for fresh news even when old retries are cooling down.
export function freshAdmissionSlots({total,fresh,cap=8}){
 return Math.max(0,Math.min(MAX_NEWS_PER_TICK,12-total,Math.max(2,cap-total),2-fresh));
}
