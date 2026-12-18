import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPortConfig, planSwitchControlSession } from '../src/switchctl.js';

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
