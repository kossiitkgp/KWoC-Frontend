import About from "../components/Home/About";
import HeroSection from "../components/Home/HeroSection";
import LiveStats from "../components/Home/LiveStats";
import WhySection from "../components/Home/WhyKwocSection";

function Home() {
  return (
    <div>
      <HeroSection />
      <LiveStats />
      <About />
      <WhySection />
    </div>
  );
}

export default Home;
