/* Verify saved ReAct relationships and the reader's complete desktop path. No model calls. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.TRACE_PLAYWRIGHT_PATH || 'playwright');
const root = path.resolve(__dirname, '..');
const base = process.env.TRACE_BASE_URL || 'http://127.0.0.1:4189';
const output = process.env.TRACE_QA_DIR || path.join(root, '.trace-qa');
const checks = [];
function mark(name) { checks.push({ name, passed: true }); }
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const { snapshotSchema } = await import(pathToFileURL(path.join(root, 'src/trace-dashboard-data.ts')).href);
  const raw = read(path.join(root, 'public/data/trace-dashboard.sample.json'));
  const snapshot = snapshotSchema.parse(raw);
  const runs = snapshot.runs.filter(run => run.reactTrace && run.condition.effort === 'low').sort((a,b) => a.reactTrace.runIndex-b.reactTrace.runIndex);
  assert.equal(runs.length, 2);
  assert.equal(runs.flatMap(run => run.reactTrace.steps).length, 8);
  let transfers = 0, providerCalls = 0;
  for (const run of runs) {
    assert.equal(run.valid, true);
    assert.equal(run.calls, 4);
    for (const step of run.reactTrace.steps) {
      const response = JSON.parse(step.response);
      const answer = JSON.parse(response.output.filter(item => item.type === 'message')
        .flatMap(item => item.content).filter(item => item.type === 'output_text').map(item => item.text).join('\n'));
      assert.equal(step.thought, answer.thought);
      assert.deepEqual(step.action, answer.action);
      assert.equal(step.thoughtSource, 'assistant_output.thought');
      const official = response.output.filter(item => item.type === 'reasoning')
        .flatMap(item => item.summary || []).filter(part => part.type === 'summary_text' && part.text.trim()).map(part => part.text);
      assert.deepEqual(step.officialSummary, official);
      providerCalls += Number(official.length > 0);
      const request = JSON.parse(step.request);
      assert.equal(request.store, true);
      assert.equal(request.reasoning.effort, 'low');
      assert.equal(request.reasoning.summary, 'auto');
      if (step.nextRequest) {
        const next = step.nextRequest;
        assert.equal(next.verified, true);
        const included = JSON.parse(next.transmittedStep);
        assert.equal(included.thought, step.thought);
        assert.deepEqual(included.action, step.action);
        assert.deepEqual(included.observations.map(item => item.event_id), step.observations.map(item => item.eventId));
        assert.deepEqual(JSON.parse(JSON.parse(next.body).input[1].content).trajectory[next.trajectoryIndex], included);
        transfers++;
      } else assert.equal(step.step, 4);
    }
  }
  assert.equal(transfers, 6);
  assert.equal(providerCalls, 5);
  mark('8 assistant Thoughts, 5 separate provider summary calls, 6 exact next-request handoffs');
  if (process.env.TRACE_PREVIOUS_SNAPSHOT) {
    const before = read(process.env.TRACE_PREVIOUS_SNAPSHOT);
    for (const run of before.runs) assert.deepEqual(raw.runs.find(item => item.id === run.id), run);
    mark(`${before.runs.length} previous public run records preserved exactly`);
  }
  const browser = await chromium.launch({ headless: true, channel: process.env.TRACE_BROWSER_CHANNEL || 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = `${base}/trace-dashboard.html?run=${runs[0].id}&view=react`;
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.getByRole('region', { name: 'ReAct 두 실행 나란히 비교' }).waitFor();
    const columns = page.locator('.react-column');
    assert.equal(await columns.count(), 2);
    const labels = ['라벨 전처리', '분자 특징', '모델 학습', '예측·검증'];
    for (let index=0; index<4; index++) {
      await page.getByRole('navigation', { name: '두 실행의 동기화 단계' }).getByRole('button', { name: new RegExp(labels[index]) }).click();
      for (let runIndex=0; runIndex<2; runIndex++) {
        const column = columns.nth(runIndex);
        const step = runs[runIndex].reactTrace.steps[index];
        assert.equal(await column.locator('.react-thought').textContent(), step.thought);
        assert((await column.locator('.react-action').first().innerText()).includes(Object.values(step.action)[0]));
        if (index<3) {
          await column.locator('summary').filter({ hasText: /^다음 요청에 포함된 이 단계 기록$/ }).click();
          assert.equal(await column.locator('.react-included p').textContent(), step.thought);
        } else assert.equal(await column.locator('.react-terminal').count(),1);
      }
      await page.screenshot({ path: path.join(output, `react-stage-${index+1}-1440.png`) });
    }
    mark('All 4 stages: two full Thoughts, actions, actual observations, next-request or terminal state');
    await page.getByRole('navigation', { name: '두 실행의 동기화 단계' }).getByRole('button', { name: /라벨 전처리/ }).click();
    await columns.first().locator('.react-provider-summary summary').click();
    assert((await columns.first().locator('.react-provider-summary').innerText()).includes('ReAct Thought는 위 응답 본문에 존재'));
    mark('An absent provider summary never hides or substitutes the assistant Thought');
    await columns.first().locator('.react-provider-summary summary').click();
    await page.getByRole('button', { name: '다음 단계', exact: true }).click();
    await page.getByRole('button', { name: '이전 단계', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: '이전 단계', exact: true }).isDisabled(), true);
    await page.getByRole('button', { name: '두 실행 함께 재생', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.react-stage-nav button[aria-pressed="true"]')?.textContent.includes('분자 특징'));
    await page.getByRole('button', { name: '재생 멈춤', exact: true }).click();
    mark('Synchronized stage buttons, previous/next controls and explicit playback work');
    await page.getByRole('button', { name: '실행 목록', exact: true }).click();
    await page.getByRole('button', { name: 'ReAct 2회 비교', exact: true }).click();
    await page.getByRole('region', { name: 'ReAct 두 실행 나란히 비교' }).waitFor();
    mark('Existing dashboard list and new comparison are connected in both directions');
    for (const width of [1280,1440]) {
      await page.setViewportSize({ width, height:900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    }
    mark('Desktop 1280 and 1440 widths: no horizontal page overflow');
    assert.deepEqual(errors, []);
    mark('No browser runtime errors');
    fs.writeFileSync(path.join(output,'react-verification.json'),JSON.stringify({ base, checks, passed:true },null,2));
    console.log(JSON.stringify({ passed:true, checks:checks.length, base, output }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
