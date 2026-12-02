export default function About() {
  return (
    <section id="about" className="section about">
      <h2 className="section__title">
        A backend-leaning builder, still learning on purpose.
      </h2>

      <div className="about__body">
        <p>
          I&apos;m a final-year Computer Science student at Ho Chi Minh City
          University of Technology (HCMUT / BKU), spending most of my time on
          the parts of an app people don&apos;t see — APIs, data models, and the
          systems that keep them consistent under load.
        </p>
        <p>
          That interest took shape through an internship at NUS Technology,
          where I shipped a full-stack monorepo end to end, and through
          university projects where I moved between requirements-gathering
          and hands-on development. I&apos;m drawn to backend engineering because
          I like reasoning about correctness — what happens when two requests
          hit at once, and what happens when a step fails halfway through.
        </p>
      </div>
    </section>
  );
}
