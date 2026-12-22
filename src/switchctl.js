/**
 * Remote & LAN Switch Configuration Controller Sample Starter.
 * Generates deterministic Cisco IOS-XE / ArubaOS-CX access/trunk port configs,
 * validates transport mode (LAN vs encrypted SSH/NETCONF remote), and builds rollback steps.
 * Strictly offline/dry-run: never initiates unauthorized network connections.
 */

export function buildPortConfig({ vendor = 'cisco', iface, vlan, mode = 'access', description = 'Managed Endpoint', bpduGuard = true } = {}) {
  if (!iface || !Number.isInteger(vlan) || vlan < 2 || vlan > 4094) {
    throw new RangeError('Valid interface name and VLAN ID (2-4094) are required');
  }
  const cleanVendor = String(vendor).toLowerCase();
  const lines = [`interface ${iface}`, ` description ${description}`];

  if (cleanVendor === 'cisco') {
    if (mode === 'trunk') {
      lines.push(' switchport mode trunk', ` switchport trunk allowed vlan ${vlan}`, ' spanning-tree guard root');
    } else {
      lines.push(' switchport mode access', ` switchport access vlan ${vlan}`, ' spanning-tree portfast');
      if (bpduGuard) lines.push(' spanning-tree bpduguard enable');
    }
  } else if (cleanVendor === 'aruba') {
    if (mode === 'trunk') {
      lines.push(' no shutdown', ` vlan trunk allowed ${vlan}`);
    } else {
      lines.push(' no shutdown', ` vlan access ${vlan}`);
      if (bpduGuard) lines.push(' spanning-tree bpdu-guard');
    }
  } else {
    throw new RangeError('vendor must be cisco or aruba');
  }

  return lines.join('\n');
}

export function planSwitchControlSession({ scope = 'lan', transport = 'sshv2', outOfBandFallback = true, dryRun = true } = {}) {
  const cleanScope = String(scope).toLowerCase();
  const cleanTransport = String(transport).toLowerCase();
  const warnings = [];

  if (cleanTransport === 'telnet' || cleanTransport === 'http') {
    warnings.push('Cleartext management transport rejected; enforce SSHv2 or HTTPS/NETCONF.');
  }
  if (cleanScope === 'remote' && !outOfBandFallback) {
    warnings.push('Remote change without Out-of-Band (OOB) console/cellular fallback risks lockout.');
  }

  return {
    scope: cleanScope,
    transport: cleanTransport,
    dryRun: Boolean(dryRun),
    approved: warnings.length === 0,
    warnings,
    rollbackCommand: dryRun ? 'configure replace flash:pre-change.cfg force (simulated dry-run)' : 'configure confirm / reload in 5'
  };
}

/**
 * Returns vendor-specific syntax and rollback primitives differentiating Cisco IOS-XE from ArubaOS-CX.
 * @param {'cisco'|'aruba'} vendor
 */
export function getVendorSyntaxProfile(vendor = 'cisco') {
  const clean = String(vendor).toLowerCase();
  if (clean === 'cisco') {
    return {
      vendor: 'cisco-ios-xe',
      accessVlanCmd: 'switchport access vlan',
      trunkAllowedCmd: 'switchport trunk allowed vlan',
      bpduGuardCmd: 'spanning-tree bpduguard enable',
      rollbackCmd: 'configure replace flash:pre-change.cfg force',
      sshEnforceCmd: 'ip ssh version 2'
    };
  }
  if (clean === 'aruba') {
    return {
      vendor: 'aruba-os-cx',
      accessVlanCmd: 'vlan access',
      trunkAllowedCmd: 'vlan trunk allowed',
      bpduGuardCmd: 'spanning-tree bpdu-guard',
      rollbackCmd: 'checkpoint rollback pre-change',
      sshEnforceCmd: 'ssh server vrf mgmt'
    };
  }
  throw new RangeError('vendor must be cisco or aruba');
}

/**
 * Verifies parity between paired Cisco IOS-XE and ArubaOS-CX port configurations.
 * Catches VLAN drift or missing BPDU Guard on access ports before staged cutover.
 */
export function validateVendorParity({ ciscoConfig = '', arubaConfig = '', expectedVlan, mode = 'access' } = {}) {
  const issues = [];
  const vlanRe = new RegExp(`\\b${expectedVlan}\\b`);

  if (!vlanRe.test(ciscoConfig)) issues.push(`Cisco IOS-XE config missing expected VLAN ${expectedVlan}.`);
  if (!vlanRe.test(arubaConfig)) issues.push(`ArubaOS-CX config missing expected VLAN ${expectedVlan}.`);

  if (mode === 'trunk') {
    if (!/switchport\s+trunk\s+allowed\s+vlan/i.test(ciscoConfig)) issues.push('Cisco IOS-XE trunk missing allowed VLAN directive.');
    if (!/vlan\s+trunk\s+allowed/i.test(arubaConfig)) issues.push('ArubaOS-CX trunk missing allowed VLAN directive.');
  } else {
    if (!/bpduguard\s+enable/i.test(ciscoConfig)) issues.push('Cisco IOS-XE access port missing bpduguard enable.');
    if (!/bpdu-guard/i.test(arubaConfig)) issues.push('ArubaOS-CX access port missing spanning-tree bpdu-guard.');
  }

  return {
    aligned: issues.length === 0,
    expectedVlan,
    mode,
    issues
  };
}


/**
 * Compares two allowed-VLAN arrays (e.g., Cisco IOS-XE vs. ArubaOS-CX trunk uplinks)
 * and reports exact missing VLANs on each side.
 */
export function diffAllowedVlans(ciscoVlans = [], arubaVlans = []) {
  const ciscoSet = new Set(ciscoVlans.map(Number).filter((v) => Number.isInteger(v) && v >= 1 && v <= 4094));
  const arubaSet = new Set(arubaVlans.map(Number).filter((v) => Number.isInteger(v) && v >= 1 && v <= 4094));
  const missingOnAruba = [...ciscoSet].filter((v) => !arubaSet.has(v)).sort((a, b) => a - b);
  const missingOnCisco = [...arubaSet].filter((v) => !ciscoSet.has(v)).sort((a, b) => a - b);
  return {
    inSync: missingOnAruba.length === 0 && missingOnCisco.length === 0,
    missingOnAruba,
    missingOnCisco
  };
}
