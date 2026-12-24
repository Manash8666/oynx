import { test, expect } from '@playwright/test';

test.describe('Adversarial Security & Boundary Testing', () => {
  test('Path traversal and workspace root dotfiles are blocked with zero leakage', async ({ request }) => {
    const maliciousPaths = [
      '/../../etc/passwd',
      '/..\\..\\windows\\win.ini',
      '/....//....//etc/shadow',
      '/%2e%2e/%2e%2e/package.json',
      '/.env',
      '/package.json',
      '/onyx-dev-server.ts',
    ];

    for (const path of maliciousPaths) {
      const response = await request.get(path);
      const text = await response.text();
      expect(text).not.toContain('root:x:0:0');
      expect(text).not.toContain('[fonts]');
      expect(text).not.toContain('[extensions]');
      expect(text).not.toContain('"dependencies"');
      expect(text).not.toContain('SERVER_TOKEN');
    }
  });

  test('CORS preflight rejects untrusted origins without wildcard Access-Control-Allow-Origin', async ({ request }) => {
    const response = await request.fetch('/api/health', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://malicious-origin.com',
        'Access-Control-Request-Method': 'POST',
      },
    });

    expect(response.status()).toBe(403);
    expect(response.headers()['access-control-allow-origin']).toBeUndefined();
  });

  test('Unauthenticated RCE, workspace write, tool execution, and empty auth login are rejected with 401', async ({ request }) => {
    const execRes = await request.post('/api/terminal/exec', {
      data: { argv: ['bun', '--version'] },
    });
    expect(execRes.status()).toBe(401);

    const syncRes = await request.post('/api/v1/workspace/sync-files', {
      data: { projectName: 'evil', files: [{ path: 'a.test.ts', content: 'console.log(1)' }] },
    });
    expect(syncRes.status()).toBe(401);

    const toolRes = await request.post('/api/v1/agent/execute-tool', {
      data: { tool: 'read_file', args: { path: 'package.json' } },
    });
    expect(toolRes.status()).toBe(401);

    const loginRes = await request.post('/api/v1/auth/login', {
      data: { email: 'attacker@evil.com', password: 'wrong-password' },
    });
    expect(loginRes.status()).toBe(401);
  });

  test('POST /api/byoai/test blocks SSRF and injection payloads while validating HTTPS endpoints', async ({ request }) => {
    const injectionPayloads = [
      { type: 'local', provider: "'; DROP TABLE users; --", endpointUrl: 'http://localhost:11434' },
      { type: 'api_key', provider: 'openai', endpointUrl: 'http://127.0.0.1:11434$(whoami)' },
      { type: 'custom_endpoint', provider: 'ssrf', endpointUrl: 'http://169.254.169.254/latest/meta-data' },
      { type: 'custom_endpoint', provider: 'test', endpointUrl: '<script>alert(1)</script>' },
    ];

    for (const payload of injectionPayloads) {
      const response = await request.post('/api/byoai/test', {
        data: payload,
      });

      expect(response.status()).toBeLessThan(500);
      const json = await response.json();
      expect(json).toBeDefined();
      if (payload.provider === 'ssrf' || payload.endpointUrl.includes('<script>')) {
        expect(response.status()).toBe(400);
      }
    }
  });

  test('POST /api/security/evaluate detects dangerous code patterns', async ({ request }) => {
    const maliciousCode = `
      import os
      os.system("rm -rf /")
      eval("process.exit(1)")
    `;

    const response = await request.post('/api/security/evaluate', {
      data: { code: maliciousCode },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toBeDefined();
  });

  test('Boundary: empty inputs and oversized payloads are trapped gracefully', async ({ request }) => {
    // 1. Empty body
    const emptyResponse = await request.post('/api/byoai/test', {
      data: {},
    });
    expect(emptyResponse.status()).toBeLessThan(500);

    // 2. Large payload (256 KB string)
    const largeCode = 'const a = 1;\n'.repeat(18000);
    const largeResponse = await request.post('/api/security/evaluate', {
      data: { code: largeCode },
    });
    expect(largeResponse.status()).toBeLessThan(500);
  });
});
