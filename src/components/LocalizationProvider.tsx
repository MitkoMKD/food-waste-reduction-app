"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Locale = "en" | "mk" | "sq";

type Dictionary = Record<string, string>;

const dictionaries: Record<Locale, Dictionary> = {
  en: {
    exploreBags: "Explore Bags",
    bakeries: "Bakeries",
    myOrders: "My Orders",
    bakeryStudio: "Bakery Studio",
    apiDocs: "API Docs",
    signIn: "Sign In",
    joinFree: "Join Free",
    signOut: "Sign Out",
    bagsRescued: "Bags Rescued",
    co2Avoided: "CO₂ Avoided",
    heroEyebrow: "Save up to 65% on evening artisan bakery surplus",
    heroTitle: "Rescue fresh artisan bread & pastries before closing.",
    heroDescription: "Neighborhood bakeries pack their unsold daily sourdough, flaky croissants, and warm burek into surprise bags. Reserve in one tap, pick up before closing, and keep delicious food out of landfills.",
    bagsLive: "Bags Live Tonight",
    localBakeries: "Local Bakeries",
    exploreSurplus: "Explore Surplus Bags",
    forBakeries: "For Bakeries",
    searchPlaceholder: "Search sourdough, croissants, burek, bakery...",
    allCities: "All Cities",
    anyPickup: "Any Pickup Time",
    eveningPickup: "Evening (18:00 – 20:00)",
    latePickup: "Late Pickup (20:00 – 22:00)",
    reset: "Reset",
    category: "Category:",
    allCategories: "All Categories",
    updating: "Updating...",
    reserveBag: "Reserve Bag",
    soldOut: "Sold Out",
    left: "left",
    welcomeBack: "Welcome back",
    joinCrumbSave: "Join CrumbSave",
    createAccount: "Create Account",
    accountRole: "Account Role",
    customer: "Customer",
    business: "Business",
    fullName: "Full Name",
    emailAddress: "Email Address",
    password: "Password",
    city: "City",
    phoneOptional: "Phone (Optional)",
    demoCustomer: "Demo Customer",
    demoBakery: "Demo Bakery",
    loginDescription: "Sign in with JWT auth to reserve bags or manage your bakery",
    registerDescription: "Create a Customer or Bakery Partner account in seconds",
    rescueSurplus: "Rescue surplus bags",
    bakeryPatisserie: "Bakery / Patisserie",
    passwordHint: "At least 6 characters",
    oneClickDemo: "One-Click Seeded Demo Accounts",
  },
  mk: {
    exploreBags: "Истражи торби",
    bakeries: "Пекари",
    myOrders: "Мои нарачки",
    bakeryStudio: "Студио за пекара",
    apiDocs: "API документи",
    signIn: "Најави се",
    joinFree: "Придружи се",
    signOut: "Одјави се",
    bagsRescued: "Зачувани торби",
    co2Avoided: "Избегнат CO₂",
    heroEyebrow: "Заштеди до 65% од вечерните вишок производи",
    heroTitle: "Спаси свеж леб и пецива пред затварањето.",
    heroDescription: "Пекарите ги пакуваат своите непродадени лебови, кроасани и бурек во изненадувачки торби. Резервирај со едно допирање, земи пред затварањето и спречи храна да заврши на депонија.",
    bagsLive: "Торби достапни денес",
    localBakeries: "Локални пекари",
    exploreSurplus: "Истражи вишок торби",
    forBakeries: "За пекари",
    searchPlaceholder: "Пребарај леб, кроасани, бурек, пекара...",
    allCities: "Сите градови",
    anyPickup: "Секоја време за подигање",
    eveningPickup: "Вечер (18:00 – 20:00)",
    latePickup: "Доцно подигање (20:00 – 22:00)",
    reset: "Ресетирај",
    category: "Категорија:",
    allCategories: "Сите категории",
    updating: "Се ажурира...",
    reserveBag: "Резервирај торба",
    soldOut: "Распродадено",
    left: "останале",
    welcomeBack: "Добредојде назад",
    joinCrumbSave: "Приклучи се на CrumbSave",
    createAccount: "Креирај сметка",
    accountRole: "Тип на сметка",
    customer: "Клиент",
    business: "Бизнис",
    fullName: "Име и презиме",
    emailAddress: "Е-пошта",
    password: "Лозинка",
    city: "Град",
    phoneOptional: "Телефон (опционално)",
    demoCustomer: "Демо клиент",
    demoBakery: "Демо пекара",
    loginDescription: "Најавете се со JWT за да резервирате торби или да го управувате студиото",
    registerDescription: "Создадете клиентска или пекарска сметка за неколку секунди",
    rescueSurplus: "Спаси вишок торби",
    bakeryPatisserie: "Пекара / Слаткарница",
    passwordHint: "Најмалку 6 знаци",
    oneClickDemo: "Демо сметки со едно допирање",
  },
  sq: {
    exploreBags: "Eksploro çantat",
    bakeries: "Furrat",
    myOrders: "Porositë e mia",
    bakeryStudio: "Studio furrë",
    apiDocs: "Dokumentacioni API",
    signIn: "Hyr",
    joinFree: "Bashkohu falas",
    signOut: "Dil",
    bagsRescued: "Çanta të shpëtuara",
    co2Avoided: "CO₂ i shmangur",
    heroEyebrow: "Kurseni deri në 65% nga prodhimet e surplusit të mbrëmjes",
    heroTitle: "Shpëtoni bukë dhe ëmbëltëra të freskëta para mbylljes.",
    heroDescription: "Furrat lokale paketojnë bukët, kroasantet dhe byrekët e papshitur në çanta surprizë. Rezervoni me një klik, merrni para mbylljes dhe shmangni humbjen e ushqimit.",
    bagsLive: "Çanta të disponueshme sot",
    localBakeries: "Furra lokale",
    exploreSurplus: "Eksploro çantat e surplusit",
    forBakeries: "Për furra",
    searchPlaceholder: "Kërko bukë, kroasante, byrek, furre...",
    allCities: "Të gjitha qytetet",
    anyPickup: "Çdo orar marrjeje",
    eveningPickup: "Mbrëmje (18:00 – 20:00)",
    latePickup: "Marrje e vonshme (20:00 – 22:00)",
    reset: "Rivendos",
    category: "Kategoria:",
    allCategories: "Të gjitha kategoritë",
    updating: "Po përditësohet...",
    reserveBag: "Rezervo çantën",
    soldOut: "Shitur",
    left: "kanë mbetur",
    welcomeBack: "Mirë se erdhe",
    joinCrumbSave: "Bashkohuni në CrumbSave",
    createAccount: "Krijo llogari",
    accountRole: "Roli i llogarisë",
    customer: "Klient",
    business: "Biznes",
    fullName: "Emri i plotë",
    emailAddress: "Adresa e email-it",
    password: "Fjalëkalimi",
    city: "Qyteti",
    phoneOptional: "Telefoni (Opsional)",
    demoCustomer: "Klient demo",
    demoBakery: "Furrë demo",
    loginDescription: "Hyni me JWT për të rezervuar çanta ose për të menaxhuar furrën",
    registerDescription: "Krijoni një llogari Klienti ose Furre Partnere në sekonda",
    rescueSurplus: "Shpëto çanta surplus",
    bakeryPatisserie: "Furrë / Pastiçeri",
    passwordHint: "Të paktën 6 karaktere",
    oneClickDemo: "Llogari demo me një klik",
  },
};

interface LocalizationContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: keyof typeof dictionaries.en) => string;
}

const LocalizationContext = createContext<LocalizationContextValue | null>(null);

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("crumbsave_locale") as Locale | null;
    if (saved && saved in dictionaries) setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (nextLocale: Locale) => {
    setLocaleState(nextLocale);
    window.localStorage.setItem("crumbsave_locale", nextLocale);
  };

  const t = (key: keyof typeof dictionaries.en) => dictionaries[locale][key] ?? dictionaries.en[key];

  return (
    <LocalizationContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocalizationContext.Provider>
  );
}

export function useLocalization() {
  const context = useContext(LocalizationContext);
  if (!context) throw new Error("useLocalization must be used inside LocalizationProvider");
  return context;
}
