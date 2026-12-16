import {test,expect} from '@playwright/test';

const item={id:'abstract_20261216_1',published_date:'2026-12-16',slot:1,theme_ne:'प्रमाण र प्रविधि',published_at:1797402000,provenance:'editorial',byline_ne:'NepaliAiAgent सम्पादकीय डेस्क',title_ne:'राम्रो सुनिने उत्तर, सही भएको प्रमाण होइन',dek_ne:'चम्किलो भाषा र भरपर्दो प्रमाण एउटै कुरा होइनन्।'};
const full={...item,paragraphs_ne:['एउटा उदाहरणबाट सुरु गरौँ। निर्णयको प्रमाण के हो भनेर पहिले छुट्याऔँ।','बलियो प्रतिवाद आफैँले लेख्ने प्रयास गरौँ।'],question_ne:'यो निष्कर्ष गलत हो भनेर कसरी थाहा पाउने?'};
test('abstract archive, reader, Nepal time and edition switch work without on-page polling',async({page})=>{
 await page.setViewportSize({width:360,height:880});
 await page.route('**/api/public/index',r=>r.fulfill({json:{items:[]}}));
 let archiveReads=0,detailReads=0;
 await page.route('**/api/public/abstract-articles',r=>{archiveReads++;return r.fulfill({json:{items:[item]}})});
 await page.route('**/api/public/abstract-article/**',r=>{detailReads++;return r.fulfill({json:{article:full}})});
 await page.goto('/ne/abstract');
 await expect(page.getByRole('heading',{level:1,name:'Abstract Articles · विचार प्रयोग'})).toBeVisible();
 await page.getByRole('link',{name:item.title_ne,exact:true}).click();
 await expect(page.getByRole('heading',{level:1,name:item.title_ne})).toBeVisible();
 await expect(page.locator('article time')).toContainText('नेपाल समय');
 await expect(page.getByText(full.question_ne,{exact:true})).toBeVisible();
 await expect(page.getByText('एआई-सहायित · ठ्याक्कै मोडेल उपलब्ध छैन')).toBeVisible();
 expect(archiveReads).toBe(1);expect(detailReads).toBe(1);
 await page.getByRole('link',{name:'English',exact:true}).click();
 await expect(page).toHaveURL(/\/en\/abstract\/read\/?\?id=abstract_20261216_1/);
 await expect(page.getByText('This essay is in Nepali; an English translation isn’t available.')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('abstract front-page teasers reuse the existing edition response',async({page})=>{
 let indexReads=0,extraReads=0;
 await page.route('**/api/public/index',r=>{indexReads++;return r.fulfill({json:{items:[],abstract_articles:[item]}})});
 await page.route('**/api/public/abstract**',r=>{extraReads++;return r.abort()});
 await page.goto('/ne');
 const shelf=page.getByRole('region',{name:'Abstract Articles · विचार प्रयोग'});
 await expect(shelf.getByRole('link',{name:item.title_ne,exact:true})).toBeVisible();
 expect(indexReads).toBe(1);expect(extraReads).toBe(0);
});
