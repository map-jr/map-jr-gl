// Creates a local certificate authority and a server certificate, so that a phone on the same network opens the demo
// server of this Mac over https (see "Opening the demo on a phone over https" in docs/development.md). Safari on iOS 27
// runs JavaScript without the JIT on an http page whose address is not localhost (#3069), so a phone measures over https.
//
// Usage: node scripts/local-ca.mjs [--dir <folder>] [--force-ca] [--port <http port>]
// The files go to ~/.map-jr-dev-ca/ (or MAP_JR_DEV_CA, or --dir), outside the repository:
//   ca.key, ca.crt        the authority. The key stays in this folder; only ca.crt goes to a phone.
//   ca.mobileconfig       ca.crt as a configuration profile, which Safari on iOS offers to install
//   server.key, server.crt  the certificate of the demo server, signed by ca.key
// An existing authority is kept, so that a phone keeps trusting it; --force-ca makes a new one, which each phone must
// install again. The server certificate is made again when the names of this Mac (its addresses on the network and its
// .local name) change, or when it expires within 30 days. The script needs `openssl` (macOS has it).
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync, rmSync} from 'node:fs';
import {networkInterfaces, homedir, hostname} from 'node:os';
import {randomUUID} from 'node:crypto';
import path from 'node:path';

const args = process.argv.slice(2);
const option = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const dir = path.resolve(option('--dir') ?? process.env.MAP_JR_DEV_CA ?? path.join(homedir(), '.map-jr-dev-ca'));
const port = +(option('--port') ?? process.env.PORT ?? 8080), httpsPort = +(process.env.HTTPS_PORT ?? 8443);
const repo = path.dirname(import.meta.dirname);
if (dir === repo || dir.startsWith(repo + path.sep)) {
    console.error(`[map-jr-gl] local-ca: ${dir} is inside the repository. Give a folder outside it with --dir, so that no key is committed.`);
    process.exit(1);
}

const openssl = (...a) => execFileSync('openssl', a, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
const file = name => path.join(dir, name);
mkdirSync(dir, {recursive: true, mode: 0o700});

/** The IPv4 addresses of this machine on a network, without the loopback and link-local ones. */
function lanAddresses() {
    return Object.values(networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map(a => a.address);
}

// The .local name: on macOS the name that Bonjour announces (scutil), elsewhere the host name.
let local = hostname().replace(/\.local$/, '');
try { local = execFileSync('scutil', ['--get', 'LocalHostName'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim() || local; } catch {}
const ips = ['127.0.0.1', ...lanAddresses()], dns = ['localhost', `${local}.local`];
const names = [...dns.map(d => `DNS:${d}`), ...ips.map(ip => `IP:${ip}`)];

// The authority: a CA certificate (basicConstraints CA:TRUE) of 824 days. iOS accepts at most 825 days, and openssl reads the clock
// once for notBefore and once for notAfter, so a second can pass between them and `-days 825` can give 825 days and 1 second.
const freshCa = !existsSync(file('ca.key')) || !existsSync(file('ca.crt')) || args.includes('--force-ca');
if (freshCa) {
    openssl('genrsa', '-out', file('ca.key'), '2048');
    chmodSync(file('ca.key'), 0o600);
    openssl('req', '-x509', '-new', '-key', file('ca.key'), '-sha256', '-days', '824', '-out', file('ca.crt'),
        '-subj', `/O=Map Jr. GL development/CN=Map Jr. GL development CA (${local})`,
        '-addext', 'basicConstraints=critical,CA:TRUE', '-addext', 'keyUsage=critical,keyCertSign,cRLSign', '-addext', 'subjectKeyIdentifier=hash');
    rmSync(file('server.crt'), {force: true});
}

// The profile for iOS: ca.crt as the payload of type com.apple.security.root.
const der = Buffer.from(readFileSync(file('ca.crt'), 'utf8').replace(/-----[^-]+-----|\s/g, ''), 'base64').toString('base64');
const profile = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>PayloadContent</key><array><dict>
<key>PayloadCertificateFileName</key><string>map-jr-dev-ca.cer</string>
<key>PayloadContent</key><data>${der}</data>
<key>PayloadDisplayName</key><string>Map Jr. GL development CA (${local})</string>
<key>PayloadIdentifier</key><string>org.map-jr.dev-ca.cert</string>
<key>PayloadType</key><string>com.apple.security.root</string>
<key>PayloadUUID</key><string>${randomUUID().toUpperCase()}</string>
<key>PayloadVersion</key><integer>1</integer>
</dict></array>
<key>PayloadDisplayName</key><string>Map Jr. GL development CA (${local})</string>
<key>PayloadIdentifier</key><string>org.map-jr.dev-ca</string>
<key>PayloadType</key><string>Configuration</string>
<key>PayloadUUID</key><string>${randomUUID().toUpperCase()}</string>
<key>PayloadVersion</key><integer>1</integer>
</dict></plist>
`;
if (freshCa || !existsSync(file('ca.mobileconfig'))) writeFileSync(file('ca.mobileconfig'), profile);

// The server certificate: renewed when its names differ from the current ones or when it expires within 30 days.
const wanted = [...names].sort().join(',');
let current = '';
try {
    const text = openssl('x509', '-in', file('server.crt'), '-noout', '-ext', 'subjectAltName');
    current = text.split('\n').slice(1).join(',').split(',').map(s => s.trim().replace('IP Address:', 'IP:')).filter(Boolean).sort().join(',');
    openssl('x509', '-in', file('server.crt'), '-noout', '-checkend', String(30 * 86400));
} catch { current = ''; }
const renewed = current !== wanted;
if (renewed) {
    openssl('genrsa', '-out', file('server.key'), '2048');
    chmodSync(file('server.key'), 0o600);
    openssl('req', '-new', '-key', file('server.key'), '-subj', `/O=Map Jr. GL development/CN=${local}.local`, '-out', file('server.csr'));
    writeFileSync(file('server.ext'), [
        'basicConstraints=critical,CA:FALSE', 'keyUsage=critical,digitalSignature,keyEncipherment', 'extendedKeyUsage=serverAuth',
        'subjectKeyIdentifier=hash', 'authorityKeyIdentifier=keyid', `subjectAltName=${names.join(',')}`, ''].join('\n'));
    // 824 days, not 825: iOS rejects more than 825 days, and the clock can tick between notBefore and notAfter (see above).
    openssl('x509', '-req', '-in', file('server.csr'), '-CA', file('ca.crt'), '-CAkey', file('ca.key'), '-CAcreateserial',
        '-sha256', '-days', '824', '-extfile', file('server.ext'), '-out', file('server.crt'));
    rmSync(file('server.csr'), {force: true});
    rmSync(file('server.ext'), {force: true});
}

const lan = lanAddresses()[0] ?? '<the address of this Mac>';
console.log(`Certificate authority: ${file('ca.crt')} (${freshCa ? 'new: install it on each phone' : 'kept'})
Server certificate:    ${file('server.crt')} (${renewed ? 'new' : 'kept'}) for ${names.join(', ')}

Start the demo with https:
  HTTPS_CERT=${file('server.crt')} HTTPS_KEY=${file('server.key')} pnpm demo
It serves http on port ${port} and https on port ${httpsPort} (PORT and HTTPS_PORT change them), and the CA certificate at
http://${lan}:${port}/ca.crt and http://${lan}:${port}/ca.mobileconfig.

Install the CA once on each phone (the phone is on the same Wi-Fi as this Mac):
iPhone (Safari):
  1. Open http://${lan}:${port}/ca.mobileconfig and tap Allow. Safari says "Profile Downloaded".
  2. Settings > General > VPN & Device Management > "Map Jr. GL development CA (${local})" > Install.
  3. Settings > General > About > Certificate Trust Settings > turn on full trust for that CA.
Android (Chrome):
  1. Open http://${lan}:${port}/ca.crt; Chrome downloads the file.
  2. Settings > Security (or Security & privacy) > More security settings > Encryption & credentials >
     Install a certificate > CA certificate > Install anyway, and choose ca.crt.

Then open on the phone: https://${lan}:${httpsPort}/bench (or https://${local}.local:${httpsPort}/bench).
The results of /bench say "secure context: yes" when the page is https.`);
