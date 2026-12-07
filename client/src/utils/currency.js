const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR"
});

export function formatINR(value) {
  return inrFormatter.format(Number(value || 0));
}
