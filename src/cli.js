import { buildPortConfig, diffAllowedVlans, planSwitchControlSession } from '../src/switchctl.js';

const [, , cmd, ...args] = process.argv;
if (cmd === 'port') {
  const [vendor = 'cisco', iface = 'GigabitEthernet1/0/10', vlanStr = '20', mode = 'access'] = args;
  console.log(buildPortConfig({ vendor, iface, vlan: Number(vlanStr), mode }));
} else if (cmd === 'session') {
  const [scope = 'remote', transport = 'sshv2'] = args;
  console.log(JSON.stringify(planSwitchControlSession({ scope, transport }), null, 2));
} else if (cmd === 'diff') {
  const [ciscoCsv = '', arubaCsv = ''] = args;
  const parseList = (s) => s.split(',').map((v) => Number(v.trim())).filter((n) => Number.isInteger(n) && n > 0);
  console.log(JSON.stringify(diffAllowedVlans(parseList(ciscoCsv), parseList(arubaCsv)), null, 2));
} else {
  console.log('Usage:\n  node src/cli.js port <cisco|aruba> <iface> <vlan> [access|trunk]\n  node src/cli.js session <lan|remote> <sshv2|netconf>\n  node src/cli.js diff <ciscoVlansCsv> <arubaVlansCsv>');
}
