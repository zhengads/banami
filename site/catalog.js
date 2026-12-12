// Episode IDs are durable storage keys. Keep the original episode numbers for partial series.
const FILMS = [
  {
    id: "spring", title: "春之使者", original: "Spring", year: 2019, panel: 0,
    genres: ["奇幻", "冒险", "治愈"], director: "Andy Goralczyk", studio: "Blender Animation Studio",
    intro: "寒冬迟迟不肯离开山谷。小牧羊女和她的狗走进迷雾笼罩的森林，唤醒沉睡在古树之间的巨灵。",
    episodes: [["spring", "春之使者", 464]]
  },
  {
    id: "pepper", title: "胡椒与萝卜", original: "Pepper & Carrot", year: 2022, panel: 1,
    genres: ["奇幻", "喜剧", "日常"], director: "Stas Kholodilin", studio: "Morevna Project · David Revoy",
    intro: "离魔药大赛只剩一天，囊中羞涩的小女巫胡椒骑上扫帚，带着橘猫萝卜满世界搜罗神秘材料。",
    episodes: [["pepper3", "第 3 话　秘密原料", 205], ["pepper4", "第 4 话　灵光一现", 215]]
  },
  {
    id: "charge", title: "最后的电量", original: "Charge", year: 2022, panel: 2,
    genres: ["科幻", "动作"], director: "Hjalti Hjálmarsson", studio: "Blender Studio",
    intro: "在能源枯竭的城市里，一位老人潜入自动化工厂，想偷走一块电池。黑暗中，巡逻机器人的眼睛忽然亮了起来。",
    episodes: [["charge", "最后的电量", 263]]
  },
  {
    id: "coffee", title: "咖啡飞奔", original: "Coffee Run", year: 2020, panel: 3,
    genres: ["日常", "爱情", "奇幻"], director: "Hjalti Hjálmarsson", studio: "Blender Animation Studio",
    intro: "一口咖啡下肚，女孩跑进了记忆中的城市。摩天轮、雨伞和街角的咖啡馆，一段感情在奔跑中重新上演。",
    episodes: [["coffee", "咖啡飞奔", 185]]
  },
  {
    id: "cam", title: "羊驼历险记", original: "Caminandes", year: 2013, panel: 4,
    genres: ["喜剧", "冒险", "治愈"], director: "Pablo Vázquez", studio: "Blender Institute",
    intro: "山那边的草似乎格外鲜嫩。为了吃上一口，贪吃的羊驼科罗得想办法越过围栏，还得和一只小企鹅争夺浆果。",
    episodes: [["cam2", "第 2 话　围栏那边", 146], ["cam3", "第 3 话　雪地伙伴", 150]]
  },
  {
    id: "hero", title: "英雄", original: "Hero", year: 2018, panel: 5,
    genres: ["冒险", "动作", "科幻"], director: "Daniel Martínez Lara", studio: "Blender Foundation · Daniel Martínez Lara",
    intro: "沙漠城市的天空中，一次夺回光球的追逐战拉开序幕。穿过层层云雾，英雄终于看清了自己的对手。",
    episodes: [["hero", "英雄", 237]]
  },
  {
    id: "sintel", title: "辛特尔", original: "Sintel", year: 2010,
    genres: ["奇幻", "冒险", "剧情"], director: "Colin Levy", studio: "Blender Foundation",
    intro: "少女辛特尔救下了一只受伤的幼龙，给它取名小鳞。一次意外让他们失散，从此她独自踏上穿越荒漠与雪山的寻龙之旅。",
    episodes: [["sintel", "辛特尔", 888]]
  },
  {
    id: "wing", title: "太空大冒险", original: "Wing It!", year: 2023,
    genres: ["科幻", "喜剧", "冒险"], director: "Rik Schutte", studio: "Blender Studio",
    intro: "一只埋头搞发明的猫和一只好奇心过剩的狗，意外启动了还没完工的飞船。这次试飞，可没人安排降落。",
    episodes: [["wing", "太空大冒险", 238]]
  }
];

const FEATURES = ["frieren", "sintel", "spring", "pepper", "charge"];
const SOURCES = {
  sintel: ["Sintel", "3.0", "https://durian.blender.org/about/"],
  spring: ["Spring", "4.0", "https://studio.blender.org/projects/spring/pages/about/"],
  coffee: ["Coffee Run", "4.0", "https://studio.blender.org/projects/coffee-run/pages/licensing/"],
  wing: ["Wing It!", "4.0", "https://studio.blender.org/projects/wing-it/pages/licensing/"],
  hero: ["Hero", "4.0", "https://studio.blender.org/projects/hero/"],
  charge: ["Charge", "4.0", "https://studio.blender.org/projects/charge/"],
  cam2: ["Caminandes 2 · Gran Dillama", "3.0", "https://video.blender.org/w/fb70d459-48d2-4db5-adba-813c84f9200a"],
  cam3: ["Caminandes 3 · Llamigos", "4.0", "https://video.blender.org/w/23f3ef79-15dc-44c5-aa45-cf92e78a4509"],
  pepper3: ["Pepper & Carrot 3", "4.0", "https://archive.org/details/pepper-carrot-episode-3-the-secret-ingredients-english", true],
  pepper4: ["Pepper & Carrot 4", "4.0", "https://archive.org/details/pepper-carrot-episode-4-stroke-of-genius-1080p", true]
};
