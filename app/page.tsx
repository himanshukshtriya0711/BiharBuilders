import { Concepts } from "@/components/Concepts";
import { Contact } from "@/components/Contact";
import { Film } from "@/components/film/Film";
import { Footer } from "@/components/Footer";
import { Interiors } from "@/components/Interiors";
import { Nav } from "@/components/Nav";
import { PlanTrack } from "@/components/PlanTrack";
import { Sectors } from "@/components/Sectors";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Statement } from "@/components/Statement";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Nav />
      <main>
        <Film />
        <Statement />
        <PlanTrack />
        <Interiors />
        <Sectors />
        <Concepts />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
