// Button looks shared by the dashboard, orders and profile
const BASE = "inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold leading-none whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

export const btnPrimary = `${BASE} bg-brand text-white hover:bg-brand-dark`;
export const btnPlain = `${BASE} border border-line bg-white hover:border-brand hover:text-brand`;
export const btnDanger = `${BASE} border border-line bg-white text-red-700 hover:border-red-600 hover:bg-red-50`;
