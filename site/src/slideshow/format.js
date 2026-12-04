export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const format = (value) =>
  Number.isFinite(value) ? new Intl.NumberFormat("en-US").format(value) : "—";
export const date = (value) => {
  const parsed = new Date(value?.slice(0, 10) + "T12:00:00Z");
  return Number.isFinite(parsed.getTime())
    ? parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : "Not returned";
};
