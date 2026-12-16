import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const now=Math.floor(Date.now()/1000);
const story=(id:string,category:string,headline_ne:string,options?:{status?:string;published_at?:number;updated_at?:number})=>({
 id,category,headline_ne,summary_ne:'यो समाचारको प्रकाशित सार हो।',analysis_ne:'उपलब्ध स्रोतमा आधारित निष्कर्ष।',
 missing_ne:'प्रमाणको सीमा।',impact_ne:'',published_at:now-600,status:'published',...options
});
const rows=[
 story('story_market','market','बजारको पछिल्लो प्रकाशन'),
 story('story_market','market','सच्याइएको बजार प्रकाशन',{updated_at:now,status:'corrected'}),
 story('story_health','health','नेपालमा अस्पताल सेवाको तथ्यांक'),
 story('story_hidden','market','अप्रकाशित सामग्री',{status:'draft'}),
];

test('a populated desk uses one public snapshot, preserves a correction and links to canonical reading',async({page})=>{
 let reads=0;
 await page.route('**/api/public/index',r=>{reads++;return r.fulfill({json:{ok:true,items:rows}});});
 await page.setViewportSize({width:360,height:800});
 await page.goto('/en/category/market');
 const main=page.getByRole('main');
 await expect(main.getByRole('heading',{level:1,name:'Share market'})).toBeVisible();
 await expect(main.getByRole('link',{name:'सच्याइएको बजार प्रकाशन'})).toHaveAttribute('href',/\/en\/story\/read\/?\?id=story_market$/);
 await expect(main.locator('[data-desk-story]')).toHaveCount(1);
 await expect(main.getByText('अप्रकाशित सामग्री')).toHaveCount(0);
 await expect(main.getByRole('navigation',{name:'Browse news desks'}).getByRole('link',{name:'Share market'})).toHaveAttribute('aria-current','page');
 expect(reads).toBe(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const a=await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 expect(a.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))).toEqual([]);
});

test('hidden geography can be corrected and genuine empty desks are distinguishable',async({page})=>{
 await page.route('**/api/public/index',r=>r.fulfill({json:{ok:true,items:rows}}));
 await page.goto('/en/category/health?edition=world');
 const main=page.getByRole('main');
 await expect(main.getByText('No matching content.')).toBeVisible();
 await expect(main.getByLabel('Geographic edition')).toHaveValue('world');
 await main.getByRole('button',{name:'Clear filters'}).click();
 await expect(main.getByRole('link',{name:'नेपालमा अस्पताल सेवाको तथ्यांक'})).toBeVisible();
 await expect(page).not.toHaveURL(/edition=/);
 await main.getByRole('navigation',{name:'Browse news desks'}).getByRole('link',{name:'Environment & climate'}).click();
 await expect(main.getByText('No published stories in this desk.')).toBeVisible();
 await expect(main.getByRole('link',{name:'Search all published news'})).toBeVisible();
});

test('a failed first snapshot shows retry, not a false empty desk',async({page})=>{
 let reads=0, canLoad=false;
 await page.route('**/api/public/index',r=>{reads++;return canLoad?r.fulfill({json:{ok:true,items:rows}}):r.fulfill({status:503,body:'Unavailable'});});
 await page.goto('/en/category/market');
 const main=page.getByRole('main');
 await expect(main.getByText('Unable to load content.')).toBeVisible();
 await expect(main.getByText('No published stories in this desk.')).toHaveCount(0);
 const failedReads=reads;
 canLoad=true;
 await main.getByRole('button',{name:'Retry'}).click();
 await expect(main.getByRole('link',{name:'सच्याइएको बजार प्रकाशन'})).toBeVisible();
 expect(reads).toBe(failedReads+1);
});
