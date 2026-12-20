// scripts/local-ca.mjs makes the certificates with which a phone opens the demo server over https. iOS accepts a server
// certificate only from a real CA (basicConstraints CA:TRUE), with subjectAltName, extendedKeyUsage serverAuth and a
// validity of at most 825 days. A second run keeps the CA, so that a phone keeps trusting it, and makes the server
// certificate again when its names are not those of this machine.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const script = path.join(import.meta.dirname, '../../scripts/local-ca.mjs');
const run = (dir: string, ...args: string[]) => execFileSync(process.execPath, [script, '--dir', dir, ...args], {encoding: 'utf8'});
const openssl = (...args: string[]) => execFileSync('openssl', args, {encoding: 'utf8'});
const days = (file: string) => {
    const dates = openssl('x509', '-in', file, '-noout', '-startdate', '-enddate');
    const [start, end] = [...dates.matchAll(/=(.+)/g)].map(m => Date.parse(m[1]));
    return (end - start) / 86400000;
};

test('local-ca makes a CA and a server certificate that iOS accepts, and keeps the CA on a second run', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'local-ca-'));
    try {
        const first = run(dir);
        assert.match(first, /\(new: install it on each phone\)/);
        const ca = path.join(dir, 'ca.crt'), server = path.join(dir, 'server.crt');
        assert.match(openssl('verify', '-CAfile', ca, server), /OK/);
        assert.match(openssl('x509', '-in', ca, '-noout', '-ext', 'basicConstraints'), /CA:TRUE/);
        const text = openssl('x509', '-in', server, '-noout', '-ext', 'subjectAltName,extendedKeyUsage,basicConstraints');
        assert.match(text, /DNS:localhost/);
        assert.match(text, /IP Address:127\.0\.0\.1/);
        assert.match(text, /\.local/);
        assert.match(text, /TLS Web Server Authentication/);
        assert.match(text, /CA:FALSE/);
        assert.ok(days(server) <= 825 && days(ca) <= 825, `validity ${days(server)} and ${days(ca)} days`);
        assert.match(readFileSync(path.join(dir, 'ca.mobileconfig'), 'utf8'), /com\.apple\.security\.root/);

        // A second run changes nothing.
        const caBefore = readFileSync(ca, 'utf8'), serverBefore = readFileSync(server, 'utf8');
        assert.match(run(dir), /ca\.crt \(kept\)[\s\S]*server\.crt \(kept\)/);
        assert.equal(readFileSync(ca, 'utf8'), caBefore);
        assert.equal(readFileSync(server, 'utf8'), serverBefore);

        // A server certificate for other names (as after a change of the address on the network) is made again,
        // signed by the same CA.
        writeFileSync(path.join(dir, 'other.ext'), 'subjectAltName=DNS:other.local\n');
        openssl('req', '-new', '-key', path.join(dir, 'server.key'), '-subj', '/CN=other', '-out', path.join(dir, 'other.csr'));
        openssl('x509', '-req', '-in', path.join(dir, 'other.csr'), '-CA', ca, '-CAkey', path.join(dir, 'ca.key'), '-CAcreateserial',
            '-days', '10', '-extfile', path.join(dir, 'other.ext'), '-out', server);
        assert.match(run(dir), /ca\.crt \(kept\)[\s\S]*server\.crt \(new\)/);
        assert.equal(readFileSync(ca, 'utf8'), caBefore);
        assert.match(openssl('verify', '-CAfile', ca, server), /OK/);
        assert.match(openssl('x509', '-in', server, '-noout', '-ext', 'subjectAltName'), /DNS:localhost/);
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
});

test('local-ca refuses a folder inside the repository', () => {
    const result = spawnSync(process.execPath, [script, '--dir', path.join(import.meta.dirname, 'local-ca-out')], {encoding: 'utf8'});
    assert.equal(result.status, 1);
    assert.match(result.stderr, /\[map-jr-gl\] local-ca: .* is inside the repository/);
});
