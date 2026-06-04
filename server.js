/**
 * Vehicle Dashboard Backend — Node.js (no external dependencies)
 * Run: node server.js
 * API:  GET http://localhost:3000/api/vehicle
 *       POST http://localhost:3000/api/vehicle  (body: JSON partial update)
 *       GET http://localhost:3000/api/reset      (reset simulation)
 */

const http = require('http');

const PORT = 3000;

// ─── Simulated vehicle state ───────────────────────────────────────────────
let state = {
  speed: 120,
  rpm: 3500,
  fuel: 75,
  temperature: 85,
  battery: 12.6,
  gear: 'D',
  locked: false,
  cloudConnected: false,
  seatBelt: true,
  leftIndicator: false,
  rightIndicator: false,
  odometer: 12580,
  trip: 258.4,
};

let simTime = 0;

// Realistic driving simulation tick (runs every second)
function simulateTick() {
  simTime += 1;

  // Speed: sinusoidal driving pattern
  const targetSpeed = 80 + Math.sin(simTime * 0.05) * 55 + Math.sin(simTime * 0.12) * 20;
  state.speed += (targetSpeed - state.speed) * 0.08;
  state.speed = Math.max(0, Math.min(240, state.speed));

  // RPM tracks speed
  state.rpm = state.speed * 27 + Math.sin(simTime * 0.4) * 300 + 600;
  state.rpm = Math.max(700, Math.min(8000, state.rpm));

  // Fuel drains slowly (≈ 8L/100km simulated)
  if (state.speed > 5) state.fuel = Math.max(0, state.fuel - 0.012);

  // Engine temperature oscillates realistically
  state.temperature = 82 + Math.sin(simTime * 0.02) * 18;

  // Battery voltage fluctuates slightly
  state.battery = parseFloat((12.4 + Math.sin(simTime * 0.07) * 0.5).toFixed(2));

  // Gear logic
  if (state.speed < 3)       state.gear = 'N';
  else if (state.speed >= 3) state.gear = 'D';

  // Odometer and trip increment
  state.odometer = parseFloat((state.odometer + state.speed / 3600).toFixed(2));
  state.trip     = parseFloat((state.trip     + state.speed / 3600).toFixed(2));

  // Indicator cycling
  const cycle = simTime % 40;
  state.leftIndicator  = cycle >= 5 && cycle < 12;
  state.rightIndicator = cycle >= 22 && cycle < 29;

  // Seat belt: worn most of the time
  state.seatBelt = simTime % 60 < 48;

  // Round display values
  state.speed       = parseFloat(state.speed.toFixed(1));
  state.rpm         = Math.round(state.rpm);
  state.fuel        = parseFloat(state.fuel.toFixed(2));
  state.temperature = parseFloat(state.temperature.toFixed(1));
}

// Run simulation every second
setInterval(simulateTick, 1000);

// ─── HTTP Server ────────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {

  // CORS headers (allow browser fetch from file:// or any origin)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(204); res.end(); return;
  }

  const url = req.url.split('?')[0];

  // ── GET /api/vehicle ──────────────────────────────────────────────────────
  if (req.method === 'GET' && url === '/api/vehicle') {
    res.writeHead(200);
    res.end(JSON.stringify(state));
    return;
  }

  // ── POST /api/vehicle  (manual override) ─────────────────────────────────
  if (req.method === 'POST' && url === '/api/vehicle') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      try {
        const update = JSON.parse(body);
        Object.assign(state, update);
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, state }));
      } catch (e) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  // ── GET /api/reset ────────────────────────────────────────────────────────
  if (req.method === 'GET' && url === '/api/reset') {
    state = {
      speed: 0, rpm: 800, fuel: 100, temperature: 25,
      battery: 12.8, gear: 'P', seatBelt: false,
      leftIndicator: false, rightIndicator: false,
      odometer: 0, trip: 0,
    };
    simTime = 0;
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, message: 'State reset', state }));
    return;
  }

  // ── 404 ───────────────────────────────────────────────────────────────────
  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`\n🚗  Vehicle Dashboard API running at http://localhost:${PORT}`);
  console.log(`   GET  /api/vehicle   → current vehicle state (JSON)`);
  console.log(`   POST /api/vehicle   → override fields (JSON body)`);
  console.log(`   GET  /api/reset     → reset simulation\n`);
});
