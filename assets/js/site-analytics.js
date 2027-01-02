(function () {
  "use strict";

  function track(name, parameters) {
    if (typeof window.gtag === "function") window.gtag("event", name, parameters || {});
  }

  function pathOf(link) {
    try {
      const url = new URL(link.href, window.location.href);
      return url.origin === window.location.origin ? url.pathname : "external";
    } catch (_) {
      return "unknown";
    }
  }

  const article = document.querySelector("[data-analytics-article]");
  if (article) {
    const articleParams = {
      article_category: article.dataset.analyticsCategory || "uncategorized",
      content_language: article.dataset.analyticsLanguage || "unknown"
    };
    const viewed = () => track("article_view", articleParams);
    if (document.readyState === "complete") viewed();
    else window.addEventListener("load", viewed, { once: true });

    const milestones = [25, 50, 75, 100];
    let lastProgress = 0;
    let ticking = false;
    function checkProgress() {
      ticking = false;
      if (window.scrollY <= 0) return;
      const rect = article.getBoundingClientRect();
      const visibleEnd = Math.max(0, Math.min(article.offsetHeight, window.innerHeight - rect.top));
      const progress = Math.min(100, Math.floor(visibleEnd / Math.max(1, article.offsetHeight) * 100));
      milestones.forEach((milestone) => {
        if (progress >= milestone && lastProgress < milestone) {
          track("article_progress", { ...articleParams, progress_percent: milestone });
        }
      });
      lastProgress = Math.max(lastProgress, progress);
    }
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; window.requestAnimationFrame(checkProgress); }
    }, { passive: true });
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link) {
      const surfaces = [
        [".post-browser__item", "posts"],
        [".learning-dashboard__calendar-detail", "calendar"],
        [".knowledge-map__inspector", "graph"]
      ];
      const surface = surfaces.find(([selector]) => link.closest(selector));
      if (surface) track("article_link_click", { interaction_surface: surface[1], article_path: pathOf(link) });
      if (link.matches(".language-switcher__link:not(.is-active)")) {
        track("language_switch", { target_language: link.getAttribute("lang") || "unknown" });
      }
      if (link.closest(".toc__menu")) track("toc_jump", { article_path: window.location.pathname });
      return;
    }

    const page = event.target.closest(".post-browser__page:not(:disabled)");
    if (page) {
      track("posts_pagination", { page_control: page.getAttribute("aria-label") || "unknown" });
      return;
    }
    const calendarDay = event.target.closest("[data-calendar-date]");
    if (calendarDay) {
      track("calendar_day_select", {
        selected_date: calendarDay.dataset.calendarDate,
        article_count: Number(calendarDay.dataset.articleCount || 0)
      });
      return;
    }
    const month = event.target.closest("[data-month], [data-calendar-prev], [data-calendar-next]");
    if (month) {
      track("calendar_month_select", {
        month_control: month.dataset.month || (month.hasAttribute("data-calendar-prev") ? "previous" : "next")
      });
      return;
    }
    const topic = event.target.closest("[data-topic]");
    if (topic) {
      track("dashboard_topic_filter", { topic_name: topic.dataset.topic });
      return;
    }
    const field = event.target.closest(".knowledge-map__filters button");
    if (field) {
      track("graph_field_filter", { field_name: field.textContent.trim() });
      return;
    }
    const node = event.target.closest(".knowledge-map__node[data-node-type]");
    if (node) {
      track("graph_node_select", { node_type: node.dataset.nodeType, field_name: node.dataset.field });
    }
  });

  document.addEventListener("change", (event) => {
    const search = event.target.closest("[data-post-search], [data-knowledge-search]");
    if (!search || !search.value.trim()) return;
    track("site_search", {
      search_surface: search.hasAttribute("data-post-search") ? "posts" : "graph",
      query_length: search.value.trim().length
    });
  });
}());
