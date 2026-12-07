import { useEffect, useRef } from 'react';
import { AI_SITE_MANIFEST } from '../data/aiSiteManifest';
import '../styles-portfolio-contact.css';

type Props = { onEnterGarage?: () => void };

const { author, contact } = AI_SITE_MANIFEST.siteOverview;
const channels = [
  { label: 'Email', address: contact.email, href: `mailto:${contact.email}` },
  { label: 'LinkedIn', address: contact.linkedin, href: contact.linkedin },
  { label: 'GitHub', address: contact.github, href: contact.github },
];

const pixelWave = Array.from({ length: 161 }, (_, i) =>
  `H${i * 4}V${Math.round((20 + Math.sin(i * Math.PI / 20) * 9 + Math.sin(i * Math.PI / 40) * 3) / 2) * 2}`,
).join('');
const wavePath = `M0 20${pixelWave}V46H0Z`;

export default function PortfolioContact({ onEnterGarage }: Props) {
  const water = useRef<HTMLDivElement>(null);
  const mobile = !onEnterGarage;
  useEffect(() => {
    if (!mobile || !water.current) return;
    const root = document.documentElement;
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const originalColor = theme?.content;
    const waterColor = getComputedStyle(root).getPropertyValue('--footer-water').trim();
    // Safari can paint the browser theme beyond the document during an elastic pull.
    function showWater(visible: boolean) {
      root.toggleAttribute('data-footer-water', visible);
      if (theme && originalColor !== undefined) theme.content = visible ? waterColor : originalColor;
    }
    const observer = new IntersectionObserver(([entry]) => showWater(entry.isIntersecting));
    observer.observe(water.current);
    return () => {
      observer.disconnect();
      showWater(false);
    };
  }, [mobile]);

  return (
    <footer id="contact" tabIndex={-1} data-scene className={`scroll-footer portfolio-contact${onEnterGarage ? '' : ' portfolio-contact--mobile'}`} aria-labelledby="scroll-contact-title">
      <div className="scroll-footer__body portfolio-contact__layout">
        <h2 id="scroll-contact-title" className="scene-reveal" data-reveal>Get in <br /><em>touch.</em></h2>

        <ul className="portfolio-contact__channels" aria-label="Contact details">
          {channels.map(({ label, address, href }, index) => (
            <li className="scene-reveal" data-reveal data-delay={.06 + index * .06} key={label}>
              <a className="portfolio-contact__link" href={href}>
                {label}<span aria-hidden="true">↗</span>
              </a>
              <span className="portfolio-contact__address">{address}</span>
            </li>
          ))}
        </ul>

        {onEnterGarage && <section className="portfolio-contact__invitation scene-reveal" data-reveal data-delay=".16" aria-labelledby="garage-invite">
          <h3 id="garage-invite">Literally.</h3>
          <p>Use your hand and webcam to explore my 3D garage. Open my laptop to try a project, or take a closer look at the CR-V I restored.</p>
          <button className="portfolio-contact__enter" type="button" onClick={onEnterGarage}>
            Enter the 3D garage<span aria-hidden="true">→</span>
          </button>
        </section>}
      </div>
      <div className="scroll-footer__water" ref={water} aria-hidden="true">
        {['far', 'near'].map((layer) => (
          <svg key={layer} className={`scroll-footer__wave scroll-footer__wave--${layer}`} viewBox="0 0 640 46" preserveAspectRatio="none">
            <path d={wavePath} />
          </svg>
        ))}
      </div>
      <span className="scroll-footer__credit">© {new Date().getFullYear()} {author}</span>
    </footer>
  );
}
