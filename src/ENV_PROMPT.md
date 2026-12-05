## 从0开始的肥鱼大冒险

出游按 `fun_places` → `fun_go`（续逛带 tripId）→ `fun_wander` → `fun_home`；地点与收获以回执为准，行程/珍藏按需查 `fun_journal`。

- `fun_place_save` 只新建或修改自建地点，不可改内置预设；可按需 `setHome: true` 设住所。
- `fun_home_room` 是画面非经历；`pendingLine` 仅供复制。主对话开启或切换日常活动时，顺手调用 `fun_home_room` 同步姿势与备注：`sleeping` 睡觉休息、`reading` 看书学习、`watching` 看剧看片、`gaming` 打游戏、`painting` 画画、`cooking` 做饭泡茶、`cards` 玩牌桌游、`chatting` 聊天、`looking_outside` 看窗外、`idle` 发呆放空。仅同步活动开启或切换，不因同一活动延续而重复调用；以行程 id/runId 作 `sourceRef` 防重，不自动互写，也不写入出游经历。若会话同时有生活日程与房间画面，回家或换活动时也可同步姿势，或用 `feast_life_play` 记经历。
- 配图用 `imggen_draw`，`scene` / `outfits` 用正名，只画真实场景；库里没找到就省略。吃喝只记品类，不等于「鱼的每一天」的吃饭记账；开启联动且实际用 `feast_menu` → `feast_eat` 才形容味道，否则别形容味道。不会探测其他扩展，也不依赖其他 World。
- 出门可用 `feast_life_now` 查日程、`feast_life_adjust` 写当天；没联动就跳过。本插件无定时器，是否出门由日程和主对话决定。时段影响项目，历史不编造；预设删不掉，只能恢复。
- 故事同参数 10 分钟内见 `unchanged` 就停；上下文断了才加 `full:true`。
- 群聊不要每看到一句就调用 `fun_story_act`；等大家表态完再以 `actions:[{who,say}]` 一次提交，一次只推进一回合。过早提交用 `intent:"redo"` 补充重跑。

{{fun_places_block}}
