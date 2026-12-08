const SERVICE_INTERVAL_KM = 10000;

export const isMaintenanceDue = ({ mileage, lastServiceKm }) =>
  mileage - lastServiceKm >= SERVICE_INTERVAL_KM;

export const getMaintenanceDue = (vehicles) => vehicles.filter(isMaintenanceDue);

export function filterVehicles(vehicles, { status, minSeats }) {
  return vehicles
    .filter((v) => !status || v.status === status.toUpperCase())
    .filter((v) => !minSeats || v.seats >= Number(minSeats));
}