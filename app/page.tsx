import { Analysis } from "@/components/sections/analysis";
import { Closing } from "@/components/sections/closing";
import { Details } from "@/components/sections/details";
import { Faq } from "@/components/sections/faq";
import { Hero } from "@/components/sections/hero";
import { InsideHour } from "@/components/sections/inside-hour";
import { Journal } from "@/components/sections/journal";
import { News } from "@/components/sections/news";
import { Report } from "@/components/sections/report";
import { Rewind } from "@/components/sections/rewind";
import { Setup } from "@/components/sections/setup";
import { Steps } from "@/components/sections/steps";
import { Testimonials } from "@/components/sections/testimonials";
import { Timeframes } from "@/components/sections/timeframes";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <Hero />
        <Setup />
        <Details />
        <Timeframes />
        <InsideHour />
        <Rewind />
        <News />
        <Report />
        <Analysis />
        <Journal />
        <Testimonials />
        <Steps />
        <Faq />
        <Closing />
      </main>
      <SiteFooter />
      <ScrollReveal />
    </>
  );
}
