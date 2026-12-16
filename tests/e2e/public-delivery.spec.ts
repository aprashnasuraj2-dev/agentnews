import {expect,test} from '@playwright/test';

const id='story_11111111111111111111', published=Math.floor(Date.now()/1000)-45;
const story={id,headline_ne:'स्थानीय सेवाको नयाँ सूचना',summary_ne:'पालिकाले नयाँ सेवा तालिका सार्वजनिक गरेको छ।',analysis_ne:'सेवा तालिका सबै सेवाग्राहीका लागि एउटै छ।',missing_ne:'कार्यान्वयनका विवरण बाँकी छन्।',impact_ne:'',category:'national',published_at:published,is_demo:0};
const index={ok:true,version:'test',generated_at:published,items:[story],latest_trace:{story_id:id,events:[
 {id:1,agent_id:'tathya',stage:'verify',message_ne:'सूचना जाँचियो।',created_at:published-30},
 {id:2,agent_id:'sampadak',stage:'publish',message_ne:'समाचार प्रकाशित भयो।',created_at:published}
]}};
test('a direct newsroom visit reads no API until explicitly loading the cached publication record',async({page})=>{
 const calls:string[]=[];
 await page.route('**/api/**',r=>{
  const path=new URL(r.request().url()).pathname;calls.push(path);
  return r.fulfill({json:path==='/api/public/index'?index:{items:[]}});
 });
 await page.goto('/en/arena');
 const initial=page.getByRole('region',{name:'Published story record'});
 await expect(initial.getByRole('link')).toHaveAttribute('href',/\/e\/[a-f0-9]{20}$/);
 await expect(page.locator('.charikot-stage')).toHaveCount(0);
 await initial.getByRole('button',{name:'Next',exact:true}).click();
 expect(calls).toEqual([]);
 await page.getByRole('button',{name:'Check for a newer published record'}).click();
 await expect(initial.getByText('Fact desk → Editor')).toHaveCount(0);
 await expect(initial.getByRole('link')).toHaveAttribute('href','/e/'+id.slice(6));
 await initial.getByRole('button',{name:'Next',exact:true}).click();
 await expect(initial.getByText(/Fact desk → Editor/)).toBeVisible();
 expect(calls).toEqual(['/api/public/index']);
});
test('the homepage reuses its cached edition after reload and skips offscreen arena work',async({page})=>{
 let offline=false;const apiCalls:string[]=[];
 await page.route('**/api/**',r=>{const p=new URL(r.request().url()).pathname;apiCalls.push(p);if(offline)return r.abort();return r.fulfill({json:p==='/api/public/index'?index:{items:[]}})});
 await page.setViewportSize({width:390,height:650});
 await page.goto('/en');
 await expect(page.getByRole('heading',{name:story.headline_ne,exact:true})).toBeVisible();
 await expect(page.locator('[data-arena-lazy="deferred"]')).toHaveCount(1);
 await expect(page.locator('.charikot-stage')).toHaveCount(0);
 const before=apiCalls.filter(p=>p==='/api/public/index').length;
 await page.locator('[data-arena-lazy]').scrollIntoViewIfNeeded();
 await expect(page.locator('.charikot-stage')).toHaveCount(1);
 await expect(page.getByRole('heading',{name:'Last recorded handoff'})).toBeVisible();
 expect(apiCalls.filter(p=>p==='/api/public/index').length).toBe(before);
 expect(apiCalls.some(p=>/agent|activity/.test(p))).toBe(false);
 offline=true;
 await page.reload();
 await expect(page.getByRole('heading',{name:story.headline_ne,exact:true})).toBeVisible();
 expect(apiCalls.filter(p=>p==='/api/public/index').length).toBe(before);
});
test('held Debate Court explains missing evidence and links to real alternatives',async({page})=>{
 const day=new Date(Date.now()+20_700_000).toISOString().slice(0,10);
 await page.route('**/api/**',route=>route.fulfill({json:{ok:true,kind:'debate',generated_at:published,day,items:[],daily:{state:'held',published:0,runs:0,reason:'insufficient_published_evidence'}}}));
 await page.goto('/en/debate-court');
 await expect(page.getByText(/at least two independent published sources/)).toBeVisible();
 await expect(page.getByRole('link',{name:'Today’s poem'})).toHaveAttribute('href',/\/en\/literature\/today/);
 await expect(page.getByText('This is an illustration, not a published debate.')).toBeVisible();
 await expect(page.getByText('Read the published debate and evidence below.')).toHaveCount(0);
});
