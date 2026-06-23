/* ===================================
   林川集 — 文章配置文件
   新增文章时在此添加条目即可
   =================================== */

const SITE_CONFIG = {
  name: "林川集",
  author: "林川",
  motto: "山高水长 · 字以载道",
  // 关于页面 Markdown 文件路径
  aboutPage: "posts/about.md"
};

/**
 * 文章列表配置
 * - id: 唯一标识，同时也是 posts/ 目录下的文件名（不含 .md）
 * - title: 文章标题
 * - date: 发布日期 (YYYY-MM-DD)
 * - tags: 标签数组
 * - excerpt: 摘要
 * - file: Markdown 文件路径
 */
const POSTS = [
  {
    id: "shan-zhong-qing-chen",
    title: "山中之清晨",
    date: "2025-06-15",
    tags: ["随笔", "自然"],
    excerpt: "晨起推窗，雾气如纱，山色空蒙。林间鸟鸣，似在耳畔，又似在云端。此间意境，非亲历不能知也。",
    file: "posts/shan-zhong-qing-chen.md"
  },
  {
    id: "du-shu-lu-yi",
    title: "读书录（一）：读《人间词话》",
    date: "2025-06-08",
    tags: ["读书", "评论"],
    excerpt: "王国维先生以境界论词，谓有有我之境，有无我之境。读至此，不禁掩卷深思。人生在世，何者为我，何者为物？",
    file: "posts/du-shu-lu-yi.md"
  },
  {
    id: "yu-hou-xian-si",
    title: "雨后闲思",
    date: "2025-05-28",
    tags: ["随笔", "自然"],
    excerpt: "一场雨后，天地如洗。院中芭蕉，叶上珠圆。坐于廊下，听檐间余滴，思绪随风，忽远忽近。",
    file: "posts/yu-hou-xian-si.md"
  },
  {
    id: "cha-hua-yi-shi",
    title: "茶话一时",
    date: "2025-05-20",
    tags: ["生活", "随笔"],
    excerpt: "友人来访，煮水烹茶。龙井一盏，清香入脾。闲谈之间，不觉日影已移。人生快事，莫过于此。",
    file: "posts/cha-hua-yi-shi.md"
  },
  {
    id: "yue-xia-du-xing",
    title: "月下独行",
    date: "2025-05-10",
    tags: ["随笔", "自然"],
    excerpt: "夜深人静，月色入户。披衣而出，独步于庭。清辉满地，树影婆娑。此时之心，如止水，如明镜。",
    file: "posts/yue-xia-du-xing.md"
  },
  {
    id: "gu-jin-jiao-si",
    title: "古今交思",
    date: "2025-04-22",
    tags: ["评论", "随笔"],
    excerpt: "今人之思，古人之笔。虽隔千载，心有灵犀。读古书，如对古人；写今字，如续古脉。文以载道，古今一也。",
    file: "posts/gu-jin-jiao-si.md"
  }
];

// 按日期降序排列
POSTS.sort((a, b) => new Date(b.date) - new Date(a.date));
