import http from "k6/http";
import { check, sleep } from "k6";

const API_BASE = __ENV.API_BASE || "http://localhost:4000/v1";
const API_KEY = __ENV.API_KEY || "111000111000";

// Beban / target
// Contoh: RATE=100 (req/detik), DURATION=500s  -> ~50.000 req
//         RATE=200 (req/detik), DURATION=500s  -> ~100.000 req
const RATE = Number(__ENV.RATE || 100);
const DURATION = __ENV.DURATION || "500s";

// Data
const DAY = __ENV.DAY || new Date().toISOString().slice(0, 10); // YYYY-MM-DD
const UPSERT = (__ENV.UPSERT || "false").toLowerCase() === "true"; // true/false
const NOTES = __ENV.NOTES || "k6-loadtest";

export const options = {
  scenarios: {
    postMood: {
      // constant arrival rate → total ≈ RATE * DURATION
      executor: "constant-arrival-rate",
      rate: RATE, // requests per second
      timeUnit: "1s",
      duration: DURATION,
      preAllocatedVUs: Math.min(1000, RATE * 2), // perkiraan VU; k6 akan mengatur
      maxVUs: Math.min(5000, RATE * 3),
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"], // <1% error
    http_req_duration: ["p(95)<300"], // p95 < 300ms (sesuaikan targetmu)
  },
};

export default function () {
  const uid = crypto.randomUUID();
  const payload = JSON.stringify({
    user_id: uid,
    date: DAY,
    mood_score: 1 + Math.floor(Math.random() * 5),
    mood_label: "load",
    notes: NOTES,
  });

  const headers = {
    "Content-Type": "application/json",
    "x-api-key": API_KEY,
  };

  const url = `${API_BASE}/mood${UPSERT ? "?upsert=true" : ""}`;
  const res = http.post(url, payload, { headers });

  check(res, {
    "status 201|200": (r) => r.status === 201 || r.status === 200,
  });

  // kecilkan/naikkan kalau mau atur pacing per VU
  sleep(0.01);
}
