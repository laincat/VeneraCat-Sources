/** @type {import('./_venera_.js')} */

const FOURKHD_DEFAULT_BASE_URL = "https://www.4khd.com";
const FOURKHD_DEFAULT_CATEGORY_ID = "4";
const FOURKHD_DEFAULT_PAGE_SIZE = 20;
const FOURKHD_COMMENT_PAGE_SIZE = 20;

const FOURKHD_CATEGORIES = [
    { id: "4", label: "Cosplay" },
    { id: "21", label: "Popular" },
    { id: "3", label: "Photo" },
    { id: "9", label: "Miscellaneous" },
    { id: "26", label: "Bare" },
];

const FOURKHD_LIST_FIELDS = [
    "id",
    "date",
    "modified",
    "slug",
    "link",
    "title",
    "categories",
    "views",
    "jetpack_featured_media_url",
    "comment_status",
].join(",");

const FOURKHD_DETAIL_FIELDS = [
    FOURKHD_LIST_FIELDS,
    "content",
    "excerpt",
].join(",");

function fourKhdHtmlToText(html) {
    if (!html) return "";

    const doc = new HtmlDocument(`<body>${html}</body>`);
    const body = doc.querySelector("body");
    const text = body ? body.text.trim() : "";
    doc.dispose();
    return text;
}

function fourKhdIsImageUrl(url) {
    return /\.(?:jpe?g|png|webp|gif|avif)(?:$|[?#])/i.test(String(url || ""));
}

function fourKhdOption(options, index, fallback) {
    if (!Array.isArray(options) || options[index] === null || options[index] === undefined) {
        return fallback;
    }
    return String(options[index]);
}

class FourKHDCosplay extends ComicSource {
    name = "4KHD Cosplay";

    key = "fourkhd_cosplay";

    version = "2.0.0";

    minAppVersion = "1.6.0";

    url = "https://raw.githubusercontent.com/6678670jsy/venera-sources/main/4khd_cosplay.js";

    baseUrl = FOURKHD_DEFAULT_BASE_URL;

    pageSize = FOURKHD_DEFAULT_PAGE_SIZE;

    imageHost = "uuss";

    cachedPostKey = null;

    cachedPost = null;

    init() {
        const configuredUrl = this.loadSetting("base_url");
        if (typeof configuredUrl === "string" && configuredUrl.trim()) {
            this.baseUrl = configuredUrl.trim().replace(/\/+$/, "");
        }

        const configuredPageSize = Number(this.loadSetting("page_size"));
        if ([12, 20, 30].includes(configuredPageSize)) {
            this.pageSize = configuredPageSize;
        }

        const configuredImageHost = this.loadSetting("image_host");
        if (["uuss", "4khd", "wordpress"].includes(configuredImageHost)) {
            this.imageHost = configuredImageHost;
        }
    }

    _headers() {
        return {
            accept: "application/json,text/plain,*/*",
            referer: `${this.baseUrl}/pages/cosplay`,
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
        };
    }

    _imageHeaders() {
        return {
            accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
            referer: `${this.baseUrl}/`,
        };
    }

    _api(route, params) {
        const query = {
            rest_route: route,
            ...(params || {}),
        };

        const encoded = Object.keys(query)
            .filter((key) => query[key] !== null && query[key] !== undefined && query[key] !== "")
            .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(query[key]))}`)
            .join("&");

        return `${this.baseUrl}/index.php?${encoded}`;
    }

    _header(headers, name) {
        const target = String(name).toLowerCase();
        for (const key of Object.keys(headers || {})) {
            if (key.toLowerCase() === target) {
                const value = headers[key];
                return Array.isArray(value) ? value[0] : value;
            }
        }
        return null;
    }

    _maxPage(response, page, itemCount, pageSize) {
        const value = parseInt(this._header(response.headers, "x-wp-totalpages"), 10);
        if (Number.isFinite(value) && value > 0) return value;
        return itemCount < pageSize ? page : page + 1;
    }

    _categoryLabel(id) {
        const category = FOURKHD_CATEGORIES.find((item) => item.id === String(id));
        return category ? category.label : `Category ${id}`;
    }

    _categoryId(label) {
        const category = FOURKHD_CATEGORIES.find((item) => item.label === label);
        return category ? category.id : null;
    }

    _imagePath(rawUrl) {
        if (!rawUrl) return null;

        let url = String(rawUrl)
            .replace(/\\\//g, "/")
            .replace(/&amp;/g, "&")
            .trim();

        if (url.startsWith("//")) url = `https:${url}`;
        if (url.startsWith("/")) url = `${this.baseUrl}${url}`;

        const patterns = [
            /^https?:\/\/i\d+\.wp\.com\/pic\.4khd\.com\/(.+)$/i,
            /^https?:\/\/pic\.4khd\.com\/(.+)$/i,
            /^https?:\/\/img\.4khd\.com\/(.+)$/i,
            /^https?:\/\/img\.uuss\.uk\/(.+)$/i,
        ];

        for (const pattern of patterns) {
            const match = url.match(pattern);
            if (match) return match[1].split(/[?#]/)[0];
        }
        return null;
    }

    _absoluteUrl(rawUrl) {
        if (!rawUrl) return "";
        let url = String(rawUrl).replace(/\\\//g, "/").replace(/&amp;/g, "&").trim();
        if (url.startsWith("//")) return `https:${url}`;
        if (url.startsWith("/")) return `${this.baseUrl}${url}`;
        return url;
    }

    _urlForImagePath(path, host) {
        if (host === "wordpress") return `https://i0.wp.com/pic.4khd.com/${path}`;
        if (host === "4khd") return `https://img.4khd.com/${path}`;
        return `https://img.uuss.uk/${path}`;
    }

    _normalizeImageUrl(rawUrl, forThumbnail) {
        const path = this._imagePath(rawUrl);
        if (!path) return this._absoluteUrl(rawUrl);
        const host = forThumbnail ? "4khd" : this.imageHost;
        return this._urlForImagePath(path, host);
    }

    _imageCandidates(rawUrl, forThumbnail) {
        const path = this._imagePath(rawUrl);
        if (!path) return [this._absoluteUrl(rawUrl)];

        const preferred = forThumbnail ? "4khd" : this.imageHost;
        const order = [preferred, "uuss", "4khd", "wordpress"];
        const result = [];
        for (const host of order) {
            const url = this._urlForImagePath(path, host);
            if (!result.includes(url)) result.push(url);
        }
        return result;
    }

    _imageConfig(candidates, index) {
        const current = candidates[index] || candidates[0] || "";
        const config = {
            url: current,
            headers: this._imageHeaders(),
        };
        if (index + 1 < candidates.length) {
            config.onLoadFailed = () => this._imageConfig(candidates, index + 1);
        }
        return config;
    }

    _extractImages(html) {
        if (!html) return [];

        const doc = new HtmlDocument(html);
        const result = [];
        const seen = new Set();

        const add = (rawUrl) => {
            if (!fourKhdIsImageUrl(rawUrl)) return;
            const url = this._normalizeImageUrl(rawUrl, false);
            const path = this._imagePath(url);
            const dedupeKey = path || url.split(/[?#]/)[0];
            if (!url || seen.has(dedupeKey)) return;
            seen.add(dedupeKey);
            result.push(url);
        };

        for (const element of doc.querySelectorAll("a[href]")) {
            add(element.attributes.href);
        }
        for (const element of doc.querySelectorAll("img")) {
            add(
                element.attributes["data-original"] ||
                element.attributes["data-src"] ||
                element.attributes["data-lazy-src"] ||
                element.attributes.src
            );
        }

        doc.dispose();
        return result;
    }

    _postToComic(post) {
        const title = fourKhdHtmlToText(post?.title?.rendered) || post?.slug || "Untitled";
        const categories = Array.isArray(post?.categories)
            ? post.categories.map((id) => this._categoryLabel(id))
            : [];
        const views = Number(post?.views);

        return new Comic({
            id: post.slug || `post:${post.id}`,
            title,
            subTitle: post.date ? post.date.replace("T", " ") : "",
            cover: this._normalizeImageUrl(post.jetpack_featured_media_url, true),
            tags: categories,
            description: Number.isFinite(views) ? `${views} views` : "",
        });
    }

    async _loadPosts(page, params) {
        const options = params || {};
        const currentPage = Math.max(1, Number(page) || 1);
        const pageSize = Math.max(1, Number(options.perPage) || this.pageSize);
        const categoryId = options.categoryId === undefined
            ? FOURKHD_DEFAULT_CATEGORY_ID
            : options.categoryId;

        const query = {
            page: currentPage,
            per_page: pageSize,
            orderby: options.orderby || "date",
            order: options.order || "desc",
            search: options.search || null,
            exclude: options.exclude || null,
            _fields: FOURKHD_LIST_FIELDS,
        };
        if (categoryId && categoryId !== "all") query.categories = categoryId;

        const response = await Network.get(
            this._api("/wp/v2/posts", query),
            this._headers()
        );

        if (response.status === 400 && /rest_post_invalid_page_number/.test(response.body || "")) {
            return { comics: [], maxPage: Math.max(1, currentPage - 1) };
        }
        if (response.status !== 200) {
            const hint = response.status === 403 ? "（站点安全策略暂时拦截请求，可稍后重试）" : "";
            throw `4KHD 列表请求失败: HTTP ${response.status}${hint}`;
        }

        let posts;
        try {
            posts = JSON.parse(response.body);
        } catch (_error) {
            throw "4KHD 列表响应不是有效 JSON";
        }
        if (!Array.isArray(posts)) throw "4KHD 列表响应格式异常";

        return {
            comics: posts.map((post) => this._postToComic(post)),
            maxPage: this._maxPage(response, currentPage, posts.length, pageSize),
        };
    }

    async _loadPost(identifier) {
        const cacheKey = String(identifier || "");
        if (this.cachedPostKey === cacheKey && this.cachedPost) return this.cachedPost;

        const query = {
            per_page: 1,
            _fields: FOURKHD_DETAIL_FIELDS,
        };
        if (cacheKey.startsWith("post:")) {
            query.include = cacheKey.slice(5);
        } else {
            query.slug = cacheKey;
        }

        const response = await Network.get(
            this._api("/wp/v2/posts", query),
            this._headers()
        );
        if (response.status !== 200) {
            const hint = response.status === 403 ? "（站点安全策略暂时拦截请求，可稍后重试）" : "";
            throw `4KHD 详情请求失败: HTTP ${response.status}${hint}`;
        }

        let posts;
        try {
            posts = JSON.parse(response.body);
        } catch (_error) {
            throw "4KHD 详情响应不是有效 JSON";
        }
        if (!Array.isArray(posts) || posts.length === 0) {
            throw "4KHD 未找到该图集，链接可能已经失效";
        }

        this.cachedPostKey = cacheKey;
        this.cachedPost = posts[0];
        return this.cachedPost;
    }

    async _loadRecommendations(post) {
        const postCategories = Array.isArray(post?.categories) ? post.categories : [];
        const categoryId = postCategories.includes(Number(FOURKHD_DEFAULT_CATEGORY_ID))
            ? FOURKHD_DEFAULT_CATEGORY_ID
            : String(postCategories[0] || FOURKHD_DEFAULT_CATEGORY_ID);
        try {
            const result = await this._loadPosts(1, {
                categoryId,
                exclude: post.id,
                perPage: 8,
            });
            return result.comics;
        } catch (_error) {
            return [];
        }
    }

    async _loadComments(postId, page, replyTo) {
        const currentPage = Math.max(1, Number(page) || 1);
        const query = {
            post: postId,
            parent: replyTo === null || replyTo === undefined ? 0 : replyTo,
            page: currentPage,
            per_page: FOURKHD_COMMENT_PAGE_SIZE,
            order: "desc",
            _fields: "id,parent,author_name,author_avatar_urls,date,content",
        };

        const response = await Network.get(
            this._api("/wp/v2/comments", query),
            this._headers()
        );
        if (response.status === 400 && /rest_comment_invalid_page_number/.test(response.body || "")) {
            return { comments: [], maxPage: Math.max(1, currentPage - 1) };
        }
        if (response.status !== 200) {
            throw `4KHD 评论请求失败: HTTP ${response.status}`;
        }

        let comments;
        try {
            comments = JSON.parse(response.body);
        } catch (_error) {
            throw "4KHD 评论响应不是有效 JSON";
        }
        if (!Array.isArray(comments)) throw "4KHD 评论响应格式异常";

        return {
            comments: comments.map((comment) => new Comment({
                userName: comment.author_name || "Anonymous",
                avatar: comment.author_avatar_urls?.["96"] || comment.author_avatar_urls?.["48"] || null,
                content: comment.content?.rendered || "",
                time: comment.date ? comment.date.replace("T", " ") : "",
                replyCount: 0,
                id: String(comment.id),
            })),
            maxPage: this._maxPage(
                response,
                currentPage,
                comments.length,
                FOURKHD_COMMENT_PAGE_SIZE
            ),
        };
    }

    explore = [
        {
            title: "Cosplay",
            type: "multiPageComicList",
            load: async (page) => this._loadPosts(page, { categoryId: "4" }),
        },
        {
            title: "Popular",
            type: "multiPageComicList",
            load: async (page) => this._loadPosts(page, { categoryId: "21" }),
        },
        {
            title: "Recently Updated",
            type: "multiPageComicList",
            load: async (page) => this._loadPosts(page, {
                categoryId: "4",
                orderby: "modified",
            }),
        },
    ];

    category = {
        title: "4KHD Categories",
        parts: [
            {
                name: "Category",
                type: "fixed",
                categories: FOURKHD_CATEGORIES.map((category) => ({
                    label: category.label,
                    target: {
                        page: "category",
                        attributes: {
                            category: category.id,
                            param: null,
                        },
                    },
                })),
            },
        ],
        enableRankingPage: true,
    };

    categoryComics = {
        load: async (category, param, options, page) => {
            return this._loadPosts(page, {
                categoryId: category || FOURKHD_DEFAULT_CATEGORY_ID,
                orderby: fourKhdOption(options, 0, "date"),
                order: fourKhdOption(options, 1, "desc"),
            });
        },
        optionList: [
            {
                label: "Sort by",
                options: [
                    "date-Published",
                    "modified-Updated",
                    "title-Title",
                ],
            },
            {
                label: "Order",
                options: [
                    "desc-Descending",
                    "asc-Ascending",
                ],
            },
        ],
        ranking: {
            options: ["popular-Popular collection"],
            load: async (option, page) => this._loadPosts(page, { categoryId: "21" }),
        },
    };

    search = {
        load: async (keyword, options, page) => {
            const query = String(keyword || "").trim();
            return this._loadPosts(page, {
                categoryId: fourKhdOption(options, 0, FOURKHD_DEFAULT_CATEGORY_ID),
                orderby: fourKhdOption(options, 1, "date"),
                order: fourKhdOption(options, 2, "desc"),
                search: query || null,
            });
        },
        optionList: [
            {
                type: "select",
                label: "Scope",
                options: [
                    "4-Cosplay",
                    "all-All posts",
                    "21-Popular",
                    "3-Photo",
                    "9-Miscellaneous",
                    "26-Bare",
                ],
                default: "4",
            },
            {
                type: "select",
                label: "Sort by",
                options: [
                    "date-Published",
                    "modified-Updated",
                    "title-Title",
                ],
                default: "date",
            },
            {
                type: "select",
                label: "Order",
                options: [
                    "desc-Descending",
                    "asc-Ascending",
                ],
                default: "desc",
            },
        ],
        enableTagsSuggestions: false,
    };

    comic = {
        loadInfo: async (id) => {
            const post = await this._loadPost(id);
            const images = this._extractImages(post?.content?.rendered || "");
            const title = fourKhdHtmlToText(post?.title?.rendered) || String(id);
            const categories = Array.isArray(post?.categories)
                ? post.categories.map((categoryId) => this._categoryLabel(categoryId))
                : [];
            const tags = new Map();
            tags.set("Category", categories);
            tags.set("Images", [`${images.length}`]);
            if (Number.isFinite(Number(post?.views))) {
                tags.set("Views", [`${post.views}`]);
            }

            const chapters = new Map();
            chapters.set("gallery", `Gallery (${images.length})`);

            const recommend = await this._loadRecommendations(post);

            return new ComicDetails({
                title,
                cover: this._normalizeImageUrl(
                    post.jetpack_featured_media_url || images[0],
                    true
                ),
                description: fourKhdHtmlToText(post?.excerpt?.rendered),
                tags,
                chapters,
                subId: String(post.id),
                thumbnails: null,
                recommend,
                uploadTime: post.date ? post.date.replace("T", " ") : "",
                updateTime: post.modified ? post.modified.replace("T", " ") : "",
                url: post.link,
            });
        },

        loadThumbnails: async (id, next) => {
            const post = await this._loadPost(id);
            const images = this._extractImages(post?.content?.rendered || "");
            const start = Math.max(0, parseInt(next || "0", 10) || 0);
            const end = Math.min(images.length, start + 30);
            return {
                thumbnails: images
                    .slice(start, end)
                    .map((url) => this._normalizeImageUrl(url, true)),
                next: end < images.length ? String(end) : null,
            };
        },

        loadEp: async (comicId, epId) => {
            const post = await this._loadPost(comicId);
            const images = this._extractImages(post?.content?.rendered || "");
            if (images.length === 0) throw "4KHD 正文中没有找到图片";
            return { images };
        },

        onImageLoad: (url, comicId, epId) => {
            return this._imageConfig(this._imageCandidates(url, false), 0);
        },

        onThumbnailLoad: (url) => {
            return {
                url: this._normalizeImageUrl(url, true),
                headers: this._imageHeaders(),
            };
        },

        loadComments: async (comicId, subId, page, replyTo) => {
            let postId = subId;
            if (!postId) {
                const post = await this._loadPost(comicId);
                postId = post.id;
            }
            return this._loadComments(postId, page, replyTo);
        },

        onClickTag: (namespace, tag) => {
            if (["Category", "分类", "分類"].includes(namespace)) {
                const categoryId = this._categoryId(tag);
                if (categoryId) {
                    return {
                        page: "category",
                        attributes: {
                            category: categoryId,
                            param: null,
                        },
                    };
                }
            }
            return {
                page: "search",
                attributes: {
                    keyword: tag,
                },
            };
        },

        link: {
            domains: ["www.4khd.com", "4khd.com", "zgmz.uuss.uk"],
            linkToId: (url) => {
                const value = String(url || "");
                const contentMatch = value.match(
                    /\/content\/(?:[^/?#]+\/)*([^/?#]+)\.html(?:[/?#]|$)/i
                );
                if (contentMatch) return decodeURIComponent(contentMatch[1]);

                const idMatch = value.match(/[?&]p=(\d+)(?:[&#]|$)/i);
                return idMatch ? `post:${idMatch[1]}` : null;
            },
        },

        enableTagsTranslate: true,
    };

    settings = {
        base_url: {
            title: "Site URL",
            type: "input",
            validator: "^https?://[^\\s/]+(?:/.*)?$",
            default: FOURKHD_DEFAULT_BASE_URL,
        },
        page_size: {
            title: "Items per page",
            type: "select",
            options: [
                { value: "12", text: "12" },
                { value: "20", text: "20" },
                { value: "30", text: "30" },
            ],
            default: "20",
        },
        image_host: {
            title: "Image line",
            type: "select",
            options: [
                { value: "uuss", text: "img.uuss.uk" },
                { value: "4khd", text: "img.4khd.com" },
                { value: "wordpress", text: "i0.wp.com" },
            ],
            default: "uuss",
        },
    };

    translation = {
        zh_CN: {
            Popular: "热门",
            Photo: "写真",
            Miscellaneous: "杂项",
            Bare: "裸露",
            "Recently Updated": "最近更新",
            "4KHD Categories": "4KHD 分类",
            Category: "分类",
            "Sort by": "排序",
            Published: "发布时间",
            Updated: "更新时间",
            Title: "标题",
            Order: "顺序",
            Descending: "降序",
            Ascending: "升序",
            "Popular collection": "热门收录",
            Scope: "范围",
            "All posts": "全站",
            Images: "图片",
            Views: "浏览",
            Gallery: "图集",
            "Site URL": "站点地址",
            "Items per page": "每页数量",
            "Image line": "图片线路",
        },
        zh_TW: {
            Popular: "熱門",
            Photo: "寫真",
            Miscellaneous: "雜項",
            Bare: "裸露",
            "Recently Updated": "最近更新",
            "4KHD Categories": "4KHD 分類",
            Category: "分類",
            "Sort by": "排序",
            Published: "發佈時間",
            Updated: "更新時間",
            Title: "標題",
            Order: "順序",
            Descending: "降序",
            Ascending: "升序",
            "Popular collection": "熱門收錄",
            Scope: "範圍",
            "All posts": "全站",
            Images: "圖片",
            Views: "瀏覽",
            Gallery: "圖集",
            "Site URL": "網站地址",
            "Items per page": "每頁數量",
            "Image line": "圖片線路",
        },
        en: {},
    };
}
