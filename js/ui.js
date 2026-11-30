/* =========================================================================
   GORI IN GOA — small shared renderers
   Event cards, plus the .ics builder used by the calendar and by every
   "add to calendar" button.
   ========================================================================= */
(function () {
  "use strict";
  function U() { return window.U; }

  var CAT_LABEL = {
    travel: "Travel", family: "Family", wedding: "Wedding",
    beach: "Beach", sunset: "Sunset", trip: "Outing",
    celebration: "Celebration", free: "Nothing planned",
  };

  window.CAT_LABEL = CAT_LABEL;

  /* ---------------------------------------------------------------- ics */
  function pad2(n) { return String(n).padStart(2, "0"); }

  // times are written in India time, stored as UTC in the file
  function fmt(ms) {
    var x = new Date(ms);
    return x.getUTCFullYear() + pad2(x.getUTCMonth() + 1) + pad2(x.getUTCDate()) +
      "T" + pad2(x.getUTCHours()) + pad2(x.getUTCMinutes()) + "00Z";
  }

  function esc(s) {
    return String(s || "").replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  }

  window.buildICS = function (list) {
    var lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gori in Goa//EN", "CALSCALE:GREGORIAN",
    ];
    list.forEach(function (e, i) {
      var p = e.date.split("-").map(Number);
      var hasTime = !!e.time;
      var t = (e.time || "09:00").split(":").map(Number);
      var startMs = Date.UTC(p[0], p[1] - 1, p[2], t[0], t[1]) - (5.5 * 3600 * 1000);
      var endMs = startMs + (hasTime ? 90 * 60 * 1000 : 24 * 3600 * 1000);

      lines.push(
        "BEGIN:VEVENT",
        "UID:gori-" + e.date.replace(/-/g, "") + "-" + i + "@goriingoa",
        "DTSTAMP:" + fmt(startMs),
        "DTSTART:" + fmt(startMs),
        "DTEND:" + fmt(endMs),
        "SUMMARY:" + esc(e.title),
        "LOCATION:" + esc(e.place || ""),
        "DESCRIPTION:" + esc(e.note || ""),
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  };

  window.downloadICS = function (filename, list) {
    var blob = new Blob([window.buildICS(list)], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  function slug(s) {
    return String(s || "event").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  }

  /* ---------------------------------------------------------------- cards */
  var REG = [];

  window.eventCard = function (evt, opts) {
    opts = opts || {};
    var idx = REG.push(evt) - 1;

    var dateLine = opts.showDate === false ? "" :
      '<span class="evt__date">' + U().fmtDate(evt.date) + "</span>";

    return '<li><article class="evt evt--' + evt.cat + '">' +
      '<div class="evt__time">' + (evt.time ? U().esc(U().fmtTime(evt.time)) : "All day") + "</div>" +
      "<div>" + dateLine +
        '<h3 class="evt__title">' + U().esc(evt.title) + "</h3>" +
        (evt.place ? '<p class="evt__meta">📍 ' + U().esc(evt.place) +
          " · " + (CAT_LABEL[evt.cat] || evt.cat) + "</p>" : "") +
        (evt.note ? '<p class="evt__note">' + U().esc(evt.note) + "</p>" : "") +
        (evt.link ? '<p class="evt__link"><a href="' + U().esc(evt.link.url) + '" target="_blank" rel="noopener">' +
          U().esc(evt.link.text) + " \u2197</a></p>" : "") +
        (evt.draft ? '<p style="margin:.4rem 0 0"><span class="pill pill--draft">details to confirm</span></p>' : "") +
        '<p class="evt__foot"><button class="evt__add" type="button" data-evt="' + idx + '">' +
          '<span aria-hidden="true">＋</span> Add to calendar</button></p>' +
      "</div></article></li>";
  };

  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".evt__add") : null;
    if (!btn) return;
    var evt = REG[Number(btn.getAttribute("data-evt"))];
    if (!evt) return;
    window.downloadICS(slug(evt.title) + ".ics", [evt]);
    var original = btn.innerHTML;
    btn.innerHTML = "✓ Added";
    btn.disabled = true;
    setTimeout(function () { btn.innerHTML = original; btn.disabled = false; }, 2000);
  });

  window.sortEvents = function (list) {
    return list.slice().sort(function (a, b) {
      return (a.date + (a.time || "00:00")).localeCompare(b.date + (b.time || "00:00"));
    });
  };
})();
