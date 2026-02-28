/**
 * BYD Ocean + Dynasty Auto Sign-in (定时签到主脚本)
 *
 * Usage:
 *   node auto-sign.js                    # 使用 session.json 中保存的 session
 *   node auto-sign.js --save <session>   # 保存新的 session_id
 *
 * 配合 Windows 任务计划程序，每天自动执行
 */
const crypto = require('crypto');
const https = require('https');
const fs = require('fs');
const path = require('path');

// ============ Config ============
const OCEAN_CONFIG = {
    name: 'BYD Ocean (海洋)',
    aes_key: '3993014457161851',
    aes_iv: 'PDVcDRWMrBlLHTqh',
    appKey: 'hyMinaApi',
    appSecret: 'Kfl%BOk6C5PwARw8',
    domain: 'mina.bydoceanauto.com',
    signInPath: '/?s=ForCommonUcSrv.forward&serviceDir=activity/sign/signIn',
    referer: 'https://servicewechat.com/wxf62054ec313d6f53/131/page-frame.html',
};

// Dynasty config placeholder - needs extraction from Dynasty mini program
// const DYNASTY_CONFIG = { ... };

const SESSION_FILE = path.join(__dirname, 'session.json');
const LOG_FILE = path.join(__dirname, 'sign.log');

// ============ Crypto ============
function aesEncrypt(config, data) {
    const key = Buffer.from(config.aes_key, 'utf8');
    const iv = Buffer.from(config.aes_iv, 'utf8');
    const cipher = crypto.createCipheriv('aes-128-cbc', key, iv);
    return cipher.update(JSON.stringify(data), 'utf8', 'base64') + cipher.final('base64');
}

function aesDecrypt(config, ciphertext) {
    const key = Buffer.from(config.aes_key, 'utf8');
    const iv = Buffer.from(config.aes_iv, 'utf8');
    const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
    return JSON.parse(decipher.update(ciphertext, 'base64', 'utf8') + decipher.final('utf8'));
}

function generateHeaders(config) {
    const chars = 'ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678';
    const nonce = Array.from({ length: 16 }, () => chars[Math.random() * chars.length | 0]).join('');
    const curtime = Math.floor(Date.now() / 1000).toString();
    const checksum = crypto.createHash('sha256')
        .update(config.appSecret + nonce + curtime).digest('hex');

    return {
        'Appkey': config.appKey,
        'Nonce': nonce,
        'Curtime': curtime,
        'Checksum': checksum,
        'Content-Type': 'application/json',
        'x-clienttraceid': `mina-${crypto.randomUUID()}`,
        'Referer': config.referer,
    };
}

// ============ API ============
function request(config, apiPath, data) {
    return new Promise((resolve, reject) => {
        const body = aesEncrypt(config, data);
        const headers = generateHeaders(config);

        const req = https.request({
            hostname: config.domain,
            path: apiPath,
            method: 'POST',
            headers: { ...headers, 'Content-Length': Buffer.byteLength(body) },
        }, res => {
            let raw = '';
            res.on('data', c => raw += c);
            res.on('end', () => {
                try { resolve(aesDecrypt(config, raw)); }
                catch (e) { reject(new Error(`Decrypt failed: ${e.message}`)); }
            });
        });

        req.on('error', reject);
        req.setTimeout(15000, () => { req.destroy(); reject(new Error('Request timeout')); });
        req.write(body);
        req.end();
    });
}

// ============ Session Management ============
function loadSessions() {
    try {
        return JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
    } catch {
        return {};
    }
}

function saveSessions(sessions) {
    fs.writeFileSync(SESSION_FILE, JSON.stringify(sessions, null, 2), 'utf8');
}

// ============ Logging ============
function log(msg) {
    const timestamp = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
    const line = `[${timestamp}] ${msg}`;
    console.log(line);
    try {
        fs.appendFileSync(LOG_FILE, line + '\n');
    } catch {}
}

// ============ Sign In ============
async function signIn(config, sessionId) {
    log(`${config.name}: Signing in...`);

    try {
        const result = await request(config, config.signInPath, {
            session_id: sessionId,
            app_version: '460',
            app_client: 'mina',
        });

        if (result.ret === 200) {
            const d = result.data;
            if (d.duplicate) {
                log(`${config.name}: Already signed in. Streak: ${d.durationDays} days`);
            } else {
                log(`${config.name}: Sign-in SUCCESS! Streak: ${d.durationDays} days, +${d.integral} points`);
            }
            return { success: true, duplicate: d.duplicate, days: d.durationDays, points: d.integral };
        } else {
            log(`${config.name}: FAILED - ret=${result.ret}, msg=${result.msg}`);
            if (result.ret === 401 || result.ret === 21008) {
                log(`${config.name}: Session expired! Please refresh session_id.`);
            }
            return { success: false, error: result.msg, ret: result.ret };
        }
    } catch (err) {
        log(`${config.name}: ERROR - ${err.message}`);
        return { success: false, error: err.message };
    }
}

// ============ Main ============
async function main() {
    const args = process.argv.slice(2);

    // Save session mode
    if (args[0] === '--save') {
        const sessionId = args[1];
        const brand = args[2] || 'ocean';
        if (!sessionId) {
            console.log('Usage: node auto-sign.js --save <session_id> [ocean|dynasty]');
            process.exit(1);
        }
        const sessions = loadSessions();
        sessions[brand] = { session_id: sessionId, updated: new Date().toISOString() };
        saveSessions(sessions);
        log(`Session saved for ${brand}: ${sessionId.substring(0, 10)}...`);
        return;
    }

    // Sign-in mode
    log('========== BYD Auto Sign-in ==========');

    const sessions = loadSessions();
    const results = [];

    // Ocean sign-in
    if (sessions.ocean?.session_id) {
        const r = await signIn(OCEAN_CONFIG, sessions.ocean.session_id);
        results.push({ brand: 'Ocean', ...r });
    } else {
        log('Ocean: No session_id configured. Run: node auto-sign.js --save <session_id> ocean');
    }

    // Dynasty sign-in (when config is available)
    // if (sessions.dynasty?.session_id) {
    //     const r = await signIn(DYNASTY_CONFIG, sessions.dynasty.session_id);
    //     results.push({ brand: 'Dynasty', ...r });
    // }

    // Summary
    log('---------- Summary ----------');
    for (const r of results) {
        if (r.success) {
            log(`${r.brand}: ${r.duplicate ? 'Already signed' : 'Signed!'} | Streak: ${r.days} days | Points: +${r.points}`);
        } else {
            log(`${r.brand}: FAILED (${r.error})`);
        }
    }
    log('=============================');
}

main().catch(err => {
    log(`Fatal error: ${err.message}`);
    process.exit(1);
});
