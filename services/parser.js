async function parsePage({ url, titleSelector, contentSelector }) {
    const address = new URL(url);
    if (!["http:", "https:"].includes(address.protocol)) {
        throw new Error("请输入 HTTP 或 HTTPS 网页地址");
    }

    let response;
    try {
        response = await axios.get(address.href, {
            timeout: 15000,
            maxContentLength: 5 * 1024 * 1024,
            responseType: "arraybuffer",
            headers: {
                Accept: "text/html,application/xhtml+xml",
                "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
                "User-Agent": "NovelManager/1.0 (authorized content importer)",
            },
            validateStatus: () => true,
        });
    } catch {
        throw new Error("无法连接目标网站，请检查地址和网络连接。");
    }

    const status = response.status;
    if (status === 403) {
        throw new Error(
            "目标网站拒绝了此次访问（HTTP 403），未获取到正文。请改用已获授权的本地导出文件或“导入文本”。",
        );
    }
    if (status === 401) {
        throw new Error("目标网站要求身份验证（HTTP 401），请使用获准取得的文本进行导入。");
    }
    if (status === 404) throw new Error("网页不存在（HTTP 404），请检查地址。");
    if (status === 429) throw new Error("目标网站请求过于频繁（HTTP 429），请稍后再试。");
    if (status < 200 || status >= 300) {
        throw new Error(`目标网站返回 HTTP ${status}，未导入正文。`);
    }

    const rawBuffer = Buffer.from(response.data);
    const contentType = String(response.headers["content-type"] || "");
    const charsetMatch = contentType.match(/charset=([^\s;]+)/i);
    const encoding = (charsetMatch?.[1] || "utf-8").toLowerCase();
    const html = new TextDecoder(encoding.includes("gb") ? "gb18030" : "utf-8", {
        fatal: false,
    }).decode(rawBuffer);

    const $ = cheerio.load(html);
    $("script, style, noscript, nav, header, footer, iframe").remove();

    const title =
        $(titleSelector || "h1")
            .first()
            .text()
            .trim() ||
        $("title").text().trim() ||
        "网页章节";

    const content = contentSelector ? $(contentSelector).first() : findContent($);
    if (!content || !content.length) {
        throw new Error("未能自动识别正文，请填写正文 CSS 选择器");
    }

    content.find("br").replaceWith("\n");
    content.find("p, li").each((_, el) => {
        $(el).append("\n");
    });

    const text = content
        .text()
        .replace(/\n[ \t]+/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

    if (!text) throw new Error("正文为空，请检查选择器");
    return { title: title.slice(0, 200), content: text, source: address.href };
}
