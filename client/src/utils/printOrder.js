export function money(value) {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(Number(value ?? 0));
}

export function orderNumber(order) {
  const parsed = order.createdAt ? new Date(order.createdAt) : new Date();
  const year = Number.isNaN(parsed.getTime()) ? new Date().getFullYear() : parsed.getFullYear();
  return `CP-${year}-${String(order.queue_number ?? order.queueNumber ?? "").padStart(3, "0")}`;
}
