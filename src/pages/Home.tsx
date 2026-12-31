import About from "../components/Home/About";
import HeroSection from "../components/Home/HeroSection";
import LiveStats from "../components/Home/LiveStats";
import WhySection from "../components/Home/WhyKwocSection";

import "../styles/Home/headingUnderline.css";

function Home() {
  return (
    <div>
      <HeroSection />
      <About />
      <LiveStats />
      <WhySection />
    </div>
  );
}

export default Home;
