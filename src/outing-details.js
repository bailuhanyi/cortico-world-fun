import { VENUES } from './venues.js';

const originals = new Map(VENUES.map(venue => [venue.id, venue]));
const scenes = {
  amusement: ['摩天轮', 17, '天光从座舱底下漏下来，地上排着一圈彩色的影子。', '一整圈灯从最底下往上亮，最后一盏慢了半拍。', '检票口的小黑板上，多了一张用粉笔画的星空。', '星空小票'],
  aquarium: ['水母缸', 15, '透明的小伞一张一合，缸底的细沙也跟着起伏。', '水母缸换上暮蓝色的灯，一团小水母挤成了一朵云。', '玻璃边添了一排小画，画的是水母从出生到长大的样子。', '水母明信片'],
  templefair: ['太鼓台', 20, '试鼓声刚落，屋檐上的麻雀齐刷刷转了个方向。', '最后一排灯笼也亮了，鼓点一下子变得很轻。', '上回还在台下学打拍子的小孩，今天站到了鼓前。'],
  con: ['海报墙', 14, '有人在海报边留了一小叠便签，请路过的人补上故事的最后一句。', '几张手绘的小鱼从墙角排到了出口。', '上次空着的一格被填满了，画的是一整个会场的背影。'],
  cinema: ['走廊的海报墙', 18, '一束阳光只照亮了海报里那扇窗。', '灯箱一明一暗，海报上的列车像是开动了。', '有人用旧票根拼出了一台小小的放映机。', '胶片书签'],
  zoo: ['长颈鹿区', 13, '一只长颈鹿小心翼翼地绕开树枝，去够最高的叶子。', '几条长影子并排躺在草地上，偶尔有一条会弯下去。', '围栏旁的身高牌上又添了一条新刻度。'],
  park: ['湖边长椅', 16, '鸭子排成一列钻过桥洞，出来时多了一只。', '落日被湖水晃散，长椅底下也跟着亮起来。', '椅背上的小木牌换了，刻着这棵树从前的名字。'],
  arcade: ['音游机台', 18, '隔壁两台机器碰巧放起了同一首歌。', '玻璃上映着满屏彩灯，有人在旁边无声地跟拍。', '屏幕旁多了一张手写的双人合拍小抄。'],
  ktv: ['点歌屏', 21, '有人给一整页歌名排了顺序，连起来恰好是一封信。', '屏保里一条蓝鲸慢悠悠游过歌词。', '怀旧专区又添了一首只有口哨声的歌。'],
  museum: ['临展', 13, '光从天窗落在展柜上，青铜鸟的影子刚好停在树纹旁。', '讲解员转动一面小镜子，墙上浮出一张古老的星图。', '出口新放了一枚展览印章，印泥是少见的孔雀蓝。', '临展星图书签'],
  catcafe: ['靠窗的坐垫', 16, '橘猫伸出一只爪子，按住了窗帘跑动的影子。', '一排猫耳朵追着窗外亮起的招牌转了过去。', '窗边换了新坐垫，旧坐垫却被猫叼回了原位。'],
  hiking: ['山顶的大石头', 11, '一片低云慢慢退去，山下的河像一根银线。', '风把远处的钟声送到山顶，数到第三下就听不见了。', '石头旁的木牌上新刻了沿途山峰的轮廓。', '山脊拓印章'],
  cafe: ['靠窗的位子', 15, '一只麻雀站在窗台，隔着玻璃跟桌上的糖包较劲。', '窗框的影子慢慢爬过桌面，正好给一本书画了条书签线。', '玻璃下压着一张新画的小地图，标出了街角那棵开花的树。', '手绘街角杯垫'],
  milktea: ['门口的台阶', 17, '送冰的车刚开走，台阶边留下几颗冒着凉气的小冰珠。', '霓虹灯在地砖上投出一只发光的柠檬。', '招牌旁多了一幅粉笔画，画了半杯漂在云里的奶茶。'],
  diner: ['窗边的位子', 14, '厨房的蒸汽把窗户蒙白了，有人画了一只圆脸猫。', '窗外的灯随着传菜铃的声音一盏盏亮起。', '窗台那盆小葱剪过一茬，又冒出了嫩尖。'],
  library: ['书架之间', 16, '阳光穿过书脊间的一条缝，在地上投出一道细线。', '推车在过道尽头停住，书页被晚风轻轻翻了一下。', '书架侧面新增了读者留言，最短的一条只写着“等到了”。', '压花借阅卡'],
  market: ['街尾的台阶', 20, '有人蹲在街尾给纸灯笼描最后一笔。', '台阶上一串纸灯随风摇起来，整条小街都像在点头。', '街尾多了一个用旧勺子敲曲子的小摊。'],
  bathhouse: ['休息区的躺椅', 16, '竹帘外的树影慢慢扫过一排躺椅。', '有人把毛巾叠成了两只相互依偎的小天鹅。', '墙上的风景画换成了雪山，水汽在山顶结成一小滴。'],
  thrift: ['旧书摊', 10, '一本旧地图册摊在晨光里，折痕刚好沿着一条河。', '摊主把一叠老车票夹进了不同年代的旅行册。', '角落的铁盒又打开了，里面多了一张通往旧码头的车票。', '旧码头车票'],
  riverside: ['下到水边的台阶', 17, '水退了一阶，小石子上留着一圈亮晶晶的细沙。', '一盏河灯顺着水流漂来，照亮台阶缝里一颗蓝色的玻璃珠。', '潮水露出一行歪歪扭扭的脚印，走到水边就不见了。', '蓝色玻璃珠'],
};

export function localScenes(venue, area, nowMin, visits) {
  const scene = scenes[venue.id];
  const original = originals.get(venue.id);
  if (!original || !scene || scene[0] !== area || original.name !== venue.name ||
    original.randomEvents !== venue.randomEvents || original.areas !== venue.areas) return [];
  const [, split, early, late, revisit] = scene;
  const daytime = nowMin >= 4 * 60 && nowMin < split * 60;
  const current = daytime ? early : late;
  return visits > 0 ? [current, revisit] : [current];
}

export function specialOffer(session) {
  const scene = scenes[session?.placeId];
  if (!scene?.[5] || session.storyRun) return null;
  const [area, , , late, revisit, item] = scene;
  const found = session.timeline?.find(entry => entry.kind === 'event' && entry.area === area &&
    (entry.text === late || entry.text === revisit));
  return found ? { item, area, event: found.text } : null;
}

export function souvenirMenu(session, venue) {
  const regular = venue.souvenirs ?? [];
  const offer = specialOffer(session);
  return offer && !regular.includes(offer.item) ? [...regular, offer.item] : regular;
}
