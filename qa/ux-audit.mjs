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
 async function swipe(row, dx, dy=0){
   await row.scrollIntoViewIfNeeded();
   const box=await row.boundingBox();
   assert(box,'Expected a visible row to swipe');
   const x=box.x+box.width*.62, y=box.y+box.height/2;
   const session=await ctx.newCDPSession(page);
   try{
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     for(let i=1;i<=5;i++){
       await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/5,y:y+dy*i/5}]});
     }
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }finally{await session.detach();}
 }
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
    await check('stop saves and offers optional tags and reflection',async()=>{
      await page.waitForTimeout(1200);
      await page.getByRole('button',{name:'Stop',exact:true}).click();
      await page.getByText('TIME LOGGED',{exact:true}).waitFor();
      await page.getByRole('textbox',{name:'What did you do?'}).fill('Reading');
      await page.getByRole('button',{name:'Productive',exact:true}).click();
      await page.getByRole('button',{name:'For fun',exact:true}).tap();
      const couch=page.getByRole('button',{name:'Couch potato',exact:true});
      await couch.tap();
      await couch.tap();
      assert.equal(await couch.getAttribute('aria-pressed'),'false');
      await page.getByRole('button',{name:'create my own',exact:true}).tap();
      await page.getByRole('textbox',{name:'New tag',exact:true}).fill(' book club ');
      await page.getByRole('button',{name:'Add tag',exact:true}).tap();
      assert.equal(await page.getByRole('button',{name:'book club',exact:true}).getAttribute('aria-pressed'),'true');
      await page.getByRole('button',{name:'Energy −1',exact:true}).tap();
      const satisfaction=page.getByRole('slider',{name:'How satisfied are you with this activity'});
      const engagement=page.getByRole('slider',{name:'How engaged were you in this activity'});
      assert.equal(await satisfaction.getAttribute('aria-valuetext'),'Not rated');
      await satisfaction.press('End');
      assert.equal(await satisfaction.getAttribute('aria-valuetext'),'5 of 5');
      await engagement.tap();
      assert.equal(await engagement.getAttribute('aria-valuetext'),'3 of 5');
      await page.getByRole('button',{name:'Clear rating: How engaged were you in this activity',exact:true}).tap();
      assert.equal(await engagement.getAttribute('aria-valuetext'),'Not rated');
      await page.getByRole('button',{name:'Save activity',exact:true}).click();
      await page.getByRole('button',{name:'Start activity',exact:true}).waitFor();
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
      await page.getByRole('button',{name:'Edit Reading',exact:true}).scrollIntoViewIfNeeded();
      await page.screenshot({path:'qa-results/'+width+'-logged.png',fullPage:true});
    });
    await check('activity editor restores saved tags and ratings',async()=>{
      await page.getByRole('tab',{name:'Activities',exact:true}).click();
      await page.getByRole('button',{name:'Edit Reading',exact:true}).click();
      await page.getByText('Edit activity',{exact:true}).waitFor();
      const preset=page.getByRole('button',{name:'For fun',exact:true});
      assert.equal(await preset.getAttribute('aria-pressed'),'true');
      assert.equal(await page.getByRole('button',{name:'book club',exact:true}).getAttribute('aria-pressed'),'true');
      assert.equal(await page.getByRole('button',{name:'Energy −1',exact:true}).getAttribute('aria-pressed'),'true');
      assert.equal(await page.getByRole('slider',{name:'How satisfied are you with this activity'}).getAttribute('aria-valuetext'),'5 of 5');
      assert.equal(await page.getByRole('slider',{name:'How engaged were you in this activity'}).getAttribute('aria-valuetext'),'Not rated');
      await page.getByRole('heading',{name:'Edit activity',exact:true}).scrollIntoViewIfNeeded();
      await page.screenshot({path:'qa-results/'+width+'-edit.png',fullPage:true});
      await preset.tap();
      await page.getByRole('button',{name:'Save activity',exact:true}).click();
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
      const row=page.getByRole('button',{name:'Edit Reading',exact:true});
      const search=page.getByRole('textbox',{name:'Search activities'});
      await search.fill('For fun');
      await row.waitFor({state:'hidden'});
      await search.fill('book club');
      await row.waitFor();
      await search.fill('');
    });
    await check('manual logging saves tags and skips untouched ratings',async()=>{
      const add=page.getByRole('button',{name:'Add past activity',exact:true});
      assert.match(await add.getByText('Add past activity',{exact:true}).evaluate(node=>getComputedStyle(node).fontFamily),/Inter_400Regular/);
      await page.getByRole('button',{name:'Add past activity',exact:true}).click();
      await page.getByText('Log my time manually',{exact:true}).waitFor();
      await page.screenshot({path:'qa-results/'+width+'-manual.png',fullPage:true});
      await page.getByRole('textbox',{name:'What did you do?'}).fill('Dinner');
      await page.getByLabel('Start date & time',{exact:true}).fill('2020-02-20T13:00');
      await page.getByLabel('End date & time',{exact:true}).fill('2020-02-20T14:00');
      await page.getByRole('button',{name:'Cooking',exact:true}).tap();
      await page.getByRole('button',{name:'create my own',exact:true}).tap();
      await page.getByRole('textbox',{name:'New tag',exact:true}).fill('meal prep, freezer');
      await page.getByRole('button',{name:'Save activity',exact:true}).tap();
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
      await page.getByRole('button',{name:'Edit Dinner',exact:true}).tap();
      assert.equal(await page.getByRole('button',{name:'Cooking',exact:true}).getAttribute('aria-pressed'),'true');
      assert.equal(await page.getByRole('button',{name:'meal prep, freezer',exact:true}).getAttribute('aria-pressed'),'true');
      assert.equal(await page.getByRole('slider',{name:'How satisfied are you with this activity'}).getAttribute('aria-valuetext'),'Not rated');
      await page.getByRole('button',{name:'Close sheet',exact:true}).tap();
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
    });
    await check('swipe and editor deletion confirm logged entries',async()=>{
      const row=page.getByRole('button',{name:'Edit Reading',exact:true});
      const action=page.getByRole('button',{name:'Delete Reading',exact:true});
      await swipe(row,-105);
      await action.tap();
      await page.getByRole('heading',{name:'Delete activity?',exact:true}).waitFor();
      await page.getByRole('button',{name:'Keep activity',exact:true}).tap();
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
      await row.tap();
      await page.getByRole('heading',{name:'Edit activity',exact:true}).waitFor();
      await page.getByRole('textbox',{name:'Notes',exact:true}).fill('A note to keep when cancelling');
      await page.getByRole('button',{name:'Delete activity',exact:true}).tap();
      await page.getByRole('heading',{name:'Delete activity?',exact:true}).waitFor();
      await page.getByRole('button',{name:'Keep activity',exact:true}).tap();
      assert.equal(await page.getByRole('textbox',{name:'Notes',exact:true}).inputValue(),'A note to keep when cancelling');
      await page.getByRole('button',{name:'Close sheet',exact:true}).tap();
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
      await swipe(row,-105);
      await action.tap();
      await page.getByRole('button',{name:'Confirm delete',exact:true}).tap();
      await row.waitFor({state:'hidden'});
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
    });
    await check('activity actions show logging and settings without the library',async()=>{
      await page.getByRole('button',{name:'Add past activity',exact:true}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Manage activities',exact:true}).count(),0);
      await page.getByRole('button',{name:'Activity settings',exact:true}).tap();
      await page.getByText('Settings',{exact:true}).waitFor();
      await page.getByRole('button',{name:'Export activities CSV',exact:true}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Manage activities',exact:true}).count(),0);
      await page.getByRole('button',{name:'Close sheet',exact:true}).tap();
      await page.getByRole('button',{name:'Close sheet',exact:true}).waitFor({state:'hidden'});
    });
    await check('day/week/month reports render',async()=>{
      await page.getByRole('tab',{name:'Summary',exact:true}).click();
      await page.getByText('Where time goes',{exact:true}).waitFor();
      await page.getByText('Your day in stars',{exact:true}).waitFor();
      const stars=page.getByText(/^[\d,]+ \/ [\d,]+ stars lit$/);
      await stars.waitFor();
      const skyBox=await stars.boundingBox(),chartBox=await page.getByText('Total time tracked today',{exact:true}).boundingBox();
      assert(skyBox&&chartBox&&skyBox.y<chartBox.y,'Constellation and legend must precede reports');
      assert.equal(await page.getByRole('button',{name:'Next',exact:true}).isDisabled(),true);
      for(const name of ['Week','Month']){
        await page.getByRole('button',{name,exact:true}).click();
        await page.getByRole('heading',{name:'Your '+name.toLowerCase()+' in stars',exact:true}).waitFor();
        await page.getByText(name==='Week'?'Weekly rhythm':'Monthly rhythm',{exact:true}).waitFor();
        assert.equal(await page.getByText('Your day in stars',{exact:true}).count(),0);
      }
      await page.getByRole('button',{name:'Day',exact:true}).click();
      await page.getByText('Your day in stars',{exact:true}).waitFor();
      await page.screenshot({path:'qa-results/'+width+'-summary.png',fullPage:true});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    });
    await check('populated historical Summary, category focus and feeling filters',async()=>{
      // Seed a disposable browser context with valid saved entries, never the hosted prototype.
      await page.clock.setFixedTime(new Date('2026-04-15T20:00:00Z'));
      await page.evaluate(()=>{
        const key='tymfelt.preview.v2',state=JSON.parse(localStorage.getItem(key));
        const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);yesterday.setHours(0,0,0,0);
        const sessions=[
          ['Sleep','Rest & sleep',0,7,4,4,2],
          ['Cooking','Daily living',8,9,3,3,3],
          ['Design','Productive',9,12,5,2,5],
          ['Lunch','Daily living',12,13,3,3,3],
          ['Design','Productive',13,16,4,3,4],
          ['Walking','Health & fitness',16,17,5,5,4],
          ['Friends','Relationships',17,19,5,4,5],
          ['Reading','Leisure',20,21,4,2,2],
        ];
        sessions.forEach(([title,category,startHour,endHour,satisfaction,energy,engagement],i)=>{
          const start=new Date(yesterday);start.setHours(startHour);
          const end=new Date(yesterday);end.setHours(endHour);
          const id='summary-fixture-'+i;
          state.timer.entries.push({id,title,createdAt:+start,projectId:null,segments:[{start:+start,end:+end}],savedAt:+end});
          state.details[id]={category,notes:'',tags:[],feelings:{satisfaction,energy,engagement}};
        });
        localStorage.setItem(key,JSON.stringify(state));
      });
      await page.reload({waitUntil:'networkidle'});
      await page.getByRole('tab',{name:'Summary',exact:true}).click();
      await page.getByRole('button',{name:'Previous',exact:true}).click();
      await page.getByText('24h · 1,440 stars',{exact:true}).waitFor();
      await page.getByText('19h tracked',{exact:true}).waitFor();
      await page.getByText('8 activities',{exact:true}).waitFor();
      await page.getByText('Total time tracked that day',{exact:true}).waitFor();
      await page.getByText('Selected day vs. previous day',{exact:true}).waitFor();
      async function expectStars(count,color,scattered=false){
        await page.waitForFunction(({count,color,scattered})=>Array.from(document.images).some(image=>{
          const prefix='data:image/svg+xml;utf8,';
          if(!image.src.startsWith(prefix))return false;
          const svg=new DOMParser().parseFromString(decodeURIComponent(image.src.slice(prefix.length)),'image/svg+xml');
          if(svg.documentElement.getAttribute('viewBox')!=='0 0 400 400')return false;
          const stars=Array.from(svg.querySelectorAll('circle:not([fill="none"])'));
          if(stars.length!==count||color&&stars.some(star=>star.getAttribute('fill')!==color))return false;
          if(!scattered)return true;
          const quadrants=new Set(stars.map(star=>Number(+star.getAttribute('cx')>=200)+2*Number(+star.getAttribute('cy')>=200)));
          return quadrants.size===4;
        }),{count,color,scattered});
      }
      for(const [name,count,color] of [
        ['Daily living',120,'#96969F'],
        ['Health & fitness',60,'#55C99A'],
        ['Leisure',60,'#FFDB4D'],
        ['Relationship',120,'#F29CB7'],
        ['Productivity',360,'#0A84FF'],
        ['Rest & sleep',420,'#B1A0E5'],
      ]){
        await page.getByRole('button',{name:`${name}, ${count/60}h, ${count} stars. Isolate stars`,exact:true}).tap();
        await page.getByRole('heading',{name,exact:true}).waitFor();
        await page.getByText(`${count/60}h · ${count} stars`,{exact:true}).waitFor();
        await expectStars(count,color);
      }
      await page.getByRole('button',{name:'Rest & sleep, 7h, 420 stars. Show all stars',exact:true}).tap();
      await page.getByText('Your day in stars',{exact:true}).waitFor();
      await expectStars(1440);
      await page.getByRole('button',{name:'Untracked, 5h, 300 stars. Isolate stars',exact:true}).tap();
      await page.getByRole('heading',{name:'Untracked',exact:true}).waitFor();
      await page.getByText('5h · 300 stars',{exact:true}).waitFor();
      await expectStars(300,'#E8DFCB');
      await page.getByRole('button',{name:'Untracked, 5h, 300 stars. Show all stars',exact:true}).tap();
      await page.getByText('Your day in stars',{exact:true}).waitFor();
      const design=page.getByRole('button',{name:'Filter Design',exact:true});
      await page.getByRole('button',{name:'View activity ratings',exact:true}).click();
      await page.getByText(/^Design · energy/).waitFor();
      await design.scrollIntoViewIfNeeded();
      await design.click();
      await page.getByText(/^Design · energy/).waitFor({state:'hidden'});
      await design.click();
      await page.getByText(/^Design · energy/).waitFor();
      await page.getByRole('button',{name:'Hide activity ratings',exact:true}).click();
      await page.getByText(/^Design · energy/).waitFor({state:'hidden'});
      await page.getByRole('button',{name:'Add more',exact:true}).click();
      await page.getByRole('button',{name:'Show less',exact:true}).click();
      await page.getByRole('button',{name:'Previous',exact:true}).scrollIntoViewIfNeeded();
      await page.screenshot({path:'qa-results/'+width+'-summary-populated.png',fullPage:true});
      const cards=['Total time tracked that day','Where time goes','Daily rhythm','How your time felt','How your life is changing'];
      for(const [i,name] of cards.entries()){
        const heading=page.getByText(name,{exact:true});
        await heading.waitFor();
        await heading.locator('..').locator('..').screenshot({path:'qa-results/'+width+'-summary-card-'+i+'.png'});
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.getByRole('button',{name:'Previous',exact:true}).click();
      await page.getByRole('button',{name:'Leisure, 0m, 0 stars. Isolate stars',exact:true}).tap();
      await page.getByRole('heading',{name:'Leisure',exact:true}).waitFor();
      await page.getByText('0m · 0 stars',{exact:true}).waitFor();
      await expectStars(0);
      await page.getByRole('button',{name:'Leisure, 0m, 0 stars. Show all stars',exact:true}).tap();
      await page.getByRole('heading',{name:'Your day in stars',exact:true}).waitFor();
      await page.getByRole('button',{name:'Next',exact:true}).click();
      await page.getByRole('button',{name:'Productivity, 6h, 360 stars. Isolate stars',exact:true}).tap();
      await page.getByRole('button',{name:'Week',exact:true}).click();
      await page.getByText('6h · 52 stars',{exact:true}).waitFor();
      await page.getByText(/^1 star per 7 min/).waitFor();
      await expectStars(52,'#0A84FF',true);
      await page.getByRole('button',{name:'Month',exact:true}).click();
      await page.getByText('6h · 12 stars',{exact:true}).waitFor();
      await page.getByText(/^1 star per 30 min/).waitFor();
      await expectStars(12,'#0A84FF');
      await page.getByRole('button',{name:'Productivity, 6h, 12 stars. Show all stars',exact:true}).tap();
      await page.getByRole('heading',{name:'Your month in stars',exact:true}).waitFor();
      await page.screenshot({path:'qa-results/'+width+'-summary-month.png',fullPage:true});
      await page.getByRole('button',{name:'Previous',exact:true}).click();
      await page.getByText('1,440 / 1,440 stars lit',{exact:true}).waitFor();
      await expectStars(1440);
      await page.getByRole('button',{name:'Next',exact:true}).click();
      await page.getByRole('button',{name:'Week',exact:true}).click();
      await page.screenshot({path:'qa-results/'+width+'-summary-week.png',fullPage:true});
      await page.getByRole('button',{name:'Previous',exact:true}).click();
      await page.getByText('1,440 / 1,440 stars lit',{exact:true}).waitFor();
      await expectStars(1440);
    });
    await check('no uncaught browser errors',async()=>assert.deepEqual(errors,[]));
  }catch(e){results.push({width,name:'browser setup or flow',pass:false,error:String(e)});console.log('FAIL',width,String(e))}
  await ctx.close();
}
await browser.close();
await writeFile('qa-results/results.json',JSON.stringify(results,null,2));
console.log(JSON.stringify(results));
if(results.some(r=>!r.pass))process.exitCode=1;
