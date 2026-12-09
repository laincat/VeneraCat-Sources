/*
 * VeneraCat video-js plugin for missav.ai.
 *
 * Follows docs/VIDEO-PLUGIN-DESIGN.md. Search is a path query
 * (/search/<word>?page=N) whose result grid is server-rendered; each result and
 * the detail page use the slug as id (/<slug>).
 *
 * The detail page does not print its HLS URL as text: the player source sits in
 * a Dean Edwards style packer block, so loadPlay decodes that block and takes
 * the master playlist. Falls back to the video uuid that the preview thumbnail
 * list exposes. The media CDN answers only with a Referer of the site, which is
 * what the returned headers carry.
 *
 * The site answers plain HTTP with a Cloudflare challenge; Core's challenge
 * transport hands that to the client's WebView verifier, so this script only
 * reports the status it got.
 */
class Missav extends VideoSource {
  name = "MissAV"
  key = "missav"
  version = "1.0.1"
  minCoreVersion = "1.0.0"
  url = "https://missav.ai"
  author = { name: "VeneraCat", url: "https://github.com/laincat/VeneraCat-Sources" }
  homepage = "https://missav.ai"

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

  /** The slug of an entry id or a full page URL. */
  _slug(id) {
    const raw = String(id || "").trim()
    if (!/^https?:\/\//i.test(raw)) return raw.replace(/^\/+|\/+$/g, "")
    const path = raw.replace(/[?#].*$/, "").replace(/\/+$/, "")
    const parts = path.split("/")
    return parts[parts.length - 1] || raw
  }

  _detailUrl(id) {
    return this.url + "/" + this._slug(id)
  }

  /**
   * Decodes every packer block of a page and returns the decoded sources.
   * The block is `eval(function(p,a,c,k,e,d){…}('…',a,c,'a|b|c'.split('|'),0,{}))`;
   * tokens are indexes written in base `a`, with the alphabet of the packer.
   */
  _unpack(html) {
    const blocks = []
    const blockRe = /\}\('([\s\S]*?)',(\d+),(\d+),'([\s\S]*?)'\.split\('\|'\),0,\{\}\)\)/g
    let m
    while ((m = blockRe.exec(html)) !== null) {
      const radix = Number(m[2])
      const count = Number(m[3])
      const words = m[4].split("|")
      if (!(radix > 1 && radix < 63) || !(count > 0) || words.length === 0) continue
      let text = m[1]
      for (let i = count - 1; i >= 0; i--) {
        const word = words[i]
        if (!word) continue
        // Index in base `radix`: 0-9, then a-z, then A-Z (the packer's alphabet).
        let token = ""
        let rest = i
        do {
          const digit = rest % radix
          token = (digit > 35 ? String.fromCharCode(digit + 29) : digit.toString(36)) + token
          rest = Math.floor(rest / radix)
        } while (rest > 0)
        if (text.indexOf(token) < 0) continue
        text = text.split(new RegExp("\\b" + token + "\\b", "g")).join(word)
      }
      blocks.push(text)
    }
    return blocks
  }

  _mediaUrlFrom(html) {
    for (const block of this._unpack(html)) {
      const plain = block.replace(/\\'/g, "'")
      const named = plain.match(/\bsource\s*=\s*'([^']+\.m3u8[^']*)'/)
      if (named) return named[1]
      const any = plain.match(/'(https?:\/\/[^']+\/playlist\.m3u8[^']*)'/)
      if (any) return any[1]
    }
    // The preview thumbnails name the same asset by uuid.
    const thumb = html.match(/([a-z0-9.-]*surrit\.[a-z]+)\\\/([0-9a-f-]{36})\\\//)
    if (thumb) return "https://" + thumb[1] + "/" + thumb[2] + "/playlist.m3u8"
    const plainThumb = html.match(/https?:\/\/([a-z0-9.-]*surrit\.[a-z]+)\/([0-9a-f-]{36})\//)
    if (plainThumb) return "https://" + plainThumb[1] + "/" + plainThumb[2] + "/playlist.m3u8"
    return ""
  }

  search = {
    load: async (keyword, options, page) => {
      const p = Number(page) > 1 ? Number(page) : 1
      const target =
        this.url + "/search/" + encodeURIComponent(keyword) + (p > 1 ? "?page=" + p : "")
      const res = await Network.get(target)
      if (res.status < 200 || res.status >= 300) {
        throw new Error("missav: search HTTP " + res.status)
      }
      const html = res.body || ""
      const videos = []
      const seen = new Set()

      for (const chunk of html.split(/class="thumbnail group"/).slice(1)) {
        const link = chunk.match(/href="https:\/\/missav\.[a-z]+\/([^"?#]+)"/)
        if (!link) continue
        const id = link[1].replace(/^(?:[a-z]{2}\/)/, "").replace(/\/$/, "")
        if (!id || seen.has(id)) continue

        const titleNode = chunk.match(
          /<div class="my-2 text-sm[^"]*">\s*<a[^>]*>\s*([\s\S]*?)\s*<\/a>/
        )
        const altNode = chunk.match(/<img[\s\S]*?\balt="([^"]*)"/)
        const title = this._stripTags(titleNode ? titleNode[1] : altNode ? altNode[1] : "")
        if (!title) continue
        seen.add(id)

        const coverNode = chunk.match(/<img[\s\S]*?\bdata-src="([^"]+)"/)
        const durationNode = chunk.match(/<span class="absolute bottom-1 right-1[^"]*">\s*([\s\S]*?)\s*<\/span>/)

        const fields = { id, title }
        if (coverNode) fields.cover = this._decodeHtml(coverNode[1])
        const duration = durationNode ? this._stripTags(durationNode[1]) : ""
        if (duration) fields.subtitle = duration
        videos.push(new Video(fields))
      }

      // Pagination is explicit in the HTML; take the highest page it links.
      let maxPage = p
      const pageRe = /[?&]page=(\d+)/g
      let pm
      while ((pm = pageRe.exec(html)) !== null) {
        const n = Number(pm[1])
        if (n > maxPage && n < 10000) maxPage = n
      }
      if (maxPage === p && videos.length > 0) maxPage = p + 1
      return { videos, maxPage }
    }
  }

  video = {
    loadInfo: async (id) => {
      const slug = this._slug(id)
      const res = await Network.get(this._detailUrl(slug))
      if (res.status < 200 || res.status >= 300) {
        throw new Error("missav: details HTTP " + res.status)
      }
      const html = res.body || ""
      const titleNode = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)
      const ogTitle = html.match(/<meta property="og:title" content="([^"]*)"/)
      const title = this._stripTags(titleNode ? titleNode[1] : ogTitle ? ogTitle[1] : "")
      if (!title) throw new Error("missav: details page has no title")

      const coverNode =
        html.match(/<meta property="og:image" content="([^"]*)"/) ||
        html.match(/(https?:\/\/d\.surrit\.[a-z]+\/[^"'\\ ]+\/cover-[a-z]\.jpg)/)
      const descNode =
        html.match(/<meta property="og:description" content="([^"]*)"/) ||
        html.match(/<meta name="description" content="([^"]*)"/)

      const fields = {
        title,
        // One page is one video, so the detail holds a single line with a
        // single episode; the slug is both the page and the episode id.
        lines: [
          { id: "missav", name: "MissAV", episodes: [{ id: slug, title }] }
        ]
      }
      if (coverNode) {
        const cover = this._decodeHtml(coverNode[1])
        if (cover) fields.cover = cover
      }
      if (descNode) {
        const description = this._stripTags(descNode[1])
        if (description) fields.description = description
      }
      return new VideoDetails(fields)
    },

    loadPlay: async (id, lineId, episodeId) => {
      const url = this._detailUrl(episodeId || id)
      const res = await Network.get(url)
      if (res.status < 200 || res.status >= 300) {
        throw new Error("missav: play HTTP " + res.status)
      }
      const media = this._mediaUrlFrom(res.body || "")
      if (!media) {
        throw new Error("missav: detail page has no playable manifest")
      }
      // Measured 2026-12-09: the media CDN answers 200 only with a Referer *and*
      // a full browser UA. Without a UA, with a bare "Mozilla/5.0", or with
      // curl's default UA, the same URL answers 403 — and a player's own UA
      // (AppleCoreMedia on iOS, for one) is not a browser's. So the answer
      // carries the UA it was measured with instead of trusting the player.
      return new PlayInfo({
        url: media,
        format: "hls",
        headers: {
          "Referer": this.url + "/",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36"
        }
      })
    }
  }
}
