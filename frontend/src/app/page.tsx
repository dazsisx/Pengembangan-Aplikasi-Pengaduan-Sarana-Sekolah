import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Categories } from "@/components/landing/Categories";
import { FAQ } from "@/components/landing/FAQ";
import { DownloadSection } from "@/components/landing/DownloadSection";
import { Footer } from "@/components/landing/Footer";

import "@/styles/landing.css";

export default function Home() {
  return (
    <div className="landing">
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <Categories />
        <FAQ />
        <DownloadSection />
      </main>
      <Footer />
    </div>
  );
}
