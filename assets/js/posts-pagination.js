(function () {
  "use strict";

  function initPostPagination() {
    var browser = document.querySelector("[data-post-browser]");
    if (!browser) return;

    var items = Array.prototype.slice.call(browser.querySelectorAll("[data-post-item]"));
    var pagination = browser.querySelector("[data-post-pagination]");
    var searchInput = browser.querySelector("[data-post-search]");
    var clearButton = browser.querySelector("[data-post-search-clear]");
    var searchStatus = browser.querySelector("[data-post-search-status]");
    var pageSize = Number(browser.getAttribute("data-page-size")) || 5;
    var pageWindowSize = Number(browser.getAttribute("data-page-window-size")) || 5;
    var query = "";

    if (!pagination) return;

    function pageFromHash() {
      var match = window.location.hash.match(/^#page-(\d+)$/);
      return match ? Number(match[1]) : 1;
    }

    function makeButton(label, targetPage, currentPage, disabled, direction) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "post-browser__page";
      button.disabled = disabled;
      button.setAttribute("aria-label", direction ? label : "Page " + targetPage);

      if (direction) {
        button.classList.add("post-browser__page--arrow");
        if (direction.indexOf("group") !== -1) button.classList.add("post-browser__page--group");
        button.title = label;
        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' +
          ({ previous: "M15 5 8 12l7 7", next: "m9 5 7 7-7 7", "previous-group": "M18 5 11 12l7 7 M12 5 5 12l7 7", "next-group": "m6 5 7 7-7 7 m6-14 7 7-7 7" })[direction] + '"/></svg>';
      } else {
        button.textContent = label;
      }

      if (!direction && targetPage === currentPage) {
        button.classList.add("is-active");
        button.setAttribute("aria-current", "page");
      }

      button.addEventListener("click", function () {
        window.location.hash = "page-" + targetPage;
      });
      return button;
    }

    function render(requestedPage, shouldScroll) {
      var filteredItems = items.filter(function (item) {
        return !query || (item.getAttribute("data-search") || "").indexOf(query) !== -1;
      });
      var pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
      var currentPage = Math.min(Math.max(requestedPage, 1), pageCount);
      var firstVisible = (currentPage - 1) * pageSize;
      var lastVisible = currentPage * pageSize;

      items.forEach(function (item) {
        item.hidden = true;
      });
      filteredItems.forEach(function (item, index) {
        item.hidden = index < firstVisible || index >= lastVisible;
      });

      pagination.replaceChildren();
      pagination.hidden = pageCount <= 1;
      if (pageCount > 1) {
        var firstPageInWindow = Math.floor((currentPage - 1) / pageWindowSize) * pageWindowSize + 1;
        var lastPageInWindow = Math.min(firstPageInWindow + pageWindowSize - 1, pageCount);
        pagination.appendChild(makeButton("Previous 5-page group", Math.max(1, firstPageInWindow - pageWindowSize), currentPage, firstPageInWindow === 1, "previous-group"));
        pagination.appendChild(makeButton("Previous page", currentPage - 1, currentPage, currentPage === 1, "previous"));
        for (var page = firstPageInWindow; page <= lastPageInWindow; page += 1) {
          pagination.appendChild(makeButton(String(page), page, currentPage, false));
        }

        pagination.appendChild(makeButton("Next page", currentPage + 1, currentPage, currentPage === pageCount, "next"));
        pagination.appendChild(makeButton("Next 5-page group", lastPageInWindow + 1, currentPage, lastPageInWindow === pageCount, "next-group"));

        var pageStatus = document.createElement("span");
        pageStatus.className = "post-browser__page-status";
        pageStatus.setAttribute("role", "status");
        pageStatus.textContent = "Page " + currentPage + " of " + pageCount;
        pagination.appendChild(pageStatus);
      }

      if (searchStatus) {
        searchStatus.textContent = query
          ? filteredItems.length + " post" + (filteredItems.length === 1 ? "" : "s") + " found"
          : items.length + " posts";
      }
      if (clearButton) clearButton.hidden = !query;

      if (shouldScroll) browser.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function normalize(value) {
      return value.toLocaleLowerCase().trim().replace(/\s+/g, " ");
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        query = normalize(searchInput.value);
        if (window.location.hash) {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        }
        render(1, false);
      });
    }

    if (clearButton) {
      clearButton.addEventListener("click", function () {
        searchInput.value = "";
        query = "";
        searchInput.focus();
        render(1, false);
      });
    }

    window.addEventListener("hashchange", function () {
      render(pageFromHash(), true);
    });
    render(pageFromHash(), false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPostPagination);
  } else {
    initPostPagination();
  }
})();
