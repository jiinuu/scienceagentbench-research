/* Verify measured F1 handoffs, goal status and window stopping in the saved pilot; no model calls. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.TRACE_PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..'),base=process.env.TRACE_BASE_URL||'http://127.0.0.1:4189';
const out=process.env.TRACE_QA_DIR||path.join(root,'.trace-qa');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const checks=[];const mark=name=>checks.push({name,passed:true});
const pairId=process.env.TRACE_FEEDBACK_PAIR||'react-feedback-f1-20261202-01';
const effort=process.env.TRACE_FEEDBACK_EFFORT||'max';
const model=process.env.TRACE_FEEDBACK_MODEL||'gpt-6-luna';
const minimumGain=Number(process.env.TRACE_FEEDBACK_MINIMUM_GAIN||'.005');

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const {snapshotSchema}=await import(pathToFileURL(path.join(root,'src/trace-dashboard-data.ts')).href);
  const raw=read(path.join(root,'public/data/trace-dashboard.sample.json'));
  const data=snapshotSchema.parse(raw);
  const runs=data.runs.filter(r=>r.performanceLoop&&r.reactTrace.pairId===pairId).sort((a,b)=>a.reactTrace.runIndex-b.reactTrace.runIndex);
  assert.equal(runs.length,2);
  const rounds=runs.map(r=>r.performanceLoop.rounds.length),length=Math.max(...rounds);
  let handoffs=0;
  for(const run of runs){
    const loop=run.performanceLoop;let best=-Infinity;const history=[];
    assert.equal(run.valid,true);assert.equal(loop.goalMet,false);assert.equal(loop.testGoalMet,false);
    assert.equal(loop.target,.90);assert.equal(loop.window,3);assert.equal(loop.minimumGain,minimumGain);
    assert.equal(loop.stopReason,'stagnation');assert.equal(run.calls,loop.rounds.length);
    for(let i=0;i<loop.rounds.length;i++){
      const round=loop.rounds[i],step=run.reactTrace.steps[i];
      best=Math.max(best,round.score);history.push(best);
      assert.equal(round.bestScore,best);
      if(i>=3){assert(Math.abs(round.windowGain-(best-history[i-3]))<1e-10);}
      else assert.equal(round.windowGain,null);
      assert.equal(round.decision,i===loop.rounds.length-1?'stagnation':'continue');
      const response=JSON.parse(step.response);
      const answer=JSON.parse(response.output.filter(item=>item.type==='message').flatMap(item=>item.content).filter(p=>p.type==='output_text').map(p=>p.text).join('\n'));
      assert.equal(step.thought,answer.thought);assert.deepEqual(step.action,answer.action);
      assert.equal(JSON.parse(step.request).reasoning.effort,effort);
      assert.equal(JSON.parse(step.request).model,model);assert.equal(response.model,model);
      if(step.nextRequest){
        const feedback=JSON.parse(step.nextRequest.performanceFeedback);
        const next=JSON.parse(JSON.parse(step.nextRequest.body).input[1].content);
        assert.deepEqual(next.context.performance_feedback,feedback);
        assert.equal(feedback.last_score,round.score);assert.equal(feedback.best_score,best);assert.equal(feedback.target,.90);
        assert.equal(feedback.metric,'validation_macro_f1');
        assert.deepEqual(next.trajectory[step.nextRequest.trajectoryIndex],JSON.parse(step.nextRequest.transmittedStep));
        handoffs++;
      }
    }
    assert.equal(loop.rounds[loop.selectedRound-1].score,best);
    assert.equal(run.f1,.643535);
  }
  assert.equal(handoffs,rounds.reduce((a,b)=>a+b,0)-2);
  mark(`${rounds.reduce((a,b)=>a+b,0)} actual Thoughts, ${handoffs} measured F1 handoffs, ${model}/${effort}, minimum gain ${minimumGain}, exact best/window/stop decisions`);
  if(process.env.TRACE_PREVIOUS_SNAPSHOT){
    const previous=read(process.env.TRACE_PREVIOUS_SNAPSHOT);
    for(const run of previous.runs)assert.deepEqual(raw.runs.find(r=>r.id===run.id),run);
    mark(`${previous.runs.length} previous public records preserved`);
  }
  const browser=await chromium.launch({headless:true,channel:process.env.TRACE_BROWSER_CHANNEL||'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`${base}/trace-dashboard.html?run=${runs[0].id}&view=react`,{waitUntil:'networkidle'});
    await page.getByRole('heading',{name:'계획 → 실행 → F1 평가 → 재계획'}).waitFor();
    assert((await page.locator('.react-kicker').innerText()).includes(model));
    assert.equal(await page.getByLabel('ReAct 추론 강도').count(),0);
    for(let i=0;i<length;i++){
      await page.getByRole('navigation',{name:'두 실행의 동기화 단계'}).getByRole('button',{name:new RegExp(`후보 ${i+1}$`)}).click();
      for(let j=0;j<2;j++){
        const column=page.locator('.react-column').nth(j),run=runs[j],step=run.reactTrace.steps[i];
        assert((await column.locator('.react-goal-status').innerText()).includes('검증 목표 미달'));
        if(step){
          assert.equal(await column.locator('.react-thought').textContent(),step.thought);
          const evaluation=column.locator('.react-performance-evaluation');
          assert((await evaluation.innerText()).includes(run.performanceLoop.rounds[i].score.toFixed(6)));
          const box=await evaluation.boundingBox();assert(box.y>=0&&box.y+box.height<900);
          if(step.nextRequest)assert((await column.locator('.react-feedback-value').innerText()).includes(run.performanceLoop.rounds[i].score.toFixed(6)));
        }else assert((await column.locator('.react-column-body').innerText()).includes('종료'));
      }
    }
    mark(`All ${rounds.join('/')} plans and evaluations render; earlier stops are explicit`);
    await page.getByRole('navigation',{name:'두 실행의 동기화 단계'}).getByRole('button',{name:/후보 4$/}).click();
    await page.screenshot({path:path.join(out,'performance-candidate-4.png')});
    const control=page.getByLabel('F1 피드백 조건');
    await control.selectOption(pairId);
    const alternatives=data.runs.filter(r=>r.performanceLoop&&r.reactTrace.runIndex===1&&r.reactTrace.pairId!==pairId);
    for(const other of alternatives){
      await control.selectOption(other.reactTrace.pairId);
      assert.equal(await page.getByLabel('F1 피드백 조건').inputValue(),other.reactTrace.pairId);
      assert((await page.locator('.react-compare-head p').innerText()).includes(`< ${other.performanceLoop.minimumGain}`));
      assert((await page.locator('.react-kicker').innerText()).includes(other.condition.model));
    }
    await page.getByLabel('F1 피드백 조건').selectOption(pairId);
    assert.equal(await page.getByLabel('F1 피드백 조건').inputValue(),pairId);
    mark('Model, effort and progress settings remain explicit across all feedback studies');
    await page.getByRole('button',{name:'이전 강도별 실험',exact:true}).click();
    await page.getByLabel('ReAct 추론 강도').waitFor();
    await page.getByRole('button',{name:'F1 피드백 실험',exact:true}).click();
    await page.getByRole('heading',{name:'계획 → 실행 → F1 평가 → 재계획'}).waitFor();
    mark('Previous effort study and new feedback pilot remain separately navigable');
    await page.locator('.react-column').first().getByRole('button',{name:'실행 로그',exact:true}).click();
    assert((await page.locator('.run-heading').innerText()).includes('유효 제출 · F1 목표 미달'));
    await page.getByRole('button',{name:'ReAct 2회 비교',exact:true}).click();
    await page.getByRole('heading',{name:'계획 → 실행 → F1 평가 → 재계획'}).waitFor();
    mark('Execution completion is never presented as achieving the 0.90 F1 target');
    for(const width of [1280,1440]){
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    }
    mark('Desktop 1280 and 1440 widths have no horizontal overflow');
    assert.deepEqual(errors,[]);mark('No browser runtime errors');
    fs.writeFileSync(path.join(out,'react-performance-verification.json'),JSON.stringify({base,passed:true,checks},null,2));
    console.log(JSON.stringify({passed:true,checks:checks.length,base,handoffs}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
