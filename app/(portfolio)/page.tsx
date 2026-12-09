import Image from "next/image";
import { profile, projects } from "@/components/portfolio/content";
import { footerLettering, footerSlogan } from "@/components/portfolio/footer-lettering";
import { PortfolioMotion } from "@/components/portfolio/portfolio-motion";

function ClearGateArtwork() {
  return (
    <span className="cleargate-artwork">
      <span className="cleargate-name">ClearGate</span>
      <span className="cleargate-flow">
        <span>Payment request</span>
        <span aria-hidden="true">→</span>
        <span>Spending policy</span>
        <span aria-hidden="true">→</span>
        <span>Settlement</span>
      </span>
    </span>
  );
}

export default function Home() {
  const featured = projects.filter((project) => project.featured);
  const more = projects.filter((project) => !project.featured);

  return (
    <>
      <div id="portfolio-loader" data-phase="loading">
        <canvas className="loader-dots" aria-hidden="true" />
        <div className="loader-track" role="progressbar" aria-label="Loading portfolio" aria-valuemin={0} aria-valuemax={100} aria-valuenow={14}>
          <div className="loader-fill" />
        </div>
      </div>
      <div id="stage" aria-hidden="true" />
      <div className="gridframe" aria-hidden="true">
        <i /><i /><i /><i />
        <div className="gridrow"><b /><b /><b /><b /></div>
        <div className="gridrow"><b /><b /><b /><b /></div>
      </div>
      <a className="skip" href="#work">Skip to work</a>
      <header className="topbar">
        <a className="brand hit" href="#home" aria-label="Theo, back to home">
          <span data-decode>THEODHOREX</span>
        </a>
        <button className="menu-toggle hit" aria-controls="navigation" aria-expanded="false" aria-label="Open menu" type="button">
          <i /><i />
        </button>
        <nav id="navigation" className="nav" aria-label="Main navigation">
          <a className="hit mobile-home" href="#home">Home</a>
          <a className="hit" href="#work"><span data-decode>Projects</span></a>
          <a className="hit" href="#contact"><span data-decode>Get in touch</span></a>
          <button className="hit" id="theme" type="button">Light mode</button>
        </nav>
      </header>
      <main>
        <section id="home" className="hero" aria-labelledby="headline">
          <div className="hero-info">
            <p className="discipline">
              <span data-decode>Full-stack developer</span><br />{" "}<span data-decode>&amp; Web3 builder</span>
            </p>
            <p className="motto" data-decode>Yogyakarta, Indonesia</p>
            <p className="bio" data-decode>
              I build web apps, developer tools for AI agents, and products that run on-chain.
            </p>
            <a className="hero-work hit" href="#work">Explore my projects ↓</a>
          </div>
          <div className="sculpture" tabIndex={0} role="group" aria-label="Glass lettering reading hello. Drag or use the left and right arrow keys to rotate." />
          <button className="turn" type="button" title="Rotate hello" aria-label="Rotate hello" />
          <h1 id="headline">
            <span data-decode>I’m Theo.</span><span data-decode>From the web</span><span data-decode>to Web3.</span>
          </h1>
        </section>
        <section id="about" className="profile" aria-labelledby="about-title">
          <figure className="portrait">
            <Image src="/theo/avatar.webp" width={360} height={360} sizes="(min-width: 1024px) 35vw, (min-width: 580px) 48vw, 90vw" alt="Theo’s GitHub avatar" />
            <span className="profile-handle" aria-hidden="true">@theodhorex</span>
          </figure>
          <div className="profile-copy">
            <h2 id="about-title" data-decode>I turn complex ideas into usable software.</h2>
            <p>
              I’m {profile.fullName}, a full-stack developer and Web3 builder studying Informatics at Duta Wacana Christian University.
              I work across interfaces, APIs, and smart contracts, with Next.js, React, and TypeScript as my everyday stack.
              I’m especially interested in developer tools, AI agents, and products that bring on-chain functionality to the web.
            </p>
          </div>
        </section>
        <section id="work" className="works" aria-labelledby="selected-projects">
          <h2 id="selected-projects" className="work-heading">Selected Projects</h2>
          <div id="project-grid" className="project-grid">
            {featured.map((project, index) => {
              const sizes = index === 0 || index === featured.length - 1
                ? "(min-width: 1024px) 66vw, 95vw"
                : "(min-width: 640px) 50vw, 95vw";

              return (
                <a className="project-card" href={`#work/${project.slug}`} key={project.slug} aria-label={`${project.name}, ${project.field}, ${project.year}`}>
                  <span className="cover">
                    {project.artwork ? (
                      <>
                        <Image className="cover-image" src={project.artwork.cover} fill sizes={sizes} alt="" />
                        <Image className="cover-alt" src={project.artwork.alternate} fill sizes={sizes} alt="" />
                      </>
                    ) : project.slug === "cleargate" && (
                      <ClearGateArtwork />
                    )}
                    <span className="tag">{project.field}</span>
                  </span>
                  <div className="caption">
                    <div>
                      <h3>{project.name}</h3>
                      {project.status && <span className="project-status">{project.status}</span>}
                    </div>
                    <p>{project.year}</p>
                  </div>
                </a>
              );
            })}
          </div>
          <section className="more-work" aria-labelledby="more-projects">
            <h2 id="more-projects" className="work-heading">More Projects</h2>
            <ul className="project-index">
              {more.map((project) => (
                <li key={project.slug}>
                  <a className="project-index-link" href={`#work/${project.slug}`}>
                    <span>
                      <strong>{project.name}</strong>
                      <span className="project-index-meta">
                        {project.field}{project.status && ` · ${project.status}`}
                      </span>
                    </span>
                    <span className="project-index-year">{project.year} <span aria-hidden="true">→</span></span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </section>
        <section id="journey" className="journey" aria-label="How I build">
          <div className="journey-pin">
            <canvas id="tunnel" aria-hidden="true" />
            <h2 className="journey-title" aria-live="off">Start with the problem.</h2>
            <div className="notes" hidden>
              <span>Map the idea.</span><span>Define the contract.</span><span>Build the interface.</span><span>Ship and learn.</span>
            </div>
          </div>
        </section>
        <footer id="contact" className="contact">
          <h2>
            <span data-decode>What should exist next?</span>{" "}
            <span data-decode>Let’s build it.</span>
          </h2>
          <p className="sr-only">{footerSlogan}</p>
          <div className="footer-sculpture" aria-hidden="true" style={{ aspectRatio: `${footerLettering.width} / ${footerLettering.height}` }}>
            <svg viewBox={`0 0 ${footerLettering.width} ${footerLettering.height}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <defs>
                <linearGradient id="footer-glass-color" x1="0%" y1="0%" x2="24%" y2="100%">
                  <stop stopColor="#deeffa" />
                  <stop offset=".28" stopColor="#6caadf" />
                  <stop offset=".58" stopColor="#4f83bb" />
                  <stop offset=".73" stopColor="#a2cce9" />
                  <stop offset="1" stopColor="#3b64a6" />
                </linearGradient>
                <g id="footer-glass-strokes">
                  {footerLettering.strokes.map(({ path, x, y }) => (
                    <path key={`${x}-${y}-${path}`} d={path} transform={`translate(${x} ${y})`} />
                  ))}
                </g>
              </defs>
              <use href="#footer-glass-strokes" stroke="#2a5288" strokeWidth={footerLettering.radius * 2 + 2} opacity=".5" />
              <use href="#footer-glass-strokes" stroke="url(#footer-glass-color)" strokeWidth={footerLettering.radius * 2} />
              <use href="#footer-glass-strokes" stroke="#e1f5ff" strokeWidth="1.4" transform="translate(-1 -2)" opacity=".52" />
            </svg>
          </div>
          <div className="contact-links">
            <div className="contact-direct">
              <a className="email hit" href={`mailto:${profile.email}`}>{profile.email}</a>
              <button className="copy hit" type="button">Copy email</button>
            </div>
            <div className="contact-social">
              <a className="hit" href={profile.github}>GitHub ↗</a>
              <a className="hit" href={profile.x}>X ↗</a>
            </div>
            <a className="contact-top hit" href="#home">Back to top ↑</a>
          </div>
        </footer>
      </main>
      <div className="statusbar">
        <span className="localtime"><span id="place">YOGYAKARTA </span><time id="clock">--:--</time> WIB</span>
        <span className="copyright" hidden>© <span className="copyright-year" /> {profile.fullName}</span>
        <span className="coordinates" aria-hidden="true">0000 X 0000 Y</span>
      </div>
      <div className="scroll-meter" role="slider" aria-label="Page position" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} tabIndex={0}><i /></div>
      <dialog id="project" aria-label="Project details">
        <div className="dialog-inner">
          <div className="dialog-bar"><button className="close hit" type="button">← Back</button></div>
          {projects.map((project) => (
            <article className="case" key={project.slug} hidden>
              <h2 id={`title-${project.slug}`} tabIndex={-1}>{project.name}</h2>
              <p className="case-meta">{project.field}{project.status && ` · ${project.status}`}</p>
              <div className="case-content">
                <div className="case-text">
                  <p className="case-year">{project.year}</p>
                  <h3>{project.title}</h3>
                  <p>{project.body}</p>
                  {(project.demo || project.repository) && (
                    <div className="project-links">
                      {project.demo && <a className="hit" href={project.demo}>Visit project ↗</a>}
                      {project.repository && <a className="hit" href={project.repository}>GitHub source ↗</a>}
                    </div>
                  )}
                </div>
                {project.artwork ? (
                  <>
                    <Image src={project.artwork.cover} width={project.artwork.width} height={project.artwork.height} sizes="(min-width: 980px) 832px, 90vw" alt={project.artwork.alt} />
                    <Image src={project.artwork.alternate} width={project.artwork.alternateWidth ?? project.artwork.width} height={project.artwork.alternateHeight ?? project.artwork.height} sizes="(min-width: 980px) 832px, 90vw" alt={project.artwork.alternateAlt} />
                  </>
                ) : project.slug === "cleargate" && (
                  <ClearGateArtwork />
                )}
              </div>
            </article>
          ))}
          <nav className="case-links" aria-label="Project navigation">
            <a className="next-project hit" href="#work">Next project</a>
          </nav>
        </div>
      </dialog>
      <p className="sr-only" aria-live="polite" id="announce" />
      <PortfolioMotion />
    </>
  );
}
