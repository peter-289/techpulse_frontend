import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const nginxConf = readFileSync(resolve(process.cwd(), 'nginx.conf'), 'utf8');

describe('nginx proxy trust', () => {
  it('overwrites X-Forwarded-For with the peer address instead of appending', () => {
    expect(nginxConf).toMatch(/proxy_set_header\s+X-Forwarded-For\s+\$remote_addr\s*;/);
    expect(nginxConf).not.toMatch(/proxy_set_header\s+X-Forwarded-For\s+\$proxy_add_x_forwarded_for\s*;/);
  });

  it('forwards the peer as X-Real-IP as well', () => {
    expect(nginxConf).toMatch(/proxy_set_header\s+X-Real-IP\s+\$remote_addr\s*;/);
  });

  it('proxies /api to the compose api service', () => {
    expect(nginxConf).toMatch(/location\s+\/api\/\s*\{[\s\S]*?proxy_pass\s+http:\/\/api:8000\s*;/);
  });
});
