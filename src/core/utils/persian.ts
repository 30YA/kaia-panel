const number = new Intl.NumberFormat("fa-IR");
const date = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  dateStyle: "medium",
  timeZone: "Asia/Tehran",
});

export const formatPersianNumber = (value: number) => number.format(value);

export function formatToman(amount: number) {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError("مبلغ باید عدد صحیح و در محدودهٔ مجاز باشد.");
  }
  return `${formatPersianNumber(amount)} تومان`;
}

export const formatPersianDate = (timestamp: string | number | Date) =>
  date.format(timestamp instanceof Date ? timestamp : new Date(timestamp));

export function normalizePersianSearch(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/(?:\u200c|\u200d|[\s\u0640\u064b-\u065f\u0670])+/g, "");
}
