/* Home page only: the technology demo (signal gap and LiDAR map views, and the robot position slider).
   From the T-Lyn homepage preview. Header menus and the platform dialogs are in site.js. */
(function () {
  "use strict";

  var views = document.querySelectorAll("[data-view]");
  views.forEach(function (button) {
    button.addEventListener("click", function () {
      views.forEach(function (option) {
        var selected = option === button;
        option.setAttribute("aria-pressed", String(selected));
        document.getElementById(option.getAttribute("data-view")).hidden = !selected;
      });
    });
  });

  var position = document.getElementById("position");
  var track = document.querySelector("[data-track]");
  var robot = document.querySelector("[data-position]");
  var rays = document.querySelector("[data-ray-group]");
  var gps = document.querySelector("[data-gps-group]");
  var statusText = document.getElementById("localization");
  if (!position || !track || !robot || !rays || !gps || !statusText) return;
  var vietnamese = document.documentElement.lang === "vi";
  var gapText = statusText.textContent;
  var gpsText = vietnamese
    ? "Có tín hiệu GPS. Robot kết hợp dữ liệu vệ tinh với cảm biến trên xe."
    : "GPS available. The robot can combine satellite positioning with onboard sensors.";

  function updatePosition() {
    var distance = (0.03 + Number(position.value) * 0.0094) * track.getTotalLength();
    var point = track.getPointAtLength(distance);
    var x = point.x, y = point.y;
    var inGap = x >= 240 && x <= 560;
    robot.setAttribute("transform", "translate(" + x + " " + y + ")");
    rays.style.display = inGap ? "" : "none";
    gps.style.display = inGap ? "none" : "";
    var activeRays = inGap ? rays : gps;
    var satellites = x < 400 ? [[56, 80], [178, 66]] : [[620, 66], [748, 80]];
    Array.prototype.forEach.call(activeRays.children, function (line, i) {
      line.setAttribute("x1", x);
      line.setAttribute("y1", y);
      if (!inGap) {
        line.setAttribute("x2", satellites[i][0]);
        line.setAttribute("y2", satellites[i][1]);
      }
    });
    var text = inGap ? gapText : gpsText;
    if (statusText.textContent !== text) statusText.textContent = text;
  }
  position.addEventListener("input", updatePosition);
  updatePosition();
})();
