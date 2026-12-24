import { chromium, Page, Locator } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const APP_URL = process.env.CONSOLE_TEST_URL || 'http://localhost:3000';
const ROOT_DIR = resolve(process.cwd());
const DEMO_DIR = join(ROOT_DIR, 'demo');
const RAW_VIDEO_DIR = join(DEMO_DIR, 'raw');
const FINAL_WEBM = join(DEMO_DIR, 'onyx-ide-working-demo.webm');

const FFMPEG_CANDIDATES = [
  join(process.env.LOCALAPPDATA || '', 'ms-playwright', 'ffmpeg-1013', 'ffmpeg-win64.exe'),
  join(process.env.LOCALAPPDATA || '', 'ms-playwright', 'ffmpeg-1011', 'ffmpeg-win64.exe'),
];

function findFfmpeg(): string | null {
  for (const candidate of FFMPEG_CANDIDATES) {
    if (candidate && existsSync(candidate)) return candidate;
  }
  return null;
}

async function installDemoHud(page: Page) {
  await page.addInitScript(() => {
    const ensureHud = () => {
      if (!document.body || document.getElementById('onyx-demo-hud-root')) return;

      const style = document.createElement('style');
      style.id = 'onyx-demo-hud-style';
      style.textContent = `
        html, body { background-color: #09090b; }
        #onyx-demo-cursor {
          position: fixed;
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          background: rgba(216, 255, 56, 0.94);
          border: 2px solid #09090b;
          box-shadow: 0 0 0 2px rgba(216, 255, 56, 0.35), 0 6px 18px rgba(0,0,0,0.45);
          pointer-events: none;
          z-index: 2147483647;
          transform: translate(-50%, -50%) scale(1);
          transition: transform 110ms ease-out;
          left: -40px;
          top: -40px;
        }
        #onyx-demo-cursor.clicking {
          transform: translate(-50%, -50%) scale(0.75);
        }
        .onyx-demo-ripple {
          position: fixed;
          width: 14px;
          height: 14px;
          border-radius: 9999px;
          border: 2px solid #d8ff38;
          pointer-events: none;
          z-index: 2147483646;
          transform: translate(-50%, -50%) scale(1);
          animation: onyxRipple 480ms ease-out forwards;
        }
        @keyframes onyxRipple {
          0% { opacity: 0.95; transform: translate(-50%, -50%) scale(0.8); }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(3.2); }
        }
        #onyx-demo-caption {
          position: fixed;
          top: 7px;
          left: 53%;
          transform: translateX(-50%);
          padding: 6px 15px;
          border-radius: 9999px;
          background: rgba(12, 12, 16, 0.94);
          border: 1px solid rgba(216, 255, 56, 0.4);
          color: #f4f4f5;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.01em;
          display: flex;
          align-items: center;
          gap: 9px;
          box-shadow: 0 10px 28px rgba(0,0,0,0.55);
          backdrop-filter: blur(10px);
          pointer-events: none;
          z-index: 2147483645;
          white-space: nowrap;
        }
        #onyx-demo-caption-step {
          color: #d8ff38;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }
      `;
      document.head?.appendChild(style);

      const root = document.createElement('div');
      root.id = 'onyx-demo-hud-root';

      const cursor = document.createElement('div');
      cursor.id = 'onyx-demo-cursor';
      root.appendChild(cursor);

      const cap = document.createElement('div');
      cap.id = 'onyx-demo-caption';
      const stepSpan = document.createElement('span');
      stepSpan.id = 'onyx-demo-caption-step';
      const textSpan = document.createElement('span');
      textSpan.id = 'onyx-demo-caption-text';
      cap.appendChild(stepSpan);
      cap.appendChild(textSpan);

      const saved = (window as unknown as { __onyxCaption?: { step: string; text: string } }).__onyxCaption;
      if (saved && (saved.step || saved.text)) {
        stepSpan.textContent = saved.step;
        textSpan.textContent = saved.text;
        cap.style.display = 'flex';
      } else {
        cap.style.display = 'none';
      }
      root.appendChild(cap);
      document.body.appendChild(root);
    };

    window.addEventListener('DOMContentLoaded', ensureHud);
    const interval = window.setInterval(() => {
      if (document.body) {
        ensureHud();
        if (document.getElementById('onyx-demo-hud-root')) {
          window.clearInterval(interval);
        }
      }
    }, 30);

    document.addEventListener(
      'mousemove',
      (e) => {
        ensureHud();
        const c = document.getElementById('onyx-demo-cursor');
        if (c) {
          c.style.left = `${e.clientX}px`;
          c.style.top = `${e.clientY}px`;
        }
      },
      true
    );

    document.addEventListener(
      'mousedown',
      (e) => {
        ensureHud();
        const c = document.getElementById('onyx-demo-cursor');
        if (c) c.classList.add('clicking');
        const r = document.createElement('div');
        r.className = 'onyx-demo-ripple';
        r.style.left = `${e.clientX}px`;
        r.style.top = `${e.clientY}px`;
        document.body?.appendChild(r);
        setTimeout(() => r.remove(), 500);
      },
      true
    );

    document.addEventListener(
      'mouseup',
      () => {
        const c = document.getElementById('onyx-demo-cursor');
        if (c) c.classList.remove('clicking');
      },
      true
    );
  });
}

async function setCaption(page: Page, step: string, text: string) {
  await page.evaluate(
    ({ s, t }) => {
      (window as unknown as { __onyxCaption?: { step: string; text: string } }).__onyxCaption = {
        step: s,
        text: t,
      };
      const cap = document.getElementById('onyx-demo-caption');
      const stepEl = document.getElementById('onyx-demo-caption-step');
      const textEl = document.getElementById('onyx-demo-caption-text');
      if (cap && stepEl && textEl) {
        stepEl.textContent = s;
        textEl.textContent = t;
        cap.style.display = s || t ? 'flex' : 'none';
      }
    },
    { s: step, t: text }
  );
}

async function hideCaption(page: Page) {
  await setCaption(page, '', '');
}

async function smoothClick(page: Page, locator: Locator, pauseAfter = 550, steps = 16) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) {
    await locator.click({ force: true });
    await page.waitForTimeout(pauseAfter);
    return;
  }
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y, { steps });
  await page.waitForTimeout(110);
  await page.mouse.down();
  await page.waitForTimeout(60);
  await page.mouse.up();
  await page.waitForTimeout(pauseAfter);
}

async function smoothType(
  page: Page,
  locator: Locator,
  text: string,
  clearFirst = false,
  delay = 28
) {
  await smoothClick(page, locator, 200);
  if (clearFirst) {
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Backspace');
  }
  await page.keyboard.type(text, { delay });
  await page.waitForTimeout(280);
}

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function buildSlateHtml(
  eyebrow: string,
  title: string,
  subtitle: string,
  pills: string[]
): string {
  const pillHtml = pills
    .map(
      (p) =>
        `<span style="padding:7px 14px;border-radius:999px;background:rgba(216,255,56,0.08);border:1px solid rgba(216,255,56,0.3);color:#e4e4e7;font-size:13px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escapeHtml(p)}</span>`
    )
    .join('');

  return `<!doctype html>
  <html>
    <body style="margin:0;height:100vh;background:radial-gradient(circle at 50% 35%, #16161d 0%, #09090b 70%);color:#fafafa;display:flex;align-items:center;justify-content:center;font-family:Inter,ui-sans-serif,system-ui,sans-serif;">
      <div style="max-width:1020px;text-align:center;padding:48px;">
        <div style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(216,255,56,0.12);border:1px solid rgba(216,255,56,0.35);color:#d8ff38;font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:24px;">
          ${escapeHtml(eyebrow)}
        </div>
        <h1 style="margin:0 0 18px 0;font-size:56px;line-height:1.1;font-weight:700;letter-spacing:-0.03em;">
          ${escapeHtml(title)}
        </h1>
        <p style="margin:0 auto 32px auto;max-width:760px;font-size:21px;line-height:1.5;color:#a1a1aa;">
          ${escapeHtml(subtitle)}
        </p>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;">
          ${pillHtml}
        </div>
      </div>
    </body>
  </html>`;
}

async function main() {
  mkdirSync(RAW_VIDEO_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    recordVideo: {
      dir: RAW_VIDEO_DIR,
      size: { width: 1920, height: 1080 },
    },
  });

  const page = await context.newPage();
  await installDemoHud(page);
  const video = page.video();

  try {
    // Scene 0: Opening Slate
    console.log('[demo] Scene 0: Opening Slate');
    await page.setContent(
      buildSlateHtml(
        'ONYX IDE · SAMPLE PROJECT BUILD DEMO',
        'Building an App From Scratch with Onyx AI',
        'Watch Onyx IDE start from a blank workspace, synthesize a 4-file SaaS Expense & Auth Rate-Limiter app, verify real tests on disk, and run it in Live Preview.',
        ['1. Blank Project', '2. AI Multi-File Codegen', '3. Real bun test', '4. Live App Preview']
      )
    );
    await hideCaption(page);
    await page.waitForTimeout(2600);

    // Scene 1: Open Onyx IDE & Switch to Blank Project Starter
    console.log('[demo] Scene 1: Blank Workspace Setup');
    await page.goto(`${APP_URL}/cloud-agent`, { waitUntil: 'networkidle' });
    await setCaption(page, '01 / NEW PROJECT', 'Opening Onyx IDE Workspace and selecting Blank starter template');
    await page.waitForTimeout(800);

    await smoothClick(page, page.locator('.cloud-ide-mode-btn:has-text("Code Workspace")'), 800);
    await smoothClick(page, page.locator('.ide-explorer-col button:has-text("Blank")'), 1100);

    // Configure L3 Subsystem complexity tier in Agent Lucifer panel
    const l3Chip = page.locator('.ide-agent-col .onyx-complexity-chip:has-text("L3 Subsystem")');
    await smoothClick(page, l3Chip, 700);

    // Scene 2: Prompt Agent Lucifer to Build the Full 4-File Sample Project
    console.log('[demo] Scene 2: Prompt AI Code Generation');
    await setCaption(page, '02 / AI CODEGEN', 'Prompting Agent Lucifer to build a SaaS Expense & Auth Rate-Limiter app');
    const promptInput = page.locator('.ide-agent-input');
    await smoothType(
      page,
      promptInput,
      'Build a SaaS Expense & Auth Rate-Limiter sample project with tests',
      false,
      24
    );
    await smoothClick(page, page.locator('.ide-agent-prompt-bar button[type="submit"]'), 1600);

    // Wait cleanly for synthesized 4-file output card
    const applyAllBtn = page.locator('.ide-agent-chat-list .onyx-apply-all-files-btn').first();
    await applyAllBtn.waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(1600);

    // Scene 3: Apply Generated Project Files & Inspect Synthesized Code
    console.log('[demo] Scene 3: Materializing 4 Generated Files & Inspecting Modules');
    await setCaption(page, '03 / APPLY & INSPECT', 'Writing all 4 AI-generated TypeScript files to workspace & local disk');
    await smoothClick(page, applyAllBtn, 1500);

    await setCaption(page, '03 / AST VERIFIED', 'Inspecting sliding-window AuthRateLimiter with live Tree-Sitter AST Clean');
    await smoothClick(page, page.locator('.ide-tree-item:has-text("src/lib/rateLimiter.ts")'), 1800);

    await smoothClick(page, page.locator('.ide-tree-item:has-text("src/lib/expenseStore.ts")'), 1400);
    await smoothClick(page, page.locator('.ide-tree-item:has-text("tests/expense-guard.test.ts")'), 1600);

    // Scene 4: Execute Real Tests on Disk Against AI-Generated Files
    console.log('[demo] Scene 4: Real bun test Execution');
    await setCaption(page, '04 / REAL TESTS', 'Executing bun test on disk against newly generated rateLimiter & expenseStore');
    await smoothClick(page, page.locator('.ide-bottom-tab-btn:has-text("Terminal")'), 450);
    const termInput = page.locator('.ide-terminal-input');
    await smoothType(page, termInput, 'test', false, 45);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2400);

    // Scene 5: Live Preview — Actually Test Auth Rate Limiter & Expense Ledger
    console.log('[demo] Scene 5: Interactive Live Preview');
    await setCaption(page, '05 / LIVE PREVIEW', 'Running the generated app live: triggering 429 rate-limit guard & adding expenses');
    await smoothClick(page, page.locator('.ide-bottom-tab-btn:has-text("Live Preview")'), 1000);

    const authBtn = page.locator('.onyx-live-preview-pane .onyx-preview-auth-probe');
    for (let i = 0; i < 6; i++) {
      await smoothClick(page, authBtn, 260, 8);
    }
    await page.waitForTimeout(1300);

    await smoothClick(page, page.locator('.onyx-live-preview-pane .onyx-preview-auth-reset'), 750);

    await smoothType(page, page.locator('.onyx-live-preview-pane .onyx-preview-exp-title'), 'Client AI MicroVM', false, 24);
    await smoothType(page, page.locator('.onyx-live-preview-pane .onyx-preview-exp-amount'), '650', true, 30);
    await smoothClick(page, page.locator('.onyx-live-preview-pane .onyx-preview-exp-submit'), 1000);

    await smoothType(page, page.locator('.onyx-live-preview-pane .onyx-preview-exp-title'), 'SSO Audit Guard', false, 24);
    await smoothType(page, page.locator('.onyx-live-preview-pane .onyx-preview-exp-amount'), '290', true, 30);
    await smoothClick(page, page.locator('.onyx-live-preview-pane .onyx-preview-exp-submit'), 1800);

    // Closing Slate
    console.log('[demo] Closing Slate');
    await page.setContent(
      buildSlateHtml(
        'BUILT END-TO-END IN ONYX IDE',
        'Prompt -> Code -> Real Tests -> Live App',
        'Every file synthesized cleanly with AST verification, written to local disk, tested with bun test, and previewed live inside one unified workspace.',
        ['https://app.oynx.si/cloud-agent', 'https://app.oynx.si/desktop-ide', 'https://oynx.si']
      )
    );
    await hideCaption(page);
    await page.waitForTimeout(2400);
  } finally {
    await context.close();
    await browser.close();
  }

  if (!video) {
    throw new Error('Playwright video handle was not initialized.');
  }

  const rawPath = await video.path();
  console.log('[demo] Raw captured video:', rawPath);

  const ffmpeg = findFfmpeg();
  if (ffmpeg) {
    console.log('[demo] Re-encoding crisp VP9 WebM via', ffmpeg);
    execFileSync(
      ffmpeg,
      [
        '-y',
        '-i',
        rawPath,
        '-c:v',
        'libvpx-vp9',
        '-crf',
        '24',
        '-b:v',
        '0',
        '-deadline',
        'good',
        '-cpu-used',
        '4',
        FINAL_WEBM,
      ],
      { stdio: 'inherit', timeout: 180000 }
    );
  } else {
    renameSync(rawPath, FINAL_WEBM);
  }

  const sizeMb = (statSync(FINAL_WEBM).size / (1024 * 1024)).toFixed(2);
  rmSync(RAW_VIDEO_DIR, { recursive: true, force: true });
  console.log(`[demo] Done! Output: ${FINAL_WEBM} (${sizeMb} MB)`);
}

main().catch((err) => {
  console.error('[demo] Failed:', err);
  process.exit(1);
});
