import "../../styles/Home/about.css";

function About() {
  return (
    <div className="about" id="about">
      <h1 className="home-heading-underline">
        About <span className="hl">KWOC</span>
      </h1>
      <p>
        <span className="hl bold">Kharagpur Winter of Code</span> is a 5-week
        long online program for students who are new to open source software
        development. The program not only helps students to get involved in open
        source, but also prepares them for many open source summer programs;
        Google Summer of Code being one of them.
      </p>
    </div>
  );
}

export default About;
