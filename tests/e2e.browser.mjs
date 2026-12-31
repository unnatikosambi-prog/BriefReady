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
    await page.getByText(/Built for every freelancer/i).waitFor();
    await page.getByRole('heading', { name: /Clear answers sorted into Confirmed, Unclear, and Missing\./i }).waitFor();
    await page.getByRole('heading', { name: /See the full workflow inside BriefReady\./i }).waitFor();
    await page.getByText(/Pre-verified sample demonstration — not live AI output/i).waitFor();
    await page.getByRole('heading', { name: /Clarity before commitment\./i }).waitFor();

    // Verify embedded Watch Demo video & poster assets are served cleanly from public/
    const videoRes = await page.request.get(`${BASE_URL}/briefready-demo.webm`);
    assert.equal(videoRes.status(), 200, 'Embedded demo video /briefready-demo.webm must be served with HTTP 200');
    const posterRes = await page.request.get(`${BASE_URL}/briefready-demo-poster.png`);
    assert.equal(posterRes.status(), 200, 'Demo poster image /briefready-demo-poster.png must return HTTP 200');

    // Verify legacy /workspace redirects seamlessly to /app
    await page.goto(`${BASE_URL}/workspace`, { waitUntil: 'networkidle' });
    await page.waitForURL('**/app');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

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

    // Navigate from Landing Try BriefReady CTA to /app
    await page.getByRole('link', { name: /^Try BriefReady$/i }).first().click();
    await page.waitForURL('**/app');
    await page.getByRole('heading', { name: /Clarify a client project request/i }).waitFor();
    console.log('✓ Phase 0 passed: Landing page Watch Demo video, beginner guide, interactive example, and /app navigation');

    // ============================================================
    // PHASE A: Real unmocked /app Intake, Atomic Example Switch, Bounds & No Dev Setup UI
    // ============================================================
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(220);
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v5-app-intake-desktop.png'), fullPage: false });
    }

    // Track analyze calls to confirm Try an example NEVER triggers AI automatically
    let preAnalyzeAttemptCount = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/analyze')) preAnalyzeAttemptCount++;
    });

    // Verify no developer API Setup tab exists in the freelancer interface
    assert.equal(
      await page.getByText(/Help \/ API Setup/i).count(),
      0,
      'Freelancer UI must NOT expose a developer API Setup tab'
    );

    // Verify no technical pre-analysis stat dashboard clutters Intake before analysis
    assert.equal(
      await page.locator('[aria-label="Technical analysis details"]').count(),
      0,
      'Technical analysis details should be hidden on initial Intake screen'
    );

    // Verify workflow indicator shows connected 5 stages
    const workflowNav = page.locator('nav[aria-label="Workflow progress"]');
    await workflowNav.getByText('Request Intake').waitFor();
    await workflowNav.getByText('Requirement Analysis').waitFor();
    await workflowNav.getByText('Evidence Review').waitFor();
    await workflowNav.getByText('Brief & Checklist').waitFor();
    await workflowNav.getByText('Client Communication').waitFor();

    // Verify Intake fits comfortably on desktop without horizontal overflow or Analyse CTA far below fold
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    assert.equal(desktopOverflow, false, 'App desktop layout should have zero horizontal overflow');
    const analyzeBox = await page.getByRole('button', { name: /Analyse Request/i }).boundingBox();
    assert(analyzeBox && analyzeBox.y + analyzeBox.height <= 900, 'Analyse Request CTA should fit comfortably within 900px desktop height');

    // Test <5 char validation and >5000 char boundary
    const textarea = page.locator('#client-request-textarea');
    await textarea.fill('Hi');
    await page.getByText('Enter at least 5 characters to analyse.').waitFor();
    assert.equal(
      await page.getByRole('button', { name: /Analyse Request/i }).isDisabled(),
      true,
      'Analyse button must be disabled for < 5 characters'
    );

    await textarea.fill('a'.repeat(5005));
    await page.getByText(/Request exceeds 5,000 characters/i).waitFor();
    assert.equal(
      await page.getByRole('button', { name: /Analyse Request/i }).isDisabled(),
      true,
      'Analyse button must be disabled above 5,000 characters'
    );

    // Test atomic "Try an example" switching: E-commerce -> Website (0 AI calls until clicking Analyse!)
    const exampleSection = page.locator('section[aria-label="Try an example"]');
    await exampleSection.getByRole('button', { name: 'E-commerce', exact: true }).click();
    assert.equal(await page.locator('#project-label-input').inputValue(), 'Artisan Bakery Storefront');
    assert.equal(
      await page.getByRole('radio', { name: 'E-commerce', exact: true }).getAttribute('aria-checked'),
      'true',
      'Loading E-commerce example must select E-commerce domain'
    );

    await exampleSection.getByRole('button', { name: 'Website', exact: true }).click();
    assert.equal(
      await page.locator('#project-label-input').inputValue(),
      'Artisan Bakery Site',
      'Switching examples must replace previous project name'
    );
    assert.equal(
      await page.getByRole('radio', { name: 'Website development', exact: true }).getAttribute('aria-checked'),
      'true',
      'Switching examples must replace previous project domain'
    );
    assert.equal(preAnalyzeAttemptCount, 0, 'Opening/selecting examples must NOT auto-call /api/analyze');

    // Test real unmocked 503 error returns clean non-secret message
    await page.getByRole('button', { name: /Analyse Request/i }).click();
    const errorAlert = page.locator('[role="alert"]', { hasText: 'Unable to complete analysis' });
    await errorAlert.waitFor({ timeout: 10000 });
    const alertText = await errorAlert.innerText();
    assert(
      alertText.includes('temporarily unavailable'),
      `Expected clean judge-safe error message when unconfigured, got: ${alertText}`
    );
    assert(!alertText.includes('GEMINI_API_KEY'), 'Must NOT leak env var internals to public visitors');
    console.log('✓ Phase A passed: /app compact intake, 5000-char cap, Try an example isolation, & clean 503 handling verified');

    // ============================================================
    // PHASE B: Full E2E UI workflow + double-click prevention & 429 handling
    // ============================================================
    const complexRequest =
      'Build a modern five-page website with a contcat form; skip online payments for now. Actually the homepage and two additional pages are sufficient. Maybe add user login later.';

    let routeCallCount = 0;
    await page.route('**/api/analyze', async (route) => {
      routeCallCount++;
      await new Promise((r) => setTimeout(r, 120));
      const postData = JSON.parse(route.request().postData() || '{}');
      const preAnalysis = runPreAnalysis(postData.requestText);
      const extraction = buildSimulatedAIExtractionForText(postData.requestText);
      const analysisResponse = assembleVerifiedAnalysis({
        projectLabel: postData.projectLabel || '',
        domain: postData.domain,
        contextNote: postData.contextNote || '',
        originalRequest: postData.requestText,
        preAnalysis,
        extraction,
        modelUsed: 'gemini-3.5-flash-lite (e2e-harness-verified)',
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(analysisResponse),
      });
    });

    await page.locator('#project-label-input').fill('Audit Verification Site');
    await page.locator('#project-context-input').fill('Client intake email');
    await page.getByRole('radio', { name: 'Website development', exact: true }).click();
    await textarea.fill(complexRequest);

    // Check error cleared on edit
    assert.equal(
      await page.locator('[role="alert"]', { hasText: 'Unable to complete analysis' }).count(),
      0,
      'Error banner must clear on text edit'
    );

    // Test rapid double-click on Analyse Request fires strictly ONE API request
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const target = btns.find((b) => /Analyse Request/i.test(b.textContent || ''));
      if (target) {
        target.click();
        target.click();
      }
    });
    await page.getByRole('heading', { name: /Original client request/i }).waitFor({ timeout: 10000 });
    assert.equal(routeCallCount, 1, 'Rapid double-click on Analyse Request must trigger strictly 1 API call');

    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(220);
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v5-app-evidence-desktop.png'), fullPage: false });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(150);
      const laptopOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      assert.equal(laptopOverflow, false, 'Workspace laptop (1280x800) layout must have zero horizontal overflow');
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v5-app-evidence-laptop.png'), fullPage: false });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForTimeout(150);
    }

    // 1. Verify Compact Tabbed Right Rail (Questions, Unresolved, Context) in 3-pane Evidence View
    const rightRail = page.locator('aside[aria-label="Clarification questions and project context"]');
    await rightRail.getByRole('button', { name: 'Copy', exact: true }).first().click();
    await rightRail.getByRole('button', { name: /^Unresolved \(/i }).click();
    await rightRail.getByText(/Unresolved decisions/i).waitFor();
    await rightRail.getByRole('button', { name: /^Context$/i }).click();
    await rightRail.getByText('Client intake email').waitFor();
    await rightRail.getByRole('button', { name: /^Questions \(/i }).click();

    // 2. Verify expandable Analysis details disclosure works inside review workspace
    await page.getByRole('button', { name: /Analysis details/i }).click();
    await page.locator('[aria-label="Technical analysis details"]').waitFor();
    await page.getByRole('button', { name: /Analysis details/i }).click();

    // 3. Verify original request preserved character-for-character
    const verbatimContainer = page.locator('[aria-label="Original client request with evidence highlights"]');
    const renderedSourceText = await verbatimContainer.textContent();
    assert.equal(
      renderedSourceText,
      complexRequest,
      'Verbatim source text must match originalRequest character-for-character'
    );

    // 4. Verify Contradiction Banner surfaced 5 vs 3 pages
    await page.getByText(/Conflicting page count \(5 vs\. 3 pages\)/i).waitFor();
    await page.getByRole('button', { name: /Highlight in source/i }).nth(1).click();
    assert.equal(
      await verbatimContainer.locator('[data-active-span="true"]').count(),
      1,
      'Clicking contradiction quote must highlight exact span in verbatim pane'
    );

    // 5. Verify Guardrails: Hallucinated Stripe item is Flagged Unsupported and Confirm button is disabled!
    const hallucinatedArticle = page.locator('article', {
      hasText: 'Hallucinated Stripe subscription billing',
    });
    await hallucinatedArticle.getByText('Unsupported quote').waitFor();
    await hallucinatedArticle.getByText('Unsupported or insufficient evidence').waitFor();
    assert.equal(
      await hallucinatedArticle.getByRole('button', { name: 'Confirm', exact: true }).isDisabled(),
      true,
      'Hallucinated requirement without verifiable quote must have Confirm button disabled'
    );

    // 6. Verify Typo-tolerant match ("contcat form") and human Confirm action updates Brief & Checklist
    const contactArticle = page.locator('article', { hasText: 'Contact form (typo-matched)' });
    await contactArticle.getByText(/Typo-tolerant match/i).waitFor();
    await contactArticle.getByRole('button', { name: 'Confirm', exact: true }).click();
    await contactArticle.getByText('Human adjusted').waitFor();

    // 7. Verify bidirectional highlight click (click highlighted "modern" on left -> selects Modern row)
    await verbatimContainer.getByText('modern', { exact: true }).click();
    const modernArticle = page.locator('article', { hasText: 'Modern aesthetic design' });
    assert(
      (await modernArticle.innerText()).includes('ACTIVE IN SOURCE'),
      'Clicking highlight in left pane must focus corresponding finding'
    );

    // 8. Test filter tabs & signal overlay switcher
    await page.getByRole('button', { name: /^Signals$/i }).click();
    assert.equal(await verbatimContainer.textContent(), complexRequest, 'Signals overlay must preserve verbatim text');
    await page.getByRole('button', { name: /^Findings$/i }).click();

    await page.getByRole('button', { name: /^Exclusions \(1\)$/i }).click();
    assert.equal(await page.locator('article').count(), 1, 'Exclusions filter should show 1 item');
    await page.getByRole('button', { name: /^All \(/i }).click();

    // Helper for desktop sidebar navigation
    const desktopSidebar = page.locator('aside').first();
    await desktopSidebar.getByText(/Recent Analyses \(Session\)/i).waitFor();

    // 9. Navigate via sidebar to Deliverables Checklist (3-column compact board + Domain coverage tab)
    await desktopSidebar.getByRole('button', { name: /Deliverables checklist/i }).click();
    await page.getByText(/1\. Confirmed deliverables/i).waitFor();
    await page.getByText(/2\. Pending confirmations/i).waitFor();
    await page.getByText(/3\. Optional Website recommendations/i).waitFor();

    // Check off confirmed deliverable item and verify persistence
    const delivCheckbox = page.locator('input[type="checkbox"]').first();
    await delivCheckbox.check();
    assert.equal(await delivCheckbox.isChecked(), true);

    await page.locator('#new-checklist-area').fill('Analytics tracking');
    await page.locator('#new-checklist-desc').fill('Confirm GA4 or Plausible preference.');
    await page.getByRole('button', { name: /Add item/i }).click();
    await page.locator('input[value="Analytics tracking"]').waitFor();
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(180);
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v5-app-checklist-desktop.png'), fullPage: false });
    }

    // Switch to Domain Coverage tab & inspect Contradicted Pages status
    await page.getByRole('button', { name: /Website Coverage/i }).click();
    const pagesStatusSelect = page.locator('#status-chk-website-1');
    assert.equal(
      await pagesStatusSelect.inputValue(),
      'PARTIAL_OR_UNCLEAR',
      'Contradicted Pages area must NOT show as CONFIRMED_IN_REQUEST'
    );
    await page.locator('#note-chk-website-1').fill('Ask client to pick 3 or 5 pages.');
    await page.getByRole('button', { name: /Actionable Board/i }).click();

    // Test "Inspect in source" link from Deliverables Checklist
    await page.getByRole('button', { name: /Inspect in source/i }).first().click();
    await page.getByRole('heading', { name: /Original client request/i }).waitFor();

    // 10. Navigate via sidebar to Clarification questions, verify labels, edit & clipboard Copy
    await desktopSidebar.getByRole('button', { name: /Clarification questions/i }).click();
    await page.getByText(/Decision needing clarification:/i).first().waitFor();
    await page.getByText(/Why it matters:/i).first().waitFor();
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

    // 10B. Open Client Communication Assistant from Questions & test Message + Email
    await page.getByRole('button', { name: /Draft Message \/ Email/i }).click();
    await page.getByRole('heading', { name: /Ready to clarify things with your client\?/i }).waitFor();
    await page.getByText(/Turn unanswered questions into professional client communications\./i).waitFor();

    const msgBox = page.locator('#comm-message-editor');
    const initialMsg = await msgBox.inputValue();
    assert(
      initialMsg.includes('Updated Q1: Confirm 3 vs 5 pages for launch?'),
      'Communication message draft must incorporate updated clarification questions'
    );
    await msgBox.fill(`${initialMsg}\nPS: Reply whenever convenient.`);
    await page.getByRole('button', { name: /Copy Message/i }).click();
    await page.getByText('Copied Message').waitFor();
    assert((await page.evaluate(() => navigator.clipboard.readText())).includes('Reply whenever convenient.'));

    await page.getByRole('button', { name: /Option 2 — Email/i }).click();
    const emailSubject = page.locator('#comm-email-subject');
    assert((await emailSubject.inputValue()).includes('Audit Verification Site'));
    await emailSubject.fill('Clarification needed — Audit Site Scope');
    await page.getByRole('button', { name: /Copy Email/i }).click();
    await page.getByText('Copied Email').waitFor();
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(180);
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v4-app-comm-email.png'), fullPage: false });
    }
    const copiedEmail = await page.evaluate(() => navigator.clipboard.readText());
    assert(copiedEmail.includes('Subject: Clarification needed — Audit Site Scope'));

    // 11. Navigate via sidebar to Editable Project Brief (14 sections), verify edits & export
    await desktopSidebar.getByRole('button', { name: /Project brief/i }).click();
    const briefSheet = page.locator('article');
    await briefSheet.getByText('5. Design requirements').waitFor();
    await briefSheet.getByText('6. Constraints and exclusions').waitFor();
    await briefSheet.getByText('10. Conditional requirements').waitFor();
    await briefSheet.getByText('11. Future scope').waitFor();
    await briefSheet.getByText('12. Unclear requirements').waitFor();
    await briefSheet.getByText('13. Missing decisions').waitFor();
    await briefSheet.getByText('14. Pending client confirmations').waitFor();
    await briefSheet.getByText('To be confirmed.').first().waitFor();
    await page.locator('input[aria-label="Brief document title"]').fill('Audit Site — Edited Title');
    await page.locator('#brief-edit-confirmedDeliverables').fill('Freelancer note: Awaiting page count confirmation.');
    await page.getByText('Edited', { exact: true }).waitFor();

    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(220);
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v5-app-brief-desktop.png'), fullPage: false });
    }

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

    // 12. Test Re-analyse from workflow bar
    await page.getByRole('button', { name: /Re-analyse/i }).click();
    await page.getByRole('heading', { name: /Original client request/i }).waitFor();
    assert.equal(routeCallCount, 2, 'Re-analyse must re-invoke /api/analyze');

    // 13. Test New Analysis resets all intake fields cleanly & run Hinglish session switch
    await desktopSidebar.getByRole('button', { name: /New Analysis/i }).click();
    await page.getByRole('heading', { name: /Clarify a client project request/i }).waitFor();
    assert.equal(await page.locator('#project-label-input').inputValue(), '');
    assert.equal(await page.locator('#project-context-input').inputValue(), '');
    assert.equal(await textarea.inputValue(), '');

    await page.locator('section[aria-label="Try an example"]').getByRole('button', { name: 'Typos / Hinglish', exact: true }).click();
    await page.getByRole('button', { name: /Analyse Request/i }).click();
    await page.getByText(/Hinglish-aware match/i).waitFor({ timeout: 10000 });

    // Switch back to Audit Verification Site via sidebar Recent Analyses
    await desktopSidebar.getByRole('button', { name: /Audit Verification Site/i }).first().click();
    await page.getByText(/Conflicting page count \(5 vs\. 3 pages\)/i).waitFor();

    // ============================================================
    // PHASE C: Responsive Layout Verification (Tablet 768x1024 & Mobile 390x844)
    // ============================================================
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(180);
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    assert.equal(tabletOverflow, false, 'Tablet (768x1024) layout had horizontal overflow');
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v3-workspace-evidence-tablet.png'), fullPage: false });
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v3-workspace-evidence-mobile.png'), fullPage: false });
    }

    const mobileHeader = page.locator('header').first();
    for (const viewName of ['Deliverables checklist', 'Project brief', 'Clarification questions', 'Client communication', 'Evidence review']) {
      await mobileHeader.getByRole('button', { name: /Toggle workspace navigation/i }).click();
      await mobileHeader.getByRole('button', { name: new RegExp(viewName, 'i') }).click();
      await page.waitForTimeout(120);
      const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      assert.equal(
        mobileOverflow,
        false,
        `Mobile viewport (390x844) had horizontal overflow on view: ${viewName}`
      );
    }

    // Open Intake on Mobile via workflow strip & verify zero overflow
    await workflowNav.getByRole('button', { name: /Request Intake/i }).click();
    await page.waitForTimeout(150);
    if (process.env.E2E_SCREENSHOT_DIR) {
      await page.screenshot({ path: path.join(process.env.E2E_SCREENSHOT_DIR, 'v3-workspace-intake-mobile.png'), fullPage: false });
    }
    const mobileIntakeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    assert.equal(mobileIntakeOverflow, false, 'Mobile Intake (390x844) had horizontal overflow');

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
