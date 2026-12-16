// Nepal hour begins at UTC minute 15. No repeated collection during the writing window.
export const NEWS_CRON='15,25,35,45,55 * * * *';
export function newsroomPhase(ms){
 const m=new Date(ms).getUTCMinutes(),minute=(m+45)%60;
 return {minute,collect:minute===0,publish:minute>=10&&minute<=40&&minute%10===0};
}
export const MAX_NEWS_PER_TICK=2;
