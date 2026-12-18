import {expect,test} from '@playwright/test';

test('same article across languages shows claim evidence and correction history at phone width',async({page})=>{
 const id='story_7ab4341789fa674cc551';
 const story={id,slug:'test-reader-correction',status:'corrected',category:'health',headline_ne:'अस्पतालको परामर्श शुल्क सच्याइएको विवरण',summary_ne:'नयाँ शुल्क तालिका प्रकाशित गरिएको छ।',analysis_ne:'यो विश्लेषण शुल्क तालिकामा आधारित छ।',missing_ne:'भुक्तानीपछिको तथ्याङ्क उपलब्ध छैन।',impact_ne:'',simple_ne:'नयाँ तालिका उपलब्ध छ।',editorial_format:'article',
  published_at:1797404000,editorial_credit:'Groq / openai/gpt-oss-120b',source_count:1,
  sources:[{article_id:'primary',outlet_name:'स्वास्थ्य सूचना स्रोत',headline_ne:'प्रकाशित शुल्क सूचना',url:'https://example.org/fee'}],
  claims:[{id:'fee',text_ne:'शुल्क तालिका प्रकाशित भएको छ।',status:'supported',explanation_ne:'मूल तालिका स्रोतमा उपलब्ध छ।',evidence:[{article_id:'primary',url:'https://example.invalid/never-use-unmatched-link'}]}],
  corrections:[{id:4,created_at:1797404012,changes:[{field:'headline',before:'अघिल्लो शीर्षक',after:'सम्पादित शीर्षक',excerpt:false}]}]};
 await page.setViewportSize({width:360,height:780});
 await page.route('**/api/public/index*',route=>route.fulfill({json:{items:[story]}}));
 await page.route('**/api/public/story/*',route=>route.fulfill({json:{story,events:[]}}));
 await page.goto('/ne/story/read/?id='+id);
 await expect(page.getByRole('heading',{name:story.headline_ne})).toBeVisible();
 await expect(page.locator('.article.story-reader [role=meter]')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'आलोचनात्मक विश्लेषण'})).toBeVisible();
 await expect(page.getByText('यो विश्लेषण शुल्क तालिकामा आधारित छ।')).toBeVisible();
 await expect(page.getByText(/एआई-सहायित विश्लेषण · स्रोतको रिपोर्ट होइन/)).toBeVisible();
 await expect(page.getByText('नयाँ तालिका उपलब्ध छ।')).toBeVisible();
 const evidence=page.getByRole('button',{name:'प्रमाण हेर्नुहोस्'});
 const sources=page.getByRole('button',{name:'मूल स्रोत'});
 const details=page.getByRole('button',{name:'थप विवरण'});
 const ys=await Promise.all([evidence,sources,details].map(async button=>(await button.boundingBox())?.y));
 expect(new Set(ys).size).toBe(1);
 await expect(page.locator('.reader-claim-links a')).toBeHidden();
 await evidence.focus();
 await evidence.press('Enter');
 await expect(evidence).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('.reader-claim-links a')).toBeVisible();
 await expect(page.locator('.reader-claim-links a')).toHaveAttribute('href','https://example.org/fee');
 await expect(page.getByText('एक स्रोत · स्वतन्त्र पुष्टि बाँकी')).toBeVisible();
 await expect(page.locator('.reader-source-name')).toHaveText('स्वास्थ्य सूचना स्रोत');
 await sources.click();
 await expect(page.locator('#story-sources')).toBeVisible();
 await expect(page.locator('#story-facts-section')).toBeHidden();
 await details.click();
 await page.getByText('यस समाचारको सुधार अभिलेख',{exact:true}).click();
 await expect(page.getByText('अघिल्लो शीर्षक',{exact:true})).toBeVisible();
 await expect(page.getByText('सम्पादित शीर्षक',{exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:/त्रुटि रिपोर्ट गर्नुहोस्/})).toHaveAttribute('href',/^mailto:aprashna\.suraj@gmail\.com\?subject=/);
 await page.getByRole('link',{name:'English',exact:true}).click();
 await expect(page).toHaveURL(new RegExp('/en/story/read/?\\?id='+id+'$'));
 await expect(page.getByRole('heading',{name:story.headline_ne})).toBeVisible();
 await expect(page.getByText(/This article is in Nepali/)).toBeVisible();
 await expect(page.getByRole('button',{name:'Details',exact:true})).toHaveAttribute('aria-expanded','false');
 await expect(page.getByText(/Groq \/ openai\/gpt-oss-120b/)).toBeVisible();
 await expect(page.locator('time').first()).toHaveAttribute('datetime',new Date(story.published_at*1000).toISOString());
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('the Perplexity brief is readable before any supporting panel is opened',async({page})=>{
 const id='story_fb1f9870ddce31dd222d';
 const story={id,category:'tech',headline_ne:'Perplexity को म्याक एपमा कोड लेख्न सघाउने नयाँ एआई सुविधा',summary_ne:'Perplexity ले म्याक एपमा नयाँ सुविधा ल्याएको छ।\n\nकाम चलिरहेकै बेला प्रयोग भइरहेको एआई मोडेल फेर्न सकिन्छ।',analysis_ne:'',missing_ne:'',editorial_format:'brief',published_at:1797533400,editorial_credit:'Groq / openai/gpt-oss-120b',source_count:1,sources:[{article_id:'main',outlet_name:'9to5Mac',headline_ne:'म्याक एपको विवरण',url:'https://9to5mac.com/2026/12/17/perplexity-for-engineering-mac-ai-coding-agent/'}]};
 await page.setViewportSize({width:320,height:700});
 await page.route('**/api/public/index*',r=>r.fulfill({json:{items:[story]}}));
 await page.route('**/api/public/story/*',r=>r.fulfill({json:{story,events:[]}}));
 await page.goto('/ne/story/read/?id='+id);
 await expect(page.getByRole('heading',{level:1,name:story.headline_ne})).toBeVisible();
 await expect(page.locator('.reader-report p')).toHaveCount(2);
 await expect(page.locator('.reader-footer-row button[aria-expanded="false"]')).toHaveCount(3);
 await expect(page.getByText('No separate editorial review is recorded for this story.')).toHaveCount(0);
 expect(await page.locator('.reader-footer-row').evaluate(row=>row.scrollWidth<=row.clientWidth+1)).toBe(true);
 await page.goto('/ne/story/read/?id='+id+'#story-sources');
 await expect(page.locator('#story-sources')).toBeVisible();
 await expect(page.locator('#story-sources').getByRole('link',{name:/9to5Mac/})).toBeVisible();
});

test('contact lists a private email address in both languages and no repository report link',async({page})=>{
 for(const locale of ['ne','en']){
  await page.goto('/'+locale+'/contact/');
  const contact=page.getByRole('main');
  await expect(contact.getByRole('link',{name:'aprashna.suraj@gmail.com',exact:true})).toHaveAttribute('href','mailto:aprashna.suraj@gmail.com');
  await expect(contact.locator('a[href*="github.com"]')).toHaveCount(0);
  await expect(contact.getByRole('textbox')).toHaveCount(0);
 }
});
