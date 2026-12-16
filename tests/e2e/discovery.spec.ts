import {test,expect} from '@playwright/test';

test('OPD search finds Nepali coverage and preserves filters in copied URL',async({page})=>{
 let indexRequests=0;
 await page.route('**/api/public/index*',r=>{indexRequests++;return r.fulfill({json:{items:[{id:'story_11111111111111111111',headline_ne:'निजी अस्पतालमा ओपिडी परामर्श शुल्क बढी',summary_ne:'शुल्क १३ प्रतिशत बढेको छ।',analysis_ne:'स्वास्थ्य सेवा पहुँचमा सम्भावित असर।',missing_ne:'थप विवरण आवश्यक छ।',impact_ne:'',category:'health',published_at:1797350000}]}})});
 await page.goto('/ne/search/?q=OPD&topic=health');
 await expect(page.getByRole('searchbox')).toHaveValue('OPD');
 await expect(page.getByRole('heading',{name:'निजी अस्पतालमा ओपिडी परामर्श शुल्क बढी'})).toBeVisible();
 await page.getByRole('searchbox').fill('१३');
 await expect(page).toHaveURL(/topic=health/);
 await expect(page.getByRole('heading',{name:'निजी अस्पतालमा ओपिडी परामर्श शुल्क बढी'})).toBeVisible();
 expect(indexRequests).toBe(1);
});

test('quiet navigation preserves all desks and compact share targets',async({page})=>{
 await page.route('**/api/public/index*',r=>r.fulfill({json:{items:[{id:'story_11111111111111111111',headline_ne:'नयाँ रिपोर्ट',summary_ne:'प्रतिवेदन प्रकाशित भएको छ।',analysis_ne:'प्रमाण तुलना गरिएको छ।',missing_ne:'थप स्रोत आवश्यक छ।',impact_ne:'',category:'national',published_at:1797350000}]}}));
 await page.goto('/en');
 const nav=page.getByRole('navigation',{name:'News categories'});
 await expect(nav.getByRole('link',{name:'AI Agent Newsroom'})).toHaveCount(0);
 await nav.getByText('All topics',{exact:true}).click();
 await expect(nav.getByRole('link',{name:'AI Agent Newsroom'})).toBeVisible();
 const share=page.getByRole('group',{name:'Share article: नयाँ रिपोर्ट'});
 await share.getByText('Share',{exact:true}).click();
 await expect(share.getByRole('link',{name:'Share on Facebook'})).toHaveAttribute('href',/11111111111111111111/);
 await expect(share.getByRole('link',{name:'Share on X \/ Twitter'})).toBeVisible();
 await expect(share.getByRole('link',{name:'Share on LinkedIn'})).toBeVisible();
});
