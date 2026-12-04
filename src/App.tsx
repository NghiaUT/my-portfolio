import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import TechTerrain from './components/TechTerrain';
import Projects from './components/Projects';
import Contact from './components/Contact';
import Footer from './components/Footer';
import SectionDivider from './components/SectionDivider';

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <div className="content-band">
          <About />
          <SectionDivider />
          <Skills />
          <SectionDivider />
          <TechTerrain />
          <SectionDivider />
          <Projects />
          <SectionDivider />
          <Contact />
        </div>
      </main>
      <Footer />
    </>
  );
}
