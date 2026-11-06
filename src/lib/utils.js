import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
  // If amount is large (e.g. stored in paise like 104000000 paise = 10.4 Lakhs), convert if requested
  const val = Number(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
}

export function formatPaise(paise) {
  if (paise === undefined || paise === null || isNaN(paise)) return '₹0';
  return formatCurrency(Math.round(Number(paise) / 100));
}
