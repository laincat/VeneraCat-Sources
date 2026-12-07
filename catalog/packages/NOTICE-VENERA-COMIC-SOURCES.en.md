# Third-party comic source notice

English | [简体中文](NOTICE-VENERA-COMIC-SOURCES.md)

The comic sources under `catalog/packages/comic.*/` come from third-party repositories. `tools/convert/vensrc/convert.mjs` took them from the frozen [laincat/vensrc](https://github.com/laincat/vensrc) batch `rolling-a24b26e55b1d1951`. This repository's LGPL-3.0-or-later does not relicense them: each file stays with its upstream author, and its licence status is whatever its upstream repository says. No additional permission is claimed or granted here.

**Every file is byte-for-byte the published upstream file, including the `minAppVersion` each source declares for itself.** This repository does not edit third-party scripts, and does not touch their compatibility claim to make a client accept them. Each entry's upstream commit, upstream SHA-256, collected SHA-256 (the same value) and the source's own declared level are recorded in [catalog/comics.lock.json](../catalog/comics.lock.json).

When a source asks for a higher level than a client implements, that client refuses it; the upstream author's declaration is doing its job. The honest fixes are to implement the level or to say plainly that the source is unsupported.

| Entry | Upstream | Commit | Declared minimum |
| --- | --- | --- | --- |
| `comic.aman8` | Junkrat9527/venera-sources | `9a82f61848da` | 1.6.0 |
| `comic.asura_scans` | Micqiyue/venera-sources | `cee408d01603` | 1.0.0 |
| `comic.baihehui` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.4.0 |
| `comic.baozi_fixed` | JunQianNuo/venera-sources | `b489d5e2d8c5` | 1.4.0 |
| `comic.bh3` | handahao666-boop/venera_comic_source | `a59bdea5b75b` | 1.6.3 |
| `comic.bilinovel` | LX7kM9/venera-configs | `656b9af3d7d5` | 1.6.3 |
| `comic.boylove` | sy0sy0/V | `018fc4c3553f` | 1.6.0 |
| `comic.buondua` | meaninglesslyy/venera-config | `5f4407e0b06e` | 1.6.0 |
| `comic.ccc` | zakkida/venera-sources | `a5d8118da700` | 1.6.0 |
| `comic.ciyuandao` | token1008/venera-cn-64bit | `a47957c657f3` | 1.0.0 |
| `comic.comick` | LX7kM9/venera-configs | `8338b789096b` | 1.4.0 |
| `comic.copy_manga_multi_accounts` | venera-app/venera-configs | `a04e05591f78` | 1.6.0 |
| `comic.copy_web_routes` | Ra1nbo-w/mhy-v | `53c133b354b9` | 1.16.0 |
| `comic.cosplaytele` | meaninglesslyy/venera-config | `5f4407e0b06e` | 1.6.0 |
| `comic.cxc` | LX7kM9/venera-configs | `8338b789096b` | 1.6.3 |
| `comic.damotu` | token1008/venera-cn-64bit | `a47957c657f3` | 1.0.0 |
| `comic.dingmanhua` | Angus-fw/venera-configs | `ce03585b9a4e` | 1.0.0 |
| `comic.dm5` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.6.0 |
| `comic.dongman_la` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.0.0 |
| `comic.dongmanmanhua` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.6.0 |
| `comic.ehentai` | venera-app/venera-configs | `a04e05591f78` | 1.5.3 |
| `comic.ffppt` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.0.0 |
| `comic.fourkhd` | meaninglesslyy/venera-config | `5f4407e0b06e` | 1.6.0 |
| `comic.fourkhd_cosplay` | 6678670jsy/venera-sources | `ec8383dc51c3` | 1.6.0 |
| `comic.gamersky` | LX7kM9/venera-configs | `dbdbb6c9b3b5` | 1.6.0 |
| `comic.gravuregalaxy` | LX7kM9/venera-configs | `8338b789096b` | 1.6.0 |
| `comic.guazi_manhua_v2` | ChenTeea/veneresource | `7cd59a1571e0` | 1.2.2 |
| `comic.hachiraw.mod` | laincat/vensrc | `e3c3bff000f7` | 1.6.0 |
| `comic.hcomic` | Magentadots/venera-configs | `a45ef9b84eea` | 1.6.0 |
| `comic.hot_manga.mod` | laincat/vensrc | `e3c3bff000f7` | 1.6.0 |
| `comic.huakacomic` | xiaoxingmian/venera-configs | `aa9fea352629` | 1.4.0 |
| `comic.isamanhua` | YHQY-Dev/venera-sources | `b84b58ad0935` | 1.0.0 |
| `comic.jiepaituan` | LX7kM9/venera-configs | `8338b789096b` | 1.6.0 |
| `comic.jjcos` | meaninglesslyy/venera-config | `5f4407e0b06e` | 1.6.0 |
| `comic.jm` | BB-CHICKEN/venera-jm | `5996229a5b73` | 1.16.0 |
| `comic.jmanga` | yuyuyu529/venera | `9ff8db5cfa2e` | 1.0.0 |
| `comic.jmx` | Junkrat9527/venera-sources | `9a82f61848da` | 1.6.0 |
| `comic.kanman` | Junkrat9527/venera-sources | `9a82f61848da` | 1.0.0 |
| `comic.kiutaku` | meaninglesslyy/venera-config | `5f4407e0b06e` | 1.6.0 |
| `comic.komiic` | venera-app/venera-configs | `a04e05591f78` | 1.0.0 |
| `comic.lanraragi` | Magentadots/venera-configs | `a45ef9b84eea` | 1.4.0 |
| `comic.lcmhx` | coldnighten/venera-configs | `01719d2b363e` | 1.6.0 |
| `comic.lofter` | hgnbh/sw | `4f1cff24024a` | 1.4.0 |
| `comic.lovehug` | yuyuyu529/venera | `9ff8db5cfa2e` | 1.0.0 |
| `comic.manga18fx` | meaninglesslyy/venera-config | `5f4407e0b06e` | 1.6.0 |
| `comic.mangabz` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.6.3 |
| `comic.mangakuro` | yuyuyu529/venera | `9ff8db5cfa2e` | 1.0.0 |
| `comic.mangaraw` | LX7kM9/venera-configs | `c4cfdc2c6dfd` | 1.6.0 |
| `comic.manhuagui` | LX7kM9/venera-configs | `8338b789096b` | 1.4.0 |
| `comic.manhuaren` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.6.0 |
| `comic.manshe` | Micqiyue/venera-sources | `cee408d01603` | 1.0.0 |
| `comic.manwaba` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.6.0 |
| `comic.manwaba_imagefix` | YongkeDet/venera-configs | `1205b22129ba` | 1.4.0 |
| `comic.mengteen` | LX7kM9/venera-configs | `8338b789096b` | 1.6.0 |
| `comic.mh1234_fixed` | JunQianNuo/venera-sources | `b489d5e2d8c5` | 1.4.0 |
| `comic.mikagogo` | handahao666-boop/venera_comic_source | `a59bdea5b75b` | 1.6.3 |
| `comic.mkzhan` | Junkrat9527/venera-sources | `9a82f61848da` | 1.0.0 |
| `comic.mojoin_v2` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.0.0 |
| `comic.mxs` | venera-app/venera-configs | `a04e05591f78` | 1.5.0 |
| `comic.mycomic` | coldnighten/venera-configs | `01719d2b363e` | 1.4.6 |
| `comic.namicomi` | handahao666-boop/venera_comic_source | `a59bdea5b75b` | 1.6.3 |
| `comic.nhentai` | Magentadots/venera-configs | `a45ef9b84eea` | 1.0.0 |
| `comic.nnhm` | Junkrat9527/venera-sources | `9a82f61848da` | 1.5.0 |
| `comic.one_kkk` | Junkrat9527/venera-sources | `9a82f61848da` | 1.6.0 |
| `comic.pandadiu` | LX7kM9/venera-configs | `8338b789096b` | 1.0.0 |
| `comic.photo_deck_aitoda` | tide23333-max/venera-photo-sources | `d1adf1e3984c` | 1.17.0 |
| `comic.photo_deck_geinou_nude` | tide23333-max/venera-photo-sources | `d1adf1e3984c` | 1.17.0 |
| `comic.photo_deck_gravia` | tide23333-max/venera-photo-sources | `d1adf1e3984c` | 1.17.0 |
| `comic.photo_deck_gravurelab` | tide23333-max/venera-photo-sources | `d1adf1e3984c` | 1.17.0 |
| `comic.photo_deck_idol_area` | tide23333-max/venera-photo-sources | `d1adf1e3984c` | 1.17.0 |
| `comic.pic12345` | meaninglesslyy/venera-config | `2d6385e9d9ac` | 1.6.0 |
| `comic.picacg` | venera-app/venera-configs | `a04e05591f78` | 1.0.0 |
| `comic.private_drmh3` | Taototo/venera-comic-sources | `3de9a7fa1b71` | 1.0.0 |
| `comic.private_myhl.mod` | laincat/vensrc | `17e1bb45ed0d` | 1.2.0 |
| `comic.private_rungesc` | Taototo/venera-comic-sources | `09612b3dc074` | 1.0.0 |
| `comic.rawdevart` | yuyuyu529/venera | `9ff8db5cfa2e` | 1.0.0 |
| `comic.rumanhua_fixed_v15` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.0.0 |
| `comic.s311_com` | Junkrat9527/venera-sources | `9a82f61848da` | 1.2.2 |
| `comic.shenqimanhua` | coldnighten/venera-configs | `01719d2b363e` | 1.6.0 |
| `comic.shonen_jump_plus` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.6.0 |
| `comic.sunday_webry` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.0.0 |
| `comic.tencentcomics` | xiaoxingmian/venera-configs | `aa9fea352629` | 1.5.0 |
| `comic.terrahistoricus` | handahao666-boop/venera_comic_source | `a59bdea5b75b` | 1.6.3 |
| `comic.toomics` | handahao666-boop/venera_comic_source | `a59bdea5b75b` | 1.6.3 |
| `comic.toonkor` | yuyuyu529/venera | `9ff8db5cfa2e` | 1.0.0 |
| `comic.tuku_cc` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.4.0 |
| `comic.twoimg_people` | meaninglesslyy/venera-config | `69b362ac8b1f` | 1.6.0 |
| `comic.webtoons_zh_hant` | Junkrat9527/venera-sources | `9a82f61848da` | 1.6.0 |
| `comic.wnacg.mod` | laincat/vensrc | `896f1ec3cf29` | 1.3.4 |
| `comic.wuxian` | LX7kM9/venera-configs | `dbdbb6c9b3b5` | 1.6.0 |
| `comic.xiutaku` | meaninglesslyy/venera-config | `5f4407e0b06e` | 1.6.0 |
| `comic.xkcd` | handahao666-boop/venera_comic_source | `a59bdea5b75b` | 1.6.3 |
| `comic.xmanhua` | Junkrat9527/venera-sources | `9a82f61848da` | 1.0.0 |
| `comic.zazhimi` | handahao666-boop/venera_comic_source | `a59bdea5b75b` | 1.6.3 |
| `comic.zerobyw33` | handahao666-boop/venera_comic_source | `3349bdd9cb92` | 1.6.0 |
| `comic.zymk` | token1008/venera-cn-64bit | `a47957c657f3` | 1.0.0 |

The table is generated from the lock file; re-run the converter and refresh it when sources change.
