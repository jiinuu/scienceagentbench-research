/* Verify model-written Python and real I/O in the saved two-trial cohort; no model calls. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.TRACE_PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..'),base=process.env.TRACE_BASE_URL||'http://127.0.0.1:4189';
const pair=process.env.TRACE_FEEDBACK_PAIR||'react-freecode-luna-low-20261203-01';
const inputLevel=process.env.TRACE_INPUT_LEVEL||'level_3';
const out=process.env.TRACE_QA_DIR||path.join(root,'.trace-qa');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
(async()=>{
 fs.mkdirSync(out,{recursive:true});const checks=[];const mark=name=>checks.push({name,passed:true});
 const {snapshotSchema}=await import(pathToFileURL(path.join(root,'src/trace-dashboard-data.ts')).href);
 const raw=read(path.join(root,'public/data/trace-dashboard.sample.json')),data=snapshotSchema.parse(raw);
 const runs=data.runs.filter(r=>r.reactTrace?.pairId===pair).sort((a,b)=>a.reactTrace.runIndex-b.reactTrace.runIndex);
 assert.equal(runs.length,2);let handoffs=0,calls=0;
 for(const run of runs){
  assert.equal(run.reactTrace.codePolicy,'model_generated');
  assert.equal(run.condition.model,'gpt-6-luna');assert.equal(run.condition.effort,'low');
  assert.equal(run.condition.input_level,inputLevel);
  const loop=run.performanceLoop;assert.equal(loop.target,.9);assert.equal(loop.minimumGain,.001);
  const failedCandidates=run.reactTrace.steps.filter(s=>s.observations.some(o=>!o.ok));
  const finalFailure=Boolean(run.reactTrace.finalReplay && JSON.parse(run.reactTrace.finalReplay.result).ok===false);
  assert.equal(run.issues.length,failedCandidates.length+Number(finalFailure));
  if(failedCandidates.length&&run.valid)assert.equal(run.outcome,'recovered');
  const scores=[];
  for(const [i,step] of run.reactTrace.steps.entries()){
   calls++;const request=JSON.parse(step.request),response=JSON.parse(step.response);
   const card=JSON.parse(request.input[1].content).task;assert.equal(card.input_level,inputLevel);
   if(inputLevel==='level_1'){
    assert.deepEqual(card.visible_fields,['input_files','output_requirements']);
    for(const field of ['task_instruction','target_column_descriptions','domain_knowledge'])assert.equal(field in card,false);
   }
   assert(!JSON.stringify(request.text.format.schema).includes('enum'));
   const answer=JSON.parse(response.output.filter(x=>x.type==='message').flatMap(x=>x.content).filter(x=>x.type==='output_text').map(x=>x.text).join('\n'));
   assert.equal(step.action.code,answer.action.code);assert.equal(step.thought,answer.thought);
   assert.equal(step.executions.length,1);assert.equal(step.executions[0].code,step.action.code);
   assert(step.executions[0].adapterCode.includes('exec(compile(_generated_source'));
   const observation=step.observations[0];assert(observation);
   if(step.nextRequest){
    const next=JSON.parse(JSON.parse(step.nextRequest.body).input[1].content);
    assert.deepEqual(next.trajectory[i],JSON.parse(step.nextRequest.transmittedStep));
    assert.equal(next.trajectory[i].observations[0].stdout,step.executions[0].stdout);
    assert.equal(next.trajectory[i].observations[0].stderr,step.executions[0].stderr);
    assert.equal(next.context.performance_feedback.last_score,loop.rounds[i].score);handoffs++;
   }
   scores.push(loop.rounds[i].score);
  }
  const best=Math.max(...scores.filter(x=>x!==null));assert.equal(scores[loop.selectedRound-1],best);
  assert.equal(run.reactTrace.finalReplay.code,run.reactTrace.steps[loop.selectedRound-1].action.code);
 }
 mark(`${calls} model-written programs and ${handoffs} exact code/output/score handoffs; no fixed choice schema`);
 if(process.env.TRACE_PREVIOUS_SNAPSHOT){const prev=read(process.env.TRACE_PREVIOUS_SNAPSHOT);
  for(const run of prev.runs)assert.deepEqual(raw.runs.find(x=>x.id===run.id),run);mark(`${prev.runs.length} previous public runs preserved`);}
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${base}/trace-dashboard.html?run=${runs[0].id}&view=react`,{waitUntil:'networkidle'});
  await page.getByRole('heading',{name:'계획 → 실행 → F1 평가 → 재계획'}).waitFor();
  assert((await page.locator('.react-kicker').innerText()).includes('Python 직접 작성'));
  assert((await page.locator('.react-column-head .subtext').first().innerText()).includes(inputLevel.replace('level_','L')));
  const length=Math.max(...runs.map(x=>x.calls));
  for(let i=0;i<length;i++){
   await page.getByRole('navigation',{name:'두 실행의 동기화 단계'}).getByRole('button',{name:new RegExp(`후보 ${i+1}$`)}).click();
   for(const [j,run] of runs.entries()){
    const col=page.locator('.react-column').nth(j),step=run.reactTrace.steps[i];
    if(!step){assert((await col.innerText()).includes('종료'));continue;}
    assert.equal(await col.locator('.react-thought').textContent(),step.thought);
    const action=col.locator('.react-code-action').first();await action.locator('summary').click();
    assert.equal(await action.locator('pre').textContent(),step.action.code);
    await action.locator('summary').click();
    const summary=col.locator('.react-executions');await summary.locator(':scope > summary').click();
    const codeSection=summary.locator('details').first();await codeSection.locator(':scope > summary').click();
    const blocks=await codeSection.locator('pre').allTextContents();
    assert.equal(blocks[0],step.action.code);assert.equal(blocks[2],step.executions[0].stdout||
      (step.executions[0].stdoutStatus==='not_returned_on_timeout'?'(시간 초과로 종료되어 부분 stdout을 회수하지 못했습니다.)':
       step.executions[0].stdoutStatus==='not_returned_on_worker_failure'?'(worker가 응답을 반환하지 않아 부분 stdout을 회수하지 못했습니다.)':'(빈 출력)'));
    assert.equal(blocks[3],step.executions[0].stderr||'(빈 출력)');
    await summary.locator(':scope > summary').click();
   }
  }
  mark('Every candidate exposes the model code and actual stdout/stderr; unequal lengths remain explicit');
  await page.getByRole('navigation',{name:'두 실행의 동기화 단계'}).getByRole('button',{name:/후보 1$/}).click();
  await page.screenshot({path:path.join(out,'freecode-two-runs.png')});
  for(const [j,run] of runs.entries()){
   const panel=page.locator('.react-column').nth(j).locator('.react-final-replay');await panel.locator(':scope > summary').click();
   assert.equal(await panel.locator('pre').first().textContent(),run.reactTrace.finalReplay.code);
   if(!run.valid)assert((await page.locator('.react-column').nth(j).innerText()).includes('test 점수를 생성하지 못했습니다.'));
  }
  mark('Final test replay is the selected best program and is shown separately from candidate execution');
  const original=data.runs.find(r=>r.performanceLoop&&!r.reactTrace?.codePolicy);
  await page.getByLabel('F1 피드백 조건').selectOption(original.reactTrace.pairId);
  assert((await page.locator('.react-kicker').innerText()).includes('고정 연산 선택'));
  assert.equal(await page.locator('.react-code-action').count(),0);
  await page.getByLabel('F1 피드백 조건').selectOption(pair);
  assert((await page.locator('.react-kicker').innerText()).includes('Python 직접 작성'));
  mark('Free code and fixed-operation studies are explicitly named and independently navigable');
  for(const width of [1280,1440]){await page.setViewportSize({width,height:900});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
  mark('Desktop 1280/1440 widths have no page overflow');assert.deepEqual(errors,[]);mark('No browser runtime errors');
  fs.writeFileSync(path.join(out,'react-freecode-verification.json'),JSON.stringify({base,passed:true,calls,handoffs,checks},null,2));
  console.log(JSON.stringify({passed:true,checks:checks.length,calls,handoffs,base}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
