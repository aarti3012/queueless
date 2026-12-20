export const ORG_CATEGORIES = [
  "Hospital",
  "Bank",
  "Salon",
  "Service Center",
  "Other",
];

export const CATEGORY_COLORS = {
  Hospital: "linear-gradient(135deg, #0d9488 0%, #0284c7 100%)",
  Bank: "linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)",
  Salon: "linear-gradient(135deg, #db2777 0%, #f97316 100%)",
  "Service Center": "linear-gradient(135deg, #7c3aed 0%, #06b6d4 100%)",
  Other: "linear-gradient(135deg, #475569 0%, #64748b 100%)",
};

export function getCategoryGradient(category) {
  return CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
}

export function formatTime(dateInput) {
  if (!dateInput) return "—";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateShort(dateInput) {
  if (!dateInput) return "—";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatWait(minutes) {
  const m = Number(minutes) || 0;
  if (m <= 0) return "Now";
  if (m < 60) return `~${m} min`;
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `~${hrs}h ${rem}m` : `~${hrs}h`;
}

export function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function getStatusLabel(status) {
  const map = {
    waiting: "Waiting",
    serving: "Serving",
    completed: "Completed",
    skipped: "Skipped",
    cancelled: "Cancelled",
  };
  return map[status] || status;
}
