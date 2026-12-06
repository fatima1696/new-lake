// npm run validate: the same checks at the estimated pace and with the real voice 30% faster / slower.
import { spawnSync } from 'node:child_process';
let bad = 0;
for (const scale of ['1', '0.7', '0.8', '1.3']) {
  for (const script of ['scripts/validate.ts', 'scripts/selftest-nyos.ts', 'scripts/framing.ts']) {
    const r = spawnSync('npx', ['tsx', script], { env: { ...process.env, NYOS_VO_SCALE: scale }, encoding: 'utf8' });
    const lines = (r.stdout + r.stderr).split('\n');
    const fails = lines.filter((l) => /^(FAIL)/.test(l));
    console.log(`voice x${scale}  ${script.padEnd(26)} ${r.status === 0 ? 'ok' : 'FAILED'}`);
    if (r.status !== 0) { bad++; fails.forEach((l) => console.log('   ' + l)); }
  }
}
process.exit(bad ? 1 : 0);
