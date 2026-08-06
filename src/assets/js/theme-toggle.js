(function () {
  var STORAGE_KEY = "theme";
  var root = document.documentElement;

  function getStored() {
    return localStorage.getItem(STORAGE_KEY);
  }

  function updateThemeColor() {
    var meta = document.querySelector('meta[name="theme-color"]');
    var color = getComputedStyle(root).getPropertyValue("--color-bg").trim();
    if (meta && color) meta.setAttribute("content", color);
  }

  updateThemeColor();
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      if (!getStored()) updateThemeColor();
    });
  }

  var button = document.getElementById("theme-toggle");
  if (!button) return;

  function updateLabel() {
    var current = getStored() || "auto";
    button.textContent = "Theme: " + current;
    button.setAttribute("aria-label", "Toggle color theme, currently " + current);
  }

  function apply(theme) {
    if (theme === "light" || theme === "dark") {
      root.dataset.theme = theme;
      localStorage.setItem(STORAGE_KEY, theme);
    } else {
      delete root.dataset.theme;
      localStorage.removeItem(STORAGE_KEY);
    }
    updateLabel();
    updateThemeColor();
  }

  button.addEventListener("click", function () {
    var current = getStored();
    var next = current === "light" ? "dark" : current === "dark" ? null : "light";
    apply(next);
  });

  updateLabel();
})();
