/* No model calls or collector exports. Run after npm run build.
 * Requires Playwright (or TRACE_PLAYWRIGHT_PATH) and a browser installation.
 */
const {chromium} = require(process.env.TRACE_PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const target = path.join(root, 'public/trace-connections');
const qa = path.resolve(process.env.TRACE_QA_DIR || path.join(root, '.trace-qa'));
fs.mkdirSync(qa, {recursive: true});
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const originalReceiptHash = digest(path.join(target, 'hal-verification.json'));
const checks = [];
const verifiedAssets = ['index.html', 'capture.js', 'live-verification.js', 'matrix-update.js', 'matrix-update.css', 'research.js', 'scope-plan.js', 'scope-plan.css', 'handoff-data.js', 'handoff.js', 'handoff.css', 'trace-summary.md', 'trace-inventory.json', 'hal-verification.json', 'latest-verification.json', 'latest-data.js', 'latest-capture.js', 'harnesses.js', 'harnesses.css', 'tool-scope-data.js', 'tool-scope.js', 'tool-scope.css'];
const assetHashes = () => Object.fromEntries(verifiedAssets.map(name => [name, crypto.createHash('sha256').update(fs.readFileSync(path.join(target, name), 'utf8').replace(/\r\n/g, '\n')).digest('hex')]));
const mark = (name, scope) => checks.push({name, passed: true, scope});
const write = (file, obj) => fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
const server = http.createServer((req, res) => {
  let file;
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    file = path.resolve(dist, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
  } catch { res.writeHead(400); res.end(); return; }
  if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  const contentType = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.md': 'text/plain; charset=utf-8'}[path.extname(file)] || 'application/octet-stream';
  res.writeHead(200, {'Content-Type': contentType}); fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({headless: true, ...(process.env.TRACE_CHROME_PATH ? {executablePath: process.env.TRACE_CHROME_PATH} : {})});
  const origin = `http://127.0.0.1:${server.address().port}`;
  const page = await browser.newPage({viewport: {width: 1280, height: 720}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const navigate = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction(h => location.hash === h, hash); await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))); };
  const assertOnePanel = async name => {
    await page.locator(`[data-view-panel="${name}"]`).waitFor({state: 'visible'});
    assert.equal(await page.locator('[data-view-panel]:visible').count(), 1);
    assert.equal(await page.locator(`[data-view-panel="${name}"]`).isVisible(), true);
  };
  try {
    await page.route('**/release-verification.json', route => route.fulfill({status: 404, body: ''}));
    await page.goto(origin + '/trace-connections/#methods');
    await page.locator('#trace-tool-rows tr').first().waitFor();
    const data = await page.evaluate(() => ({editorial: window.traceHandoff, records: window.traceMapCatalog, tools: window.traceToolCatalog, toolScope: window.traceToolScope}));
    const {editorial, records, tools, toolScope} = data;
    assert.equal(records.filter(r => r.state === 'saved').length, 19);
    assert.equal(records.filter(r => r.state === 'reference').length, 3);
    assert.equal(new Set(records.map(r => r.id)).size, 22);
    assert.equal(tools.length, 10);
    const familyIds = editorial.families.flatMap(f => f.ids).sort();
    assert.deepEqual(familyIds, records.filter(r => r.state === 'saved').map(r => r.id).sort());
    assert.equal(new Set(familyIds).size, 19);
    assert.equal(editorial.roles.length, 6);
    for (const role of editorial.roles) for (const id of role.records) assert.ok(records.some(r => r.id === id), `${role.id}: missing ${id}`);
    mark('원본 목록·중복 구분', '원본 분류 19종 · 재사용 참조 3종 · 저장소별 건수는 독립 원본에 미합산');

    const source = JSON.parse(fs.readFileSync(path.join(target, 'hal-verification.json'), 'utf8'));
    assert.equal(source.mode, 'saved_observation_projection');
    assert.equal(source.responses.count, 10); assert.equal(source.responses.summary_fragments, 9);
    assert.equal(source.agents_sdk.status, 'acknowledged'); assert.equal(source.agents_sdk.count, 2);
    assert.equal(source.weave.count, 38); assert.equal(source.docent.messages, 104);
    assert.equal(source.docent.rubric_judge, 'not_run'); assert.equal(source.weave.hosted_ui, 'not_rechecked');
    assert.equal(source.new_model_calls, 0);
    const latest = JSON.parse(fs.readFileSync(path.join(target, 'latest-verification.json'), 'utf8'));
    assert.equal(latest.verified, true);
    assert.equal(latest.runs.baseline.stored_responses, 1); assert.equal(latest.runs.datawise.stored_responses, 6);
    assert.equal(latest.collectors.weave.spans, 15); assert.equal(latest.collectors.docent.messages, 38);
    assert.equal(latest.runs.datawise.repair_branch, 'not_exercised');
    mark('수집 근거 보존·최신 실행', '11.22 영수증 불변 · 11.28 응답 7/7·Python 6/6·Weave 15·Docent 38 · 미검증·미발생 구분');
    assert.equal(await page.locator('.harness-row[data-harness]').count(), 4);
    await page.locator('[data-harness="mini"]').click(); await navigate('#methods/harness/mini');
    assert.equal(await page.locator('.capture-link.is-harness-lit').count(), 6);
    assert.match(await page.locator('[data-tool-row="responses"] small').textContent(), /미실행/);
    assert.match(await page.locator('#capture-status').textContent(), /미실행|추가 계측/);
    await page.locator('[data-record="execution-result"]').click();
    assert.match(await page.locator('#capture-description').textContent(), /실제 실험.*아닙니다/);
    await navigate('#methods/harness/openhands'); assert.equal(await page.locator('.capture-link.is-harness-lit').count(), 9);
    await navigate('#methods/harness/baseline'); assert.equal(await page.locator('.capture-link.is-harness-lit').count(), 16);
    await navigate('#methods/harness/datawise');
    mark('하네스 구조·로그 강조', 'DatawiseAgent·mini-SWE-agent·OpenHands·Baseline · 구조 대응과 실측 구분 · 선택별 로그 강조');

    const selections = await page.locator('.matrix a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href')));
    for (const hash of new Set(selections)) {
      await navigate(hash); await assertOnePanel('methods');
      for (const id of ['title', 'description', 'source', 'join']) {
        const value = await page.locator('#capture-' + id).textContent();
        assert.ok(value?.trim() && !value.includes('undefined'), hash + ': ' + id);
      }
      assert.ok((await page.locator('#capture-use-text').textContent()).trim());
    }
    const legacy = ['#papers/vcc', '#papers/agentrx', '#papers/sscbench', '#papers/traceprobe', '#papers/signals', '#checks/live', '#checks/hal', '#checks/ids', '#checks/feedback', '#checks/replay', '#literature', '#plan/hal', '#plan/analysis', '#scope/records', '#scope/tools', '#scope/limits', '#checks/latest'];
    for (const hash of legacy) { await navigate(hash); await assertOnePanel(hash.slice(1).split('/')[0]); }
    mark('기존 링크·연결도', `${new Set(selections).size}개 선택 경로와 기존 심화 화면 16경로 · 출처·연결 키 확인`);

    assert.deepEqual(toolScope.counts, {calls:7, python:6, summaries:5, sse:4458, attachments:13, nativeToolCalls:0});
    assert.equal(tools.find(t => t.id === 'worker').status, '실제 입출력 6/6 · 예외 0건');
    assert.equal(tools.find(t => t.id === 'evaluator').status, '유효 제출 2 · 두 실행 별도 채점');
    for (const tool of toolScope.tools) {
      await navigate('#scope/tools/' + tool.id); await assertOnePanel('scope');
      assert.equal(await page.locator('.ts-matrix tbody tr').count(), 9);
      assert.equal(await page.locator('.ts-tool-detail').getAttribute('data-tool-detail'), tool.id);
      assert.equal(await page.locator('.ts-tool-detail details[open]').count(), 0);
      await page.locator('.ts-tool-detail summary').click();
      const actual = await page.locator('.ts-tool-detail').textContent(); assert.ok(actual.includes(tool.actual));
      assert.equal(tool.capability.length,6); assert.equal(tool.observed.length,6);
    }
    assert.ok(toolScope.tools.filter(t => ['langsmith','langfuse'].includes(t.id)).every(t=>t.state.every(s=>s==='not_connected')));
    assert.ok(toolScope.tools.find(t=>t.id==='agents-sdk').actual.includes('custom span'));
    for (const family of toolScope.families) {
      await navigate('#scope/overlap/' + family.id);
      assert.equal(await page.locator('.ts-lineage').getAttribute('data-family'),family.id);
      assert.ok((await page.locator('.ts-overlap-detail').textContent()).includes(family.key));
    }
    for (const gap of toolScope.gaps) {
      await navigate('#scope/limits/' + gap.id);
      assert.equal(await page.locator('.ts-gap-detail').getAttribute('data-gap'),gap.id);
      assert.ok((await page.locator('.ts-gap-detail').textContent()).includes(gap.action));
    }
    await navigate('#scope/tools/analysis'); assert.equal(await page.locator('.ts-tool-detail').getAttribute('data-tool-detail'),'viewers');
    await navigate('#scope/limits/more'); assert.equal(await page.locator('.ts-gap-detail').getAttribute('data-gap'),'causal');
    await navigate('#methods'); await page.locator('.tool-scope-entry').click();
    await page.locator('[data-coverage-select="agents-sdk"]').focus(); await page.keyboard.press('Enter');
    assert.equal(await page.locator('.ts-tool-detail').getAttribute('data-tool-detail'),'agents-sdk');
    await page.locator('#scope-next').click(); await page.locator('.ts-options a[href="#scope/overlap/python"]').click();
    assert.equal(await page.locator('.ts-lineage').getAttribute('data-family'),'python');
    await page.locator('#scope-next').click();
    assert.equal(await page.locator('.ts-gap-detail').getAttribute('data-gap'),'native');
    mark('지원·실측·원본 재사용 구분', '9도구×6경계 · 5원본 묶음·5추가 검증 · 미연동·ACK·정제·미발생 구분 · 최신 분모 7/6/13/4458');

    for (const role of editorial.roles) {
      await navigate('#roles/' + role.id); await assertOnePanel('roles');
      assert.equal(await page.locator('#role-detail h3').textContent(), role.question);
      assert.equal(await page.locator('#role-detail .handoff-log-links a').count(), role.records.length);
      const primary = page.locator('#role-detail .advance');
      assert.equal(await primary.getAttribute('href'), role.primary[1]);
      await primary.click(); await assertOnePanel(role.primary[1].slice(1).split('/')[0]);
    }
    await navigate('#roles/trace'); await page.locator('[data-role-choice="runner"]').focus(); await page.keyboard.press('Enter');
    await page.waitForURL('**/#roles/runner');
    await navigate('#roles/runner');
    assert.equal(await page.locator('[data-role-choice="runner"]').getAttribute('aria-current'), 'page');
    await navigate('#ideas/current'); assert.equal(await page.locator('.idea-item').count(), 3);
    await page.locator('[data-idea="next"]').click(); await navigate('#ideas/next');
    assert.equal(await page.locator('.idea-state[data-state="pending"]').count(), 3);
    assert.equal(await page.locator('.idea-item details[open]').count(), 0);
    await page.locator('.idea-item details summary').first().click();
    assert.equal(await page.locator('.idea-item details[open]').count(), 1);
    mark('역할별 인수인계·확장안', '6역할의 정보→작업→산출물·이익 · 현재 연결 3항목과 미구현 후보 3항목 분리 · 키보드 확인');

    await navigate('#checks/stability');
    await page.getByText('배포 검증 영수증 확인 불가', {exact: true}).waitFor();
    await page.unroute('**/release-verification.json');
    for (const fake of [{version: 'stale', verified: true, checks: [{passed: true}]}, {version: editorial.version, verified: true, checks: []}]) {
      await page.route('**/release-verification.json', route => route.fulfill({json: fake}));
      await page.reload(); await page.getByText('배포 검증 영수증 확인 불가', {exact: true}).waitFor();
      await page.unroute('**/release-verification.json');
    }
    const wrongAssets = assetHashes(); wrongAssets['handoff-data.js'] = '0'.repeat(64);
    await page.route('**/release-verification.json', route => route.fulfill({json: {version: editorial.version, verified: true, checks: [{passed: true}], hash_format: 'sha256_utf8_lf', artifact_hashes: wrongAssets}}));
    await page.reload(); await page.getByText('배포 검증 영수증 확인 불가', {exact: true}).waitFor();
    await page.unroute('**/release-verification.json');
    mark('누락·오래된 영수증 처리', `404·버전 불일치·빈 검사·자산 해시 불일치 시 완료 표시하지 않음 · ${verifiedAssets.length}파일 SHA-256 대조`);

    for (const viewport of [{width: 1280, height: 720}, {width: 1440, height: 900}]) {
      await page.setViewportSize(viewport);
      for (const [name, hash] of [['matrix', '#methods'], ['roles', '#roles/trace'], ['current', '#ideas/current'], ['next', '#ideas/next'], ['tools', '#scope/tools'], ['overlap', '#scope/overlap/python'], ['gaps', '#scope/limits/variables']]) {
        await navigate(hash);
        if (name === 'matrix') await page.locator('[data-path-filter="original"]').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, name);
        const selector = name === 'matrix' ? '#capture-use-link' : name === 'roles' ? '#role-detail .advance' : ['tools','overlap','gaps'].includes(name) ? '#scope-next' : '#idea-content .advance';
        await page.screenshot({path: path.join(qa, `${name}-${viewport.width}.png`), fullPage: true});
        const box = await page.locator(selector).boundingBox(); assert.ok(box && box.y + box.height <= viewport.height, `${name}: action outside viewport ${JSON.stringify(box)}`);
      }
    }
    mark('데스크톱 가독성·동작', '1280×720·1440×900 · 가로 넘침 없음 · 근거와 다음 행동 같은 화면 · 실행 오류 없음');

    const currentSnapshot = JSON.parse(fs.readFileSync(path.join(root, 'public/data/trace-dashboard.sample.json'), 'utf8'));
    const priorSnapshot = JSON.parse(execFileSync('git', ['show', 'HEAD:public/data/trace-dashboard.sample.json'], {cwd: root, maxBuffer: 100 * 1024 * 1024}).toString('utf8'));
    const currentById = new Map(currentSnapshot.runs.map(r => [r.id, r]));
    for (const old of priorSnapshot.runs) assert.deepEqual(currentById.get(old.id), old, 'prior run changed: ' + old.id);
    for (const arm of ['baseline', 'datawise']) {
      const runId = 'luna-live-pair-20261128-' + arm;
      const run = currentById.get(runId);
      assert.equal(run.captureAudit.verified, true); assert.equal(run.proof.weave.verified, true); assert.equal(run.proof.docent.verified, true);
      await page.goto(origin + '/trace-dashboard.html?run=' + runId + '&view=coverage');
      await page.getByRole('heading', {name: '실제 실행의 기록 검증', exact: true}).waitFor();
      assert.equal(await page.locator('.capture-table tbody tr').count(), 7);
      await page.getByRole('button', {name: '수집 도구', exact: true}).click();
      await page.locator('.source-entry').filter({hasText: 'Docent · HAL'}).waitFor();
      assert.match(await page.locator('.collector-profile').textContent(), /선택 실행/);
      assert.match(await page.locator('.source-entry').filter({hasText: 'W&B Weave · HAL'}).textContent(), /연결 검증/);
      await page.locator('.source-entry').filter({hasText: 'W&B Weave · HAL'}).locator('summary').click();
      assert.equal(await page.locator('.source-entry').filter({hasText: 'W&B Weave · HAL'}).getByRole('link', {name: '검증 근거 열기'}).getAttribute('href'), 'https://scienceagentbench-research.vercel.app/trace-connections/#checks/latest');
      await page.screenshot({path: path.join(qa, 'dashboard-' + arm + '.png'), fullPage: true});
    }
    mark('새 실행 대시보드·기존 결과', `${priorSnapshot.runs.length}개 이전 실행 불변 · 새 두 실행의 검증 7행·Weave·Docent 증거 렌더링`);
    await page.goto(origin + '/trace-connections/#checks/stability');

    for (const name of ['index.html', 'handoff-data.js', 'handoff.js', 'handoff.css', 'tool-scope-data.js', 'tool-scope.js', 'tool-scope.css']) {
      const text = fs.readFileSync(path.join(target, name), 'utf8');
      assert.doesNotMatch(text, /sk-(?:proj-|svcacct-)[A-Za-z0-9_-]{12,}|Bearer\s+[A-Za-z0-9_.-]{20,}|[A-Z]:[\\/]Users[\\/]/i);
    }
    assert.deepEqual(errors, []);
    assert.equal(digest(path.join(target, 'hal-verification.json')), originalReceiptHash);
    mark('공유 범위', '추가 파일은 정제 설명·ID·수치만 포함 · 키·로컬 경로·원본 요청/응답·정답 추가 없음');

    const inventory = {version: editorial.version, evidence_date: editorial.evidenceDate, scope: '11.28 two actual executions; historical 11.22 and 11.19 evidence remains separate', definition: 'schema categories, not independent sensors; not all categories occur in every run', records, tools, families: editorial.families, tool_scope: toolScope};
    write(path.join(target, 'trace-inventory.json'), inventory);
    write(path.join(dist, 'trace-connections/trace-inventory.json'), inventory);
    const receipt = {version: editorial.version, checked_on: editorial.version.slice(0, 10), checked_at: new Date().toISOString(), verified: true, kind: 'static_dashboard_release', service_liveness: 'not_checked', source_receipt_checked_at: source.checked_at, source_receipt_sha256: originalReceiptHash, hash_format: 'sha256_utf8_lf', artifact_hashes: assetHashes(), new_model_calls: 0, checks};
    write(path.join(target, 'release-verification.json'), receipt);
    write(path.join(dist, 'trace-connections/release-verification.json'), receipt);
    await navigate('#checks/stability'); await page.reload();
    await page.getByText('화면·연결 검증 통과 · ' + receipt.checked_on, {exact: true}).waitFor();
    await navigate('#checks/stability');
    await page.screenshot({path: path.join(qa, 'stability-1440.png'), fullPage: true});
    write(path.join(qa, 'verification.json'), {passed: true, receipt, selection_paths: new Set(selections).size, legacy_routes: legacy, javascript_errors: errors});
    process.stdout.write(JSON.stringify({passed: true, original_categories: 19, references: 3, roles: 6, selections: new Set(selections).size, checks: checks.length}));
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(e => { console.error(e); process.exitCode = 1; server.close(); });
