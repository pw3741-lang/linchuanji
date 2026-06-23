/* ===================================
   林川集 — 核心交互逻辑
   支持：预设文章 + 后台创建文章
   =================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "linchuan-admin-posts";
  var TAG_OVERRIDES_KEY = "linchuan-tag-overrides";

  /* ===== 标签覆盖记录（与后台同步） ===== */
  function getTagOverrides() {
    try {
      var raw = localStorage.getItem(TAG_OVERRIDES_KEY);
      return raw ? JSON.parse(raw) : { renames: {}, deleted: [], standalone: [] };
    } catch (e) {
      return { renames: {}, deleted: [], standalone: [] };
    }
  }

  function resolveTagName(tag) {
    var overrides = getTagOverrides();
    var current = tag;
    var visited = {};
    while (overrides.renames[current] && !visited[current]) {
      visited[current] = true;
      current = overrides.renames[current];
    }
    if (overrides.deleted.indexOf(current) !== -1) return null;
    return current;
  }

  // 获取文章的有效标签（应用覆盖后）
  function getEffectiveTags(post) {
    var result = [];
    (post.tags || []).forEach(function (tag) {
      var resolved = resolveTagName(tag);
      if (resolved && result.indexOf(resolved) === -1) {
        result.push(resolved);
      }
    });
    return result;
  }

  /* ===== 主题切换 ===== */
  function initTheme() {
    const toggle = document.getElementById("themeToggle");
    if (!toggle) return;

    const savedTheme = localStorage.getItem("linchuan-theme") || "light";
    applyTheme(savedTheme);

    toggle.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "light" ? "dark" : "light";
      applyTheme(next);
      localStorage.setItem("linchuan-theme", next);
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const toggle = document.getElementById("themeToggle");
    if (toggle) {
      toggle.textContent = theme === "light" ? "🌙" : "☀️";
    }
  }

  /* ===== 移动端菜单 ===== */
  function initMobileMenu() {
    const toggle = document.getElementById("menuToggle");
    const links = document.getElementById("navLinks");
    if (!toggle || !links) return;

    toggle.addEventListener("click", function () {
      links.classList.toggle("open");
    });

    links.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        links.classList.remove("open");
      });
    });
  }

  /* ===== 页脚年份 ===== */
  function initFooterYear() {
    const el = document.getElementById("footerYear");
    if (el) {
      el.textContent = "© " + new Date().getFullYear() + " 林川";
    }
  }

  /* ===== 日期格式化 ===== */
  function formatDate(dateStr) {
    var d = new Date(dateStr);
    var months = ["一月", "二月", "三月", "四月", "五月", "六月",
      "七月", "八月", "九月", "十月", "十一月", "十二月"];
    return d.getFullYear() + "年 " + months[d.getMonth()] + d.getDate() + "日";
  }

  /* ===== 数据层：合并预设文章和后台创建的文章 ===== */
  function getLocalPosts() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  // 获取被本地文章替代的预设文章 ID
  function getReplacedPresetIds() {
    var local = getLocalPosts();
    var replaced = {};
    local.forEach(function (p) {
      if (p._replacesPreset) {
        replaced[p._replacesPreset] = true;
      }
    });
    return replaced;
  }

  // 合并所有文章（预设 + 本地），去除被替代的预设文章
  function getAllPosts() {
    var replaced = getReplacedPresetIds();
    var preset = POSTS.filter(function (p) {
      return !replaced[p.id]; // 排除被替代的
    });
    var local = getLocalPosts();
    var combined = preset.concat(local);

    // 按日期降序排列
    combined.sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });
    return combined;
  }

  // 根据 ID 查找文章
  function findPostById(id) {
    var all = getAllPosts();
    return all.find(function (p) { return p.id === id; });
  }

  /* ===== 提取所有标签 ===== */
  function getAllTags() {
    var tagSet = {};
    getAllPosts().forEach(function (post) {
      getEffectiveTags(post).forEach(function (tag) {
        tagSet[tag] = (tagSet[tag] || 0) + 1;
      });
    });
    // 加入独立标签
    getTagOverrides().standalone.forEach(function (tag) {
      var resolved = resolveTagName(tag);
      if (resolved && !tagSet[resolved]) tagSet[resolved] = 0;
    });
    return Object.keys(tagSet).sort(function (a, b) {
      return tagSet[b] - tagSet[a];
    });
  }

  /* ===== 首页：文章列表渲染 ===== */
  function renderArticleList(filterTag) {
    var container = document.getElementById("articleList");
    if (!container) return;

    var posts = getAllPosts();
    if (filterTag && filterTag !== "all") {
      posts = posts.filter(function (p) {
        return getEffectiveTags(p).indexOf(filterTag) !== -1;
      });
    }

    if (posts.length === 0) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<div class="empty-state-icon">📜</div>' +
        "<p>此分類下暫無文章</p>" +
        "</div>";
      return;
    }

    var html = "";
    posts.forEach(function (post) {
      var tagsHtml = getEffectiveTags(post)
        .map(function (t) {
          return '<span class="article-card-tag">' + escapeHtml(t) + "</span>";
        })
        .join("");

      html +=
        '<a class="article-card" href="post.html?id=' + encodeURIComponent(post.id) + '">' +
        '<div class="article-card-header">' +
        '<h3 class="article-card-title">' + escapeHtml(post.title) + "</h3>" +
        '<span class="article-card-date">' + formatDate(post.date) + "</span>" +
        "</div>" +
        '<p class="article-card-excerpt">' + escapeHtml(post.excerpt || "") + "</p>" +
        '<div class="article-card-tags">' + tagsHtml + "</div>" +
        "</a>";
    });

    container.innerHTML = html;
    container.classList.remove("fade-in-stagger");
    void container.offsetWidth;
    container.classList.add("fade-in-stagger");
  }

  /* ===== 首页：标签筛选 ===== */
  function renderTagFilter(activeTag) {
    var container = document.getElementById("tagFilter");
    if (!container) return;

    var tags = getAllTags();
    var html =
      '<button class="tag-chip ' + (!activeTag || activeTag === "all" ? "active" : "") + '" data-tag="all">全部</button>';

    tags.forEach(function (tag) {
      html +=
        '<button class="tag-chip ' + (activeTag === tag ? "active" : "") + '" data-tag="' + escapeHtml(tag) + '">' +
        escapeHtml(tag) +
        "</button>";
    });

    container.innerHTML = html;

    container.querySelectorAll(".tag-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var tag = this.getAttribute("data-tag");
        renderTagFilter(tag);
        renderArticleList(tag);
      });
    });
  }

  /* ===== 文章详情页 ===== */
  function renderPostPage() {
    var container = document.getElementById("postContainer");
    if (!container) return;

    var params = new URLSearchParams(window.location.search);
    var postId = params.get("id");

    if (!postId) {
      container.innerHTML =
        '<div class="empty-state"><div class="empty-state-icon">📜</div><p>未指定文章</p>' +
        '<p><a href="index.html" class="back-link">← 返回文章列表</a></p></div>';
      return;
    }

    var post = findPostById(postId);

    if (!post) {
      container.innerHTML =
        '<div class="empty-state"><div class="empty-state-icon">📜</div><p>文章不存在</p>' +
        '<p><a href="index.html" class="back-link">← 返回文章列表</a></p></div>';
      return;
    }

    document.title = post.title + " — 林川集";

    // 渲染文章框架（标签、导航等）
    var allPosts = getAllPosts();
    var idx = allPosts.findIndex(function (p) { return p.id === postId; });
    var prevPost = idx > 0 ? allPosts[idx - 1] : null;
    var nextPost = idx < allPosts.length - 1 ? allPosts[idx + 1] : null;

    function renderArticle(bodyHtml) {
      var tagsHtml = getEffectiveTags(post)
        .map(function (t) {
          return '<a class="post-tag" href="index.html">' + escapeHtml(t) + "</a>";
        })
        .join("");

      var navHtml = "";
      if (prevPost) {
        navHtml += '<a href="post.html?id=' + encodeURIComponent(prevPost.id) + '">← ' + escapeHtml(prevPost.title) + "</a>";
      }
      if (nextPost) {
        navHtml += '<a href="post.html?id=' + encodeURIComponent(nextPost.id) + '">' + escapeHtml(nextPost.title) + " →</a>";
      }

      container.innerHTML =
        '<article class="fade-in">' +
        '<div class="post-header">' +
        '<div class="post-seal">林川<br>之印</div>' +
        '<h1 class="post-title">' + escapeHtml(post.title) + "</h1>" +
        '<div class="post-meta">' +
        '<span class="post-meta-item">📅 ' + formatDate(post.date) + "</span>" +
        '<span class="post-tags">' + tagsHtml + "</span>" +
        "</div>" +
        "</div>" +
        '<div class="markdown-body">' + bodyHtml + "</div>" +
        '<div class="post-footer">' +
        '<a href="index.html" class="back-link">← 返回文章列表</a>' +
        '<div class="post-nav">' + navHtml + "</div>" +
        "</div>" +
        "</article>";

      window.scrollTo(0, 0);
    }

    // 获取正文内容
    // 本地文章直接使用存储的 content 字段
    // 预设文章通过 fetch 加载 .md 文件
    if (post.content) {
      // 后台创建/编辑的文章
      renderArticle(marked.parse(post.content));
    } else if (post.file) {
      // 预设文章
      fetch(post.file)
        .then(function (res) {
          if (!res.ok) throw new Error("File not found");
          return res.text();
        })
        .then(function (md) {
          renderArticle(marked.parse(md));
        })
        .catch(function (err) {
          container.innerHTML =
            '<div class="empty-state"><div class="empty-state-icon">📜</div>' +
            "<p>文章加載失敗</p>" +
            '<p style="font-size:0.85rem;opacity:0.6">' + escapeHtml(err.message) + "</p>" +
            '<p><a href="index.html" class="back-link">← 返回文章列表</a></p></div>';
        });
    } else {
      renderArticle("<p>（無內容）</p>");
    }
  }

  /* ===== 关于页面 ===== */
  function renderAboutPage() {
    var contentEl = document.getElementById("aboutContent");
    var statsEl = document.getElementById("statsGrid");
    if (!contentEl) return;

    var allPosts = getAllPosts();

    // 统计卡片
    if (statsEl) {
      var tagCount = getAllTags().length;
      var latestDate = allPosts[0] ? allPosts[0].date : "—";

      statsEl.innerHTML =
        '<div class="stat-card"><span class="stat-number">' + allPosts.length + "</span><span class='stat-label'>文章</span></div>" +
        '<div class="stat-card"><span class="stat-number">' + tagCount + "</span><span class='stat-label'>標籤</span></div>" +
        '<div class="stat-card"><span class="stat-number">' + (latestDate !== "—" ? latestDate.substring(0, 4) : "—") + "</span><span class='stat-label'>始筆</span></div>";
    }

    // 加载关于页面 Markdown
    fetch(SITE_CONFIG.aboutPage)
      .then(function (res) {
        if (!res.ok) throw new Error("About file not found");
        return res.text();
      })
      .then(function (md) {
        contentEl.innerHTML = marked.parse(md);
      })
      .catch(function () {
        contentEl.innerHTML =
          "<h2>關於林川</h2>" +
          "<p>林川者，山間之人也。好讀書，愛山水，喜以文字記錄所思所感。</p>" +
          "<p>此間所錄，皆為日常所思、讀書所悟、山水所感。不求聞達，但求心安。</p>" +
          "<h2>文集緣起</h2>" +
          "<p>古人云：「文章合為時而著，歌詩合為事而作。」今以博客為紙筆，以網絡為山河，記錄一時之心緒。</p>";
      });
  }

  /* ===== HTML 转义 ===== */
  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /* ===== 页面路由 ===== */
  function init() {
    initTheme();
    initMobileMenu();
    initFooterYear();

    var path = window.location.pathname.split("/").pop() || "index.html";

    if (path === "index.html" || path === "" || path === "index") {
      renderTagFilter("all");
      renderArticleList("all");
    } else if (path === "post.html" || path === "post") {
      renderPostPage();
    } else if (path === "about.html" || path === "about") {
      renderAboutPage();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
