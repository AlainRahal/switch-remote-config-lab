import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  buildPortConfig,
  diffAllowedVlans,
  getVendorSyntaxProfile,
  planSwitchControlSession,
  validateVendorParity
} from '../src/switchctl.js';

test('buildPortConfig generates hardened Cisco & Aruba switch port blocks', () => {
  const cisco = buildPortConfig({ vendor: 'cisco', iface: 'Gi1/0/12', vlan: 40, mode: 'access' });
  assert.match(cisco, /switchport access vlan 40/);
  assert.match(cisco, /bpduguard enable/);

  const aruba = buildPortConfig({ vendor: 'aruba', iface: '1/1/12', vlan: 40, mode: 'access' });
  assert.match(aruba, /vlan access 40/);
  assert.match(aruba, /bpdu-guard/);
});

test('planSwitchControlSession blocks cleartext transport and missing remote OOB fallback', () => {
  const bad = planSwitchControlSession({ scope: 'remote', transport: 'telnet', outOfBandFallback: false });
  assert.equal(bad.approved, false);
  assert.equal(bad.warnings.length, 2);

  const ok = planSwitchControlSession({ scope: 'remote', transport: 'sshv2', outOfBandFallback: true });
  assert.equal(ok.approved, true);
});

test('getVendorSyntaxProfile distinguishes Cisco IOS-XE and ArubaOS-CX rollback & syntax primitives', () => {
  const cisco = getVendorSyntaxProfile('cisco');
  const aruba = getVendorSyntaxProfile('aruba');
  assert.notEqual(cisco.rollbackCmd, aruba.rollbackCmd);
  assert.match(cisco.rollbackCmd, /configure replace/);
  assert.match(aruba.rollbackCmd, /checkpoint rollback/);
});

test('validateVendorParity detects VLAN drift and missing BPDU Guard across vendors', () => {
  const cisco = buildPortConfig({ vendor: 'cisco', iface: 'Gi1/0/5', vlan: 30, mode: 'access' });
  const aruba = buildPortConfig({ vendor: 'aruba', iface: '1/1/5', vlan: 30, mode: 'access' });
  assert.equal(validateVendorParity({ ciscoConfig: cisco, arubaConfig: aruba, expectedVlan: 30, mode: 'access' }).aligned, true);

  const driftedAruba = buildPortConfig({ vendor: 'aruba', iface: '1/1/5', vlan: 99, mode: 'access', bpduGuard: false });
  const res = validateVendorParity({ ciscoConfig: cisco, arubaConfig: driftedAruba, expectedVlan: 30, mode: 'access' });
  assert.equal(res.aligned, false);
  assert.equal(res.issues.length, 2);
});


test('planSwitchControlSession enforces dry-run rollback commands and buildPortConfig validates VLAN bounds', () => {
  const dry = planSwitchControlSession({ scope: 'lan', transport: 'sshv2', dryRun: true });
  assert.equal(dry.dryRun, true);
  assert.match(dry.rollbackCommand, /simulated dry-run/);

  const live = planSwitchControlSession({ scope: 'remote', transport: 'sshv2', outOfBandFallback: true, dryRun: false });
  assert.equal(live.dryRun, false);
  assert.match(live.rollbackCommand, /reload in 5/);

  assert.throws(() => buildPortConfig({ vendor: 'cisco', iface: 'Gi1/0/1', vlan: 1 }), RangeError);
  assert.throws(() => buildPortConfig({ vendor: 'cisco', iface: 'Gi1/0/1', vlan: 4095 }), RangeError);
  assert.throws(() => buildPortConfig({ vendor: 'unknown', iface: 'Gi1/0/1', vlan: 10 }), RangeError);
});


test('diffAllowedVlans detects asymmetric trunk VLAN lists across Cisco and Aruba', () => {
  assert.deepEqual(diffAllowedVlans([10, 20, 30], [10, 20, 30]), {
    inSync: true,
    missingOnAruba: [],
    missingOnCisco: []
  });

  assert.deepEqual(diffAllowedVlans([10, 20, 30], [10, 30, 40]), {
    inSync: false,
    missingOnAruba: [20],
    missingOnCisco: [40]
  });
});

test('CLI diff subcommand compares comma-separated trunk VLAN lists', () => {
  const cliPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'cli.js');
  const out = execFileSync(process.execPath, [cliPath, 'diff', '10,20,30', '10,30,40'], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(out), {
    inSync: false,
    missingOnAruba: [20],
    missingOnCisco: [40]
  });
});
