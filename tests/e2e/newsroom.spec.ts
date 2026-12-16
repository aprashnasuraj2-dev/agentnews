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

test('Charikot newsroom controls, dress inspection and offscreen pause stay local',async({page})=>{
  const requests:string[]=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.url())});
  await page.route('**/api/**',r=>r.abort());
  await page.setViewportSize({width:390,height:844});await page.goto('/en/arena');
  const board=page.getByRole('region',{name:'Newsroom activity'});const floor=board.locator('.charikot-floor');
  await expect(board.getByRole('img',{name:/Illustrated Charikot newsroom/})).toBeVisible();
  await expect(board.getByText('Gaurishankar Himal',{exact:true})).toHaveCount(0);await expect(board.getByText('Dolakha Bhimeshwar',{exact:true})).toHaveCount(0);await expect(board.getByText('CHARIKOT · DOLAKHA',{exact:true})).toHaveCount(0);await expect(board.getByText('Illustrative workflow',{exact:true})).toBeVisible();
  await board.getByRole('button',{name:'Pause',exact:true}).click();
  await expect(floor.locator('.charikot-stage')).toHaveAttribute('data-motion','paused');
  const stable=await floor.getAttribute('data-step');await page.waitForTimeout(800);await expect(floor).toHaveAttribute('data-step',stable!);
  await board.getByRole('button',{name:'Next step',exact:true}).click();await expect(floor).not.toHaveAttribute('data-step',stable!);
  await board.locator('[data-agent="tathya"]').click();await expect(board.getByText(/Tharu chatri/)).toBeVisible();
  await board.getByRole('button',{name:'Creative studio',exact:true}).click();await expect(board.locator('[data-agent="kavi"]')).toBeVisible();
  await board.getByRole('button',{name:'Debate chamber',exact:true}).click();await expect(board.locator('[data-agent="nyayadhish"]')).toBeVisible();
  expect(requests).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});
test('recorded replay reuses the existing homepage index without another request',async({page})=>{
  let count=0;await page.route('**/api/public/index',r=>{count++;return r.fulfill({json:{items:[{id:'story_testtrace',headline_ne:'अभिलेख परीक्षण',category:'national',summary_ne:'सार',analysis_ne:'विश्लेषण',missing_ne:'सन्दर्भ',impact_ne:'प्रभाव',published_at:1797350000}],latest_trace:{story_id:'story_testtrace',events:[{id:1,agent_id:'lekhak',stage:'write',message_ne:'वास्तविक अभिलेख परीक्षण',created_at:1797350000},{id:2,agent_id:'sampadak',stage:'publish',message_ne:'सम्पादकीय अभिलेख',created_at:1797350005}]}}})});
  await page.goto('/en');const board=page.getByRole('region',{name:'Newsroom activity'});await board.getByRole('button',{name:'Replay recorded work'}).click();
  await expect(board.locator('.charikot-floor')).toHaveAttribute('data-mode','recorded');
  await expect(board.getByText('वास्तविक अभिलेख परीक्षण',{exact:true})).toBeVisible();
  expect(count).toBe(1);
});
test('reader-facing newsroom copy contains no retired technical label',async({page})=>{
  await page.goto('/ne/arena');
  await expect(page.getByRole('heading',{level:2,name:'ए आई एजेन्ट समाचारकक्ष'})).toBeVisible();
  await expect(page.getByText('उपकरणमै चल्ने दृश्य',{exact:true})).toHaveCount(0);
  await expect(page.getByText('चरिकोट · दोलखा',{exact:true})).toHaveCount(0);
  await expect(page.getByText('गौरीशंकर हिमाल',{exact:true})).toHaveCount(0);
  await expect(page.getByText('दोलखा भीमेश्वर',{exact:true})).toHaveCount(0);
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

for(const width of [360, 1280]) {
  test('populated homepage leads with unique stories at '+width+'px', async({page})=>{
    const headlines=['राष्ट्रिय प्राथमिकतामाथि नयाँ छलफल','सार्वजनिक सेवामा सुधारको तयारी','अर्थतन्त्रका नयाँ सूचक','स्थानीय योजनाबारे समुदायको प्रतिक्रिया','प्रविधिको पहुँच बढ्दै','शिक्षामा नयाँ पहल','काठमाडौं उपत्यकामा यातायातको नयाँ व्यवस्था'];
    const items=headlines.map((headline_ne,index)=>({
      id:'homepage-story-'+index,headline_ne,category:index===2?'economy':'national',
      summary_ne:'सार्वजनिक स्रोतमा आधारित सम्पादकीय सार।',
      analysis_ne:'पूरा विश्लेषण लेखको पृष्ठमा मात्र उपलब्ध छ।',
      missing_ne:'थप सन्दर्भ आवश्यक छ।',impact_ne:'यसको प्रभाव क्षेत्रअनुसार फरक पर्न सक्छ।',
      published_at:1797350000-index*3600,
    }));
    await page.route('**/api/public/index',route=>route.fulfill({json:{items:[items[0],...items]}}));
    await page.setViewportSize({width,height:900});
    await page.goto('/ne');
    const main=page.getByRole('main');
    await expect(main.getByRole('heading',{level:1,name:'समाचार र विश्लेषण'})).toBeVisible();
    await expect(main.getByRole('heading',{name:headlines[0],exact:true})).toHaveCount(1);
    await expect(main.getByRole('heading',{name:'पछिल्ला खबर'})).toBeVisible();
    await expect(main.getByRole('heading',{name:'थप समाचार'})).toBeVisible();
    await expect(main.getByRole('link',{name:headlines[0],exact:true})).toHaveAttribute('href',/\/ne\/story\/read\/?\?id=homepage-story-0$/);
    await expect(main.getByRole('link',{name:'समाचारकक्ष खोल्नुहोस्'})).toHaveAttribute('href',/\/ne\/arena\/?$/);
    await expect(main.getByText(items[0].analysis_ne,{exact:true})).toHaveCount(0);
    await page.evaluate(()=>document.fonts.ready);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
  });
}

