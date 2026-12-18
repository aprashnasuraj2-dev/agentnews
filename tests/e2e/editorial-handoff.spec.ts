import {test,expect} from '@playwright/test';

const id='story_3456789abcde12345678', second='story_3456789abcde12345679';
const draft={
 id,category:'national',headline_ne:'प्रस्ताव सार्वजनिक भयो',summary_ne:'पदाधिकारीले प्रस्ताव सार्वजनिक गरे।',analysis_ne:'प्रस्ताव र निर्णयबीचको भिन्नताको विश्लेषण।',
 missing_ne:'',impact_ne:'',published_at:Math.floor(Date.now()/1000),
 editorial_format:'analysis',
 editorial_handoff:{decision:'rewrite',change_ne:'निर्णयको सट्टा प्रस्ताव भनियो।',reason_ne:'अभिलेखमा प्रारम्भिक प्रस्ताव मात्र छ।',uncertainty_ne:'अन्तिम निर्णयको समय खुलाइएको छैन।',evidence:[{label:'प्रस्ताव अभिलेख',url:'https://example.org/proposal'}]}
};
const events=[{id:1,agent_id:'aalochak',stage:'critique',message_ne:'समीक्षा गरिएको छ।'},{id:2,agent_id:'sampadak',stage:'publish',message_ne:'प्रकाशित भयो।'}];
test('a reviewed analysis shows the recorded change in its reader and Arena with no extra API request',async({page})=>{
 const api:string[]=[];
 page.on('request',r=>{const p=new URL(r.url()).pathname;if(p.startsWith('/api/'))api.push(p)});
 await page.route('**/api/public/index*',r=>r.fulfill({json:{items:[draft]}}));
 await page.route('**/api/public/story/*',r=>r.fulfill({json:{story:draft,events}}));
 await page.goto('/en/story/read/?id='+id);
 await expect(page.getByRole('heading',{level:1,name:draft.headline_ne})).toBeVisible();
 const record=page.getByRole('region',{name:'Editorial review record'});
 await expect(record.getByText('Approved after revision')).toBeVisible();
 await expect(record.getByText(draft.editorial_handoff.change_ne)).toBeVisible();
 await expect(record.getByText(draft.editorial_handoff.uncertainty_ne)).toBeVisible();
 await expect(record.getByRole('link',{name:/प्रस्ताव अभिलेख/})).toHaveAttribute('href','https://example.org/proposal');
 await page.getByRole('button',{name:'Details',exact:true}).click();
 await page.getByRole('link',{name:/View newsroom activity/}).click();
 await expect(page.getByRole('region',{name:'Editorial review record'}).getByText(draft.editorial_handoff.change_ne)).toBeVisible();
 await expect(page.getByRole('heading',{name:'Illustrated newsroom'})).toBeVisible();
 expect(api.filter(p=>p.includes('/story/'))).toEqual(['/api/public/story/'+id]);
});
test('an older brief hides empty claims and never invents a critic review',async({page})=>{
 const article={...draft,id:second,editorial_format:'brief',editorial_handoff:undefined};
 await page.route('**/api/public/index*',r=>r.fulfill({json:{items:[article]}}));
 await page.route('**/api/public/story/*',r=>r.fulfill({json:{story:article,events}}));
 await page.goto('/en/story/read/?id='+second);
 const reader=page.locator('.story-reader').first();
 await expect(reader.getByText('Brief',{exact:true})).toBeVisible();
 await expect(reader.getByRole('heading',{name:'The report'})).toBeVisible();
 await expect(reader.locator('#story-analysis,#story-facts-section')).toHaveCount(0);
 await expect(reader.getByText('No separate editorial review is recorded for this story.')).toBeHidden();
 await reader.getByRole('button',{name:'Details',exact:true}).click();
 await expect(reader.getByText('No separate editorial review is recorded for this story.')).toBeVisible();
 await reader.getByRole('link',{name:/View newsroom activity/}).click();
 await expect(page.getByText('No separate editorial review is recorded for this story.')).toBeVisible();
 await expect(page.getByRole('button',{name:/Critic/})).toHaveCount(0);
});
