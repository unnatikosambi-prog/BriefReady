import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const PROJECT_ROOT = path.resolve(import.meta.dirname, '..');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 3205;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function loadCompiledPipeline() {
  const outFile = path.join(PROJECT_ROOT, '.next', `e2e-pipeline-${Date.now()}.cjs`);
  await esbuild.build({
    stdin: {
      contents: `
        export { assembleVerifiedAnalysis } from './src/lib/pipeline';
        export { runPreAnalysis } from './src/lib/preanalysis/engine';
      `,
      resolveDir: PROJECT_ROOT,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    packages: 'external',
    outfile: outFile,
    alias: {
      '@': path.join(PROJECT_ROOT, 'src'),
    },
  });
  const mod = require(outFile);
  return { mod, outFile };
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server at ${url} did not become ready within ${timeoutMs}ms`);
}

function buildSimulatedAIExtractionForText(text) {
  if (text.includes('five-page website')) {
    return {
      projectSummary: 'Website with contact form, typo mention, future login, and conflicting page counts.',
      requirements: [
        {
          id: 'req-1',
          title: 'Five-page website requested initially',
          category: 'Deliverables',
          sourceQuote: 'five-page website',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Client mentions five pages.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Modern aesthetic design',
          category: 'Design',
          sourceQuote: 'modern',
          classification: 'CONFIRMED', // Deliberate AI trap: vague term must be downgraded by guardrails!
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Client wants modern design.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-3',
          title: 'Contact form (typo-matched)',
          category: 'Functionality',
          sourceQuote: 'contact form', // Will match "contcat form" via TYPO_TOLERANT!
          classification: 'UNCLEAR',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Contact form mentioned with spelling typo.',
          ambiguityReason: 'Form fields and destination not specified.',
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'MEDIUM',
          clarificationQuestion: null,
        },
        {
          id: 'req-4',
          title: 'Online payments excluded in v1',
          category: 'Functionality',
          sourceQuote: 'skip online payments for now',
          classification: 'CONFIRMED',
          isExclusion: true,
          temporalScope: 'EXCLUDED',
          explanation: 'Payments explicitly skipped for now.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-5',
          title: 'User login for customers',
          category: 'Functionality',
          sourceQuote: 'Maybe add user login later',
          classification: 'CONFIRMED', // Deliberate AI trap: conditional future feature must be downgraded!
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'User login mentioned as later option.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-6',
          title: 'Hallucinated Stripe subscription billing',
          category: 'Functionality',
          sourceQuote: 'Integrate Stripe recurring subscription billing', // Deliberate AI hallucination!
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'AI hallucinated billing.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-7',
          title: 'Target launch deadline',
          category: 'Deadline',
          sourceQuote: null,
          classification: 'MISSING',
          isExclusion: false,
          temporalScope: 'UNSPECIFIED',
          explanation: 'No concrete launch date provided.',
          ambiguityReason: null,
          missingDecision: 'Confirm exact target launch date.',
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    };
  }

  // Fallback extraction for re-analyse / second request test
  return {
    projectSummary: 'Hinglish grocery app with WhatsApp ordering and deferred online payments.',
    requirements: [
      {
        id: 'req-h1',
        title: 'Android grocery app',
        category: 'Deliverables',
        sourceQuote: 'Android app',
        classification: 'CONFIRMED',
        isExclusion: false,
        temporalScope: 'IMMEDIATE',
        explanation: 'Android platform explicitly requested.',
        ambiguityReason: null,
        missingDecision: null,
        priority: 'HIGH',
        confidenceIndicator: 'HIGH',
        clarificationQuestion: null,
      },
      {
        id: 'req-h2',
        title: 'Online payment excluded initially',
        category: 'Functionality',
        sourceQuote: 'do not need payment right now',
        classification: 'CONFIRMED',
        isExclusion: true,
        temporalScope: 'EXCLUDED',
        explanation: 'Client deferred online payment.',
        ambiguityReason: null,
        missingDecision: null,
        priority: 'MEDIUM',
        confidenceIndicator: 'MEDIUM',
        clarificationQuestion: null,
      },
    ],
    contradictionsAndTensions: [],
  };
}

async function runE2E() {
  const { mod: pipelineMod, outFile } = await loadCompiledPipeline();
  const { runPreAnalysis } = pipelineMod;
  const { assembleVerifiedAnalysis } = pipelineMod;

  const serverProc = spawn(
    'node',
    ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT), '-H', '127.0.0.1'],
    {
      cwd: PROJECT_ROOT,
      env: { ...process.env, GEMINI_API_KEY: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  let browser;
  try {
    await waitForServer(BASE_URL);
    console.log('✓ Production Next.js server started at', BASE_URL);

    browser = await chromium.launch({
      executablePath: EDGE_PATH,
      headless: true,
      args: ['--disable-gpu', '--no-sandbox'],
    });

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE_URL });

    const page = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('dialog', (dialog) => dialog.accept());

    // ============================================================
    // PHASE 0: Landing Page (/) & Navigation to /workspace
    // ============================================================
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const title = await page.title();
    assert(title.includes('BriefReady'), `Unexpected title: ${title}`);
    await page.getByRole('heading', { name: /Before you build it, understand it\./i }).waitFor();
    await page.getByRole('heading', { name: /One vague message can lead to an entire project going wrong\./i }).waitFor();
    await page.getByText('01 — PASTE').waitFor();
    await page.getByText('02 — REVIEW').waitFor();
    await page.getByText('03 — PREPARE').waitFor();
    await page.getByText(/Pre-verified sample demonstration — not live AI output/i).waitFor();
    await page.getByRole('heading', { name: /Clarity before commitment\./i }).waitFor();

    // Test interactive demo clicking on Landing Page
    const demoSection = page.locator('#demo');
    await demoSection.getByRole('button', { name: /skip online payments for now/i }).click();
    await demoSection.getByText(/Exact evidence match · Negation guard/i).first().waitFor();

    const landingOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    assert.equal(landingOverflow, false, 'Landing page desktop layout should have zero horizontal overflow');

    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v2-landing-desktop.png'), fullPage: true });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(150);
      const mobileLandingOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      assert.equal(mobileLandingOverflow, false, 'Landing page mobile layout should have zero horizontal overflow');
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v2-landing-mobile.png'), fullPage: false });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForTimeout(150);
    }

    // Navigate from Landing Final CTA to /workspace
    await page.getByRole('link', { name: /Start with your client request\./i }).click();
    await page.waitForURL('**/workspace');
    await page.getByRole('heading', { name: /Clarify a client project request/i }).waitFor();
    console.log('✓ Phase 0 passed: Landing page composition, interactive bakery demo, and /workspace navigation');

    // ============================================================
    // PHASE A: Real unmocked Intake & MISSING_API_KEY error behavior
    // ============================================================
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(220);
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v2-workspace-intake.png'), fullPage: false });
    }

    // Verify no technical pre-analysis stat dashboard clutters Intake before analysis
    assert.equal(
      await page.locator('[aria-label="Technical analysis details"]').count(),
      0,
      'Technical analysis details should be hidden on initial Intake screen'
    );

    // Verify no horizontal overflow on desktop
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    assert.equal(desktopOverflow, false, 'Workspace desktop layout should have zero horizontal overflow');

    // Test <5 char validation hint and disabled button
    const textarea = page.locator('#client-request-textarea');
    await textarea.fill('Hi');
    await page.getByText('Enter at least 5 characters to analyse.').waitFor();
    assert.equal(
      await page.getByRole('button', { name: /Analyse request/i }).isDisabled(),
      true,
      'Analyse button must be disabled for < 5 characters'
    );

    // Click compact example selector button and test real 503 error
    await page.getByRole('button', { name: /Vague Bakery Website/i }).click();
    await page.getByRole('button', { name: /Analyse request/i }).click();
    const errorAlert = page.locator('[role="alert"]', { hasText: 'Analysis failed' });
    await errorAlert.waitFor({ timeout: 10000 });
    const alertText = await errorAlert.innerText();
    assert(
      alertText.includes('MISSING_API_KEY'),
      `Expected MISSING_API_KEY alert when unconfigured, got: ${alertText}`
    );
    console.log('✓ Phase A passed: Workspace intake studio, validation, compact examples, and real 503 MISSING_API_KEY handling');

    // ============================================================
    // PHASE B: Full E2E UI workflow driven by real pipeline engine
    // ============================================================
    const complexRequest =
      'Build a modern five-page website with a contcat form; skip online payments for now. Actually the homepage and two additional pages are sufficient. Maybe add user login later.';

    let routeCallCount = 0;
    await page.route('**/api/analyze', async (route) => {
      routeCallCount++;
      const postData = JSON.parse(route.request().postData() || '{}');
      const preAnalysis = runPreAnalysis(postData.requestText);
      const extraction = buildSimulatedAIExtractionForText(postData.requestText);
      const analysisResponse = assembleVerifiedAnalysis({
        projectLabel: postData.projectLabel || '',
        domain: postData.domain,
        originalRequest: postData.requestText,
        preAnalysis,
        extraction,
        modelUsed: 'gemini-2.5-flash (e2e-harness-verified)',
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(analysisResponse),
      });
    });

    await page.locator('#project-label-input').fill('Audit Verification Site');
    await page.getByRole('radio', { name: 'Website', exact: true }).click();
    await textarea.fill(complexRequest);

    // Check error cleared on edit
    assert.equal(
      await page.locator('[role="alert"]', { hasText: 'Analysis failed' }).count(),
      0,
      'Error banner must clear on text edit'
    );

    // Click Analyse request
    await page.getByRole('button', { name: /Analyse request/i }).click();
    await page.getByRole('heading', { name: /Original client request/i }).waitFor({ timeout: 10000 });
    assert.equal(routeCallCount, 1);
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(220);
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v2-workspace-evidence.png'), fullPage: false });
    }

    // 1. Verify expandable Analysis details disclosure works inside review workspace
    await page.getByRole('button', { name: /Analysis details/i }).click();
    await page.locator('[aria-label="Technical analysis details"]').waitFor();
    await page.getByRole('button', { name: /Analysis details/i }).click();

    // 2. Verify original request preserved character-for-character
    const verbatimContainer = page.locator('[aria-label="Original client request with evidence highlights"]');
    const renderedSourceText = await verbatimContainer.textContent();
    assert.equal(
      renderedSourceText,
      complexRequest,
      'Verbatim source text must match originalRequest character-for-character'
    );

    // 3. Verify Contradiction Banner surfaced 5 vs 3 pages
    await page.getByText(/Conflicting page count \(5 vs\. 3 pages\)/i).waitFor();
    await page.getByRole('button', { name: /Highlight in source/i }).nth(1).click();
    assert.equal(
      await verbatimContainer.locator('[data-active-span="true"]').count(),
      1,
      'Clicking contradiction quote must highlight exact span in verbatim pane'
    );

    // 4. Verify Guardrails: Hallucinated Stripe item is Flagged Unsupported and Confirm button is disabled!
    const hallucinatedArticle = page.locator('article', {
      hasText: 'Hallucinated Stripe subscription billing',
    });
    await hallucinatedArticle.getByText('Unsupported Quote').waitFor();
    await hallucinatedArticle.getByText('Unsupported or insufficient evidence').waitFor();
    assert.equal(
      await hallucinatedArticle.getByRole('button', { name: 'Confirm', exact: true }).isDisabled(),
      true,
      'Hallucinated requirement without verifiable quote must have Confirm button disabled'
    );

    // 5. Verify Typo-tolerant match ("contcat form") and human Confirm action updates Brief & Checklist
    const contactArticle = page.locator('article', { hasText: 'Contact form (typo-matched)' });
    await contactArticle.getByText(/Typo-tolerant match/i).waitFor();
    await contactArticle.getByRole('button', { name: 'Confirm', exact: true }).click();
    await contactArticle.getByText('Human adjusted').waitFor();

    // 6. Verify bidirectional highlight click (click highlighted "modern" on left -> selects Modern card on right)
    await verbatimContainer.getByText('modern', { exact: true }).click();
    const modernArticle = page.locator('article', { hasText: 'Modern aesthetic design' });
    assert(
      (await modernArticle.innerText()).includes('ACTIVE IN SOURCE'),
      'Clicking highlight in left pane must focus corresponding finding'
    );

    // 7. Test filter tabs & signal overlay switcher
    await page.getByRole('button', { name: /^Signals$/i }).click();
    assert.equal(await verbatimContainer.textContent(), complexRequest, 'Signals overlay must preserve verbatim text');
    await page.getByRole('button', { name: /^Findings$/i }).click();

    await page.getByRole('button', { name: /^Exclusions \(1\)$/i }).click();
    assert.equal(await page.locator('article').count(), 1, 'Exclusions filter should show 1 item');
    await page.getByRole('button', { name: /^All \(/i }).click();

    // 8. Navigate to Checklist (Improvement C) & verify contradicted Pages area is Partial/Unclear
    await page.locator('nav[aria-label="Workspace views"]').getByRole('button', { name: /Checklist/i }).click();
    await page.getByText(/recommended clarification areas \/ missing decisions/i).waitFor();
    const pagesStatusSelect = page.locator('#status-chk-website-1');
    assert.equal(
      await pagesStatusSelect.inputValue(),
      'PARTIAL_OR_UNCLEAR',
      'Contradicted Pages area must NOT show as CONFIRMED_IN_REQUEST'
    );
    await page.locator('#note-chk-website-1').fill('Ask client to pick 3 or 5 pages.');
    await page.locator('#new-checklist-area').fill('Analytics tracking');
    await page.locator('#new-checklist-desc').fill('Confirm GA4 or Plausible preference.');
    await page.getByRole('button', { name: /Add item/i }).click();
    await page.getByText('Analytics tracking').waitFor();

    // Test "Inspect in source" link from Checklist
    await page.getByRole('button', { name: /Inspect in source/i }).first().click();
    await page.getByRole('heading', { name: /Original client request/i }).waitFor();

    // 9. Navigate to Client questions, test filter, selection, inline edit, and clipboard Copy
    await page.locator('nav[aria-label="Workspace views"]').getByRole('button', { name: /Client questions/i }).click();
    const firstCheckbox = page.locator('input[type="checkbox"]').first();
    await firstCheckbox.uncheck();
    await page.getByRole('button', { name: /Copy Selected/i }).waitFor();
    await firstCheckbox.check();

    const firstQTextarea = page.locator('textarea[aria-label="Question 1 text"]');
    await firstQTextarea.fill('Updated Q1: Confirm 3 vs 5 pages for launch?');
    await page.getByRole('button', { name: /Copy All Questions/i }).click();
    await page.getByText('Copied All Questions').waitFor();
    const copiedQuestions = await page.evaluate(() => navigator.clipboard.readText());
    assert(
      copiedQuestions.includes('Updated Q1: Confirm 3 vs 5 pages for launch?'),
      'Clipboard must receive edited questions text'
    );

    // 10. Navigate to Editable Project brief (10 sections), verify Design & Constraints/Exclusions, edit & export
    await page.locator('nav[aria-label="Workspace views"]').getByRole('button', { name: /Project brief/i }).click();
    await page.getByText('5. Design requirements').waitFor();
    await page.getByText('6. Constraints and exclusions').waitFor();
    await page.getByText('To be confirmed.').first().waitFor();
    await page.locator('input[aria-label="Brief document title"]').fill('Audit Site — Edited Title');
    await page.locator('#brief-edit-confirmedDeliverables').fill('Freelancer note: Awaiting page count confirmation.');
    await page.getByText('Edited', { exact: true }).waitFor();

    await page.getByRole('button', { name: /Copy Complete Brief/i }).click();
    await page.getByText('Copied Complete Brief').waitFor();
    const copiedBrief = await page.evaluate(() => navigator.clipboard.readText());
    assert(copiedBrief.includes('# Project Brief: Audit Site — Edited Title'));
    assert(copiedBrief.includes('Freelancer note: Awaiting page count confirmation.'));
    assert(copiedBrief.includes('Online payments excluded in v1'));

    // Verify .md file download
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export \.md/i }).click();
    const download = await downloadPromise;
    assert(download.suggestedFilename().endsWith('.md'), 'Expected .md file download');
    const dlPath = await download.path();
    const dlContent = await fs.readFile(dlPath, 'utf8');
    assert(dlContent.includes('Client-stated (verified):'), 'Downloaded Markdown missing verified block');

    // Verify Print / PDF invokes window.print()
    await page.evaluate(() => {
      window.__printCalled = false;
      window.print = () => {
        window.__printCalled = true;
      };
    });
    await page.getByRole('button', { name: /Print \/ PDF/i }).click();
    assert.equal(await page.evaluate(() => window.__printCalled), true, 'Print button must call window.print()');

    // 10. Test Re-analyse from non-intake tab
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(220);
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v2-workspace-brief.png'), fullPage: false });
    }
    await page.getByRole('button', { name: /Re-analyse/i }).click();
    await page.getByRole('heading', { name: /Original client request/i }).waitFor();
    assert.equal(routeCallCount, 2, 'Re-analyse must re-invoke /api/analyze');

    // 12. Test stale analysis cleared when loading a different request
    await page.getByRole('button', { name: /Edit request/i }).click();
    await page.getByRole('button', { name: /Hinglish WhatsApp Brief/i }).click();
    assert.equal(
      await page.locator('nav[aria-label="Workspace views"]').count(),
      0,
      'Changing request text must invalidate stale analysis tabs until re-analysed'
    );

    // Run Hinglish request end-to-end
    await page.getByRole('button', { name: /Analyse request/i }).click();
    await page.getByText(/Hinglish-aware match/i).waitFor({ timeout: 10000 });

    // ============================================================
    // PHASE C: Mobile Responsive Layout Verification (390x844)
    // ============================================================
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v2-workspace-mobile.png'), fullPage: false });
    }
    for (const tabLabel of ['Evidence review', 'Project brief', 'Client questions', 'Checklist', 'Request']) {
      await page.locator('nav[aria-label="Mobile workspace navigation"] button', { hasText: tabLabel }).click();
      await page.waitForTimeout(100);
      const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      assert.equal(
        mobileOverflow,
        false,
        `Mobile viewport (390x844) had horizontal overflow on tab: ${tabLabel}`
      );
    }

    assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join('; ')}`);
    // Expect only the single intentional 503 resource log from Phase A unmocked test; no unexpected runtime errors!
    const unexpectedConsoleErrors = consoleErrors.filter((e) => !e.includes('503'));
    assert.equal(
      unexpectedConsoleErrors.length,
      0,
      `Unexpected browser console errors: ${unexpectedConsoleErrors.join('; ')}`
    );

    console.log('✓ Phase B & C passed: Complete E2E workflow, guardrails, clipboard, export, and mobile responsiveness verified in headless Edge');
  } finally {
    if (browser) await browser.close();
    if (!serverProc.killed) serverProc.kill('SIGTERM');
    await fs.unlink(outFile).catch(() => {});
  }
}

runE2E().catch((err) => {
  console.error('E2E FAILURE:', err);
  process.exit(1);
});
