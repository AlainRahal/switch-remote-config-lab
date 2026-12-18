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
