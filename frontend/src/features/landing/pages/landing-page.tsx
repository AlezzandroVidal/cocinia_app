import { useState } from "react";

import { useLandingMenu, useLandingRestaurant, useVisitor } from "../api";
import { DishShowcase } from "../components/dish-showcase";
import { LandingAssistant, type AskRequest } from "../components/landing-assistant";
import { LandingFooter } from "../components/landing-footer";
import { LandingHero } from "../components/landing-hero";
import { LandingNav } from "../components/landing-nav";
import { QrSection } from "../components/qr-section";
import { QuestionsSection } from "../components/questions-section";
import { ReservationSection } from "../components/reservation-section";

const scrollTo = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

export function LandingPage() {
  const visitor = useVisitor().data;
  const menu = useLandingMenu(visitor).data;
  const restaurant = useLandingRestaurant(visitor).data;
  const [chatOpen, setChatOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [request, setRequest] = useState<AskRequest | null>(null);
  const name = restaurant?.name ?? "Cocinia";
  const photos = (menu ?? [])
    .flatMap((c) => c.items)
    .flatMap((i) => (i.image_url ? [i.image_url] : []));

  const ask = (text?: string) => {
    setChatOpen(true);
    if (text) setRequest({ id: Date.now(), text });
  };

  return (
    <div className="dark:bg-background">
      <LandingNav name={name} onReserve={() => scrollTo("reservar")} />
      <main>
        <LandingHero
          name={name}
          isOpen={restaurant?.is_open}
          photos={photos}
          onReserve={() => scrollTo("reservar")}
          onAsk={() => ask()}
          onScan={() => setScanOpen(true)}
        />
        <DishShowcase categories={menu} onAsk={ask} />
        <QuestionsSection onAsk={ask} />
        <QrSection open={scanOpen} onOpenChange={setScanOpen} />
        <ReservationSection visitor={visitor} onAsk={ask} />
      </main>
      <LandingFooter restaurant={restaurant} />
      <LandingAssistant
        visitor={visitor}
        open={chatOpen}
        onOpenChange={setChatOpen}
        request={request}
      />
    </div>
  );
}
