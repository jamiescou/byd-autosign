/**
 * BYD Ocean Mini Program API Configuration
 *
 * Extracted from decompiled mini program source code
 * AppID: wxf62054ec313d6f53
 */
module.exports = {
    // AES-128-CBC encryption parameters
    aes_key: '3993014457161851',
    aes_iv: 'PDVcDRWMrBlLHTqh',

    // API authentication (NetEase Yunxin-style CheckSum)
    // Checksum = SHA256(appSecret + nonce + curtime)
    appKey: 'hyMinaApi',
    appSecret: 'Kfl%BOk6C5PwARw8',

    // API domain
    domain: 'https://mina.bydoceanauto.com',

    // API endpoints
    endpoints: {
        decryptCode: '/?service=mina.decryptCode',
        signIn: '/?s=ForCommonUcSrv.forward&serviceDir=activity/sign/signIn',
        getSignCalendar: '/?s=ForCommonUcSrv.forward&serviceDir=activity/sign/getSignCalendar',
        getCardList: '/?s=ForCommonUcSrv.forward&serviceDir=activity/sign/getCardList',
    },

    // WeChat mini program info
    wxAppId: 'wxf62054ec313d6f53',
    referer: 'https://servicewechat.com/wxf62054ec313d6f53/131/page-frame.html',
};
