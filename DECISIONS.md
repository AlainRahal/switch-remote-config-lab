# Architecture Decisions & Known Limitations

## 1. Strictly Offline Dry-Run Generation
- **Decision:** `switch-remote-config-lab` generates deterministic port configs, rollback commands, and parity checks offline—it does **not** open live SSH/NETCONF/RESTCONF sockets.
- **Why:** Prevents accidental production lockout or unauthorized scanning during lab validation. Live transport adapters are designed to plug in cleanly above `planSwitchControlSession()`.

## 2. Explicit Cisco IOS-XE vs. ArubaOS-CX Syntax Separation
- **Decision:** `getVendorSyntaxProfile()` and `validateVendorParity()` model vendor-specific syntax differences (`configure replace` vs. `checkpoint rollback`, `switchport access vlan` vs. `vlan access`, `bpduguard enable` vs. `spanning-tree bpdu-guard`).
- **Known Limitation:** Does not yet model platform-specific VRF/AAA/802.1X RADIUS templates or live `show` operational state.
