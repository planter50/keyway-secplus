// Nine units of six lessons.
export const UNITS = [
  ['The foundations', ['cia', 'controls', 'ztp', 'change', 'sym', 'hash']],
  ['Trust, attackers and ways in', ['pki', 'cryptouse', 'actors', 'intel', 'vecmsg', 'vecother']],
  ['Weaknesses and attacks', ['surface', 'flaws', 'malware', 'netatk', 'social', 'creds']],
  ['AI, cloud and networks', ['ai', 'cloud', 'archm', 'ot', 'zones', 'remote']],
  ['Data and staying up', ['ztarch', 'datat', 'dataprot', 'avail', 'backup', 'cont']],
  ['Defenses', ['firewall', 'ids', 'mail', 'endpoint', 'mobile', 'decoy']],
  ['See it and fix it', ['assets', 'scan', 'prior', 'siem', 'logs', 'auto']],
  ['Identity and incidents', ['idlife', 'sso', 'mfa', 'pam', 'irproc', 'forens']],
  ['Running the program', ['gov', 'risk', 'vendor', 'comply', 'audit', 'aware']],
];
const SHORT = { cia: 'CIA and AAA', controls: 'Security controls', ztp: 'Least privilege, zero trust', change: 'Change management', sym: 'Encryption and keys', hash: 'Hashes and signatures', pki: 'Certificates and PKI', cryptouse: 'Where crypto is used', actors: 'Threat actors', intel: 'Threat intel and CVEs', vecmsg: 'Messages, files, browsers', vecother: 'Suppliers, devices, people', surface: 'Attack surface', flaws: 'Software flaws', malware: 'Malware', netatk: 'Network and physical attacks', social: 'Social engineering', creds: 'Password and login attacks', ai: 'AI threats', cloud: 'Cloud models', archm: 'Architecture models', ot: 'OT, IoT and embedded', zones: 'Zones and placement', remote: 'Remote access', ztarch: 'Zero trust in practice', datat: 'Data types and roles', dataprot: 'Protecting data', avail: 'High availability', backup: 'Backups and recovery', cont: 'Continuity and testing', firewall: 'Firewalls and rules', ids: 'IDS, web filter, NAC', mail: 'Email security and DLP', endpoint: 'Hardening and EDR', mobile: 'Mobile and wireless', decoy: 'Decoys and app security', assets: 'Asset management', scan: 'Finding weaknesses', prior: 'Rating and fixing', siem: 'Monitoring and SIEM', logs: 'Logs and data sources', auto: 'Automation and AI', idlife: 'Accounts and access', sso: 'Federation and SSO', mfa: 'MFA, passkeys, passwords', pam: 'Privileged access', irproc: 'Incident response', forens: 'Forensics', gov: 'Policies and governance', risk: 'Risk management', vendor: 'Third-party risk', comply: 'Compliance and privacy', audit: 'Audits and pen tests', aware: 'Security awareness' };
export const TOPICS = UNITS.flatMap(([unit, ids], u) => ids.map((id, i) => ({ id, unit, u, i, well: `${u + 1}.${i + 1}`, name: SHORT[id] })));
export const topicName = id => SHORT[id] || id;
export const N = TOPICS.length;
// Question counts for a 90-question exam, in the proportions of SY0-801
export const DOMAINS = {
  gc: { name: 'General security concepts', n: 14, mid: .16, old: .12 },
  tv: { name: 'Threats, vulnerabilities, attacks', n: 22, mid: .24, old: .22 },
  ar: { name: 'Security architecture', n: 17, mid: .19, old: .18 },
  op: { name: 'Security operations', n: 24, mid: .27, old: .28 },
  pm: { name: 'Program management', n: 13, mid: .14, old: .20 },
};
const OF = { gc: 'cia controls ztp change sym hash pki cryptouse', tv: 'actors intel vecmsg vecother surface flaws malware netatk social creds ai', ar: 'cloud archm ot zones remote ztarch datat dataprot avail backup cont', op: 'firewall ids mail endpoint mobile decoy assets scan prior siem logs auto idlife sso mfa pam irproc forens', pm: 'gov risk vendor comply audit aware' };
export const domOf = t => Object.keys(OF).find(d => OF[d].split(' ').includes(t)) || 'gc';
