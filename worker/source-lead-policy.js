// A publication may corroborate a story without being eligible to anchor it.
const nonLeadIds=new Set(['ratopati-ne','setopati-ne','kantipur-ne']);
const nonLeadHosts=['ratopati.com','setopati.com','ekantipur.com','kantipur.com','kantipurtv.com','kantipurdaily.com','kantipurnews.com'];
const nonLeadNames=/^(?:रातोपाटी|रातो पाटी|सेतोपाटी|सेतो पाटी|कान्तिपुर|कांतिपुर|कान्तीपुर|ratopati|setopati|(?:e)?kantipur)(?:$|[^\p{L}\p{M}\p{N}])/iu;
export const preferredLeadIds=['ujyalo-ne','ukeraa-ne'];
export const blockedLeadIdSql="'ratopati-ne','setopati-ne','kantipur-ne'";
export const preferredLeadIdSql="'ujyalo-ne','ukeraa-ne'";
export function leadSourceAllowed(source,article){
 if(nonLeadIds.has(String(source?.id||'').toLowerCase())||nonLeadNames.test(String(source?.name||'').normalize('NFC').trim()))return false;
 for(const candidate of [source?.homepage_url,source?.feed_url,article?.canonical_url,article?.url]){
   try{
     const h=new URL(candidate).hostname.toLowerCase().replace(/\.$/,'');
     if(nonLeadHosts.some(blocked=>h===blocked||h.endsWith('.'+blocked)))return false;
   }catch{}
 }
 return true;
}
