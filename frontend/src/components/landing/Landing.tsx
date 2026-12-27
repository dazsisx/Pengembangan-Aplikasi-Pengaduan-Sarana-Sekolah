import { Header } from "./Navbar";
import { Hero } from "./Hero";
import { Guide } from "./HowItWorks";
import { Phone } from "./DownloadSection";
import { Board } from "./Board";
import { FAQ } from "./FAQ";
import { Footer } from "./Footer";
export function Landing() {
  return (
    <div id="atas">
      <main>
        <div className="firstScreen">
          <Header />
          <Hero />
        </div>
        <Guide />
        <Phone />
        <Board />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}
