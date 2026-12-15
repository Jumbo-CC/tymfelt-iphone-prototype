import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('qa-results',{recursive:true});
const browser=await chromium.launch({headless:true});
const results=[];
for(const width of [320,390,430]){
  const ctx=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,timezoneId:'America/Los_Angeles'});
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  async function check(name,fn){try{await fn();results.push({width,name,pass:true});console.log('PASS',width,name)}catch(e){results.push({width,name,pass:false,error:String(e)});console.log('FAIL',width,name,String(e))}}
  try{
    await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
    await page.getByRole('button',{name:'Start activity',exact:true}).waitFor({timeout:30000});
    await page.screenshot({path:'qa-results/'+width+'-ready.png',fullPage:true});
    await check('ready screen fits viewport',async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)));
    await check('start immediately starts timer',async()=>{
      await page.getByRole('button',{name:'Start activity',exact:true}).tap();
      await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
      const clock=page.getByLabel('Elapsed time',{exact:true});
      const before=await clock.innerText();
      await page.waitForTimeout(2200);
      assert.notEqual(await clock.innerText(),before,'Running stopwatch digits must advance after tapping Start Now');
    });
    await page.screenshot({path:'qa-results/'+width+'-running.png',fullPage:true});
    await check('pause/resume and active timer persistence',async()=>{
      await page.getByRole('button',{name:'Pause',exact:true}).click();
      await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
      await page.getByRole('button',{name:'Resume',exact:true}).click();
      await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
      await page.reload({waitUntil:'networkidle'});
      await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
    });
    await check('stop saves and offers optional reflection',async()=>{
      await page.waitForTimeout(1200);
      await page.getByRole('button',{name:'Stop',exact:true}).click();
      await page.getByText('TIME LOGGED',{exact:true}).waitFor();
      await page.getByRole('textbox',{name:'What did you do?'}).fill('Reading');
      await page.getByRole('button',{name:'Productive',exact:true}).click();
      await page.getByRole('button',{name:'Save activity',exact:true}).click();
      await page.getByRole('button',{name:'Start activity',exact:true}).waitFor();
    });
    await check('activity history and editor',async()=>{
      await page.getByRole('tab',{name:'Activities',exact:true}).click();
      await page.getByRole('button',{name:'Edit Reading',exact:true}).click();
      await page.getByText('Edit activity',{exact:true}).waitFor();
      await page.screenshot({path:'qa-results/'+width+'-edit.png',fullPage:true});
      await page.getByRole('button',{name:'Close sheet',exact:true}).click();
      await page.getByRole('button',{name:'Edit Reading',exact:true}).waitFor();
    });
    await check('manual logging entry available',async()=>{
      await page.getByRole('button',{name:'Add past activity',exact:true}).click();
      await page.getByText('Log my time manually',{exact:true}).waitFor();
      await page.screenshot({path:'qa-results/'+width+'-manual.png',fullPage:true});
      await page.getByRole('button',{name:'Close sheet',exact:true}).click();
    });
    await check('day/week/month reports render',async()=>{
      await page.getByRole('tab',{name:'Summary',exact:true}).click();
      await page.getByText('Where time goes',{exact:true}).waitFor();
      for(const name of ['Week','Month','Day'])await page.getByRole('button',{name,exact:true}).click();
      await page.screenshot({path:'qa-results/'+width+'-summary.png',fullPage:true});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    });
    await check('no uncaught browser errors',async()=>assert.deepEqual(errors,[]));
  }catch(e){results.push({width,name:'browser setup or flow',pass:false,error:String(e)});console.log('FAIL',width,String(e))}
  await ctx.close();
}
await browser.close();
await writeFile('qa-results/results.json',JSON.stringify(results,null,2));
console.log(JSON.stringify(results));
if(results.some(r=>!r.pass))process.exitCode=1;
