import { Concepts } from "@/components/Concepts";
import { Contact } from "@/components/Contact";
import { Film } from "@/components/film/Film";
import { Footer } from "@/components/Footer";
import { Interiors } from "@/components/Interiors";
import { Loader } from "@/components/Loader";
import { Nav } from "@/components/Nav";
import { PlanTrack } from "@/components/PlanTrack";
import { QuoteCard } from "@/components/QuoteCard";
import { Sectors } from "@/components/Sectors";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Statement } from "@/components/Statement";
import { Tapes } from "@/components/Tapes";
import { WhatsAppButton } from "@/components/WhatsAppButton";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Loader />
      <Nav />
      <main>
        <Film />
        <Statement />
        <Tapes />
        <PlanTrack />
        <Interiors />
        <Sectors />
        <Concepts />
        <Contact />
      </main>
      <Footer />
      <WhatsAppButton />
      <QuoteCard />
    </>
  );
}
