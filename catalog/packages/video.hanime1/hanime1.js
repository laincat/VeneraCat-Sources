/*
 * VeneraCat video-js plugin for hanime1.me.
 *
 * Follows docs/VIDEO-PLUGIN-DESIGN.md. Search and detail pages are ordinary
 * HTML. The watch page lists the episode as <source> elements on
 * <video id="player">, each with a signed `token` query parameter, so loadPlay
 * reads that page and returns the highest listed quality with the Referer the
 * media host expects.
 *
 * The site answers plain HTTP with a Cloudflare challenge; Core's challenge
 * transport hands that to the client's WebView verifier, so this script only
 * reports the status it got.
 */
class Hanime1 extends VideoSource {
  name = "Hanime1.me"
  key = "hanime1"
  version = "1.0.0"
  minCoreVersion = "1.0.0"
  url = "https://hanime1.me"
  author = { name: "VeneraCat", url: "https://github.com/laincat/VeneraCat-Sources" }
  homepage = "https://hanime1.me"

  _decodeHtml(text) {
    if (!text) return ""
    return String(text)
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#039;|&apos;/g, "'")
      .trim()
  }

  _stripTags(text) {
    if (!text) return ""
    return this._decodeHtml(String(text).replace(/<[^>]+>/g, " "))
  }

  /** The watch page id of a result id or a full watch URL. */
  _videoId(id) {
    const raw = String(id || "").trim()
    const fromUrl = raw.match(/[?&]v=(\d+)/)
    if (fromUrl) return fromUrl[1]
    const numeric = raw.match(/^(\d+)$/)
    return numeric ? numeric[1] : raw
  }

  _detailUrl(id) {
    return this.url + "/watch?v=" + this._videoId(id)
  }

  _searchUrl(keyword, page) {
    return this.url + "/search?query=" + encodeURIComponent(keyword) + "&page=" + page
  }

  search = {
    load: async (keyword, options, page) => {
      const p = Number(page) > 1 ? Number(page) : 1
      const res = await Network.get(this._searchUrl(keyword, p))
      if (res.status < 200 || res.status >= 300) {
        throw new Error("hanime1: search HTTP " + res.status)
      }
      const html = res.body || ""
      const videos = []
      const seen = new Set()

      // One card starts with <div title="…" class="video-item-container">; the
      // sponsored cards use the same shell but link away from /watch, so a card
      // without a watch link is skipped instead of borrowing the next title.
      const chunks = html.split(/<div title="/).slice(1)
      for (const chunk of chunks) {
        const link = chunk.match(/<a href="https:\/\/hanime1\.me\/watch\?v=(\d+)[^"]*"[^>]*>/)
        if (!link) continue
        const id = link[1]
        if (seen.has(id)) continue
        seen.add(id)

        const titleAttr = chunk.split('"')[0]
        const titleNode = chunk.match(/<div class="title">\s*([\s\S]*?)\s*<\/div>/)
        const coverNode = chunk.match(/<img class="main-thumb" src="([^"]+)"/)
        const authorNode = chunk.match(/<div class="subtitle">\s*<a[^>]*>\s*([\s\S]*?)\s*<\/a>/)
        const durationNode = chunk.match(/<div class="duration">\s*([\s\S]*?)\s*<\/div>/)

        const title = this._stripTags(titleNode ? titleNode[1] : titleAttr)
        if (!title) continue
        const fields = { id, title }
        if (coverNode) fields.cover = this._decodeHtml(coverNode[1])
        const author = authorNode ? this._stripTags(authorNode[1]) : ""
        const duration = durationNode ? this._stripTags(durationNode[1]) : ""
        const subtitle = [author, duration].filter(Boolean).join(" · ")
        if (subtitle) fields.subtitle = subtitle
        videos.push(new Video(fields))
      }

      // The page fills its pagination from a script, so there is no page count
      // in the HTML; a full page always means asking for one more.
      return { videos, maxPage: videos.length > 0 ? p + 1 : p }
    }
  }

  video = {
    loadInfo: async (id) => {
      const res = await Network.get(this._detailUrl(id))
      if (res.status < 200 || res.status >= 300) {
        throw new Error("hanime1: details HTTP " + res.status)
      }
      const html = res.body || ""
      const titleNode = html.match(/<h3 id="shareBtn-title"[^>]*>([\s\S]*?)<\/h3>/)
      const ogTitle = html.match(/<meta property="og:title" content="([^"]*)"/)
      const title = this._stripTags(titleNode ? titleNode[1] : ogTitle ? ogTitle[1] : "")
      if (!title) throw new Error("hanime1: details page has no title")

      const coverNode =
        html.match(/<meta property="og:image" content="([^"]*)"/) ||
        html.match(/<video[^>]*poster="([^"]*)"/)
      const descNode =
        html.match(/<div class="video-description-panel[^"]*"[^>]*>([\s\S]*?)<\/div>/) ||
        html.match(/<meta name="description" content="([^"]*)"/)
      const genreNode = html.match(/<div class="single-video-tag[^"]*">([\s\S]*?)<\/div>/)

      const fields = {
        title,
        // One watch page is one episode; the id doubles as the episode id so a
        // resumed playback history resolves without a second page load.
        lines: [
          {
            id: "hanime1",
            name: "Hanime1",
            episodes: [{ id: this._videoId(id), title }]
          }
        ]
      }
      if (coverNode) fields.cover = this._decodeHtml(coverNode[1])
      if (descNode) {
        const description = this._stripTags(descNode[1])
        if (description) fields.description = description
      }
      if (genreNode) {
        const tags = this._stripTags(genreNode[1])
          .split(/[\s,、|/]+/)
          .filter(Boolean)
        if (tags.length > 0) fields.tags = tags
      }
      return new VideoDetails(fields)
    },

    loadPlay: async (id, lineId, episodeId) => {
      const res = await Network.get(this._detailUrl(episodeId || id))
      if (res.status < 200 || res.status >= 300) {
        throw new Error("hanime1: play HTTP " + res.status)
      }
      const html = res.body || ""

      // <source src="…-720p.mp4?token=…" type="video/mp4" size="720">
      const sources = []
      const sourceRe = /<source src="([^"]+)"[^>]*type="video\/mp4"[^>]*size="(\d+)"/g
      let m
      while ((m = sourceRe.exec(html)) !== null) {
        const url = this._decodeHtml(m[1])
        if (!/^https?:\/\//i.test(url)) continue
        const quality = Number(m[2]) || 0
        const label = quality > 0 ? quality + "p" : "源"
        sources.push({ url, quality, name: label })
      }
      if (sources.length === 0) {
        throw new Error("hanime1: watch page has no playable source (login or region required)")
      }
      sources.sort((a, b) => b.quality - a.quality)

      const best = sources[0]
      const headers = {
        "Referer": this._detailUrl(episodeId || id),
        "Origin": this.url
      }
      const play = { url: best.url, format: "mp4", headers }
      if (sources.length > 1) {
        play.variants = sources.map((s) => ({ name: s.name, url: s.url, quality: s.quality }))
      }
      return new PlayInfo(play)
    }
  }
}
