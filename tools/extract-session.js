/**
 * Extract session_id from PC WeChat mini program MMKV storage
 *
 * Reads the BYD Ocean mini program's local storage to find the cached session
 */
const fs = require('fs');
const path = require('path');

const MMKV_PATHS = [
    // Standard path for xwechat
    path.join(process.env.APPDATA, 'Tencent/xwechat/radium/Applet'),
    // Legacy path
    path.join(process.env.USERPROFILE, 'Documents/WeChat Files/Applet'),
];

const BYD_OCEAN_APPID = 'wxf62054ec313d6f53';

function findMMKVFile() {
    for (const basePath of MMKV_PATHS) {
        if (!fs.existsSync(basePath)) continue;

        // Find user directories (hash-named)
        const entries = fs.readdirSync(basePath);
        for (const entry of entries) {
            const mmkvPath = path.join(basePath, entry, 'local', BYD_OCEAN_APPID, 'mmkvadapterstorage', BYD_OCEAN_APPID);
            if (fs.existsSync(mmkvPath)) {
                return mmkvPath;
            }
        }

        // Also check packages path for the wxapkg
        const packagesPath = path.join(basePath, 'packages', BYD_OCEAN_APPID);
        if (fs.existsSync(packagesPath)) {
            console.log(`[*] Found wxapkg packages at: ${packagesPath}`);
        }
    }
    return null;
}

function extractSessionFromMMKV(filePath) {
    const data = fs.readFileSync(filePath);

    // MMKV is a binary format, but session data is stored as readable strings
    // Search for session_id pattern in the binary data
    const str = data.toString('utf8', 0, data.length);

    // Try to find JSON-like session data
    const patterns = [
        /session_id["\s:]+([a-zA-Z0-9_\-]+)/g,
        /"session_id":"([^"]+)"/g,
        /session_id=([a-zA-Z0-9_\-]+)/g,
    ];

    const sessions = new Set();
    for (const pattern of patterns) {
        let match;
        while ((match = pattern.exec(str)) !== null) {
            sessions.add(match[1]);
        }
    }

    // Also try to find expired_timestamp
    const timestampMatch = str.match(/expired_timestamp["\s:]+(\d+)/);

    return {
        sessions: [...sessions],
        expiredTimestamp: timestampMatch ? parseInt(timestampMatch[1]) : null,
    };
}

function main() {
    console.log('=== BYD Ocean Session Extractor ===\n');

    const mmkvFile = findMMKVFile();
    if (!mmkvFile) {
        console.log('[-] MMKV storage file not found.');
        console.log('[*] Make sure you have opened BYD Ocean mini program in PC WeChat.');
        console.log('[*] Searched paths:');
        MMKV_PATHS.forEach(p => console.log(`    ${p}`));
        process.exit(1);
    }

    console.log(`[+] Found MMKV file: ${mmkvFile}`);
    console.log('');

    const result = extractSessionFromMMKV(mmkvFile);

    if (result.sessions.length > 0) {
        console.log('[+] Found session_id(s):');
        result.sessions.forEach(s => console.log(`    ${s}`));
        if (result.expiredTimestamp) {
            const expDate = new Date(result.expiredTimestamp * 1000);
            const now = new Date();
            console.log(`\n[*] Session expires: ${expDate.toLocaleString('zh-CN')}`);
            if (expDate > now) {
                console.log(`[+] Session is VALID (expires in ${Math.round((expDate - now) / 3600000)} hours)`);
            } else {
                console.log(`[-] Session is EXPIRED. Please open the mini program to refresh.`);
            }
        }
        console.log(`\nUsage: node sign.js ${result.sessions[0]}`);
    } else {
        console.log('[-] No session_id found in MMKV storage.');
        console.log('[*] Try opening BYD Ocean mini program in PC WeChat first,');
        console.log('    then run this script again.');
        console.log('');
        console.log('[*] Alternative: Use packet capture to get session_id.');
        console.log('    The session_id is in the encrypted request body of any API call.');
    }
}

main();
