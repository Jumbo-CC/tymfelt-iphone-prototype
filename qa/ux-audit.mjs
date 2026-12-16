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
    await check('Day in Stars header and live progress',async()=>{
      await page.getByText('A DAY IN STARS',{exact:true}).waitFor();
      await page.getByText('One star lights up with every passing minute',{exact:true}).waitFor();
      const text = await page.getByText(/stars\(mins\) lit/).innerText();
      const match = text.match(/([\d,]+)\s*\/\s*([\d,]+) stars/);
      assert(match,'Missing numeric star progress');
      const count=Number(match[1].replaceAll(',','')),total=Number(match[2].replaceAll(',',''));
      assert(count>=0&&count<=total&&[1380,1440,1500].includes(total),'Invalid progress count');
    });
    await check('idle reminder toggle works and persists',async()=>{
      const toggle=page.getByRole('switch',{name:'25-minute reminder'});
      await toggle.waitFor();
      assert.equal(await toggle.getAttribute('aria-checked'),'false');
      const touch=await toggle.boundingBox();
      assert(touch&&touch.width>=44&&touch.height>=44,'Reminder touch target too small');
      await toggle.tap();
      await page.getByRole('switch',{name:'25-minute reminder',checked:true}).waitFor();
      await page.reload({waitUntil:'networkidle'});
      await page.getByRole('switch',{name:'25-minute reminder',checked:true}).waitFor();
      await toggle.tap();
      await page.getByRole('switch',{name:'25-minute reminder',checked:false}).waitFor();
    });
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
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
      await page.getByRole('button',{name:'Edit Reading',exact:true}).scrollIntoViewIfNeeded();
      await page.screenshot({path:'qa-results/'+width+'-logged.png',fullPage:true});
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
