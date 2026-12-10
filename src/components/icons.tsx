import {
  Baby, Banknote, Briefcase, Bus, Car, Clapperboard, Coffee, Dumbbell, Fuel, Gift, GraduationCap, HeartPulse,
  House, Package, PawPrint, PiggyBank, Plane, Receipt, Shirt, ShoppingBag, Smartphone, Store, Tag, TrendingUp,
  Utensils, Wallet, Wifi, type LucideIcon,
} from 'lucide-react';

/** Ikon kategori: kunci disimpan di data, komponen dipetakan di sini. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase, gift: Gift, store: Store, trending: TrendingUp, banknote: Banknote, piggy: PiggyBank, wallet: Wallet,
  utensils: Utensils, coffee: Coffee, bus: Bus, car: Car, fuel: Fuel, bag: ShoppingBag, shirt: Shirt, receipt: Receipt,
  wifi: Wifi, phone: Smartphone, house: House, film: Clapperboard, plane: Plane, health: HeartPulse, gym: Dumbbell,
  school: GraduationCap, baby: Baby, pet: PawPrint, package: Package, tag: Tag,
};

export function CategoryIcon({ icon, color, size = 40 }: { icon: string; color: string; size?: number }) {
  const Ico = CATEGORY_ICONS[icon];
  return (
    <span className="cat-icon" style={{ width: size, height: size, color, background: `color-mix(in srgb, ${color} 14%, var(--surface))` }}>
      {Ico ? <Ico size={size * 0.45} strokeWidth={1.75} /> : <span style={{ fontSize: size * 0.45 }}>{icon}</span>}
    </span>
  );
}
