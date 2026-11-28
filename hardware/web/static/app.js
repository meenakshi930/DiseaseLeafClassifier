/* Small helpers: busy button, photo preview, live button press, status chips. No libraries. */
(function () {
  "use strict";

  // 1) Forms: show "Analysing..." while the model works (takes a few seconds on the Pi)
  document.querySelectorAll("form.js-busy").forEach(function (form) {
    form.addEventListener("submit", function () {
      var btn = form.querySelector("button[type=submit]");
      if (!btn) return;
      setTimeout(function () {                 // after the browser has started the submit
        btn.disabled = true;
        btn.classList.add("loading");
        var label = btn.querySelector("span");
        if (label) label.textContent = form.dataset.busy || "Working...";
        else btn.textContent = form.dataset.busy || "Working...";
      }, 0);
    });
  });

  // 2) Upload: show a small preview of the chosen photo
  var file = document.getElementById("file");
  if (file) {
    file.addEventListener("change", function () {
      var f = file.files && file.files[0];
      if (!f) return;
      var img = document.getElementById("preview");
      img.src = URL.createObjectURL(f);
      img.hidden = false;
      document.getElementById("drop-text").textContent = f.name;
    });
  }

  function getJson(url, done) {
    fetch(url, { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(done)
      .catch(function () { /* page keeps working even if a poll fails */ });
  }

  // 3) Home page: when the physical button is pressed, open the result by itself
  var home = document.getElementById("home");
  if (home) {
    var lastId = parseInt(home.dataset.lastId || "0", 10);
    setInterval(function () {
      getJson("/api/latest", function (d) {
        if (d.id && d.id > lastId) window.location.href = "/latest";
      });
    }, 2000);
  }

  // 4) Status chips (camera / GPS)
  function setChip(id, cls, text) {
    var chip = document.getElementById(id);
    if (!chip) return;
    chip.className = "chip " + cls;
    chip.querySelector("em").textContent = text;
  }
  function refreshStatus() {
    getJson("/api/status", function (s) {
      setChip("chip-camera", "ok", s.camera);
      if (s.gps === "fix") {
        var fake = /fake/i.test(s.gps_name || "");
        setChip("chip-gps", fake ? "warn" : "ok",
                s.latitude.toFixed(4) + ", " + s.longitude.toFixed(4) + (fake ? " (simulated)" : ""));
      } else if (s.gps === "searching") {
        setChip("chip-gps", "warn", "searching for satellites...");
      } else {
        setChip("chip-gps", "bad", "not connected");
      }
    });
  }
  refreshStatus();
  setInterval(refreshStatus, 5000);
})();
