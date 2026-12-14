export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MINUS = "−";

export const pad2 = (value: number) => String(value).padStart(2, "0");

const sign = (value: number, plus: boolean) => (value < 0 ? MINUS : plus ? "+" : "");

/** $1,234.50 */
export const money = (value: number, plus = false) =>
  sign(value, plus) +
  "$" +
  Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** $1,235 */
export const dollars = (value: number, plus = false) =>
  sign(Math.round(value), plus) + "$" + Math.abs(Math.round(value)).toLocaleString("en-US");

export const percent = (value: number, digits = 1) =>
  sign(value, false) + (Math.abs(value) * 100).toFixed(digits) + "%";

/** Result as a multiple of the amount at risk: +1.9R */
export const riskMultiple = (value: number, digits = 1) => {
  const text = Math.abs(value).toFixed(digits);
  return (Number(text) ? sign(value, true) : "") + text + "R";
};

export const price = (value: number) => value.toFixed(5);

export const clockTime = (date: Date) => pad2(date.getUTCHours()) + ":" + pad2(date.getUTCMinutes());

export const dayMonth = (date: Date) => date.getUTCDate() + " " + MONTHS[date.getUTCMonth()];

export const fullDate = (time: number) => {
  const date = new Date(time);
  return dayMonth(date) + " " + date.getUTCFullYear();
};
