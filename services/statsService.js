export const countByStatus = (vehicles) =>
  vehicles.reduce(
    (acc, v) => ({ ...acc, [v.status]: (acc[v.status] ?? 0) + 1 }),
    {}
  );