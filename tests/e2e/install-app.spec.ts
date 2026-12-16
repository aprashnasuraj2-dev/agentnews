import {test,expect} from '@playwright/test';

test('manifest has stable identity, launch path and real app icons',async({page,request})=>{
 await page.goto('/ne/');
 await expect(page.locator('link[rel=manifest]')).toHaveAttribute('href',/manifest\.webmanifest/);
 await expect(page.locator('link[rel=apple-touch-icon]')).toHaveAttribute('href','/icons/apple-touch-180.png');
 const response=await request.get('/manifest.webmanifest');
 expect(response.ok()).toBe(true);
 const m=await response.json();
 expect(m).toMatchObject({id:'/ne',start_url:'/ne/',scope:'/',display:'standalone'});
 expect(m.icons).toEqual(expect.arrayContaining([expect.objectContaining({sizes:'192x192',purpose:'any'}),expect.objectContaining({sizes:'512x512',purpose:'maskable'})]));
 for(const icon of m.icons.filter((i:{type:string})=>i.type==='image/png')){
  const iconResponse=await request.get(icon.src);
  const png=await iconResponse.body();
  expect(iconResponse.ok()).toBe(true);
  expect(png.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  const size=Number(icon.sizes.split('x')[0]);
  expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([size,size]);
 }
});

test('desktop exposes a persistent guide without showing a forced prompt',async({page})=>{
 await page.goto('/en/');
 await page.getByRole('link',{name:'Install app',exact:true}).click();
 await expect(page).toHaveURL(/\/en\/install\/?$/);
 await expect(page.getByRole('heading',{name:'Install NepaliAiAgent'})).toBeVisible();
 await expect(page.getByText('Windows or other desktop',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Install now'})).toHaveCount(0);
});

test('early Chrome prompt is held until the reader taps and not replayed after install',async({page})=>{
 await page.addInitScript(()=>{
  const w=window as Window & {__installCalls?:number;__heldPrompt?:boolean};
  w.__installCalls=0;
  window.addEventListener('DOMContentLoaded',()=>{
   const e=new Event('beforeinstallprompt',{cancelable:true});
   Object.assign(e,{prompt:()=>{w.__installCalls=(w.__installCalls??0)+1;return Promise.resolve()},userChoice:Promise.resolve({outcome:'accepted'})});
   w.__heldPrompt=!window.dispatchEvent(e);
  });
 });
 await page.goto('/en/');
 await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'__heldPrompt'))).toBe(true);
 expect(await page.evaluate(()=>Reflect.get(window,'__installCalls'))).toBe(0);
 await page.getByRole('link',{name:'Install app',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'__installCalls'))).toBe(1);
 await expect(page.getByRole('link',{name:'Install app',exact:true})).toHaveCount(0);
 await expect(page).toHaveURL(/\/en\/?$/);
});

test('iPhone shows the Safari share flow at phone width',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'});
 try{
  const page=await context.newPage();
  await page.goto('/en/install/');
  await expect(page.getByRole('heading',{name:'iPhone or iPad',exact:true})).toBeVisible();
  await expect(page.getByText('Tap Share, then Add to Home Screen.')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 }finally{await context.close()}
});

test('Android offers manual instructions if Chromium has no prompt',async({browser})=>{
 const context=await browser.newContext({viewport:{width:360,height:780},userAgent:'Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36'});
 try{
  const page=await context.newPage();await page.goto('/en/install/');
  await expect(page.getByRole('heading',{name:'Android',exact:true})).toBeVisible();
  await expect(page.getByText('In the ⋮ menu, choose Install app or Add to Home screen.')).toBeVisible();
 }finally{await context.close()}
});
