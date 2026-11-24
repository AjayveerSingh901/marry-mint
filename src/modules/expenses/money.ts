const rupeeFormatter = new Intl.NumberFormat("en-IN");

// Parse the decimal digits as integers to avoid floating point rounding.
export function parseRupees(value: string, options?: { allowZero: boolean }) {
  const text = value.trim();
  if (!/^\d{1,14}(?:\.\d{1,2})?$/.test(text)) return undefined;
  const [rupees, paise = ""] = text.split(".");
  const total = Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
  return Number.isSafeInteger(total) && (total > 0 || options?.allowZero)
    ? total
    : undefined;
}

export function rupeesInputValue(amountPaise: number) {
  const rupees = Math.floor(amountPaise / 100);
  const paise = amountPaise % 100;
  return paise ? `${rupees}.${String(paise).padStart(2, "0")}` : String(rupees);
}

export function formatINR(amountPaise: number) {
  const [rupees, paise] = rupeesInputValue(amountPaise).split(".");
  return `₹${rupeeFormatter.format(Number(rupees))}${paise ? `.${paise}` : ""}`;
}
