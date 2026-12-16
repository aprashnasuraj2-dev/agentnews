// Nepal hour begins at UTC minute 15. No repeated collection during the writing window.
export const NEWS_CRON='10,15,25,35,40,45,55 * * * *';
export function newsroomPhase(ms){
 const m=new Date(ms).getUTCMinutes(),minute=(m+45)%60;
 return {minute,collect:minute===0,publish:[10,20,25,30,40,55].includes(minute)};
}
export const MAX_NEWS_PER_TICK=1;
export const NEWS_MAX_AGE_SECONDS=21600;
// Reserve admission for fresh news even when old retries are cooling down.
export function freshAdmissionSlots({total,fresh,cap=4}){
 return Math.max(0,Math.min(MAX_NEWS_PER_TICK,cap-total,1-fresh));
}
