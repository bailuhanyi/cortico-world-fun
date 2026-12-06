## 从0开始的肥鱼大冒险

出游 `fun_places`→`fun_go`（续逛带 tripId）→`fun_wander`→`fun_home`，以回执为准。

- `fun_place_save` 只新建或修改自建地点，不可改内置预设；`setHome: true` 设住所。预设删不掉，只能恢复。
- `fun_home_room` 仅同步活动开启或切换画面，不自动互写。若会话同时有生活日程与房间画面，回家或换活动时也可同步姿势，或用 `feast_life_play` 记经历。使用 `feast_life_play` 记经历时以行程 id/runId 作 `sourceRef` 防重。
- 配图 `imggen_draw`；`scene`/`outfits` 用正名与真实场景，库里没找到就省略。吃喝只记品类，不等于「鱼的每一天」的吃饭记账；开启联动且实际用 `feast_menu` → `feast_eat` 才形容味道，否则别形容味道。不会探测或依赖其他 World。
- 用 `feast_life_now` 查日程，无联动跳过；无定时器，出门看日程与主对话，不编历史。
- 故事同参 10 分钟内见 `unchanged` 就停；断上下文用 `full:true`。
- 群聊不要每看到一句就调用；表态完用 `actions:[{who,say}]` 汇总，一次只推进一回合；早提交用 `intent:"redo"` 重跑。

{{fun_places_block}}
