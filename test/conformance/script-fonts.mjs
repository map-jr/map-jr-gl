// The fonts for Arabic and CJK text of the server-vs-map suite (#3315), so that the scores of those fixtures test the
// drawing of the script. Each file is a slice of a Noto Sans package of @fontsource (OFL-1.1) at the version below. The
// slices are the smallest set that covers the Arabic, Han, kana and Hangul characters of the style.json files of the
// render tests and of the GeoJSON files that they name (`local://`), and the vertical forms of CJK punctuation
// (U+FE10-FE1F, U+FE30-FE4F) that the shaper makes: Arabic, Simplified Chinese (which also has the kana and the
// punctuation), two slices of Korean and two of Japanese (the vertical forms and U+301F). The fonts have no glyph for
// U+FE1A-FE1F. A file is downloaded once into .cache/render-server-fonts/woff (from jsDelivr or unpkg) and checked
// against its SHA-256; the files stay in the cache and are never committed or built into the library. They are used by
// this suite only.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
export const cacheDir = path.join(root, '.cache/render-server-fonts/woff');
export const version = '5.3.0';
/** [package, slice, sha256 of the .woff file]. */
export const slices = [
    ['noto-sans-arabic', 'arabic-400-normal', '6d47c7e4dfc76e221d078945ef2bbf47b047f1b316cf87c7663086639814c763'],
    ['noto-sans-sc', '6-400-normal', 'a6a1d2628a1225fc218496c3f7705179085c526559dd8de995d9a53d5d047d6a'],
    ['noto-sans-sc', '22-400-normal', '3b53ebd0ef6c34afab90df0af1a656eef72cb4fa70ad183655ede0c0e23432ae'],
    ['noto-sans-sc', '27-400-normal', '46d561e59bc2daf8471ef2097321f97105d107c854245e5b6d02527235cde75c'],
    ['noto-sans-sc', '31-400-normal', '2a5f87336e24a005383c285881cb7a84d1c2211637da11327c32919996a451f1'],
    ['noto-sans-sc', '33-400-normal', 'b37d8e4ee9d81e26866fb4eea262db0f115c1c15fb87996a5c6c68f8daa5e6f0'],
    ['noto-sans-sc', '34-400-normal', 'ac91ba6fcd1e0a75373993c9477f4e43be5139b7acd42d2929169ab6793ee500'],
    ['noto-sans-sc', '35-400-normal', 'f8cb90f3d93f5822600a26f540fbbcb2b0db4a69ae6bbddd7ddac1ce6136fa56'],
    ['noto-sans-sc', '36-400-normal', '896b69daefd4077ea2add4e97ff49f818cf5f439875fe61b811df4275ec25bac'],
    ['noto-sans-sc', '37-400-normal', '52b0a0d13900bb6581db215680f47186fdcb3ae9175f358f61a14aa0a7741d3d'],
    ['noto-sans-sc', '39-400-normal', 'daa32a3d5a3265011e5f7fb18a75364cf8315b4cddd8f5a0ae375da98a20cb90'],
    ['noto-sans-sc', '43-400-normal', '89cf7d34eb3b94d5281be14e015d9bc9f13446ce471afd539aed512ff9303dbf'],
    ['noto-sans-sc', '45-400-normal', 'e7fcc481d993b233cb3b395df56539cc39b6d6c9df4d86aac9b599e883efb0bc'],
    ['noto-sans-sc', '46-400-normal', '0e6e09e5cc50f79a075c43dbdb2e6deb847f597a8121452d59266d1130d318d3'],
    ['noto-sans-sc', '49-400-normal', '38e6c45e865153faff6c553821def247e2ee2ff93c5f912e703cae43b2cf211d'],
    ['noto-sans-sc', '50-400-normal', '720785c7b3f8d43aa4310f4c86dd7dc8515369bc8dd23ffdc9ce483f2a58cf8b'],
    ['noto-sans-sc', '51-400-normal', 'dec02adaf955fce68a04382e2cb53f4047285442edde6cfbf14376e099422137'],
    ['noto-sans-sc', '55-400-normal', '515e4b2903291178b22f501944ab3a0b4756cace898dcc39f6b3420b91c7abea'],
    ['noto-sans-sc', '60-400-normal', '566b2311850e6c2d8a29c83c4a51a4f4adc88c358ff4dd620e57ed2f9ad7d065'],
    ['noto-sans-sc', '61-400-normal', 'eafdea5b1cb32e2ba7980d82515fadbca0846a845631c77a3c953c4c3d3d6404'],
    ['noto-sans-sc', '65-400-normal', '44b1d277a9eeb16aa503dab40e4e6d227e8e2c2870a431d7e03f7897907eaec4'],
    ['noto-sans-sc', '68-400-normal', '5c932e026a6f45bc6fc9cdaae8517fbf8244ddc2600c07ea91fb6c89d89b35de'],
    ['noto-sans-sc', '69-400-normal', 'b329e2976e6f9b9ca0e76841fcb7a479c2fb171f01d99144eae9d544b2676e98'],
    ['noto-sans-sc', '70-400-normal', '3f15be257f77a3e50bd2dbdd2c630a6c3341b41a104e6bab18f2a01b8c7415df'],
    ['noto-sans-sc', '72-400-normal', '825a150c672ce7b3daf7ef446aaabf787b81f2fd87193de266f76b35e56474c7'],
    ['noto-sans-sc', '73-400-normal', '9951c2b6979c5e4b4ea8221ec53e5bcf97756767241e22db57fbaa87467680eb'],
    ['noto-sans-sc', '75-400-normal', 'a17e9d57c48574f3f0ff9bb6cb14a019f8a1fa0d159b6346a99c00e1819a595b'],
    ['noto-sans-sc', '78-400-normal', '2ac9a6f1f670654d96707dff37dd31f4d1148441cc422b09e1b91a77cec6e41a'],
    ['noto-sans-sc', '79-400-normal', '16fda7d6a4c8c63c960261b667bfaa17a279211b3b52ef7b537ba026d1f2c071'],
    ['noto-sans-sc', '80-400-normal', '1fd6392cd71792b84ae9147cd54ace682afa7195878cecea471f254a9154e382'],
    ['noto-sans-sc', '83-400-normal', '7cf41d4bead07c90649af504e72b2108286f63b85aebd1226c6b699bfa66199d'],
    ['noto-sans-sc', '86-400-normal', 'bbe46367553ec22f2beab5077025912b53cb2fefcc60b648064259b91835d1a1'],
    ['noto-sans-sc', '100-400-normal', '57dcc05ab4b388d0a3c693cf61a19ce08972d8a7129f3967408f9703ab815cd3'],
    ['noto-sans-sc', '101-400-normal', '68ad963cf2e4bd2c16c6ee33e9f9130c43847f8996044b46eac5d476083b114a'],
    ['noto-sans-sc', '102-400-normal', 'a4d6e2f89d59145fb43ae0279fddb437d70c3a9eaf6cb04af545ccc394c94012'],
    ['noto-sans-sc', '103-400-normal', 'b66d32a2de6d118b3c707fc6d08aa453ca7bcde995d1b76bb9f19b3ab087b07c'],
    ['noto-sans-sc', '104-400-normal', '4fe56f6c1951cf183fc936128c59b0b1e732536117ed54d112a743505ecf6aff'],
    ['noto-sans-sc', '105-400-normal', '0a0939a5e55bb0af5caadd11bc875a44e9055065ea958db82b28e8e57cc47deb'],
    ['noto-sans-sc', '106-400-normal', 'f11f922a6f550989fc371488db8175b7830330d138c409e44072bdbbc4981f3e'],
    ['noto-sans-sc', '107-400-normal', '32d7291a763e3015b4517c15b71ee0b2e4950f14625ed91a225d5a58f26ac76a'],
    ['noto-sans-sc', '108-400-normal', 'd95be08ef541b98123aecc184886d14be0d539e39607625a519abbd7a0ca9b89'],
    ['noto-sans-sc', '109-400-normal', 'ab76d0957743b9cd414d51ff810770dad687e2d9f41623278bee0aa9d2fa2d42'],
    ['noto-sans-sc', '110-400-normal', '60a11ee4207bd6b3fd81459484cf03a16db3afa24d8896ffd31871117c096033'],
    ['noto-sans-sc', '111-400-normal', '210c6d76dda7bbf4c35e3a9421517c2ced5ee7a341f9a007f7bbdabb1b13a468'],
    ['noto-sans-sc', '112-400-normal', 'b85cc0a9dc173343b6e169e19b16277558d6cceb4fcedf8d9f96310d23b6525c'],
    ['noto-sans-sc', '113-400-normal', 'b6d7a85e02c538fce38c240ee401abb15290a8ce4caf4693d8d2ca9308177a36'],
    ['noto-sans-sc', '114-400-normal', '232fe2ec7e4b69e53a4c05d0497b3d88d311c8ac7d1a4b6ffb7afb137fdc3e1c'],
    ['noto-sans-sc', '115-400-normal', '8a4184fd85543f58ee4a4a5fd5c4dd3c9efd960cc68abd30a47def747e4bbba6'],
    ['noto-sans-sc', '116-400-normal', '0cd60405bbf8ee95c08f9547a8f65483ff4b16dd8b48483c667b27f525bb6870'],
    ['noto-sans-sc', '117-400-normal', 'eedb64e04402a12db5cc8f65112cf64d39bc1a4d9f6a1709e030839c60594e1a'],
    ['noto-sans-sc', '118-400-normal', 'd6637e69dd43afcab6cd6411b912b1c35e5c3cb07e04d4d38891ba92fe9e4e52'],
    ['noto-sans-sc', '119-400-normal', '7a1a3c9056dc0a2a13126ada00b77c91087e085b74e938b22ea5485266b8d480'],
    ['noto-sans-kr', '118-400-normal', '5288eef6b7b33de1be8c0d055b3e18b167fcfb6d295c34497ce85775bc6abe74'],
    ['noto-sans-kr', '119-400-normal', '31922caa5a850fe4d6f5e5db2374bb0832c0305d85b05cc5261d2f6cf6da5512'],
    ['noto-sans-jp', '3-400-normal', 'a5fedf1adc312453e328b2409a43db204e627d086991897a8fe6e0d99d71aaf8'],
    ['noto-sans-jp', '60-400-normal', '450ff4625ad6ac5db8a43ba1f6bbc35cea02dbddb60dbd6cd14d60f1ae330719']

];

/**
 * Returns the paths of the .woff files of `slices`, downloading each missing one first. A file that cannot be fetched or
 * whose SHA-256 differs stops the run with a message: scores made without it would not be the same on every machine.
 */
export function ensureScriptFonts() {
    mkdirSync(cacheDir, {recursive: true});
    const cdns = ['https://cdn.jsdelivr.net/npm', 'https://unpkg.com'];
    return slices.map(([name, slice, sha256]) => {
        const file = path.join(cacheDir, `${name}-${slice}.woff`);
        if (existsSync(file) && createHash('sha256').update(readFileSync(file)).digest('hex') === sha256) return file;
        const partial = file + '.partial', errors = [];
        let done = false;
        // One failed download stopped the render job of CI when the cache of the job was empty (#3590), so each file is
        // tried from two CDNs that serve the same npm package, in four rounds with a growing pause. The CDN that answered
        // last is tried first.
        for (let round = 0; round < 4 && !done; round++) {
            if (round) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000 * 2 ** (round - 1));
            for (const cdn of [...cdns]) {
                try {
                    execFileSync('curl', ['-sfL', '--retry', '2', '--retry-all-errors', '--connect-timeout', '20', '--max-time', '120', '-o', partial, `${cdn}/@fontsource/${name}@${version}/files/${name}-${slice}.woff`], {stdio: ['ignore', 'ignore', 'pipe']});
                    const got = createHash('sha256').update(readFileSync(partial)).digest('hex');
                    if (got !== sha256) throw new Error(`the download from ${cdn} has the SHA-256 ${got}, not ${sha256}`);
                    renameSync(partial, file);
                    if (cdn !== cdns[0]) cdns.reverse();
                    done = true;
                    break;
                } catch (e) {
                    errors.push(e.message.split('\n')[0]);
                } finally {
                    rmSync(partial, {force: true});
                }
            }
        }
        if (!done) {
            console.error(`[render-server] Could not get ${name}-${slice}.woff of @fontsource/${name} ${version} after ${errors.length} tries (${errors.at(-1)}). The run needs it, so that the scores of Arabic and CJK text are the same on every machine.`);
            process.exit(1);
        }
        return file;
    });
}
