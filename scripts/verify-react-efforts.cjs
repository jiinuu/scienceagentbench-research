/* Recorded-condition and desktop navigation checks. No model requests or tool reruns. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.TRACE_PLAYWRIGHT_PATH || 'playwright');
const root = path.resolve(__dirname,'..');
const base = process.env.TRACE_BASE_URL || 'http://127.0.0.1:4189';
const out = process.env.TRACE_QA_DIR || path.join(root,'.trace-qa');
const checks=[];
const mark=name=>checks.push({name,passed:true});
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const {snapshotSchema}=await import(pathToFileURL(path.join(root,'src/trace-dashboard-data.ts')).href);
  const raw=read(path.join(root,'public/data/trace-dashboard.sample.json'));
  const data=snapshotSchema.parse(raw);
  const study=data.reactEffortStudies[0];
  assert.deepEqual(study.pairs.map(p=>p.effort),['low','medium','high','xhigh','max']);
  const responseIds=new Set();
  let thoughts=0, handoffs=0;
  let system,task;
  for(const pair of study.pairs){
    assert.equal(pair.runIds.length,2);
    for(const id of pair.runIds){
      const run=data.runs.find(r=>r.id===id);
      assert.equal(run.valid,true);
      assert.equal(run.condition.effort,pair.effort);
      assert.equal(run.calls,4);
      for(const step of run.reactTrace.steps){
        const request=JSON.parse(step.request),response=JSON.parse(step.response);
        const prompt=JSON.parse(request.input[1].content);
        system ??= request.input[0].content;task ??= prompt.task;
        assert.equal(request.input[0].content,system);
        assert.deepEqual(prompt.task,task);
        assert.equal(request.reasoning.effort,pair.effort);
        assert.equal(response.reasoning.effort,pair.effort);
        assert.equal(response.model,'gpt-6-luna');
        assert.equal(response.store,true);
        assert.equal(request.max_output_tokens,128000);
        const answer=JSON.parse(response.output.filter(i=>i.type==='message').flatMap(i=>i.content).filter(p=>p.type==='output_text').map(p=>p.text).join('\n'));
        assert.equal(step.thought,answer.thought);
        assert.deepEqual(step.action,answer.action);
        responseIds.add(response.id);thoughts++;
        if(step.nextRequest){
          const included=JSON.parse(step.nextRequest.transmittedStep);
          assert.equal(included.thought,step.thought);
          assert.deepEqual(JSON.parse(JSON.parse(step.nextRequest.body).input[1].content).trajectory[step.nextRequest.trajectoryIndex],included);
          handoffs++;
        }
      }
    }
  }
  assert.equal(responseIds.size,40);assert.equal(thoughts,40);assert.equal(handoffs,30);
  mark('All 5 requested/returned efforts match; same system/task/output limits; 40 Thoughts and 30 exact handoffs');
  if(process.env.TRACE_PREVIOUS_SNAPSHOT){
    const old=read(process.env.TRACE_PREVIOUS_SNAPSHOT);
    for(const run of old.runs)assert.deepEqual(raw.runs.find(r=>r.id===run.id),run);
    mark(`${old.runs.length} previous run records unchanged`);
  }
  const browser=await chromium.launch({headless:true,channel:process.env.TRACE_BROWSER_CHANNEL||'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const max=study.pairs.find(p=>p.effort==='max');
    await page.goto(`${base}/trace-dashboard.html?run=${max.runIds[0]}&view=react&scores=1`,{waitUntil:'networkidle'});
    await page.getByRole('table').waitFor();
    assert.equal(await page.getByLabel('ReAct 추론 강도').inputValue(),'max');
    assert.equal(await page.getByRole('table').locator('tbody tr').count(),5);
    assert((await page.getByRole('table').innerText()).includes('0.8315'));
    await page.screenshot({path:path.join(out,'react-effort-scores-1440.png')});
    mark('Score overview opens directly with five measured conditions');
    await page.locator('.react-effort-scores > summary').click();
    const stageNames=['라벨 전처리','분자 특징','모델 학습','예측·검증'];
    for(const pair of study.pairs){
      await page.getByLabel('ReAct 추론 강도').selectOption(pair.effort);
      for(let stage=0;stage<4;stage++){
        await page.getByRole('navigation',{name:'두 실행의 동기화 단계'}).getByRole('button',{name:new RegExp(stageNames[stage])}).click();
        for(let repeat=0;repeat<2;repeat++){
          const run=data.runs.find(r=>r.id===pair.runIds[repeat]);
          const column=page.locator('.react-column').nth(repeat);
          assert.equal(await column.locator('.react-thought').textContent(),run.reactTrace.steps[stage].thought);
          assert((await column.locator('.react-column-head').innerText()).includes(pair.effort));
          assert.equal(await column.locator(stage===3?'.react-terminal':'.react-handoff-proof').count(),1);
        }
      }
    }
    mark('All 5 effort pairs and all 40 assistant Thoughts render with correct condition labels and handoffs');
    await page.locator('.react-effort-scores > summary').click();
    await page.getByRole('button',{name:'low 두 실행 기록',exact:true}).click();
    assert.equal(await page.getByLabel('ReAct 추론 강도').inputValue(),'low');
    assert.equal(await page.getByRole('table').count(),0);
    mark('Score row opens its original low pair and closes the overview');
    for(const width of [1280,1440]){
      await page.setViewportSize({width,height:900});
      await page.locator('.react-effort-scores > summary').click();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      const box=await page.locator('.react-score-panel').boundingBox();
      assert(box.x>=0&&box.x+box.width<=width);
      await page.locator('.react-effort-scores > summary').click();
    }
    mark('Desktop score panel fits at 1280 and 1440 pixels');
    assert.deepEqual(errors,[]);mark('No browser runtime errors');
    fs.writeFileSync(path.join(out,'react-effort-verification.json'),JSON.stringify({base,passed:true,checks},null,2));
    console.log(JSON.stringify({passed:true,checks:checks.length,base,thoughts,handoffs}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
