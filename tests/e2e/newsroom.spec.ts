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
  await page.route('**/api/public/index',r=>r.fulfill({json:{ok:true,items:[]}}));
  await page.goto('/en/search');
  const box=page.getByRole('searchbox');
  await expect(box).toBeVisible();
  await box.fill('definitely-no-such-aalochak-story-9f31');
  await expect(page.getByText('No matching content.')).toBeVisible();
});

test('arena keeps the animated scene local and hides the supporting workflow panel',async({page})=>{
  const requests:string[]=[];
  page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.url())});
  await page.route('**/api/**',r=>r.abort());
  await page.goto('/en/arena');
  await page.getByRole('button',{name:'Open the illustration'}).click();
  const board=page.locator('.charikot-floor');const floor=board;
  await expect(board).toBeVisible();await board.scrollIntoViewIfNeeded();
  await expect(floor).toHaveAttribute('data-network','none');
  await expect(floor.locator('.charikot-task')).toHaveCount(0);
  await expect(floor.locator('.charikot-controls')).toHaveCount(0);
  await expect(floor.locator('.charikot-roster')).toHaveCount(0);
  await expect(floor.locator('.charikot-schedule')).toHaveCount(0);
  await expect(floor.locator('.floor-legend')).toHaveCount(0);
  await expect(board.getByRole('slider')).toHaveCount(0);
  expect(requests).toEqual([]);
});

test('Charikot newsroom remains responsive without the hidden table',async({page})=>{
  const requests:string[]=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.url())});
  await page.route('**/api/**',r=>r.abort());
  await page.setViewportSize({width:390,height:844});await page.goto('/en/arena');
  await page.getByRole('button',{name:'Open the illustration'}).click();
  const board=page.locator('.charikot-floor');const floor=board;
  await expect(board.getByRole('img',{name:/Illustrated Charikot newsroom/})).toBeVisible();
  await expect(board.getByText('Gaurishankar Himal',{exact:true})).toHaveCount(0);
  await expect(board.getByText('Dolakha Bhimeshwar',{exact:true})).toHaveCount(0);
  await expect(board.getByText('CHARIKOT · DOLAKHA',{exact:true})).toHaveCount(0);
  await expect(floor.locator('.charikot-stage')).toHaveAttribute('data-layout','compact');
  await board.getByRole('button',{name:'Creative studio',exact:true}).click();
  await expect(floor).toHaveAttribute('data-mode','illustration');
  await board.getByRole('button',{name:'Debate chamber',exact:true}).click();
  await expect(floor.locator('canvas')).toBeVisible();
  await expect(floor.locator('.charikot-task,.charikot-controls,.charikot-roster,.charikot-schedule,.floor-legend')).toHaveCount(0);
  expect(requests).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});
test('reader-facing newsroom copy contains no retired technical label',async({page})=>{
  await page.goto('/ne/arena');
  await expect(page.getByRole('heading',{level:1,name:'ए आई एजेन्ट समाचारकक्ष'})).toBeVisible();
  await expect(page.getByText('उपकरणमै चल्ने दृश्य',{exact:true})).toHaveCount(0);
  await expect(page.getByText('चरिकोट · दोलखा',{exact:true})).toHaveCount(0);
  await expect(page.getByText('गौरीशंकर हिमाल',{exact:true})).toHaveCount(0);
  await expect(page.getByText('दोलखा भीमेश्वर',{exact:true})).toHaveCount(0);
  await expect(page.getByText('समाचार तयार हुने प्रक्रियाको उदाहरणात्मक प्रस्तुति।',{exact:true})).toHaveCount(0);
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

for(const width of [320, 390, 768, 1440]) {
  test('homepage shows unique published stories across Nepal, World and all 14 desks at '+width+'px', async({page})=>{
    const now=Math.floor(Date.now()/1000);
    const headlines=['कोशी प्रदेशमा नयाँ निर्णय','ट्रम्प र जेलेन्स्कीको वार्ता','लगानीका नयाँ सूचक','काठमाडौँमा सार्वजनिक सेवाको विस्तार','प्रविधिको पहुँच बढ्दै','शिक्षामा नयाँ पहल','काठमाडौं उपत्यकामा यातायातको नयाँ व्यवस्था'];
    const items=headlines.map((headline_ne,index)=>({
      id:'homepage-story-'+index,headline_ne,category:['politics','politics','economy','national','tech','education','national'][index],
      summary_ne:'सार्वजनिक स्रोतमा आधारित सम्पादकीय सार।',
      analysis_ne:'पूरा विश्लेषण लेखको पृष्ठमा मात्र उपलब्ध छ।',
      missing_ne:'थप सन्दर्भ आवश्यक छ।',impact_ne:'यसको प्रभाव क्षेत्रअनुसार फरक पर्न सक्छ।',
      published_at:now-index*1800,
    }));
    let feedRequests=0;
    await page.route('**/api/public/index',route=>{feedRequests++;return route.fulfill({json:{items:[items[0],...items]}})});
    await page.setViewportSize({width,height:900});
    await page.goto('/ne');
    const main=page.getByRole('main');
    await expect(main.getByRole('heading',{level:1,name:'समाचार र विश्लेषण'})).toBeVisible();
    await expect(main.locator('[data-edition="nepal"]').getByRole('heading',{name:headlines[0],exact:true})).toHaveCount(1);
    await expect(main.locator('[data-edition="world"]').getByRole('heading',{name:headlines[1],exact:true})).toHaveCount(1);
    await expect(main.locator('[data-desk]')).toHaveCount(14);
    await expect(main.locator('[data-desk="economy"]').getByRole('link',{name:headlines[2],exact:true})).toBeVisible();
    await expect(main.getByRole('heading',{name:'साहित्य · आजको कविता'})).toBeVisible();
    await expect(page.getByText('दोलखा सेवा सूचना',{exact:true})).toHaveCount(0);
    await expect(main.getByRole('link',{name:headlines[0],exact:true})).toHaveAttribute('href',/\/ne\/story\/read\/?\?id=homepage-story-0$/);
    await expect(main.locator('#agent-arena')).toBeAttached();
    await expect(main.getByRole('link',{name:'समाचारकक्ष खोल्नुहोस्'})).toHaveCount(0);
    await expect(main.getByText(items[0].analysis_ne,{exact:true})).toHaveCount(0);
    const ids=await main.locator('[data-story]').evaluateAll(rows=>rows.map(row=>row.getAttribute('data-story')));
    expect(ids.length).toBe(new Set(ids).size);
    expect(feedRequests).toBe(1);
    await page.evaluate(()=>document.fonts.ready);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
    if(width===390){
      await main.locator('[data-edition="world"]').getByRole('link',{name:'विश्वका थप खबर'}).click();
      await expect(page).toHaveURL(/edition=world/);
      await expect(main.getByRole('heading',{name:headlines[1],exact:true})).toBeVisible();
      await expect(main.getByRole('heading',{name:headlines[0],exact:true})).toHaveCount(0);
    }
  });
}


test('article links preserve identity, article details, Nepal time and public model credit',async({page})=>{
  const first={id:'story_11111111111111111111',slug:'old-lead-slug',headline_ne:'पहिलो समाचार',summary_ne:'पहिलो समाचारको छुट्टै विवरण।',analysis_ne:'पहिलो विषयको विश्लेषण।\n\nपहिलो दाबीको सीमा छुट्टै खुलाइएको छ।',missing_ne:'थप स्रोत आवश्यक छ।',impact_ne:'पहिलो विषयको प्रभाव।',category:'national',published_at:Math.floor(Date.now()/1000)-3600,editorial_credit:'Groq / openai/gpt-oss-120b'};
  const second={...first,id:'story_22222222222222222222',slug:'old-secondary-slug',headline_ne:'दोस्रो समाचार',summary_ne:'दोस्रो समाचारको फरक विवरण।'};
  await page.route('**/api/public/index*',r=>r.fulfill({json:{items:[first,second]}}));
  await page.route('**/api/public/story/*',r=>r.fulfill({json:{story:r.request().url().endsWith(second.id)?second:first}}));
  await page.goto('/ne');
  await page.getByRole('heading',{name:first.headline_ne}).getByRole('link').click();
  await expect(page.getByRole('heading',{level:1,name:first.headline_ne})).toBeVisible();
  await expect(page.getByText(first.summary_ne,{exact:true})).toBeVisible();
  await expect(page.getByText('Groq / openai/gpt-oss-120b',{exact:true})).toBeVisible();
  await expect(page.getByText(/नेपाल समय \(UTC/)).toBeVisible();
  await expect(page.getByRole('heading',{name:'समाचार विवरण'})).toBeVisible();
  await expect(page.getByText('पहिलो विषयको विश्लेषण।',{exact:true})).toBeVisible();
  await expect(page.getByText('पहिलो दाबीको सीमा छुट्टै खुलाइएको छ।',{exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'नेपालका लागि अर्थ'})).toHaveCount(0);
  await expect(page.getByText(first.impact_ne,{exact:true})).toHaveCount(0);

  // Use the ticker link while on the first article to exercise in-place route changes.
  await page.getByRole('link',{name:second.headline_ne,exact:true}).first().click();
  await expect(page.getByRole('heading',{level:1,name:second.headline_ne})).toBeVisible();
  await expect(page.getByText(second.summary_ne,{exact:true})).toBeVisible();
  await expect(page.locator('article.article').getByText(first.summary_ne,{exact:true})).toHaveCount(0);
});

test('public desks use published content and never fall back to editorial fixtures',async({page,request})=>{
 const story={id:'story_22222222222222222222',headline_ne:'प्रकाशित प्रतिवेदनको नतिजा',summary_ne:'प्रतिवेदनमा प्रकाशित तथ्यको सार।',analysis_ne:'प्रतिक्रियाभन्दा प्रमाणलाई प्राथमिकता दिइएको छ।',impact_ne:'सार्वजनिक पक्षलाई आवश्यक सन्दर्भ उपलब्ध हुन्छ।',missing_ne:'अर्को सूचना आवश्यक छ।',category:'market',published_at:Math.floor(Date.now()/1000),sources:[{article_id:'real-source',outlet_name:'नेपाल राष्ट्र बैंक',headline_ne:'प्रकाशित आधिकारिक प्रतिवेदन',url:'https://www.nrb.org.np/'}],claims:[{id:'real-claim',text_ne:'आधिकारिक प्रतिवेदन सार्वजनिक भएको छ।',explanation_ne:'सम्बन्धित प्रतिवेदन प्रकाशित छ।',status:'supported'}]};
 const demo={...story,id:'story-01',is_demo:1,headline_ne:'काल्पनिक परीक्षण शीर्षक'};
 await page.route('**/api/public/index*',r=>r.fulfill({json:{items:[story,demo]}}));
 await page.route('**/api/public/fun*',r=>r.fulfill({json:{items:[{id:'satire-published',story_id:story.id,title_ne:'प्रकाशित व्यङ्ग्य शीर्षक',kind:'satire',body_ne:'सम्पादकीय व्यङ्ग्यको प्रकाशित पाठ।'},{id:'private-demo',story_id:'story-01',title_ne:demo.headline_ne,kind:'satire',body_ne:'प्रदर्शन सामग्री'}]}}));
 const checks=[['briefing','प्रतिवेदनमा प्रकाशित तथ्यको सार।'],['fact-check','आधिकारिक प्रतिवेदन सार्वजनिक भएको छ।'],['market','२,६४८.९०'],['outlets','प्रकाशित आधिकारिक प्रतिवेदन ↗'],['digest',story.headline_ne],['week-in-review',story.headline_ne],['fun','प्रकाशित व्यङ्ग्य शीर्षक'],['cartoon','The door is open. Now let the questions in.']];
 for(const [path,expected] of checks){
   await page.goto('/en/'+path);
   await expect(page.getByRole('main').getByText(expected,{exact:true}).first()).toBeVisible();
   await expect(page.getByRole('main').getByText(demo.headline_ne,{exact:true})).toHaveCount(0);
 }
 expect((await request.get('/launch-edition.json')).status()).toBe(404);
});

test('both editions use the new publication identity and app icon',async({page})=>{
  await page.setViewportSize({width:360,height:800});
  for(const locale of ['ne','en']){
    await page.goto('/'+locale);
    await expect(page).toHaveTitle('NepaliAiAgent');
    await expect(page.locator('header .brand')).toContainText('NepaliAiAgent');
    await expect(page.locator('footer')).toContainText('NepaliAiAgent');
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content','NepaliAiAgent');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href','/nepaliaiagent.svg');
    const wordmark=await page.locator('header .brand').boundingBox();
    expect(wordmark && wordmark.x>=0 && wordmark.x+wordmark.width<=361).toBe(true);
  }
  const manifest=await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest.name).toBe('NepaliAiAgent');
  expect(manifest.icons).toEqual(expect.arrayContaining([expect.objectContaining({src:'/nepaliaiagent.svg'})]));
});

test('the compact mobile cover puts the news before secondary furniture',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const published_at=Math.floor(Date.now()/1000)-180;
 const items=[{id:'story_1234567890abcdef1234',category:'national',headline_ne:'काठमाडौँमा नयाँ समयतालिका सार्वजनिक',summary_ne:'सार्वजनिक यातायातको तालिकाबारे प्रकाशित निर्णय।',published_at},{id:'story_4321fedcba0987654321',category:'international',headline_ne:'विश्व वार्तामा नयाँ प्रस्ताव सार्वजनिक',summary_ne:'प्रस्ताव सार्वजनिक भएको छ तर अन्तिम निर्णय भएको छैन।',published_at:published_at-5}];
 await page.route('**/api/public/index',r=>r.fulfill({json:{items}}));
 await page.goto('/ne');
 const main=page.getByRole('main');
 await expect(main.locator('[data-edition="nepal"]').getByRole('heading',{level:3,name:items[0].headline_ne})).toBeVisible();
 await expect(main.locator('[data-edition="world"]').getByRole('heading',{level:3,name:items[1].headline_ne})).toBeVisible();
 const cover=await main.getByRole('heading',{name:'समाचार र विश्लेषण',exact:true}).boundingBox();
 expect(cover?.y).toBeLessThan(250);
 await expect(page.locator('.ticker')).toHaveCount(0);
 await expect(page.locator('main + aside[role="note"]')).toHaveCount(1);
});

test('homepage uses the full browser-only agentic newsroom without playback controls or introductory copy',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const apiRequests:string[]=[],arenaRequests:string[]=[];
  page.on('request',r=>{
    const path=new URL(r.url()).pathname;
    if(path.startsWith('/api/'))apiRequests.push(path);
    try{if(r.frame().url()==='about:srcdoc'&&r.url()!=='about:srcdoc')arenaRequests.push(r.url())}catch{/* Service-worker requests have no frame. */}
  });
  await page.route('**/api/public/index',r=>r.fulfill({json:{ok:true,items:[]}}));
  await page.goto('/ne/');
  const arena=page.locator('#agent-arena');
  const iframe=arena.locator('iframe[data-arena-frame="local"]');
  const frame=page.frameLocator('#agent-arena iframe');
  await expect(async()=>{
    await page.evaluate(()=>document.querySelector('#agent-arena [data-arena-preview]')?.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(frame.locator('#arenaCanvas')).toBeVisible({timeout:1000});
  }).toPass({timeout:12000});
  await expect(iframe).toHaveAttribute('sandbox','allow-scripts');
  await expect(frame.locator('#newsroom')).toHaveAttribute('data-motion','moving',{timeout:12000});
  await expect(arena.getByText('खबर बन्ने क्रम',{exact:true})).toHaveCount(0);
  await expect(arena.getByRole('link',{name:'समाचारकक्ष खोल्नुहोस्'})).toHaveCount(0);
  await expect(frame.locator('#play,#step,#motion')).toHaveCount(0);
  await expect(frame.getByText('Gemini 2.5 Flash',{exact:true}).first()).toBeVisible();
  const initial=await frame.locator('#stageChip').textContent();
  await expect(frame.locator('#stageChip')).not.toHaveText(initial!,{timeout:12000});
  await frame.getByRole('tab',{name:/साहित्य र सिर्जना/}).click();
  await expect(frame.locator('#tab-literature')).toHaveAttribute('aria-selected','true');
  await frame.getByRole('tab',{name:/बहस कक्ष/}).click();
  await expect(frame.locator('#tab-debate')).toHaveAttribute('aria-selected','true');
  await expect(frame.locator('#arenaCanvas')).toBeVisible();
  expect(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
  await expect(frame.locator('#newsroom')).toHaveAttribute('data-motion','paused',{timeout:12000});
  expect(arenaRequests).toEqual([]);
  expect(apiRequests.filter(path=>path.includes('activity')||path.includes('agents')||path.includes('story/'))).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});

test('homepage Agent Arena respects reduced motion without showing playback controls',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/en/');
  const frame=page.frameLocator('#agent-arena iframe');
  await expect(async()=>{
    await page.evaluate(()=>document.querySelector('#agent-arena [data-arena-preview]')?.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(frame.locator('#arenaCanvas')).toBeVisible({timeout:1000});
  }).toPass({timeout:12000});
  await expect(frame.locator('#newsroom')).toHaveAttribute('data-motion','paused');
  await expect(frame.locator('#play,#step,#motion')).toHaveCount(0);
  await expect(frame.locator('#stageChip')).toHaveText('01 / 06');
  await expect(frame.locator('#modeNote')).toHaveText('· कार्यप्रवाहको झलक');
  await expect(frame.getByText(/वास्तविक एजेन्ट चलिरहेको प्रमाण|background polling छैन/)).toHaveCount(0);
});
