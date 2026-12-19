(() => {
  'use strict';
  const frames = window.aegirReplay;
  const canvas = document.getElementById('routeCanvas');
  const timeline = document.getElementById('timeline');
  const playButton = document.getElementById('playButton');
  const resetButton = document.getElementById('resetButton');
  const byId = id => document.getElementById(id);

  if (canvas && timeline && Array.isArray(frames) && frames.length > 1) {
    const context = canvas.getContext('2d');
    const northEast = Math.SQRT1_2;
    // Seven planned legs and the terminal return to home. This is a schematic
    // of the recorded mission geometry, not an interpolated GNSS track.
    const vertices = [
      [0, 0], [0, -1], [northEast, -1 - northEast],
      [1 + northEast, -1 - northEast], [1 + 2 * northEast, -1],
      [1 + 2 * northEast, 0], [1 + northEast, northEast], [northEast, northEast], [0, 0]
    ];
    let index = Math.min(4, frames.length - 1);
    let timer = null;
    let playing = false;
    timeline.max = String(frames.length - 1);

    function trace(points, color, width, dash = []) {
      if (points.length < 2) return;
      context.strokeStyle = color;
      context.lineWidth = width;
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.setLineDash(dash);
      context.beginPath();
      context.moveTo(...points[0]);
      for (const point of points.slice(1)) context.lineTo(...point);
      context.stroke();
      context.setLineDash([]);
    }

    function renderChart() {
      if (!context) return;
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * scale);
      canvas.height = Math.round(rect.height * scale);
      context.scale(scale, scale);
      const width = rect.width;
      const height = rect.height;
      const frame = frames[index];
      const leg = Math.max(1, Math.min(8, frame.sequence || 8));
      const legLength = Math.min((height - 50) / (1 + 2 * northEast), (width - 90) / (1 + 2 * northEast));
      const offsetX = (width - (1 + 2 * northEast) * legLength) / 2;
      const offsetY = height / 2 + legLength / 2;
      const points = vertices.map(([x, y]) => [offsetX + x * legLength, offsetY + y * legLength]);

      const water = context.createLinearGradient(0, 0, width, height);
      water.addColorStop(0, '#102c46');
      water.addColorStop(1, '#08192a');
      context.fillStyle = water;
      context.fillRect(0, 0, width, height);
      context.lineWidth = 1;
      context.strokeStyle = '#29445988';
      const gridStep = 28;
      for (let x = gridStep / 2; x < width; x += gridStep) {
        context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke();
      }
      for (let y = gridStep / 2; y < height; y += gridStep) {
        context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke();
      }
      const centerX = width - 27, centerY = 34;
      context.fillStyle = '#9ebbd1';
      context.font = '600 10px system-ui, sans-serif';
      context.textAlign = 'center';
      context.fillText('N', centerX, centerY - 14);
      trace([[centerX, centerY - 7], [centerX, centerY + 13]], '#9ebbd1', 1.2);
      context.beginPath(); context.moveTo(centerX, centerY - 7); context.lineTo(centerX - 4, centerY + 2);
      context.lineTo(centerX + 4, centerY + 2); context.closePath(); context.fill();

      trace(points, '#376c9c', 2.2, [5, 5]);
      // The displayed position moves along the currently reported leg. At
      // mission completion, place the schematic marker at the mission home.
      const from = points[leg - 1];
      const to = points[leg];
      const portion = frame.complete ? 1 : .52;
      const location = frame.complete ? points[0] : [from[0] + (to[0] - from[0]) * portion, from[1] + (to[1] - from[1]) * portion];
      const completed = frame.complete ? points : [...points.slice(0, leg), location];
      trace(completed, '#4c9de7', 3.3);

      for (let n = 0; n < points.length - 1; ++n) {
        const [x, y] = points[n];
        const active = !frame.complete && n === leg;
        const reached = frame.complete || n < leg;
        const radius = n === 0 ? 8 : 11;
        if (active) {
          context.beginPath(); context.arc(x, y, radius + 5, 0, Math.PI * 2);
          context.fillStyle = '#a4d6ff26'; context.fill();
        }
        context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2);
        context.fillStyle = reached ? '#123c61' : '#102338';
        context.fill();
        context.strokeStyle = active ? '#a7d8ff' : reached ? '#64b4f2' : '#416e95';
        context.lineWidth = active ? 2.5 : 1.6; context.stroke();
        context.fillStyle = active || reached ? '#e3f4ff' : '#a6bdd0';
        context.textAlign = 'center'; context.textBaseline = 'middle'; context.font = '680 11px system-ui, sans-serif';
        context.fillText(n === 0 ? 'H' : String(n), x, y + .5);
      }

      context.save(); context.translate(...location);
      context.beginPath(); context.arc(0, 0, 14, 0, Math.PI * 2);
      context.fillStyle = '#0d2a40'; context.fill(); context.strokeStyle = '#b9e5ff'; context.lineWidth = 2.1; context.stroke();
      context.rotate(frame.heading * Math.PI / 180);
      context.beginPath(); context.moveTo(0, -10); context.lineTo(7, 7); context.lineTo(0, 3); context.lineTo(-7, 7); context.closePath();
      context.fillStyle = '#a0d7ff'; context.fill(); context.restore();
      const labelX = Math.min(width - 35, Math.max(35, location[0]));
      const labelY = Math.min(height - 18, location[1] + 28);
      context.font = '600 11px system-ui, sans-serif';
      context.fillStyle = '#061525e8';
      context.beginPath(); context.roundRect(labelX - 25, labelY - 9, 50, 19, 4); context.fill();
      context.fillStyle = '#f5f9fe'; context.fillText('Njord', labelX, labelY + 1);
    }

    function showFrame(newIndex) {
      index = Math.max(0, Math.min(frames.length - 1, newIndex));
      const frame = frames[index];
      timeline.value = String(index);
      const seconds = frame.seconds;
      byId('timeDisplay').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      timeline.setAttribute('aria-valuetext', `${seconds} seconds, ${frame.complete ? 'mission complete' : frame.sequence === 8 ? 'returning home' : `waypoint ${frame.sequence}`}`);
      byId('heading').textContent = `${frame.heading}°`;
      byId('speed').innerHTML = `${frame.speed.toFixed(2)} <small>m/s</small>`;
      byId('power').innerHTML = `${frame.watts} <small>W</small>`;
      byId('waypoint').textContent = frame.complete ? 'Complete' : frame.sequence === 8 ? 'RTL' : `${frame.sequence} / 7`;
      const mode = byId('mode-pill');
      mode.classList.toggle('hold', !frame.armed);
      mode.textContent = frame.mode + ' · ';
      const armState = document.createElement('span');
      armState.textContent = frame.armed ? 'Armed' : 'Disarmed';
      mode.append(armState);
      byId('phoneMode').textContent = `${frame.mode} · ${frame.armed ? 'Armed' : 'Disarmed'}`;
      byId('phoneMode').style.color = frame.armed ? '#ffc78d' : 'var(--muted)';
      document.querySelector('.mini-arrow').style.transform = `rotate(${frame.heading}deg)`;
      byId('phoneHeading').textContent = `${frame.heading}°`;
      byId('phoneSpeed').textContent = `${frame.speed.toFixed(2)} m/s`;
      renderChart();
    }

    function stop() {
      playing = false;
      if (timer !== null) { clearTimeout(timer); timer = null; }
      playButton.textContent = '▶ Play replay';
      playButton.setAttribute('aria-label', 'Play mission replay');
    }

    function schedule() {
      if (index === frames.length - 1) { stop(); return; }
      const delay = Math.max(400, (frames[index + 1].seconds - frames[index].seconds) * 125);
      timer = setTimeout(() => { showFrame(index + 1); schedule(); }, delay);
    }

    playButton.addEventListener('click', () => {
      if (playing) { stop(); return; }
      if (index === frames.length - 1) showFrame(0);
      playing = true;
      playButton.textContent = '❚❚ Pause';
      playButton.setAttribute('aria-label', 'Pause mission replay');
      schedule();
    });
    timeline.addEventListener('input', () => { stop(); showFrame(Number(timeline.value)); });
    resetButton.addEventListener('click', () => { stop(); showFrame(0); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    new ResizeObserver(renderChart).observe(canvas);
    showFrame(index);
  }

  const fieldRoute = byId('fieldRouteTab');
  const fieldParameters = byId('fieldParametersTab');
  if (fieldRoute && fieldParameters) {
    const image = byId('fieldScreenshot');
    const caption = byId('fieldCaption');
    const routeCaption = caption.innerHTML;
    function showFieldScreen(parameters) {
      fieldRoute.setAttribute('aria-pressed', String(!parameters));
      fieldParameters.setAttribute('aria-pressed', String(parameters));
      image.src = parameters ? 'assets/field-parameters.jpg' : 'assets/field-route.jpg';
      image.alt = parameters ? 'Field completed a read of 1,277 controller parameters on the physical iPad over Wi-Fi.' : 'Field route and numbered waypoints on a Norwegian topographic map.';
      image.width = parameters ? 1280 : 1400;
      image.height = parameters ? 960 : 912;
      if (parameters) caption.textContent = 'Actual iPad development build · 1,277 parameters received over TCP';
      else caption.innerHTML = routeCaption;
    }
    fieldRoute.addEventListener('click', () => showFieldScreen(false));
    fieldParameters.addEventListener('click', () => showFieldScreen(true));
  }

  const shore = byId('shoreTab');
  const aboard = byId('aboardTab');
  if (shore && aboard) {
    function setRelayMode(onboard) {
      shore.setAttribute('aria-pressed', String(!onboard));
      aboard.setAttribute('aria-pressed', String(onboard));
      byId('relaySource').textContent = onboard ? 'Pixhawk' : 'Vessel';
      byId('relaySourceDetail').textContent = onboard ? 'Onboard controller' : 'ArduRover boat';
      byId('relayFirstLink').textContent = onboard ? 'USB / UART' : '868 MHz';
      byId('relayLocation').textContent = onboard ? 'Aboard the vessel' : 'Shore receiver';
      byId('relaySecondLink').textContent = onboard ? '4G / 5G' : 'Wi-Fi / LTE';
      byId('relayDescription').textContent = onboard
        ? 'Connect the onboard controller directly to Relay and use mobile coverage to reach authorized Ægir stations through the private network.'
        : 'Position the radio receiver where it has the clearest reception, and connect the operator through a private network.';
    }
    shore.addEventListener('click', () => setRelayMode(false));
    aboard.addEventListener('click', () => setRelayMode(true));
  }
})();
