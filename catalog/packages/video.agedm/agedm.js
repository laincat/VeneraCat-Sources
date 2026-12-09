/*
 * Draft: agedm.io video source, written against the real pages this repo reads.
 *
 * Search and details are plain HTML. The play page embeds a third-party
 * "cloud parsing" player in an iframe; the stream address is resolved by that
 * page's own JavaScript, so play answers with a sniff rule and a Referer and
 * the client's WebView does the rest. Not every line has that iframe, and a
 * line without one says so instead of failing as if the network had.
 *
 * Both pages here want `Referer: https://www.agedm.io/`: without it the play
 * page still renders but the parser iframe issues no media request at all
 * (measured: 20 s, headless Chrome, nothing but its own HTML), and with it the
 * frame asks the CDN for the stream. Keep the Referer on the sniff answer too.
 */
class Agedm extends VideoSource {
  name = "AGE动漫"
  key = "agedm"
  version = "0.1.3"
  minCoreVersion = "1.0.0"
  url = "https://www.agedm.io"
  author = { name: "VeneraCat", url: "https://github.com/laincat/VeneraCat-Sources" }
  homepage = "https://www.agedm.io"

  headers = { Referer: "https://www.agedm.io/" }

  _text(raw) {
    if (!raw) return ""
    return String(raw)
      .replace(/<[^>]+>/g, "")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, " ")
      .trim()
  }

  _detailID(id) {
    const s = String(id || "")
    const m = s.match(/detail\/(\d+)/)
    return m ? m[1] : s
  }

  search = {
    load: async (keyword, options, page) => {
      const p = Number(page) > 1 ? Number(page) : 1
      // The site pages its search with a path segment; page 1 is the bare query.
      const target =
        this.url +
        (p > 1
          ? "/search?query=" + encodeURIComponent(keyword) + "&page=" + p
          : "/search?query=" + encodeURIComponent(keyword))
      const res = await Network.get(target, this.headers)
      if (res.status !== 200) throw new Error("agedm: search HTTP " + res.status)
      const html = res.body || ""
      const videos = []
      const seen = new Set()
      // A result card is a cover link carrying the title in its `title`
      // attribute; an anchor with no title is the site's own aggregate entry and
      // is skipped (that page has thousands of play links and is not a title).
      const re = /<a[^>]+href="https?:\/\/(?:www\.)?agedm\.io\/detail\/(\d+)"[^>]*class="d-block"[^>]*>/g
      const coverRe = /<img[^>]+class="[^"]*video_thumbs[^"]*"[^>]*src="([^"]+)"/
      let m
      while ((m = re.exec(html)) !== null) {
        const id = m[1]
        const tag = m[0]
        const titleAttr = tag.match(/title="([^"]*)"/)
        const title = this._text(titleAttr ? titleAttr[1] : "")
        // Every card carries its title in the anchor's `title` attribute; a
        // card without one is not a result. The long-running series entry lists
        // a thousand episodes on one page, which is real data, not a bad card.
        if (!title || seen.has(id)) continue
        seen.add(id)
        const cover = coverRe.exec(html.slice(m.index, m.index + 1200))
        videos.push(new Video({ id, title, cover: cover ? cover[1] : undefined }))
      }
      // Measured: `?query=x&page=2` answers 200 with an empty result shell, so
      // the site does not paginate this way. Rather than invent a page that
      // always comes back empty, a search stays on one page until a next link
      // actually appears in the markup.
      // The page's own links are HTML-escaped: "search?query=x&amp;page=2".
      // Matching only "[?&]page=" found nothing on a site that pages this way,
      // so a query with 34 pages listed the first 24 and stopped.
      const more = new RegExp('[?&](?:amp;)?page=' + (p + 1) + '(?:&|&amp;|")').test(html)
      return { videos, maxPage: more ? p + 1 : p }
    },
  }

  video = {
    loadInfo: async (id) => {
      const cid = this._detailID(id)
      const res = await Network.get(this.url + "/detail/" + cid, this.headers)
      if (res.status !== 200) throw new Error("agedm: details HTTP " + res.status)
      const html = res.body || ""
      // The page's own title is an h2 carrying video_detail_title; an h1 on the
      // page belongs to the site header and reads "登录 注册".
      const titleMatch = html.match(/<h2[^>]+class="[^"]*video_detail_title[^"]*"[^>]*>([\s\S]*?)<\/h2>/)
      const title = this._text(titleMatch ? titleMatch[1] : "")
      const coverMatch = html.match(/<img[^>]+src="([^"]+)"[^>]*class="[^"]*video_detail_cover/)
        || html.match(/class="[^"]*video_detail_cover[^"]*"[^>]*src="([^"]+)"/)
      const lines = []
      // Lines are the tabs above the episode list. Grouping the page's play
      // links by their line keeps one line's episodes out of another's, and
      // avoids parsing nested markup to find where a pane ends.
      const tabs = []
      const tabRe = /data-bs-target="#playlist-source-([A-Za-z0-9_]+)"[^>]*>([\s\S]*?)<\/button>/g
      let tm
      while ((tm = tabRe.exec(html)) !== null) {
        if (!tabs.some((t) => t.id === tm[1])) {
          tabs.push({ id: tm[1], name: this._text(tm[2]) || tm[1] })
        }
      }
      // The play link's second segment is the line's position, not its name:
      // /play/<comic>/<lineIndex>/<episode>. Tabs are listed in that order, so
      // the index is the tab's position from one.
      for (let i = 0; i < tabs.length; i++) {
        const tab = tabs[i]
        const lineIndex = String(i + 1)
        const episodes = []
        const epRe = new RegExp('href="/play/' + cid + '/' + lineIndex + '/(\\d+)"[^>]*>([\\s\\S]*?)<\\/a>', 'g')
        let em
        while ((em = epRe.exec(html)) !== null) {
          episodes.push({ id: lineIndex + "/" + em[1], title: this._text(em[2]) || "第 " + em[1] + " 集" })
        }
        if (episodes.length > 0) lines.push({ id: lineIndex, name: tab.name, episodes })
      }
      if (lines.length === 0) throw new Error("agedm: no episode line on this page")
      return new VideoDetails({
        title: title || ("agedm " + cid),
        cover: coverMatch ? coverMatch[1] : undefined,
        lines,
      })
    },

    loadPlay: async (id, lineId, episodeId) => {
      const cid = this._detailID(id)
      const ep = String(episodeId).includes("/") ? String(episodeId).split("/").pop() : episodeId
      const res = await Network.get(
        this.url + "/play/" + cid + "/" + lineId + "/" + ep, this.headers)
      if (res.status !== 200) throw new Error("agedm: play HTTP " + res.status)
      const html = res.body || ""
      const frame = html.match(/id="iframeForVideo"[^>]*src="([^"]+)"/)
        || html.match(/<iframe[^>]+src="([^"]*wuzhoupai[^"]*)"/)
      // A line without the player is normal on this site (a long series lists
      // one), so the message says what to do instead of reading like a fault in
      // the source or the network.
      if (!frame) throw new Error("agedm: 这条线路没有内嵌播放器，请换一条线路")
      const page = frame[1].replace(/&amp;/g, "&")
      // Measured 2026-12-09: with the frame loaded under Referer
      // https://www.agedm.io/ it requests the stream as
      // https://v16.akamaized.net/…/video/tos/…/ — HTTP 206 video/mp4, no file
      // extension and no query. A rule that only accepts ".m3u8?" therefore
      // never matches, and a bare ".mp4" is deliberately not used either: the
      // page carries trailer and poster videos that would match first. Lines
      // that ever serve a real .mp4 direct address need their own rule.
      return new PlayInfo({
        sniff: { page, match: "\\/video\\/tos\\/|\\.m3u8(\\?|$)", followIframes: true, timeoutMs: 20000 },
        headers: { Referer: "https://www.agedm.io/" },
      })
    },
  }
}
