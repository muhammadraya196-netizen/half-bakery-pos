import {
  CATEGORY_FALLBACK_IMAGES,
} from "@/lib/product-images";

export const BAKERY_CATEGORIES = [
  "Cake",
  "Bread",
  "Pastry",
  "Cookies",
  "Dessert",
  "Coffee & Drink",
] as const;

export type BakeryCategory = (typeof BAKERY_CATEGORIES)[number];

export const BRAND = {
  name: "HALF CAKE & BAKERY",
  shortName: "HALF",
  tagline: "Premium Artisan Bakery & Cake Shop",
  hours: "08.00 - 21.00 WITA",
  instagram: "https://instagram.com/halfbakery",
  facebook: "https://facebook.com/halfbakery",
} as const;

export const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Menu", href: "#menu" },
  { label: "Promo", href: "#promo" },
  { label: "Tentang Kami", href: "#about" },
  { label: "Outlet", href: "#outlet" },
  { label: "Kontak", href: "#kontak" },
] as const;

/** Promo landing. Kosong sampai diisi dari API. */
export const PROMOS: {
  id: string;
  slug: string;
  title: string;
  description: string;
  badge: string;
  image: string;
  gradient: string;
}[] = [];

export const ABOUT_FEATURES = [
  {
    icon: "fresh" as const,
    title: "Fresh Daily",
    description: "Dipanggang fresh setiap hari dengan resep artisan terbaik.",
  },
  {
    icon: "ingredients" as const,
    title: "Premium Ingredients",
    description: "Bahan berkualitas premium, tanpa kompromi pada rasa.",
  },
  {
    icon: "handmade" as const,
    title: "Handmade",
    description: "Setiap produk dibuat dengan tangan oleh baker berpengalaman.",
  },
  {
    icon: "halal" as const,
    title: "Halal",
    description: "Semua produk halal dan aman untuk seluruh keluarga.",
  },
  {
    icon: "hygienic" as const,
    title: "Hygienic Kitchen",
    description: "Dapur bersertifikat dengan standar kebersihan tertinggi.",
  },
] as const;

export const OUTLETS = [
  {
    id: "outlet-1",
    name: "HALF Bakery Perintis",
    address:
      "Jl. Perintis Kemerdekaan KM. 10, Tamalanrea, Kota Makassar, Sulawesi Selatan",
    hours: "08.00 - 21.00 WITA",
    phone: "",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Jl.+Perintis+Kemerdekaan+KM.+10,+Tamalanrea,+Makassar",
    image:
      "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=600&q=80",
  },
  {
    id: "outlet-2",
    name: "HALF Bakery Panakkukang",
    address:
      "Jl. Boulevard Panakkukang No. 23, Kota Makassar, Sulawesi Selatan",
    hours: "08.00 - 21.00 WITA",
    phone: "",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Jl.+Boulevard+Panakkukang+No.+23,+Makassar",
    image:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80",
  },
  {
    id: "outlet-3",
    name: "HALF Bakery Pettarani",
    address: "Jl. A. P. Pettarani No. 89, Kota Makassar, Sulawesi Selatan",
    hours: "08.00 - 21.00 WITA",
    phone: "",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Jl.+A.+P.+Pettarani+No.+89,+Makassar",
    image:
      "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?w=600&q=80",
  },
] as const;

/** Testimoni. Kosong sampai diisi dari API. */
export const TESTIMONIALS: {
  id: string;
  name: string;
  role: string;
  rating: number;
  text: string;
  avatar: string;
}[] = [];

export const CATEGORY_IMAGES = CATEGORY_FALLBACK_IMAGES;
