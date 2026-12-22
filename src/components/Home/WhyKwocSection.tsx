import data from "../../data/why-kwoc.json";
import gitIcon from "../../assets/git.svg";
import terminalIcon from "../../assets/terminal.svg";
import certificateIcon from "../../assets/certificateIcon.svg";
import TiltedCard from "./TiltedCard";
import "../../styles/Home/whyKwoc.css";

const icons = [gitIcon, terminalIcon, certificateIcon];

function WhyKwocSection() {
  return (
    <div className="whyKwoc">
      <h1 className="home-heading-underline">
        Why <span className="hl">KWOC</span>?
      </h1>
      <section className="cards">
        {data.map((item, index) => (
          <Card
            key={index}
            index={index}
            heading={item.heading}
            description={item.description}
          />
        ))}
      </section>
    </div>
  );
}

interface CardProps {
  index: number;
  heading: string;
  description: string;
}

function Card({ index, heading, description }: CardProps) {
  const number = String(index + 1).padStart(2, "0");
  const icon = icons[index % icons.length];

  return (
    <TiltedCard
      className="why-card"
      containerHeight="auto"
      imageWidth="100%"
      imageHeight="auto"
      radius={3}
      rotateAmplitude={9}
      scaleOnHover={1.03}
      glare={0.32}
      shadow={0.28}
      gyroscope={false}
    >
      <div className="card">
        <div className="card-top">
          <span className="card-icon" aria-hidden="true">
            <img
              src={icon}
              className="card-icon-svg"
              alt=""
              aria-hidden="true"
            />
          </span>
          <span className="card-num" aria-hidden="true">
            {number}
          </span>
        </div>
        <h2>{heading}</h2>
        <p>{description}</p>
        <div className="card-line" aria-hidden="true" />
      </div>
    </TiltedCard>
  );
}

export default WhyKwocSection;
