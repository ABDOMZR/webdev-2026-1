export function seatsLeft(trip, vehicle, bookings) {
  const booked = bookings
    .filter((b) => b.tripId === trip.id && b.status === "CONFIRMED")
    .reduce((sum, b) => sum + b.seats, 0);
  return vehicle.seats - 1 - booked; 
}

export function withDetails(trip, { vehicles, drivers, bookings }) {
  const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
  const driver = drivers.find((d) => d.id === trip.driverId);
  return { ...trip, vehicle, driver, seatsLeft: seatsLeft(trip, vehicle, bookings) };
}

export function searchTrips({ from, to, date, seats }, db) {
  return db.trips
    .filter((t) => t.isPublic && t.status === "PLANNED")
    .filter((t) => new Date(t.departure) > new Date())
    .map((t) => withDetails(t, db))
    .filter((t) => t.vehicle.status !== "MAINTENANCE" && t.driver.licenseValid)
    .filter((t) => !from || t.from.toLowerCase() === from.toLowerCase())
    .filter((t) => !to || t.to.toLowerCase() === to.toLowerCase())
    .filter((t) => !date || t.departure.startsWith(date))
    .filter((t) => !seats || t.seatsLeft >= Number(seats));
}