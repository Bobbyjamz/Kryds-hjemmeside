export const FIELD = "w-full min-h-[44px] px-3 py-2 bg-black border border-muted text-cream text-[16px] rounded-[2px]";
export const PRIMARY = "inline-flex items-center justify-center min-h-[48px] px-5 bg-[#F5C400] text-[#0C0C0A] font-condensed font-bold text-[17px] rounded-[2px] hover:bg-[#FFD633] disabled:opacity-50";
export const SECONDARY = "inline-flex items-center justify-center min-h-[44px] px-4 border border-muted text-cream font-condensed font-semibold text-[16px] rounded-[2px] hover:border-cream disabled:opacity-50";
export const H2 = "font-condensed font-bold text-[22px] leading-tight text-cream";

export function showDate(d: string): string {
  return d ? `${d.slice(8, 10)}-${d.slice(5, 7)}-${d.slice(0, 4)}` : "";
}
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
