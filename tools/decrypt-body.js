/**
 * Decrypt BYD Ocean captured request/response bodies
 *
 * Usage: node decrypt-body.js <base64_encrypted_text>
 *
 * Paste the encrypted request body or response body from packet capture
 */
const crypto = require('crypto');

const CONFIG = {
    aes_key: '3993014457161851',
    aes_iv: 'PDVcDRWMrBlLHTqh',
};

function aesDecrypt(ciphertext) {
    const key = Buffer.from(CONFIG.aes_key, 'utf8');
    const iv = Buffer.from(CONFIG.aes_iv, 'utf8');
    const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
    let decrypted = decipher.update(ciphertext, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return JSON.parse(decrypted);
}

const input = process.argv[2];
if (!input) {
    console.log('Usage: node tools/decrypt-body.js <base64_encrypted_text>');
    console.log('');
    console.log('Paste the encrypted request body or response body from packet capture.');
    console.log('Example: node tools/decrypt-body.js "OdoPW/y2+SfjvPb0..."');
    process.exit(1);
}

try {
    const result = aesDecrypt(input);
    console.log(JSON.stringify(result, null, 2));
} catch (err) {
    console.error('Decryption failed:', err.message);
    console.error('');
    console.error('This could mean:');
    console.error('  - The text was truncated (copy the complete base64 string)');
    console.error('  - This is not from BYD Ocean mini program');
    process.exit(1);
}
