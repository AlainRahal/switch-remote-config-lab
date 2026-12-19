# switch-remote-config-lab

**Offline Cisco IOS-XE & ArubaOS-CX Port Config Generator, Vendor Parity Validator & Safe Rollback Planner** — By **[Alain Rahal](https://alainrahal.github.io/)**

[Engineering Portfolio](https://alainrahal.github.io/projects/) · [ITIL v4 Runbooks](https://alainrahal.github.io/runbooks/) · [LinkedIn](https://www.linkedin.com/in/alain-rahal-it/)

---

## Overview

Mixed **Cisco IOS-XE** and **ArubaOS-CX** environments are notorious for subtle syntax drift: `switchport access vlan` vs. `vlan access`, `bpduguard enable` vs. `spanning-tree bpdu-guard`, and `configure replace` vs. `checkpoint rollback`. A small mismatch during a cutover can drop an entire access layer.

**`switch-remote-config-lab`** turns those rules into deterministic, zero-dependency, **strictly offline** helpers that generate hardened port blocks, reject cleartext management transports (`telnet`/`http`) or remote changes without Out-of-Band fallback, and verify vendor parity before deployment.

---

## Measured Behavior

| Check | Result |
|---|---|
| Automated unit test suite (`node --test`) | **4 / 4 passing** (`CI Run #7`) |
| Vendors modeled | **Cisco IOS-XE** & **ArubaOS-CX** |
| External runtime dependencies | **0** (Node.js standard library only) |
| Tradeoffs & limitations | [DECISIONS.md](DECISIONS.md) |

---

## Capabilities

| Function | Behavior & Verification |
|---|---|
| `buildPortConfig()` | Generates hardened Cisco IOS-XE and ArubaOS-CX access/trunk port blocks with VLAN bounds checking (`2`–`4094`) |
| `planSwitchControlSession()` | Blocks `telnet`/`http` transports and remote changes lacking Out-of-Band console/cellular fallback |
| `getVendorSyntaxProfile()` | Returns vendor-specific VLAN, BPDU Guard, SSH, and rollback primitives (`configure replace` vs. `checkpoint rollback`) |
| `validateVendorParity()` | Detects VLAN drift and missing BPDU Guard across paired Cisco and Aruba configurations |

---

## Design Boundaries
- **Strictly Offline / Dry-Run:** Never opens live SSH, NETCONF, or RESTCONF connections to switches.
- **No Unapproved Changes:** Designed as a safe validation foundation above live transport adapters. See [DECISIONS.md](DECISIONS.md).

## Quick Start

`````bash
npm test
node src/cli.js
```

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
