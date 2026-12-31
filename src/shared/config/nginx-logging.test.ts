import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const nginxConf = readFileSync(resolve(process.cwd(), 'nginx.conf'), 'utf8');

describe('nginx access logging', () => {
  it('uses a custom format that omits query strings and headers carrying URLs', () => {
    const match = nginxConf.match(/log_format\s+techpulse_redacted\s+([\s\S]*?);/);
    expect(match).not.toBeNull();
    const format = match?.[1] ?? '';

    expect(format).toContain('$uri');
    expect(format).not.toMatch(/\$request_uri|\$args|\$query_string|\$request\b/);
    expect(format).not.toContain('$http_referer');
  });

  it('writes access logs with the redacted format', () => {
    expect(nginxConf).toMatch(
      /access_log\s+\/var\/log\/nginx\/access\.log\s+techpulse_redacted\s*;/,
    );
  });
});
