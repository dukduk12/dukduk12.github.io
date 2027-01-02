(function () {
  "use strict";
  const root = document.querySelector("[data-learning-dashboard]");
  const source = document.getElementById("learning-dashboard-data");
  if (!root || !source) return;
  let posts;
  try { posts = JSON.parse(source.textContent); } catch (_) { return; }
  const grid = root.querySelector("[data-study-calendar]");
  const monthLabel = root.querySelector("[data-calendar-month]");
  const detail = root.querySelector("[data-calendar-detail]");
  const previous = root.querySelector("[data-calendar-prev]");
  const next = root.querySelector("[data-calendar-next]");
  const monthChart = root.querySelector("[data-month-chart]");
  const topicChart = root.querySelector("[data-topic-chart]");
  if (!posts.length) { detail.textContent = "No articles have been published yet."; return; }
  posts.sort((a, b) => a.date.localeCompare(b.date));
  const firstMonth = posts[0].date.slice(0, 7);
  const lastMonth = posts[posts.length - 1].date.slice(0, 7);
  let viewedYear = Number(lastMonth.slice(0, 4));
  let viewedMonth = Number(lastMonth.slice(5, 7)) - 1;
  let selectedDate = posts[posts.length - 1].date;
  let selectedTopic = null;
  const categoryCounts = new Map();
  posts.forEach((post) => categoryCounts.set(post.category, (categoryCounts.get(post.category) || 0) + 1));
  const rankedTopics = Array.from(categoryCounts, ([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  const topTopics = rankedTopics.slice(0, 5).map((item) => item.name);
  const otherCount = rankedTopics.slice(5).reduce((sum, item) => sum + item.count, 0);
  const topicOptions = [{ name: "All", count: posts.length }, ...rankedTopics.slice(0, 5)];
  if (otherCount) topicOptions.push({ name: "Other", count: otherCount });
  const filtered = () => posts.filter((post) => !selectedTopic || (selectedTopic === "Other" ? !topTopics.includes(post.category) : post.category === selectedTopic));
  const key = () => viewedYear + "-" + String(viewedMonth + 1).padStart(2, "0");
  const dateLabel = (date) => {
    const [year, month, day] = date.split("-").map(Number);
    return new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date(year, month - 1, day));
  };
  function postsOn(date) { return filtered().filter((post) => post.date === date); }
  function newestDateInMonth(month) {
    const matches = filtered().filter((post) => post.date.slice(0, 7) === month);
    return matches.length ? matches[matches.length - 1].date : null;
  }
  function showDate(date) {
    selectedDate = date;
    detail.replaceChildren();
    const heading = document.createElement("h3");
    const dayPosts = postsOn(date);
    heading.textContent = dateLabel(date) + " · " + dayPosts.length + (dayPosts.length === 1 ? " article" : " articles");
    detail.appendChild(heading);
    const list = document.createElement("ul");
    dayPosts.forEach((post) => {
      const row = document.createElement("li");
      const link = document.createElement("a"); link.href = post.url; link.textContent = post.title;
      const category = document.createElement("span"); category.textContent = post.category;
      row.append(link, category); list.appendChild(row);
    });
    detail.appendChild(list);
    grid.querySelectorAll("button[data-calendar-date]").forEach((button) => {
      const active = button.dataset.calendarDate === date;
      button.classList.toggle("is-selected", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  function drawCalendar() {
    const month = key();
    monthLabel.textContent = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(new Date(viewedYear, viewedMonth, 1));
    previous.disabled = month <= firstMonth; next.disabled = month >= lastMonth;
    grid.replaceChildren();
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach((name) => {
      const day = document.createElement("span"); day.className = "learning-dashboard__weekday"; day.textContent = name; grid.appendChild(day);
    });
    for (let i = 0; i < new Date(viewedYear, viewedMonth, 1).getDay(); i += 1) {
      const blank = document.createElement("span"); blank.className = "learning-dashboard__day--empty"; blank.setAttribute("aria-hidden", "true"); grid.appendChild(blank);
    }
    for (let day = 1; day <= new Date(viewedYear, viewedMonth + 1, 0).getDate(); day += 1) {
      const date = month + "-" + String(day).padStart(2, "0");
      const dayPosts = postsOn(date);
      const cell = document.createElement(dayPosts.length ? "button" : "span");
      cell.className = "learning-dashboard__day";
      if (dayPosts.length) {
        cell.type = "button"; cell.dataset.calendarDate = date; cell.dataset.articleCount = String(dayPosts.length);
        cell.setAttribute("aria-label", dateLabel(date) + ": " + dayPosts.length + (dayPosts.length === 1 ? " article" : " articles"));
        cell.setAttribute("aria-pressed", String(selectedDate === date));
        if (selectedDate === date) cell.classList.add("is-selected");
        cell.addEventListener("click", () => showDate(date));
      }
      const number = document.createElement("span"); number.className = "learning-dashboard__day-number"; number.textContent = day; cell.appendChild(number);
      if (dayPosts.length) {
        const dot = document.createElement("span"); dot.className = "learning-dashboard__day-dot"; dot.setAttribute("aria-hidden", "true"); cell.appendChild(dot);
        if (dayPosts.length > 1) {
          const count = document.createElement("span"); count.className = "learning-dashboard__day-count"; count.textContent = dayPosts.length; cell.appendChild(count);
        }
      }
      grid.appendChild(cell);
    }
    const shown = selectedDate && selectedDate.slice(0, 7) === month && postsOn(selectedDate).length ? selectedDate : newestDateInMonth(month);
    if (shown) showDate(shown);
    else { selectedDate = null; detail.textContent = "No articles in this month" + (selectedTopic ? " for this topic." : "."); }
  }
  function drawMonths() {
    monthChart.replaceChildren();
    const months = [];
    for (let offset = 11; offset >= 0; offset -= 1) {
      const date = new Date(Number(lastMonth.slice(0, 4)), Number(lastMonth.slice(5, 7)) - 1 - offset, 1);
      months.push(date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0"));
    }
    const counts = months.map((month) => filtered().filter((post) => post.date.slice(0, 7) === month).length);
    const maximum = Math.max(1, ...counts);
    months.forEach((month, index) => {
      const button = document.createElement("button"); button.type = "button";
      button.className = "learning-dashboard__month-bar";
      button.dataset.month = month;
      button.classList.toggle("is-active", month === key());
      button.setAttribute("aria-label", month + ": " + counts[index] + " articles. Show in calendar");
      const value = document.createElement("span"); value.className = "learning-dashboard__month-value"; value.textContent = counts[index];
      const bar = document.createElement("span"); bar.className = "learning-dashboard__month-fill"; bar.style.height = Math.max(3, counts[index] / maximum * 100) + "%";
      const caption = document.createElement("span"); caption.className = "learning-dashboard__month-name"; caption.textContent = new Intl.DateTimeFormat("en", { month: "short" }).format(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1));
      button.append(value, bar, caption);
      button.addEventListener("click", () => { viewedYear = Number(month.slice(0, 4)); viewedMonth = Number(month.slice(5, 7)) - 1; selectedDate = null; drawCalendar(); drawMonths(); });
      monthChart.appendChild(button);
    });
  }
  function drawTopics() {
    topicChart.replaceChildren();
    topicOptions.forEach((topic) => {
      const button = document.createElement("button"); button.type = "button";
      button.className = "learning-dashboard__topic-row";
      button.dataset.topic = topic.name;
      const active = (selectedTopic || "All") === topic.name;
      button.classList.toggle("is-active", active); button.setAttribute("aria-pressed", String(active));
      const name = document.createElement("span"); name.textContent = topic.name;
      const track = document.createElement("span"); track.className = "learning-dashboard__topic-track";
      const fill = document.createElement("span"); fill.style.width = topic.count / posts.length * 100 + "%"; track.appendChild(fill);
      const count = document.createElement("strong"); count.textContent = topic.count;
      button.append(name, track, count);
      button.addEventListener("click", () => { selectedTopic = topic.name === "All" ? null : topic.name; selectedDate = null; drawTopics(); drawMonths(); drawCalendar(); });
      topicChart.appendChild(button);
    });
  }
  previous.addEventListener("click", () => { viewedMonth -= 1; if (viewedMonth < 0) { viewedMonth = 11; viewedYear -= 1; } selectedDate = null; drawCalendar(); drawMonths(); });
  next.addEventListener("click", () => { viewedMonth += 1; if (viewedMonth > 11) { viewedMonth = 0; viewedYear += 1; } selectedDate = null; drawCalendar(); drawMonths(); });
  drawCalendar(); drawMonths(); drawTopics();
}());
