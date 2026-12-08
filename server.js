import http from "node:http";
import { vehicles } from "./data/vehicles.js";
import { drivers } from "./data/drivers.js";
import { trips } from "./data/trips.js";
import { bookings } from "./data/bookings.js";
import { filterVehicles, getMaintenanceDue } from "./services/vehicleService.js";
import { searchTrips, withDetails } from "./services/tripService.js";
import { countByStatus } from "./services/statsService.js";
import { sendJson } from "./utils/response.js";

const PORT = 3000;
const db = { vehicles, drivers, trips, bookings };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname, searchParams } = url;
  const query = Object.fromEntries(searchParams); // ?a=1&b=2 -> { a: "1", b: "2" }
  const method = req.method;

  if (method === "GET" && pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Bienvenue sur FleetPool");
  }

  if (method === "GET" && pathname === "/api/vehicles") {
    return sendJson(res, 200, filterVehicles(vehicles, query));
  }


  if (method === "GET" && pathname === "/api/vehicles/maintenance-due") {
    return sendJson(res, 200, getMaintenanceDue(vehicles));
  }


  const vehicleMatch = pathname.match(/^\/api\/vehicles\/(\d+)$/);
  if (method === "GET" && vehicleMatch) {
    const vehicle = vehicles.find((v) => v.id === Number(vehicleMatch[1]));
    return vehicle
      ? sendJson(res, 200, vehicle)
      : sendJson(res, 404, { error: "Vehicle not found" });
  }

  if (method === "GET" && pathname === "/api/trips") {
    return sendJson(res, 200, searchTrips(query, db));
  }


  const tripMatch = pathname.match(/^\/api\/trips\/(\d+)$/);
  if (method === "GET" && tripMatch) {
    const trip = trips.find((t) => t.id === Number(tripMatch[1]));
    return trip
      ? sendJson(res, 200, withDetails(trip, db))
      : sendJson(res, 404, { error: "Trip not found" });
  }

  if (method === "GET" && pathname === "/api/stats/fleet") {
    return sendJson(res, 200, countByStatus(vehicles));
  }


  return sendJson(res, 404, { error: "Route not found", method, path: pathname });
});

server.listen(PORT, () => {
  console.log(`FleetPool running on http://localhost:${PORT}`);
});