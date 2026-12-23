// The Daily Case: one case per calendar day, the same for everyone, numbered from launch.
import { dailyIdFor } from '../content/daily/order.js';

const EPOCH = Date.UTC(2026, 9, 10); // Case #1: 10 Oct 2026, then a new case every day
const DAY = 86_400_000;

export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function previousDateKey(date = new Date()) {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return dateKey(prev);
}

export function dailyNumber(date = new Date()) {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(1, Math.floor((local - EPOCH) / DAY) + 1);
}

export const dailyIdToday = (date = new Date()) => dailyIdFor(dailyNumber(date));
