# switch-remote-config-lab

> **Open-Source Sample Starter:** Designed as a clean, modular foundation you can fork, customize, and extend into full LAN/remote SSH/NETCONF switch controllers or web UIs.

Zero-dependency Cisco IOS-XE & ArubaOS-CX port configuration builder, remote/LAN session safety validator, and rollback generator written in ES Modules.

Built by **[Alain Rahal](https://alainrahal.github.io/)** ([GitHub](https://github.com/AlainRahal) · [LinkedIn](https://www.linkedin.com/in/alain-rahal-it/)).

## Capabilities
- **`buildPortConfig`**: Generates hardened Cisco/Aruba access & trunk blocks (`BPDU Guard`, `PortFast`, VLAN allowlists).
- **`planSwitchControlSession`**: Enforces encrypted management transport (`SSHv2`/`NETCONF`), blocks cleartext `telnet`/`http`, checks remote OOB fallback, and generates dry-run rollback commands.

## Usage
```bash
npm test
node src/cli.js port cisco Gi1/0/10 20 access
node src/cli.js session remote sshv2
```

## Contributing & Extending
See [CONTRIBUTING.md](CONTRIBUTING.md) to fork, add vendor templates (Juniper, MikroTik), or wire RESTCONF/SSH adapters safely.
