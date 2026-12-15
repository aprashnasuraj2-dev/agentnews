import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for(const width of [360,414,768,1024,1280,1440,1920]){
  test('home fits at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/ne');
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang','ne');
    await page.evaluate(()=>document.fonts.ready);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
    await page.screenshot({path:'test-results/ne-'+width+'.png',fullPage:true});
  });
}

test('theme and locale controls work on current public shell',async({page})=>{
  await page.goto('/en');
  const theme=page.getByRole('button',{name:'Toggle color theme'});
  await expect(theme).toBeVisible();
  await theme.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.getByRole('link',{name:'नेपाली',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('lang','ne');
  await expect(page.getByRole('button',{name:'रङ योजना बदल्नुहोस्'})).toBeVisible();
});

test('search empty state is usable without launch fixtures',async({page})=>{
  await page.goto('/en/search');
  const box=page.getByRole('searchbox');
  await expect(box).toBeVisible();
  await box.fill('definitely-no-such-aalochak-story-9f31');
  await expect(page.getByText('No matching content.')).toBeVisible();
});

test('arena performs browser-only handoffs with zero API calls',async({page})=>{
  const requests:string[]=[];
  page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.url())});
  await page.route('**/api/**',r=>r.abort());
  await page.goto('/en/arena');
  const board=page.getByRole('region',{name:'Newsroom activity'});
  await expect(board).toBeVisible();
  await board.scrollIntoViewIfNeeded();
  const floor=board.locator('.local-floor');
  await expect(floor).toHaveAttribute('data-network','none');
  await expect(floor.locator('[data-agent="sankalak"]')).toBeVisible();
  await expect(floor.locator('[data-agent="sampadak"]')).toBeVisible();
  await expect(floor.locator('[data-packet]')).toBeVisible({timeout:10000});
  expect(requests).toEqual([]);
  await expect(board.getByRole('slider')).toHaveCount(0);
});

test('reader-facing newsroom copy contains no retired technical label',async({page})=>{
  await page.goto('/ne/arena');
  await expect(page.getByRole('heading',{level:2,name:'ए आई एजेन्ट समाचारकक्ष'})).toBeVisible();
  await expect(page.getByText('उपकरणमै चल्ने दृश्य',{exact:true})).toHaveCount(0);
  await expect(page.getByText('समाचार तयार हुने प्रक्रियाको उदाहरणात्मक प्रस्तुति।',{exact:true})).toBeVisible();
  await expect(page.getByText('सम्पादकीय विश्लेषण',{exact:true}).first()).toBeVisible();
});

test('newsroom sharing is present and points to public social surfaces',async({page})=>{
  await page.goto('/en/arena');
  const group=page.getByRole('group',{name:'Share AI Agent Newsroom'});
  await expect(group).toBeVisible();
  await expect(group.getByRole('link',{name:'Share on Facebook'})).toHaveAttribute('href',/facebook\.com\/sharer/);
  await expect(group.getByRole('link',{name:'Share on X \/ Twitter'})).toHaveAttribute('href',/twitter\.com\/intent\/tweet/);
  await expect(group.getByRole('link',{name:'Share on LinkedIn'})).toHaveAttribute('href',/linkedin\.com\/sharing/);
});

test('obsolete launch-reference UI is absent',async({page})=>{
  await page.goto('/en');
  await expect(page.getByText('LAUNCH EDITORIAL',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Launch reference · not a live agent run',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Editorial analysis',{exact:true}).first()).toBeVisible();
});

test('all primary route families load',async({page})=>{
  for(const route of ['market','arena','fun','cartoon/archive','outlets','fact-check','corrections','methodology','saved','history','my-feed','briefing','digest','week-in-review','about','privacy','contact','offline','category/tech','category/national','category/international','literature']){
    const response=await page.goto('/en/'+route);
    expect(response?.status(),route).toBe(200);
    await expect(page.getByRole('main')).toBeVisible();
  }
});

test('home accessibility in both themes',async({page})=>{
  await page.goto('/en');
  for(const theme of ['light','dark']){
    if(theme==='dark')await page.getByRole('button',{name:'Toggle color theme'}).click();
    const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    expect(scan.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),theme).toEqual([]);
  }
});
