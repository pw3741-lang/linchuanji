/* ===================================
   林川集 — 管理后台核心逻辑
   =================================== */

(function () {
  "use strict";

  /* ===== 配置 ===== */
  var STORAGE_KEY = "linchuan-admin-posts";
  var AUTH_KEY = "linchuan-admin-auth";
  var PASSWORD_KEY = "linchuan-admin-password";
  var DEFAULT_PASSWORD = "linchuan"; // 默认密码，可在后台修改
  var TAG_OVERRIDES_KEY = "linchuan-tag-overrides"; // 标签覆盖记录

  /* ===== DOM 引用 ===== */
  var loginOverlay = document.getElementById("loginOverlay");
  var adminLayout = document.getElementById("adminLayout");
  var loginBtn = document.getElementById("loginBtn");
  var loginPassword = document.getElementById("loginPassword");
  var loginError = document.getElementById("loginError");
  var logoutBtn = document.getElementById("logoutBtn");
  var themeToggle = document.getElementById("themeToggle");
  var postTableBody = document.getElementById("postTableBody");
  var searchInput = document.getElementById("searchInput");
  var newPostBtn = document.getElementById("newPostBtn");
  var exportBtn = document.getElementById("exportBtn");
  var importBtn = document.getElementById("importBtn");
  var importFileInput = document.getElementById("importFileInput");
  var tagGrid = document.getElementById("tagGrid");
  var newTagInput = document.getElementById("newTagInput");
  var addTagBtn = document.getElementById("addTagBtn");

  // 编辑器
  var editorOverlay = document.getElementById("editorOverlay");
  var editorTitle = document.getElementById("editorTitle");
  var editorSave = document.getElementById("editorSave");
  var editorCancel = document.getElementById("editorCancel");
  var editTitle = document.getElementById("editTitle");
  var editDate = document.getElementById("editDate");
  var editExcerpt = document.getElementById("editExcerpt");
  var editContent = document.getElementById("editContent");
  var mdPreview = document.getElementById("mdPreview");
  var tagInputContainer = document.getElementById("tagInputContainer");
  var tagInputField = document.getElementById("tagInputField");
  var tagSuggestions = document.getElementById("tagSuggestions");

  // 确认框
  var confirmOverlay = document.getElementById("confirmOverlay");
  var confirmIcon = document.getElementById("confirmIcon");
  var confirmTitle = document.getElementById("confirmTitle");
  var confirmMsg = document.getElementById("confirmMsg");
  var confirmOk = document.getElementById("confirmOk");
  var confirmCancel = document.getElementById("confirmCancel");

  // Toast
  var toast = document.getElementById("toast");

  /* ===== 状态 ===== */
  var editingId = null; // 当前编辑的文章 ID（null = 新建）
  var currentTags = []; // 当前编辑的标签数组
  var confirmCallback = null; // 确认框回调

  /* ===== 工具函数 ===== */
  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function formatDate(dateStr) {
    if (!dateStr) return "—";
    var d = new Date(dateStr);
    return d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
  }

  function showToast(msg, type) {
    toast.textContent = msg;
    toast.className = "admin-toast" + (type ? " " + type : "");
    requestAnimationFrame(function () {
      toast.classList.add("show");
    });
    setTimeout(function () {
      toast.classList.remove("show");
    }, 2500);
  }

  function showConfirm(title, msg, icon, callback) {
    confirmTitle.textContent = title;
    confirmMsg.textContent = msg;
    confirmIcon.textContent = icon || "⚠️";
    confirmCallback = callback;
    confirmOverlay.classList.add("show");
  }

  function hideConfirm() {
    confirmOverlay.classList.remove("show");
    confirmCallback = null;
  }

  function generateId(title) {
    var base = "post-" + Date.now().toString(36);
    return base;
  }

  /* ===== 数据层 ===== */
  function getPassword() {
    return localStorage.getItem(PASSWORD_KEY) || DEFAULT_PASSWORD;
  }

  function setPassword(newPwd) {
    localStorage.setItem(PASSWORD_KEY, newPwd);
  }

  function getLocalPosts() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocalPosts(posts) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  }

  function getAllPosts() {
    // 合并预设文章和本地文章
    var preset = POSTS.map(function (p) {
      return Object.assign({}, p, { _source: "preset" });
    });
    var local = getLocalPosts().map(function (p) {
      return Object.assign({}, p, { _source: "local" });
    });
    return preset.concat(local).sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });
  }

  function getAllTags() {
    var tagSet = {};
    getAllPosts().forEach(function (post) {
      (post.tags || []).forEach(function (tag) {
        var resolved = resolveTagName(tag);
        tagSet[resolved] = (tagSet[resolved] || 0) + 1;
      });
    });
    // 加入独立标签
    getTagOverrides().standalone.forEach(function (tag) {
      if (!tagSet[tag]) tagSet[tag] = 0;
    });
    return Object.keys(tagSet).sort(function (a, b) {
      return tagSet[b] - tagSet[a];
    });
  }

  /* ===== 标签覆盖记录 ===== */
  function getTagOverrides() {
    try {
      var raw = localStorage.getItem(TAG_OVERRIDES_KEY);
      return raw ? JSON.parse(raw) : { renames: {}, deleted: [], standalone: [] };
    } catch (e) {
      return { renames: {}, deleted: [], standalone: [] };
    }
  }

  function saveTagOverrides(overrides) {
    localStorage.setItem(TAG_OVERRIDES_KEY, JSON.stringify(overrides));
  }

  // 将原始标签名解析为当前显示名（应用重命名映射）
  function resolveTagName(tag) {
    var overrides = getTagOverrides();
    var current = tag;
    // 链式查找：A → B → C
    var visited = {};
    while (overrides.renames[current] && !visited[current]) {
      visited[current] = true;
      current = overrides.renames[current];
    }
    // 如果被删除，返回 null
    if (overrides.deleted.indexOf(current) !== -1) return null;
    return current;
  }

  // 检查标签是否被删除
  function isTagDeleted(tag) {
    var resolved = resolveTagName(tag);
    return resolved === null;
  }

  /* ===== 标签管理：渲染 ===== */
  function getTagStats() {
    var stats = {};
    getAllPosts().forEach(function (post) {
      (post.tags || []).forEach(function (tag) {
        var resolved = resolveTagName(tag);
        if (resolved === null) return;
        if (!stats[resolved]) stats[resolved] = { count: 0, posts: [] };
        stats[resolved].count++;
        stats[resolved].posts.push(post);
      });
    });
    // 独立标签
    getTagOverrides().standalone.forEach(function (tag) {
      if (!stats[tag]) stats[tag] = { count: 0, posts: [] };
    });
    return stats;
  }

  function renderTagGrid() {
    var stats = getTagStats();
    var tagNames = Object.keys(stats).sort(function (a, b) {
      return stats[b].count - stats[a].count;
    });

    if (tagNames.length === 0) {
      tagGrid.innerHTML =
        '<div class="admin-empty" style="grid-column:1/-1;">' +
        '<div class="admin-empty-icon">🏷️</div>' +
        "<p>暫無標籤，請在上方新增</p></div>";
      return;
    }

    var html = "";
    tagNames.forEach(function (tag) {
      var info = stats[tag];
      html +=
        '<div class="tag-card" data-tag="' + escapeHtml(tag) + '">' +
        '<div class="tag-card-row">' +
        '<span class="tag-card-name" data-original="' + escapeHtml(tag) + '">' + escapeHtml(tag) + "</span>" +
        '<span class="tag-card-count">' + info.count + ' 篇</span>' +
        "</div>" +
        '<div class="tag-card-actions">' +
        '<button class="tag-card-btn rename-btn">✎ 重命名</button>' +
        '<button class="tag-card-btn delete-btn">🗑 刪除</button>' +
        "</div>" +
        "</div>";
    });

    tagGrid.innerHTML = html;

    // 绑定事件
    tagGrid.querySelectorAll(".tag-card").forEach(function (card) {
      var nameEl = card.querySelector(".tag-card-name");
      var renameBtn = card.querySelector(".rename-btn");
      var deleteBtn = card.querySelector(".delete-btn");

      // 重命名
      renameBtn.addEventListener("click", function () {
        startRenameTag(nameEl, renameBtn);
      });

      // 双击也可重命名
      nameEl.addEventListener("dblclick", function () {
        startRenameTag(nameEl, renameBtn);
      });

      // 删除
      deleteBtn.addEventListener("click", function () {
        var tagName = nameEl.getAttribute("data-original");
        handleDeleteTag(tagName, info ? info.count : 0);
      });
    });
  }

  function startRenameTag(nameEl, renameBtn) {
    nameEl.classList.add("editing");
    nameEl.contentEditable = "true";
    nameEl.focus();
    // 选中全部文字
    var range = document.createRange();
    range.selectNodeContents(nameEl);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    renameBtn.textContent = "💾 保存";
    renameBtn.classList.add("save-btn");
    renameBtn.classList.remove("rename-btn");

    var originalName = nameEl.getAttribute("data-original");

    // 保存事件
    var saveHandler = function () {
      var newName = nameEl.textContent.trim();
      if (!newName) {
        showToast("標籤名不能為空", "error");
        nameEl.textContent = originalName;
      } else if (newName !== originalName) {
        handleRenameTag(originalName, newName);
      }
      exitRenameMode(nameEl, renameBtn, originalName, saveHandler, keyHandler);
    };

    var keyHandler = function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        saveHandler();
      } else if (e.key === "Escape") {
        nameEl.textContent = originalName;
        exitRenameMode(nameEl, renameBtn, originalName, saveHandler, keyHandler);
      }
    };

    renameBtn.addEventListener("click", saveHandler);
    nameEl.addEventListener("keydown", keyHandler);
  }

  function exitRenameMode(nameEl, renameBtn, originalName, saveHandler, keyHandler) {
    nameEl.contentEditable = "false";
    nameEl.classList.remove("editing");
    nameEl.textContent = originalName;
    nameEl.setAttribute("data-original", originalName);
    renameBtn.textContent = "✎ 重命名";
    renameBtn.classList.remove("save-btn");
    renameBtn.classList.add("rename-btn");
    renameBtn.removeEventListener("click", saveHandler);
    nameEl.removeEventListener("keydown", keyHandler);
  }

  /* ===== 标签管理：重命名 ===== */
  function handleRenameTag(oldName, newName) {
    var overrides = getTagOverrides();

    // 如果已有同名标签，合并
    var allTags = getAllTags();
    if (allTags.indexOf(newName) !== -1 && newName !== oldName) {
      showConfirm(
        "合併標籤",
        "標籤「" + newName + "」已存在。確定要將「" + oldName + "」合併到「" + newName + "」嗎？",
        "🔀",
        function () {
          doRenameTag(oldName, newName, true);
        }
      );
      return;
    }

    doRenameTag(oldName, newName, false);
  }

  function doRenameTag(oldName, newName, isMerge) {
    var overrides = getTagOverrides();

    // 1. 更新本地文章的标签
    var localPosts = getLocalPosts();
    localPosts.forEach(function (post) {
      if (post.tags) {
        if (isMerge) {
          // 合并：移除旧标签，如果新标签不存在则添加
          post.tags = post.tags.filter(function (t) { return t !== oldName; });
          if (post.tags.indexOf(newName) === -1) {
            post.tags.push(newName);
          }
        } else {
          post.tags = post.tags.map(function (t) {
            return t === oldName ? newName : t;
          });
        }
      }
    });
    saveLocalPosts(localPosts);

    // 2. 更新独立标签
    if (overrides.standalone.indexOf(oldName) !== -1) {
      overrides.standalone = overrides.standalone.filter(function (t) { return t !== oldName; });
      if (overrides.standalone.indexOf(newName) === -1) {
        overrides.standalone.push(newName);
      }
    }

    // 3. 记录预设文章的标签重命名映射
    var hasPresetWithTag = POSTS.some(function (p) {
      return (p.tags || []).indexOf(oldName) !== -1;
    });
    if (hasPresetWithTag) {
      overrides.renames[oldName] = newName;
    }

    saveTagOverrides(overrides);
    renderTagGrid();
    renderTable();
    renderStats();
    showToast(isMerge ? "標籤已合併" : "標籤已重命名", "success");
  }

  /* ===== 标签管理：删除 ===== */
  function handleDeleteTag(tagName, postCount) {
    var msg = postCount > 0
      ? "確定要刪除標籤「" + tagName + "」嗎？此操作會從 " + postCount + " 篇文章中移除該標籤。"
      : "確定要刪除標籤「" + tagName + "」嗎？";

    showConfirm("刪除標籤", msg, "🗑️", function () {
      doDeleteTag(tagName);
    });
  }

  function doDeleteTag(tagName) {
    var overrides = getTagOverrides();

    // 1. 从本地文章移除标签
    var localPosts = getLocalPosts();
    localPosts.forEach(function (post) {
      if (post.tags) {
        post.tags = post.tags.filter(function (t) { return t !== tagName; });
      }
    });
    saveLocalPosts(localPosts);

    // 2. 从独立标签移除
    overrides.standalone = overrides.standalone.filter(function (t) { return t !== tagName; });

    // 3. 记录预设文章标签删除
    var hasPresetWithTag = POSTS.some(function (p) {
      return (p.tags || []).indexOf(tagName) !== -1;
    });
    if (hasPresetWithTag && overrides.deleted.indexOf(tagName) === -1) {
      overrides.deleted.push(tagName);
    }

    saveTagOverrides(overrides);
    renderTagGrid();
    renderTable();
    renderStats();
    showToast("標籤已刪除", "success");
  }

  /* ===== 标签管理：新增 ===== */
  function handleAddTag() {
    var tagName = newTagInput.value.trim();
    if (!tagName) {
      showToast("請輸入標籤名", "error");
      newTagInput.focus();
      return;
    }

    var allTags = getAllTags();
    if (allTags.indexOf(tagName) !== -1) {
      showToast("標籤「" + tagName + "」已存在", "error");
      return;
    }

    var overrides = getTagOverrides();
    if (overrides.standalone.indexOf(tagName) === -1) {
      overrides.standalone.push(tagName);
      saveTagOverrides(overrides);
    }

    newTagInput.value = "";
    renderTagGrid();
    renderStats();
    showToast("標籤「" + tagName + "」已新增", "success");
  }

  /* ===== 登录 ===== */
  function checkAuth() {
    var authed = sessionStorage.getItem(AUTH_KEY) === "true";
    if (authed) {
      showAdmin();
    } else {
      showLogin();
    }
  }

  function showLogin() {
    loginOverlay.style.display = "flex";
    adminLayout.classList.remove("show");
    loginPassword.value = "";
    loginPassword.focus();
  }

  function showAdmin() {
    loginOverlay.style.display = "none";
    adminLayout.classList.add("show");
    renderTable();
    renderStats();
    renderTagGrid();
  }

  function doLogin() {
    var pwd = loginPassword.value.trim();
    if (pwd === getPassword()) {
      sessionStorage.setItem(AUTH_KEY, "true");
      showAdmin();
      showToast("登入成功", "success");
    } else {
      loginError.classList.add("show");
      loginPassword.value = "";
      setTimeout(function () {
        loginError.classList.remove("show");
      }, 3000);
    }
  }

  function doLogout() {
    sessionStorage.removeItem(AUTH_KEY);
    showLogin();
    showToast("已登出");
  }

  /* ===== 主题 ===== */
  function initTheme() {
    var savedTheme = localStorage.getItem("linchuan-theme") || "light";
    applyTheme(savedTheme);
    if (themeToggle) {
      themeToggle.addEventListener("click", function () {
        var current = document.documentElement.getAttribute("data-theme") || "light";
        var next = current === "light" ? "dark" : "light";
        applyTheme(next);
        localStorage.setItem("linchuan-theme", next);
      });
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeToggle) {
      themeToggle.textContent = theme === "light" ? "🌙" : "☀️";
    }
  }

  /* ===== 渲染统计 ===== */
  function renderStats() {
    var all = getAllPosts();
    var local = getLocalPosts();
    var tags = getAllTags();

    document.getElementById("statTotal").textContent = all.length;
    document.getElementById("statLocal").textContent = local.length;
    document.getElementById("statTags").textContent = tags.length;
  }

  /* ===== 渲染文章表格 ===== */
  function renderTable() {
    var keyword = searchInput.value.trim().toLowerCase();
    var posts = getAllPosts();

    if (keyword) {
      posts = posts.filter(function (p) {
        return p.title.toLowerCase().indexOf(keyword) !== -1 ||
          (p.excerpt || "").toLowerCase().indexOf(keyword) !== -1;
      });
    }

    if (posts.length === 0) {
      postTableBody.innerHTML =
        '<tr><td colspan="5"><div class="admin-empty">' +
        '<div class="admin-empty-icon">📜</div>' +
        "<p>暫無文章</p></div></td></tr>";
      return;
    }

    var html = "";
    posts.forEach(function (post) {
      var tagsHtml = (post.tags || []).map(function (t) {
        return '<span class="admin-table-tag">' + escapeHtml(t) + "</span>";
      }).join("");

      var sourceBadge = post._source === "local"
        ? '<span class="admin-source-badge local">後台</span>'
        : '<span class="admin-source-badge preset">預設</span>';

      // 预设文章不能删除，只能编辑（编辑后存为本地）
      var editBtn = '<button class="admin-btn admin-btn-sm" onclick="window.__adminEdit(\'' + post.id + '\')">編輯</button>';
      var deleteBtn = post._source === "local"
        ? '<button class="admin-btn admin-btn-danger admin-btn-sm" onclick="window.__adminDelete(\'' + post.id + '\')">刪除</button>'
        : "";

      html +=
        "<tr>" +
        '<td><span class="admin-table-title">' + escapeHtml(post.title) + "</span></td>" +
        "<td>" + formatDate(post.date) + "</td>" +
        "<td>" + tagsHtml + "</td>" +
        "<td>" + sourceBadge + "</td>" +
        '<td><div class="admin-table-actions">' + editBtn + deleteBtn + "</div></td>" +
        "</tr>";
    });

    postTableBody.innerHTML = html;
  }

  /* ===== 编辑器 ===== */
  function openEditor(postId) {
    editingId = postId;

    if (postId) {
      // 编辑现有文章
      var post = getAllPosts().find(function (p) { return p.id === postId; });
      if (!post) return;

      editorTitle.textContent = "編輯文章";
      editTitle.value = post.title;
      editDate.value = post.date;
      editExcerpt.value = post.excerpt || "";

      // 如果是预设文章，加载其 Markdown 文件内容
      if (post._source === "preset" && post.file) {
        editContent.value = "正在加載原文...";
        fetch(post.file)
          .then(function (res) { return res.text(); })
          .then(function (text) {
            editContent.value = text;
            updatePreview();
          })
          .catch(function () {
            editContent.value = "# " + post.title + "\n\n（無法加載原文，請重新編輯）";
            updatePreview();
          });
      } else {
        editContent.value = post.content || "";
      }

      currentTags = (post.tags || []).slice();
    } else {
      // 新建文章
      editorTitle.textContent = "新建文章";
      editTitle.value = "";
      editDate.value = new Date().toISOString().split("T")[0];
      editExcerpt.value = "";
      editContent.value = "";
      currentTags = [];
    }

    renderTags();
    renderTagSuggestions();
    updatePreview();
    editorOverlay.classList.add("show");
    window.scrollTo(0, 0);
  }

  function closeEditor() {
    editorOverlay.classList.remove("show");
    editingId = null;
    currentTags = [];
  }

  function renderTags() {
    // 保留输入框，清除标签
    var tags = tagInputContainer.querySelectorAll(".tag-input-tag");
    tags.forEach(function (t) { t.remove(); });

    currentTags.forEach(function (tag) {
      var el = document.createElement("span");
      el.className = "tag-input-tag";
      el.innerHTML = escapeHtml(tag) +
        '<span class="tag-input-tag-remove" data-tag="' + escapeHtml(tag) + '">×</span>';
      el.querySelector(".tag-input-tag-remove").addEventListener("click", function () {
        currentTags = currentTags.filter(function (t) { return t !== tag; });
        renderTags();
        renderTagSuggestions();
      });
      tagInputContainer.insertBefore(el, tagInputField);
    });
  }

  function renderTagSuggestions() {
    var allTags = getAllTags();
    var available = allTags.filter(function (t) {
      return currentTags.indexOf(t) === -1;
    });

    if (available.length === 0) {
      tagSuggestions.innerHTML = "";
      return;
    }

    var html = available.slice(0, 10).map(function (t) {
      return '<span class="tag-suggestion" data-tag="' + escapeHtml(t) + '">+ ' + escapeHtml(t) + "</span>";
    }).join("");

    tagSuggestions.innerHTML = html;

    tagSuggestions.querySelectorAll(".tag-suggestion").forEach(function (el) {
      el.addEventListener("click", function () {
        var tag = el.getAttribute("data-tag");
        if (currentTags.indexOf(tag) === -1) {
          currentTags.push(tag);
          renderTags();
          renderTagSuggestions();
        }
      });
    });
  }

  function updatePreview() {
    var md = editContent.value || "*預覽區為空*";
    mdPreview.innerHTML = marked.parse(md);
  }

  function savePost() {
    var title = editTitle.value.trim();
    var date = editDate.value;
    var excerpt = editExcerpt.value.trim();
    var content = editContent.value;

    if (!title) {
      showToast("請輸入文章標題", "error");
      editTitle.focus();
      return;
    }
    if (!date) {
      showToast("請選擇發佈日期", "error");
      editDate.focus();
      return;
    }
    if (!content.trim()) {
      showToast("請輸入文章正文", "error");
      editContent.focus();
      return;
    }

    // 自动生成摘要
    if (!excerpt) {
      var plainText = content.replace(/[#*`>\-\[\]\(\)!]/g, "").replace(/\n+/g, " ").trim();
      excerpt = plainText.substring(0, 80) + (plainText.length > 80 ? "…" : "");
    }

    var localPosts = getLocalPosts();
    var existingIdx = -1;

    // 查找是否已存在（本地文章编辑，或预设文章转本地）
    for (var i = 0; i < localPosts.length; i++) {
      if (localPosts[i].id === editingId) {
        existingIdx = i;
        break;
      }
    }

    var postObj = {
      id: editingId || generateId(title),
      title: title,
      date: date,
      tags: currentTags.slice(),
      excerpt: excerpt,
      content: content,
      updatedAt: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      // 更新本地已有文章
      postObj.id = localPosts[existingIdx].id; // 保留原 ID
      postObj.createdAt = localPosts[existingIdx].createdAt;
      localPosts[existingIdx] = postObj;
    } else {
      // 新文章或从预设文章编辑而来
      postObj.createdAt = new Date().toISOString();
      // 如果编辑的是预设文章，使用新 ID 避免冲突
      if (editingId) {
        var presetExists = POSTS.some(function (p) { return p.id === editingId; });
        if (presetExists) {
          postObj.id = generateId(title);
          postObj._replacesPreset = editingId; // 标记替代哪个预设文章
        }
      }
      localPosts.push(postObj);
    }

    saveLocalPosts(localPosts);
    closeEditor();
    renderTable();
    renderStats();
    renderTagGrid();
    showToast("文章已保存", "success");
  }

  /* ===== 删除文章 ===== */
  function deletePost(postId) {
    showConfirm("刪除文章", "確定要刪除這篇文章嗎？此操作不可撤銷。", "🗑️", function () {
      var localPosts = getLocalPosts();
      localPosts = localPosts.filter(function (p) { return p.id !== postId; });
      saveLocalPosts(localPosts);
      renderTable();
      renderStats();
      renderTagGrid();
      showToast("文章已刪除", "success");
    });
  }

  /* ===== 导出数据 ===== */
  function exportData() {
    var localPosts = getLocalPosts();
    var data = {
      version: 2,
      exportedAt: new Date().toISOString(),
      posts: localPosts,
      tagOverrides: getTagOverrides()
    };

    var json = JSON.stringify(data, null, 2);
    var blob = new Blob([json], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "linchuan-backup-" + new Date().toISOString().split("T")[0] + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("已導出 " + localPosts.length + " 篇文章", "success");
  }

  /* ===== 导入数据 ===== */
  function importData() {
    importFileInput.click();
  }

  function handleImportFile(e) {
    var file = e.target.files[0];
    if (!file) return;

    var reader = new FileReader();
    reader.onload = function (event) {
      try {
        var data = JSON.parse(event.target.result);
        if (!data.posts || !Array.isArray(data.posts)) {
          showToast("文件格式不正確", "error");
          return;
        }

        showConfirm("導入文章", "將導入 " + data.posts.length + " 篇文章，與現有本地文章合併（按 ID 去重）。是否繼續？", "📥", function () {
          var localPosts = getLocalPosts();
          var existingIds = localPosts.map(function (p) { return p.id; });

          data.posts.forEach(function (p) {
            if (!p.id || !p.title) return;
            if (existingIds.indexOf(p.id) === -1) {
              localPosts.push(p);
            }
          });

          saveLocalPosts(localPosts);

          // 导入标签覆盖记录
          if (data.tagOverrides) {
            var current = getTagOverrides();
            var merged = {
              renames: Object.assign(current.renames, data.tagOverrides.renames || {}),
              deleted: Array.from(new Set((current.deleted || []).concat(data.tagOverrides.deleted || []))),
              standalone: Array.from(new Set((current.standalone || []).concat(data.tagOverrides.standalone || [])))
            };
            saveTagOverrides(merged);
          }

          renderTable();
          renderStats();
          renderTagGrid();
          showToast("成功導入文章", "success");
        });
      } catch (err) {
        showToast("文件解析失敗", "error");
      }
      importFileInput.value = "";
    };
    reader.readAsText(file);
  }

  /* ===== 暴露给 HTML onclick 的函数 ===== */
  window.__adminEdit = openEditor;
  window.__adminDelete = deletePost;

  /* ===== 事件绑定 ===== */
  function bindEvents() {
    loginBtn.addEventListener("click", doLogin);
    loginPassword.addEventListener("keydown", function (e) {
      if (e.key === "Enter") doLogin();
    });
    logoutBtn.addEventListener("click", doLogout);

    searchInput.addEventListener("input", renderTable);

    newPostBtn.addEventListener("click", function () { openEditor(null); });
    editorCancel.addEventListener("click", closeEditor);
    editorSave.addEventListener("click", savePost);

    editContent.addEventListener("input", updatePreview);

    // 标签输入
    tagInputField.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        var val = tagInputField.value.trim();
        if (val && currentTags.indexOf(val) === -1) {
          currentTags.push(val);
          renderTags();
          renderTagSuggestions();
        }
        tagInputField.value = "";
      } else if (e.key === "Backspace" && tagInputField.value === "" && currentTags.length > 0) {
        currentTags.pop();
        renderTags();
        renderTagSuggestions();
      }
    });

    tagInputField.addEventListener("blur", function () {
      var val = tagInputField.value.trim();
      if (val && currentTags.indexOf(val) === -1) {
        currentTags.push(val);
        renderTags();
        renderTagSuggestions();
      }
      tagInputField.value = "";
    });

    exportBtn.addEventListener("click", exportData);
    importBtn.addEventListener("click", importData);
    importFileInput.addEventListener("change", handleImportFile);

    // 标签管理
    addTagBtn.addEventListener("click", handleAddTag);
    newTagInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") handleAddTag();
    });

    confirmOk.addEventListener("click", function () {
      if (confirmCallback) confirmCallback();
      hideConfirm();
    });
    confirmCancel.addEventListener("click", hideConfirm);
    confirmOverlay.addEventListener("click", function (e) {
      if (e.target === confirmOverlay) hideConfirm();
    });

    // 键盘快捷键
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (editorOverlay.classList.contains("show")) {
          closeEditor();
        } else if (confirmOverlay.classList.contains("show")) {
          hideConfirm();
        }
      }
    });
  }

  /* ===== 初始化 ===== */
  function init() {
    initTheme();
    bindEvents();
    checkAuth();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
