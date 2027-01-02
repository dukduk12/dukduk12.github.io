(function () {
  "use strict";

  const root = document.querySelector("[data-knowledge-map]");
  const source = document.getElementById("knowledge-map-data");
  if (!root || !source) return;
  const svg = root.querySelector("[data-knowledge-canvas]");
  const stage = root.querySelector(".knowledge-map__stage");
  const inspector = root.querySelector("[data-knowledge-inspector]");
  const search = root.querySelector("[data-knowledge-search]");
  const searchToggle = root.querySelector("[data-knowledge-search-toggle]");
  const summary = root.querySelector("[data-knowledge-summary]");
  const filters = root.querySelector("[data-knowledge-filters]");
  const empty = root.querySelector("[data-knowledge-empty]");
  const ns = "http://www.w3.org/2000/svg";
  let categories;
  try { categories = JSON.parse(source.textContent); } catch (_) {
    root.classList.add("knowledge-map--error");
    empty.hidden = false;
    empty.textContent = "The graph could not load.";
    return;
  }

  const fields = [
    { id: "ai", label: "AI", color: "#3d739c" },
    { id: "cheminformatics-field", label: "Cheminformatics", color: "#a76382" },
    { id: "development", label: "Development", color: "#3d856f" },
    { id: "language", label: "Language", color: "#aa7a36" },
    { id: "project", label: "Project", color: "#8a5f40" },
    { id: "etc", label: "ETC", color: "#7773a4" }
  ];
  const groups = [
    { id: "ai", label: "AI", field: "ai" },
    { id: "ai-tools", label: "Data & Statistics", field: "ai", parent: "group:ai" },
    { id: "models", label: "Models & Systems", field: "ai", parent: "group:ai" },
    { id: "cheminformatics-field", label: "Cheminformatics", field: "cheminformatics-field" },
    { id: "chemistry", label: "Chemistry Foundations", field: "cheminformatics-field", parent: "group:cheminformatics-field" },
    { id: "analysis-data", label: "Analysis & Data", field: "cheminformatics-field", parent: "group:cheminformatics-field" },
    { id: "drug-research", label: "Drug Research", field: "cheminformatics-field", parent: "group:cheminformatics-field" },
    { id: "development", label: "Development", field: "development" },
    { id: "interfaces", label: "Web & Design", field: "development", parent: "group:development" },
    { id: "services", label: "Services & APIs", field: "development", parent: "group:development" },
    { id: "operations", label: "Delivery & Ops", field: "development", parent: "group:development" },
    { id: "database-tools", label: "Data Systems", field: "development", parent: "group:development" },
    { id: "language", label: "Language", field: "language" },
    { id: "project", label: "Project", field: "project" },
    { id: "etc", label: "ETC", field: "etc" }
  ];
  const fieldByGroup = new Map(groups.map((group) => [group.id, group.field]));
  // These articles share a Jekyll archive but have separate paths in the topic tree.
  const learning = categories.find((category) => category.id === "ai");
  if (learning) {
    const data = learning.posts.filter((post) => post.series === "data-understanding" || post.slug === "data-preprocessing");
    learning.posts = learning.posts.filter((post) => !data.includes(post));
    if (data.length) categories.push({ id: "data-analysis", displayName: "Data Analysis", parentGroup: "ai-tools", posts: data });
  }
  const colorByField = new Map(fields.map((field) => [field.id, field.color]));
  const nodes = [];
  const links = [];
  const byId = new Map();
  const addNode = (node) => { nodes.push(node); byId.set(node.id, node); };
  const addLink = (sourceId, targetId, type) => links.push({ sourceId, targetId, type: type || "parent" });

  groups.forEach((group) => {
    addNode({ id: "group:" + group.id, label: group.label, type: "group", field: group.field });
    if (group.parent) addLink(group.parent, "group:" + group.id);
  });
  categories.forEach((category) => {
    const field = fieldByGroup.get(category.parentGroup) || "etc";
    addNode({ id: "category:" + category.id, label: category.displayName || category.name, type: "category", field, posts: category.posts });
    addLink("group:" + category.parentGroup, "category:" + category.id);
    category.posts.forEach((post) => {
      const id = "article:" + post.id;
      addNode({ id, label: post.title, type: "article", field, post, category: category.displayName || category.name });
      addLink("category:" + category.id, id);
    });
  });
  const articles = nodes.filter((node) => node.type === "article");
  const articlesBySlug = new Map(articles.map((node) => [node.post.slug, node]));
  const articlePairs = new Set();
  function connectArticles(a, b, type) {
    if (!a || !b || a === b) return;
    const pair = [a.id, b.id].sort().join("|");
    if (articlePairs.has(pair)) return;
    articlePairs.add(pair);
    addLink(a.id, b.id, type);
  }

  const series = new Map();
  articles.forEach((node) => {
    const post = node.post;
    connectArticles(articlesBySlug.get(post.parentPost), node, "series");
    [...(post.graphRelated || []), ...(post.connections || [])].forEach((slug) => {
      connectArticles(node, articlesBySlug.get(slug), "reference");
    });
    if (post.series) {
      if (!series.has(post.series)) series.set(post.series, []);
      series.get(post.series).push(node);
    }
  });
  series.forEach((entries) => {
    entries.sort((a, b) => (a.post.seriesOrder ?? Infinity) - (b.post.seriesOrder ?? Infinity) ||
      a.post.date.localeCompare(b.post.date));
    const hub = entries.find((node) => node.post.seriesHub);
    entries.forEach((node, index) => {
      if (!articlesBySlug.has(node.post.parentPost)) connectArticles(hub || entries[index - 1], node, "series");
    });
  });

  links.forEach((link) => { link.source = byId.get(link.sourceId); link.target = byId.get(link.targetId); });
  const validLinks = links.filter((link) => link.source && link.target);
  const adjacency = new Map(nodes.map((node) => [node.id, new Set()]));
  const parentByNode = new Map();
  const confirmedNeighbors = new Map(articles.map((node) => [node.id, []]));
  validLinks.forEach((link) => {
    adjacency.get(link.sourceId).add(link.targetId);
    adjacency.get(link.targetId).add(link.sourceId);
    if (link.type === "parent") parentByNode.set(link.targetId, link.sourceId);
    if (link.type === "reference" || link.type === "series") {
      confirmedNeighbors.get(link.sourceId).push(link.target);
      confirmedNeighbors.get(link.targetId).push(link.source);
    }
  });

  // Show one real article connection per pair of fields in the overview.
  // Focusing an article reveals all its own links, including same-field links.
  const overviewLinks = new Map();
  validLinks.forEach((link) => {
    if (link.type !== "reference" || link.source.field === link.target.field) return;
    const pair = [link.source.field, link.target.field].sort().join("|");
    if (!overviewLinks.has(pair)) overviewLinks.set(pair, link);
  });
  const bridges = new Set(overviewLinks.values());

  function hash(value) {
    let result = 2166136261;
    for (const character of value) { result ^= character.charCodeAt(0); result = Math.imul(result, 16777619); }
    return (result >>> 0) / 4294967295;
  }
  const anchors = {
    ai: [210, 205], "cheminformatics-field": [720, 145], development: [485, 450],
    language: [790, 590], project: [475, 145], etc: [150, 600]
  };
  const groupAnchors = {
    "group:chemistry": [585, 225], "group:analysis-data": [915, 235], "group:drug-research": [830, 35],
    "group:services": [615, 395], "group:interfaces": [315, 375],
    "group:operations": [535, 625], "group:models": [320, 150], "group:ai-tools": [112, 100], "group:database-tools": [315, 590] };
  nodes.forEach((node) => {
    const [ax, ay] = groupAnchors[node.id] || anchors[node.field];
    const angle = hash(node.id + "a") * Math.PI * 2;
    const radius = node.type === "group" ? 0 : node.type === "category" ? 58 + hash(node.id + "r") * 65 : 85 + hash(node.id + "r") * 140;
    node.x = ax + Math.cos(angle) * radius;
    node.y = ay + Math.sin(angle) * radius;
    node.vx = 0; node.vy = 0;
  });
  // Settle a reproducible force layout once; interaction does not keep the CPU busy.
  for (let tick = 0; tick < 280; tick += 1) {
    const temperature = 0.7 * (1 - tick / 350);
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        const distance2 = Math.max(36, dx * dx + dy * dy);
        const force = (a.field === b.field ? 800 : 1350) / distance2;
        const distance = Math.sqrt(distance2);
        dx /= distance; dy /= distance;
        a.vx -= dx * force; a.vy -= dy * force;
        b.vx += dx * force; b.vy += dy * force;
      }
    }
    validLinks.forEach((link) => {
      if (link.type !== "parent") return;
      const dx = link.target.x - link.source.x, dy = link.target.y - link.source.y;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const ideal = link.source.type === "group" ? 115 : 78;
      const strength = 0.018;
      const force = (distance - ideal) * strength;
      link.source.vx += dx / distance * force; link.source.vy += dy / distance * force;
      link.target.vx -= dx / distance * force; link.target.vy -= dy / distance * force;
    });
    nodes.forEach((node) => {
      const [ax, ay] = groupAnchors[node.id] || anchors[node.field];
      node.vx += (ax - node.x) * (node.type === "group" ? 0.018 : 0.0025);
      node.vy += (ay - node.y) * (node.type === "group" ? 0.018 : 0.0025);
      node.x = Math.max(25, Math.min(975, node.x + Math.max(-9, Math.min(9, node.vx)) * temperature));
      node.y = Math.max(25, Math.min(695, node.y + Math.max(-9, Math.min(9, node.vy)) * temperature));
      node.vx *= 0.72; node.vy *= 0.72;
    });
  }

  function element(name, attributes) {
    const node = document.createElementNS(ns, name);
    Object.entries(attributes || {}).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }
  const lineLayer = element("g", { class: "knowledge-map__lines" });
  const nodeLayer = element("g", { class: "knowledge-map__nodes" });
  svg.replaceChildren(lineLayer, nodeLayer);
  validLinks.forEach((link) => {
    const line = element("line", {
      x1: link.source.x, y1: link.source.y, x2: link.target.x, y2: link.target.y,
      class: "knowledge-map__edge knowledge-map__edge--" + link.type
    });
    link.element = line;
    lineLayer.appendChild(line);
  });
  nodes.forEach((node) => {
    const group = element("g", {
      class: "knowledge-map__node knowledge-map__node--" + node.type,
      transform: "translate(" + node.x + " " + node.y + ")", tabindex: "0",
      role: "button",
      "data-node-type": node.type,
      "data-field": node.field,
      "aria-controls": inspector.id,
      "aria-pressed": "false",
      "aria-label": (node.type === "article" ? "Select article: " : "Explore: ") + node.label
    });
    group.style.setProperty("--node-color", colorByField.get(node.field));
    const halo = element("circle", { class: "knowledge-map__node-halo", r: node.type === "group" ? 18 : node.type === "category" ? 13 : 9 });
    const core = element("circle", { class: "knowledge-map__node-core", r: node.type === "group" ? 8 : node.type === "category" ? 5.5 : 3.5 });
    const label = element("text", { class: "knowledge-map__label", x: 12, y: 4 });
    label.textContent = shortName(node);
    group.append(halo, core, label);
    node.element = group;
    nodeLayer.appendChild(group);
  });

  // Prefer the right side of each node, then try nearby clear space.
  function placeLabels(visible) {
    const occupied = visible.map(({ x, y, type }) => ({
      x, y, halfWidth: type === "article" ? 5 : 10, halfHeight: type === "article" ? 5 : 10
    }));
    visible.filter((node) => node.type !== "article").forEach((node) => {
      const label = node.element.querySelector("text");
      const halfWidth = label.getComputedTextLength() / 2 + 4;
      const halfHeight = node.type === "group" ? 11 : 9;
      const dx = 12 + halfWidth;
      const offsets = [[dx, 0], [0, -23], [0, 23], [dx, -20], [dx, 20], [-dx, 0], [-dx, -20], [-dx, 20]];
      const [x, y] = offsets.find(([x, y]) => !occupied.some((box) =>
        Math.abs(node.x + x - box.x) < halfWidth + box.halfWidth &&
        Math.abs(node.y + y - box.y) < halfHeight + box.halfHeight
      )) || offsets[0];
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("x", x);
      label.setAttribute("y", y + 4);
      occupied.push({ x: node.x + x, y: node.y + y, halfWidth, halfHeight });
    });
  }
  const view = { x: 0, y: 0, width: 1000, height: 720 };
  const setView = () => svg.setAttribute("viewBox", [view.x, view.y, view.width, view.height].join(" "));
  setView();
  let userAdjusted = false;
  // A filtered tree keeps long topic names clear of the article nodes.
  const networkPositions = new Map(nodes.map((node) => [node, [node.x, node.y]]));
  function drawPositions() {
    nodes.forEach((node) => {
      node.element.setAttribute("transform", "translate(" + node.x + " " + node.y + ")");
    });
    validLinks.forEach(({ source, target, element }) => {
      element.setAttribute("x1", source.x);
      element.setAttribute("y1", source.y);
      element.setAttribute("x2", target.x);
      element.setAttribute("y2", target.y);
    });
  }
  function shortName(node) {
    return node.post?.shortTitle || node.label.replace(/^\[[^\]]+\]\s*/, "");
  }
  function layoutTree() {
    const compact = stage.clientWidth < 590;
    let y = 0;
    const width = compact ? 310 : 764;
    const nested = groups.some((group) => group.field === activeField && group.parent);
    function branch(node, depth) {
      const children = nodes.filter((n) => parentByNode.get(n.id) === node.id);
      const topics = children.filter((n) => !n.post);
      const posts = children.filter((n) => n.post);
      const label = node.element.querySelector("text");
      node.x = compact ? 22 + depth * 24 : 32 + depth * (nested ? 180 : 270);
      const start = y;
      if (compact || posts.length) y += compact ? 36 : Math.max(56, posts.length * 33);
      topics.forEach((child) => branch(child, depth + 1));
      node.y = compact ? start + 22 : (start + y) / 2;
      label.setAttribute("text-anchor", compact ? "start" : "middle");
      label.setAttribute("x", compact ? 15 : 0);
      label.setAttribute("y", compact ? 5 : -17);
      if (posts.length) {
        posts.forEach((post, index) => {
          post.x = compact ? node.x + 24 : (nested ? 550 : 478);
          post.y = compact ? y + 11 : node.y + (index - (posts.length - 1) / 2) * 30;
          if (compact) y += 30;
          const text = post.element.querySelector("text");
          const name = shortName(post);
          text.textContent = name;
          text.setAttribute("x", 12);
          text.setAttribute("y", 4);
          const room = width - post.x - 20;
          if (text.getComputedTextLength() > room) {
            let end = Math.min(38, name.length);
            do { text.textContent = name.slice(0, --end) + "…"; }
            while (end > 1 && text.getComputedTextLength() > room);
          }
        });
      }
    }
    branch(byId.get("group:" + activeField), 0);
    drawPositions();
    const box = byId.get("group:" + activeField).element.querySelector("text").getBBox();
    const left = compact ? 0 : Math.min(0, 32 + box.x - 14);
    const height = y + (compact ? 28 : 48);
    const span = width - left;
    stage.style.setProperty("--tree-height", Math.ceil(height * stage.clientWidth / span) + "px");
    Object.assign(view, { x: left, y: compact ? -10 : -24, width: span, height });
    setView();
  }
  function fitGraph() {
    userAdjusted = false;
    const tree = Boolean(activeField);
    stage.classList.toggle("is-tree", tree);
    if (tree) { layoutTree(); return; }
    nodes.forEach((node) => {
      [node.x, node.y] = networkPositions.get(node);
      if (node.post) {
        const label = node.element.querySelector("text");
        label.textContent = shortName(node);
        label.setAttribute("x", 12);
        label.setAttribute("y", 4);
      }
    });
    drawPositions();
    placeLabels(nodes);
    const rect = stage.getBoundingClientRect();
    const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1.4;
    // Hidden article titles should not reserve room in the fitted view.
    const bounds = nodes.map((node) => {
      const { x, y, width, height } = node.element.querySelector("text").getBBox();
      return node.type === "article" ? { left: node.x, right: node.x, top: node.y, bottom: node.y }
        : { left: node.x + Math.min(0, x), right: node.x + Math.max(0, x + width),
            top: node.y + Math.min(0, y), bottom: node.y + Math.max(0, y + height) };
    });
    const left = Math.min(...bounds.map((b) => b.left)) - 30;
    const right = Math.max(...bounds.map((b) => b.right)) + 30;
    const top = Math.min(...bounds.map((b) => b.top)) - 30;
    const bottom = Math.max(...bounds.map((b) => b.bottom)) + 30;
    const centerX = (left + right) / 2, centerY = (top + bottom) / 2;
    const width = Math.max(rect.width / 1.45, right - left, (bottom - top) * aspect);
    const height = width / aspect;
    Object.assign(view, { x: centerX - width / 2, y: centerY - height / 2, width, height });
    setView();
  }
  function zoom(factor, px, py) {
    const width = Math.max(120, Math.min(2400, view.width * factor));
    const height = view.height * width / view.width;
    const cx = px === undefined ? view.x + view.width / 2 : px;
    const cy = py === undefined ? view.y + view.height / 2 : py;
    view.x = cx - (cx - view.x) * width / view.width;
    view.y = cy - (cy - view.y) * height / view.height;
    view.width = width; view.height = height; userAdjusted = true; setView();
  }
  function point(event) {
    const rect = svg.getBoundingClientRect();
    return { x: view.x + (event.clientX - rect.left) * view.width / rect.width,
      y: view.y + (event.clientY - rect.top) * view.height / rect.height };
  }
  svg.addEventListener("wheel", (event) => {
    if (stage.classList.contains("is-tree") && !event.ctrlKey) return;
    event.preventDefault();
    const at = point(event);
    zoom(event.deltaY > 0 ? 1.12 : 1 / 1.12, at.x, at.y);
  }, { passive: false });
  root.querySelector("[data-knowledge-zoom-in]").addEventListener("click", () => zoom(0.8));
  root.querySelector("[data-knowledge-zoom-out]").addEventListener("click", () => zoom(1.25));
  root.querySelector("[data-knowledge-reset]").addEventListener("click", () => {
    fitGraph();
  });
  searchToggle.addEventListener("click", () => {
    const open = search.hidden;
    search.hidden = !open;
    searchToggle.setAttribute("aria-expanded", String(open));
    if (open) search.focus();
    else { search.value = ""; showResults(); }
  });
  search.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      search.hidden = true;
      search.value = "";
      searchToggle.setAttribute("aria-expanded", "false");
      searchToggle.focus();
      showResults();
    }
  });
  window.addEventListener("resize", () => { if (activeField || !userAdjusted) fitGraph(); });
  let dragging = null;
  svg.addEventListener("pointerdown", (event) => {
    if (stage.classList.contains("is-tree") && event.pointerType === "touch") return;
    const group = event.target.closest(".knowledge-map__node");
    const node = nodes.find((item) => item.element === group);
    dragging = { node, start: point(event), x: view.x, y: view.y, moved: false };
    (group || svg).setPointerCapture(event.pointerId);
  });
  svg.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const current = point(event);
    const dx = current.x - dragging.start.x, dy = current.y - dragging.start.y;
    if (Math.hypot(dx, dy) > 2) dragging.moved = true;
    if (dragging.moved) userAdjusted = true;
    if (dragging.node) {
      dragging.node.x += dx; dragging.node.y += dy;
      if (!stage.classList.contains("is-tree")) networkPositions.set(dragging.node, [dragging.node.x, dragging.node.y]);
      dragging.node.element.setAttribute("transform", "translate(" + dragging.node.x + " " + dragging.node.y + ")");
      validLinks.forEach((link) => {
        if (link.source === dragging.node || link.target === dragging.node) {
          link.element.setAttribute("x1", link.source.x); link.element.setAttribute("y1", link.source.y);
          link.element.setAttribute("x2", link.target.x); link.element.setAttribute("y2", link.target.y);
        }
      });
    } else {
      view.x -= dx; view.y -= dy; setView();
    }
    dragging.start = point(event);
  });
  svg.addEventListener("pointerup", () => { window.setTimeout(() => { dragging = null; }, 0); });
  svg.addEventListener("pointercancel", () => { dragging = null; });

  let activeField = null, selected = null, hovered = null;
  const filterButtons = new Map();
  const fieldName = new Map(fields.map((field) => [field.id, field.label]));
  const fieldArticles = (field) => articles.filter((node) => !field || node.field === field);
  function applyFilter(field) {
    activeField = field;
    hovered = null;
    showResults();
    fitGraph();
  }
  [{ id: null, label: "All fields" }, ...fields].forEach((field) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = field.label;
    const count = document.createElement("span");
    count.textContent = fieldArticles(field.id).length;
    button.appendChild(count);
    button.setAttribute("aria-label", field.label);
    if (field.color) button.style.setProperty("--field-color", field.color);
    button.addEventListener("click", () => applyFilter(activeField === field.id ? null : field.id));
    filterButtons.set(field.id, button);
    filters.appendChild(button);
  });

  const searchTerm = () => search.value.trim().toLocaleLowerCase();
  function ancestors(node) {
    const path = [];
    for (let id = node.id; id; id = parentByNode.get(id)) path.push(byId.get(id));
    return path;
  }
  function matchesQuery(node, query) {
    return !query || shortName(node).toLocaleLowerCase().includes(query) ||
      ancestors(node).some((ancestor) => ancestor.label.toLocaleLowerCase().includes(query));
  }
  function showResults() {
    selected = null;
    inspector.replaceChildren();
    const query = searchTerm();
    const results = fieldArticles(activeField).filter((node) => matchesQuery(node, query));
    const count = results.length + (results.length === 1 ? " article" : " articles");
    const topics = new Set(results.map((node) => node.category));
    summary.textContent = (fieldName.get(activeField) || "All fields") + " · " +
      topics.size + (topics.size === 1 ? " topic" : " topics") + " · " + count;
    inspector.hidden = !results.length || (!activeField && !query);
    if (!inspector.hidden) {
      const title = document.createElement("h2");
      title.className = "knowledge-map__selection-title";
      title.id = "knowledge-map-selection-title";
      title.textContent = query ? "Search results" : fieldName.get(activeField);
      inspector.appendChild(title);
      const sections = new Map();
      for (const node of results) {
        const branch = ancestors(node).find((parent) => parent.type === "group");
        const key = branch.id === "group:" + node.field ? node.category : branch.label;
        if (!sections.has(key)) sections.set(key, []);
        sections.get(key).push(node);
      }
      let index = 0;
      const order = groups.map((group) => group.label);
      const ordered = [...sections].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
      for (const [name, entries] of ordered) {
        const heading = document.createElement("h3");
        heading.className = "knowledge-map__branch";
        heading.style.setProperty("--branch-color", colorByField.get(entries[0].field));
        heading.textContent = name + " · " + entries.length;
        const list = document.createElement("ul");
        list.className = "knowledge-map__article-list";
        for (const node of entries) {
          const title = node.label.replace(/^\[[^\]]+\]\s*/, "");
          const row = articleRow(node.post, index++, title);
          if (node.category !== name) {
            const topic = document.createElement("span");
            topic.className = "knowledge-map__topic-name";
            topic.textContent = node.category;
            row.firstElementChild.prepend(topic);
          }
          list.appendChild(row);
        }
        inspector.append(heading, list);
      }
    }
    update();
  }
  function textElement(tag, className, value) {
    const el = document.createElement(tag);
    el.className = "knowledge-map__" + className;
    el.textContent = value;
    return el;
  }

  function renderRelated(panel, neighbors) {
    for (const field of fields) {
      const entries = neighbors.filter((node) => node.field === field.id);
      if (!entries.length) continue;
      const label = textElement("div", "field-label", field.label);
      label.style.setProperty("--field-color", field.color);
      const list = document.createElement("ul");
      list.setAttribute("aria-label", field.label);
      entries.sort((a, b) => a.category.localeCompare(b.category) || a.label.localeCompare(b.label));
      for (const node of entries) {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.className = "knowledge-map__entry";
        link.href = node.post.url;
        const title = document.createElement("span");
        title.append(textElement("small", "topic", node.category), node.label.replace(/^\[[^\]]+\]\s*/, ""));
        link.appendChild(title);
        item.appendChild(link);
        list.appendChild(item);
      }
      panel.append(label, list);
    }
  }

  function renderOutline(panel, post) {
    const list = document.createElement("ul");
    list.className = "knowledge-map__outline";
    const limit = 8;
    // Preserve chapter numbering, including zero-based chapters and Roman numerals.
    const parts = post.outline.map(({ title }) => title.match(/^(?:part\s+)?(\d+|[IVXLCDM]+)[.:)]\s+/i));
    const numbered = parts.some(Boolean);
    post.outline.forEach((section, i) => {
      const item = document.createElement("li");
      const entry = document.createElement(section.anchor ? "a" : "span");
      if (section.anchor) entry.href = post.url + "#" + encodeURIComponent(section.anchor);
      entry.className = "knowledge-map__entry";
      const number = parts[i]?.[1] || (numbered ? "·" : String(i + 1));
      entry.append(textElement("span", "number", number),
        textElement("span", "section-title", section.title.slice(parts[i]?.[0].length || 0)));
      item.hidden = i >= limit;
      item.appendChild(entry);
      list.appendChild(item);
    });
    panel.appendChild(list);
    if (list.children.length > limit) {
      const more = textElement("button", "more", "Show all " + list.children.length + " sections");
      more.type = "button";
      more.addEventListener("click", () => {
        Array.from(list.children).forEach((item) => { item.hidden = false; });
        const next = list.children[limit].querySelector("a");
        if (next) next.focus();
        more.remove();
      });
      panel.appendChild(more);
    }
  }

  function articleRow(post, index, linkLabel) {
    const row = document.createElement("li");
    row.className = "knowledge-map__article-row";
    const link = textElement("a", "article-link", linkLabel || post.title);
    link.href = post.url;
    const actions = document.createElement("div");
    actions.className = "knowledge-map__actions";
    row.append(link, actions);

    const article = articlesBySlug.get(post.slug);
    const neighbors = confirmedNeighbors.get(article.id);
    const panels = new Map();
    let active = null;
    function expand(button) {
      panels.forEach((panel, control) => {
        const open = control === button;
        control.setAttribute("aria-expanded", String(open));
        panel.hidden = !open;
      });
      row.classList.toggle("is-expanded", Boolean(button));
      active = button;
    }
    function addPanel(name, className, count, path, render) {
      if (!count) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "knowledge-map__" + className;
      const icon = element("svg", { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor",
        "stroke-width": 1.7, "stroke-linecap": "round", "aria-hidden": "true" });
      icon.appendChild(element("path", { d: path }));
      button.append(icon, name, textElement("span", "count-value", count));
      const label = (name === "Related" ? "Related reading" : name) + " for " + post.title;
      button.setAttribute("aria-label", label);
      const panel = document.createElement("div");
      panel.id = "knowledge-map-" + className + "-" + index;
      panel.className = "knowledge-map__panel";
      panel.setAttribute("role", "group");
      panel.setAttribute("aria-label", label);
      button.setAttribute("aria-controls", panel.id);
      button.addEventListener("click", () => {
        expand(active === button ? null : button);
        if (active && panel.getBoundingClientRect().top > window.innerHeight - 130) {
          row.scrollIntoView({ block: "start" });
        }
      });
      actions.appendChild(button);
      panels.set(button, panel);
      row.appendChild(panel);
      render(panel);
      return button;
    }
    const related = addPanel("Related", "related", neighbors.length,
      "M6 9l7-4M6 11l7 4M6 10a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M18 4a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M18 16a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0",
      (panel) => renderRelated(panel, neighbors));
    addPanel("Contents", "outline-toggle", post.outline?.length,
      "M2 4h1m4 0h11M2 10h1m4 0h11M2 16h1m4 0h11",
      (panel) => renderOutline(panel, post));
    expand(selected === article ? related : null);
    row.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && active) {
        active.focus();
        expand(null);
      }
    });
    return row;
  }

  function select(node, event) {
    if (!node) { showResults(); return; }
    if (node.id === "group:" + node.field) {
      applyFilter(node.field);
      return;
    }
    selected = node;
    hovered = null;
    inspector.replaceChildren();
    inspector.hidden = false;
    if (activeField || searchTerm()) {
      const back = document.createElement("button");
      back.type = "button";
      back.className = "knowledge-map__back";
      back.textContent = "← " + (searchTerm() ? "Search results" : fieldName.get(activeField));
      back.addEventListener("click", () => {
        showResults();
        filters.querySelector(".is-active")?.focus({ preventScroll: true });
      });
      inspector.appendChild(back);
    }
    const eyebrow = document.createElement("span");
    eyebrow.className = "knowledge-map__inspector-label";
    eyebrow.textContent = node.type === "article" ? node.category + " · " + node.post.date : "Field";
    const heading = document.createElement("h2");
    heading.id = "knowledge-map-selection-title";
    heading.className = "knowledge-map__selection-title";
    heading.tabIndex = -1;
    heading.textContent = node.label;
    if (node.type === "category") {
      eyebrow.textContent = node.posts.length === 1 ? "1 article" : node.posts.length + " articles";
    }
    inspector.append(eyebrow, heading);
    if (node.type === "group") {
      const topics = document.createElement("div");
      topics.className = "knowledge-map__topics";
      nodes.filter((child) => parentByNode.get(child.id) === node.id).forEach((child) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = child.label + (child.posts ? " · " + child.posts.length : "");
        button.addEventListener("click", (click) => select(child, click));
        topics.appendChild(button);
      });
      inspector.appendChild(topics);
    } else {
      const list = document.createElement("ul");
      list.className = "knowledge-map__article-list";
      const posts = node.posts || [node.post];
      posts.forEach((post, index) => {
        const title = post.title.replace(/^\[[^\]]+\]\s*/, "");
        list.appendChild(articleRow(post, index, post === node.post ? "Open article" : title));
      });
      inspector.appendChild(list);
    }
    if (event?.detail === 0) heading.focus({ preventScroll: true });
    if (inspector.getBoundingClientRect().top > window.innerHeight - 150 ||
        inspector.getBoundingClientRect().top < 0) {
      inspector.scrollIntoView({ block: "start" });
    }
    update();
  }
  function update() {
    const query = searchTerm();
    const focus = query ? null : (hovered && (!activeField || hovered.field === activeField) ? hovered : selected);
    const neighbors = focus ? new Set(adjacency.get(focus.id)) : null;
    if (focus && stage.classList.contains("is-tree")) {
      ancestors(focus).forEach((parent) => neighbors.add(parent.id));
      nodes.forEach((node) => {
        if (ancestors(node).includes(focus)) neighbors.add(node.id);
      });
    }
    const searchPath = new Set();
    nodes.forEach((node) => {
      if (activeField && node.field !== activeField) return;
      if (!matchesQuery(node, query)) return;
      for (let id = node.id; id && !searchPath.has(id); id = parentByNode.get(id)) searchPath.add(id);
    });
    const visibleNodes = new Set();
    nodes.forEach((node) => {
      const connected = !focus || node === focus || neighbors.has(node.id);
      const filtered = Boolean(activeField && node.field !== activeField);
      node.element.classList.toggle("is-filtered", filtered);
      const visible = !filtered && (query ? searchPath.has(node.id) : connected);
      if (visible) visibleNodes.add(node.id);
      node.element.classList.toggle("is-dimmed", !visible);
      node.element.classList.toggle("is-highlighted", node === focus || (node.post && focus?.post && neighbors.has(node.id)) || (Boolean(query) && (node.post ? matchesQuery(node, query) : node.label.toLocaleLowerCase().includes(query))));
      node.element.classList.toggle("is-selected", node === selected);
      node.element.setAttribute("aria-pressed", String(node === selected));
    });
    validLinks.forEach((link) => {
      // Keep the overview legible. Reveal reading paths on article focus.
      const outside = activeField && (link.source.field !== activeField || link.target.field !== activeField);
      const readingPath = link.type !== "parent" &&
        (focus ? link.source !== focus && link.target !== focus : query || !bridges.has(link));
      link.element.classList.toggle("is-filtered", Boolean(outside || readingPath));
      const relevant = visibleNodes.has(link.sourceId) && visibleNodes.has(link.targetId) &&
        (!focus || stage.classList.contains("is-tree") || link.source === focus || link.target === focus) && (!query || link.type === "parent");
      link.element.classList.toggle("is-dimmed", !relevant);
      link.element.classList.toggle("is-highlighted", Boolean(focus) && (link.source === focus || link.target === focus));
    });
    empty.hidden = searchPath.size !== 0;
    filterButtons.forEach((button, id) => {
      button.classList.toggle("is-active", id === activeField);
      button.setAttribute("aria-pressed", String(id === activeField));
    });
  }
  nodes.forEach((node) => {
    node.element.addEventListener("pointerenter", () => { hovered = node; update(); });
    node.element.addEventListener("pointerleave", () => { hovered = null; update(); });
    node.element.addEventListener("focus", () => { hovered = node; update(); });
    node.element.addEventListener("blur", () => { hovered = null; update(); });
    node.element.addEventListener("click", (event) => {
      if (dragging && dragging.moved) return;
      select(node, event);
    });
    node.element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); node.element.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
    });
  });
  search.addEventListener("input", showResults);
  stage.addEventListener("click", (event) => { if (event.target === svg) select(null); });
  showResults();
  window.requestAnimationFrame(fitGraph);
}());
