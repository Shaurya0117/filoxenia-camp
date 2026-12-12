import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import './Landing.css';

const LOG_PLAIN = 'https://thinkingods.com/demos/fernroot-hero/assets/base.webp';
const LOG_COLOUR = 'https://thinkingods.com/demos/fernroot-hero/assets/reveal.webp';
const BRUSH_WIPE = 'https://thinkingods.com/demos/fernroot-hero/assets/brush-wipe.webp';

const TAB_NOTES = [
  {
    id: 'camp',
    label: 'Camp',
    copy: 'At the mountainfoot above our quiet Greek gulf, pine-shaded trails meet sunlit waters facing the villages across the bay.',
  },
  {
    id: 'gulf',
    label: 'Gulf & Trails',
    copy: 'Steps from sheltered Aegean waters and framed by mountain paths, campers explore sailing, swimming, and woodland crafts daily.',
  },
  {
    id: 'seasons',
    label: 'Seasons',
    copy: 'Open across Easter Break and the full June–September summer sessions with cabin groups tailored by age and interests.',
    actionLabel: 'View 2026 periods →',
    actionTo: '/register',
  },
  {
    id: 'parents',
    label: 'Parents',
    copy: 'Families manage camper enrollments, medical notes, period selection, and live camp announcements from one dedicated portal.',
    actionLabel: 'Open Parent Portal →',
    actionTo: '/login',
  },
  {
    id: 'contact',
    label: 'Contact',
    copy: 'Filoxenia Seaside & Mountainfoot Camp, Aegean Gulf, Greece. Reach our camp office anytime at hello@filoxenia-camp.gr.',
    actionLabel: 'Send a message →',
    actionTo: '/register',
  },
];

const DEFAULT_SEASONS = [
  {
    id: 'easter',
    name: 'Easter Break 2026',
    dates: 'Apr 10 – Apr 20, 2026',
    status: 'Open',
    summary: '10-day spring mountainfoot retreat with coastal hikes and woodland workshops.',
  },
  {
    id: 'june',
    name: 'June 2026',
    dates: 'Jun 1 – Jun 30, 2026',
    status: 'Active',
    summary: 'Early summer bay sailing, pine-trail orienteering, and cabin team building.',
  },
  {
    id: 'july',
    name: 'July 2026',
    dates: 'Jul 1 – Jul 31, 2026',
    status: 'Active',
    summary: 'Peak Aegean summer session with watersports, campfire nights, and arts.',
  },
  {
    id: 'august',
    name: 'August 2026',
    dates: 'Aug 1 – Aug 31, 2026',
    status: 'Active',
    summary: 'Warm late-summer gulf swims, starry mountain campouts, and Parent Day.',
  },
  {
    id: 'september',
    name: 'September 2026',
    dates: 'Sep 1 – Sep 30, 2026',
    status: 'Open',
    summary: 'Golden late-season coastal camp with calm seas and harvest crafts.',
  },
];

export default function Landing() {
  const heroRef = useRef(null);
  const stageRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('camp');
  const [menuOpen, setMenuOpen] = useState(false);
  const [isIn, setIsIn] = useState(false);
  const [wipeDone, setWipeDone] = useState(false);
  const [livePeriods, setLivePeriods] = useState([]);
  const [contactSent, setContactSent] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const portalPath =
    user?.role === 'admin' || user?.role === 'staff'
      ? '/admin/dashboard'
      : user?.role === 'parent'
        ? '/parent/dashboard'
        : null;

  const navButtonLabel = portalPath ? 'Portal' : 'Log In';
  const navButtonTarget = portalPath || '/login';
  const ctaLabel = portalPath ? 'Open Your Portal' : 'Start Your Journey';
  const ctaTarget = portalPath || '/register';

  const currentTab = TAB_NOTES.find((t) => t.id === activeTab) || TAB_NOTES[0];
  const sheetOpen = activeTab !== 'camp';

  useEffect(() => {
    if (!user) return;
    let active = true;
    api
      .get('/periods')
      .then((res) => {
        if (active && Array.isArray(res.data) && res.data.length > 0) {
          setLivePeriods(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!sheetOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveTab('camp');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  useEffect(() => {
    const hero = heroRef.current;
    const stage = stageRef.current;
    if (!hero || !stage) return;

    let cancelled = false;
    let rafId = 0;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touchOnly = window.matchMedia('(hover: none)').matches;

    /* ---- tunables ------------------------------------------------------------ */
    const AXIS = (-16.6 * Math.PI) / 180; /* same angle the log is rotated by: parallax runs along the log */
    const AX = Math.cos(AXIS);
    const AY = Math.sin(AXIS);
    const PAR = 0.075; /* parallax travel each way, as a share of viewport width */
    const PAR_LERP = 0.07;
    const REV_LERP = 0.12; /* cursor reveal follow speed */
    const WIPE_MS = 2300;
    const SLIDE_MS = 3000; /* brush wipe / slide-in durations */
    const SLIDE = 0.11; /* how far the log slides in along its axis (share of width) */

    let maskOK = true;
    let W = 0;
    let H = 0;

    function measure() {
      W = hero.clientWidth;
      H = hero.clientHeight;
    }

    measure();
    window.addEventListener('resize', measure);

    const restX = () => W * 0.49;
    const restY = () => H * 0.54;

    const m = { x: restX(), y: restY(), tx: restX(), ty: restY(), seen: false };
    const par = { d: 0, target: 0 };
    const intro = { on: false, t0: 0, doneAt: 0 };
    const last = {};

    function setVar(k, v) {
      if (last[k] !== v) {
        last[k] = v;
        hero.style.setProperty(k, v);
      }
    }

    function clamp(v, a, b) {
      return Math.max(a, Math.min(b, v));
    }

    function easeOut(t, p) {
      return 1 - Math.pow(1 - t, p);
    }

    setVar('--ix', '110vw');
    setVar('--ew', '60vw');
    setVar('--tx', '0px');
    setVar('--ty', '0px');
    setVar('--mx', m.x.toFixed(1) + 'px');
    setVar('--my', m.y.toFixed(1) + 'px');

    function updatePointer(e) {
      m.seen = true;
      /* Keep the botanical reveal glowing on the log center when pointer is in the top nav */
      if (e.clientY <= 82) {
        m.tx = restX();
        m.ty = restY();
      } else {
        m.tx = e.clientX;
        m.ty = e.clientY;
      }
      par.target = -clamp((e.clientX - W / 2) / (W / 2), -1, 1); /* cursor left -> log right, and vice versa */
    }

    function onPointerLeave() {
      m.tx = restX();
      m.ty = restY();
      par.target = 0;
    }

    window.addEventListener('pointermove', updatePointer, { passive: true });
    window.addEventListener('pointerdown', updatePointer, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    /* hover-less devices: a gentle self-playing sweep along the log until the first touch */
    function demo(now) {
      const s = Math.sin(now / 1500);
      const x = W * (0.5 + 0.30 * s);
      const y = H * 0.55 + (x - W * 0.4362) * Math.tan(AXIS);
      m.tx = x;
      m.ty = y;
    }

    function frame(now) {
      if (cancelled) return;

      /* intro: brush wipe + slide */
      let slide = 0;
      if (intro.on) {
        const t = now - intro.t0;
        const pw = easeOut(clamp(t / WIPE_MS, 0, 1), 1.75);
        const ps = easeOut(clamp(t / SLIDE_MS, 0, 1), 4);
        const ew = 0.818 * H; /* keeps the brush texture at its native aspect */
        setVar('--ew', ew + 'px');
        setVar('--ix', W - pw * (W + ew) + 'px');
        slide = (1 - ps) * SLIDE * W;
        if (t >= Math.max(WIPE_MS, SLIDE_MS)) {
          intro.on = false;
          intro.doneAt = now;
          stage.classList.add('done');
          setWipeDone(true);
        }
      }

      if (touchOnly && !m.seen && !intro.on && intro.doneAt && now - intro.doneAt > 600) {
        demo(now);
      }

      /* cursor reveal (follows with a gentle lag) */
      m.x += (m.tx - m.x) * REV_LERP;
      m.y += (m.ty - m.y) * REV_LERP;
      setVar('--mx', m.x.toFixed(1) + 'px');
      setVar('--my', m.y.toFixed(1) + 'px');

      /* diagonal parallax along the log's own axis */
      par.d += (par.target - par.d) * PAR_LERP;
      const dist = (reduce ? 0 : par.d * PAR * W) + slide;
      setVar('--tx', (dist * AX).toFixed(2) + 'px');
      setVar('--ty', (dist * AY).toFixed(2) + 'px');

      rafId = requestAnimationFrame(frame);
    }

    function start() {
      if (cancelled) return;
      if (reduce || !maskOK) {
        stage.classList.add('done');
        hero.classList.add('is-in');
        setWipeDone(true);
        setIsIn(true);
        rafId = requestAnimationFrame(frame);
        return;
      }
      hero.classList.add('is-in');
      setIsIn(true);
      intro.on = true;
      intro.t0 = performance.now();
      rafId = requestAnimationFrame(frame);
    }

    const imgs = Array.prototype.slice.call(hero.querySelectorAll('img'));
    const pre = imgs.map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
    pre.push(
      fetch(BRUSH_WIPE, { mode: 'cors' })
        .then((r) => {
          if (!r.ok) throw new Error('Brush mask unavailable');
        })
        .catch(() => {
          maskOK = false;
        })
    );

    Promise.all(pre)
      .then(() =>
        Promise.race([
          document.fonts ? document.fonts.ready : Promise.resolve(),
          new Promise((r) => {
            setTimeout(r, 900);
          }),
        ])
      )
      .then(() => {
        if (!cancelled) {
          rafId = requestAnimationFrame(start);
        }
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', updatePointer);
      window.removeEventListener('pointerdown', updatePointer);
      document.removeEventListener('mouseleave', onPointerLeave);
      stage.classList.remove('done');
      hero.classList.remove('is-in');
      setWipeDone(false);
      setIsIn(false);
    };
  }, []);

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    setMenuOpen(false);
    if (tabId === 'contact') setContactSent(false);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setContactSent(true);
    toast.success('Inquiry sent to the Filoxenia camp office!');
  };

  const seasonCards =
    livePeriods.length > 0
      ? livePeriods.map((p) => ({
          id: p.id,
          name: p.name,
          dates: `${new Date(p.start_date).toLocaleDateString()} – ${new Date(p.end_date).toLocaleDateString()}`,
          status: p.status === 'active' ? 'Active' : p.status || 'Open',
          summary: `Capacity ${p.capacity} campers${p.price ? ` · €${p.price}` : ''}`,
        }))
      : DEFAULT_SEASONS;

  return (
    <div className="filoxenia-landing">
      <nav>
        <button
          type="button"
          className="brand"
          onClick={() => handleTabSelect('camp')}
          aria-label="Filoxenia Home"
        >
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M12 22V10.5" fill="none" stroke="#161616" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M12 12.5C12 7.6 8.4 4.6 3.5 4.6c0 4.9 3.3 7.9 8.5 7.9z" fill="#3f7d4e" />
            <path d="M12 15.2c0-4.2 3-6.9 8.5-6.9 0 4.4-3.2 6.9-8.5 6.9z" fill="#161616" />
          </svg>
          <span>Filoxenia</span>
        </button>

        <div className="pill" role="tablist" aria-label="Camp sections">
          {TAB_NOTES.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={activeTab === tab.id ? 'on' : undefined}
              onClick={() => handleTabSelect(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div>
          <button
            type="button"
            className="join"
            onClick={() => navigate(navButtonTarget)}
          >
            {navButtonLabel}
          </button>
          <button
            type="button"
            className="burger"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="4" x2="20" y1="12" y2="12" />
              <line x1="4" x2="20" y1="6" y2="6" />
              <line x1="4" x2="20" y1="18" y2="18" />
            </svg>
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="mobile-menu" role="dialog" aria-label="Navigation menu">
          <div className="mobile-menu-tabs">
            {TAB_NOTES.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={activeTab === tab.id ? 'on' : undefined}
                onClick={() => handleTabSelect(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="mobile-menu-note">{currentTab.copy}</p>
          <div className="mobile-menu-actions">
            <button
              type="button"
              className="m-login"
              onClick={() => {
                setMenuOpen(false);
                navigate(navButtonTarget);
              }}
            >
              {navButtonLabel}
            </button>
            <button
              type="button"
              className="m-join"
              onClick={() => {
                setMenuOpen(false);
                navigate(ctaTarget);
              }}
            >
              {ctaLabel}
            </button>
          </div>
        </div>
      )}

      {sheetOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={currentTab.label}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTab('camp');
          }}
        >
          <div className="sheet-card">
            <div className="sheet-head">
              <div>
                <div className="sheet-eyebrow">Filoxenia · Greece</div>
                <h2 className="sheet-title">{currentTab.label}</h2>
                <p className="sheet-sub">{currentTab.copy}</p>
              </div>
              <button
                type="button"
                className="sheet-close"
                aria-label="Close details"
                onClick={() => setActiveTab('camp')}
              >
                ✕
              </button>
            </div>

            {activeTab === 'gulf' && (
              <>
                <div className="sheet-grid cols-3">
                  <div className="sheet-tile">
                    <span className="sheet-badge">Coastline</span>
                    <h3>Seaside Gulf</h3>
                    <p>Step right off camp into sheltered, crystal-clear Aegean waters for guided swimming and sailing.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Mountainfoot</span>
                    <h3>Towering Peaks</h3>
                    <p>Explore shaded pine trails winding along the mountainfoot above our coastal camp village.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Horizon</span>
                    <h3>Village Panoramas</h3>
                    <p>Sun-drenched views across the water toward traditional villages resting on the opposite shore.</p>
                  </div>
                </div>
                <div className="sheet-actions">
                  <button
                    type="button"
                    className="sheet-btn-secondary"
                    onClick={() => setActiveTab('seasons')}
                  >
                    See 2026 Seasons
                  </button>
                  <button
                    type="button"
                    className="sheet-btn-primary"
                    onClick={() => navigate(ctaTarget)}
                  >
                    {ctaLabel}
                  </button>
                </div>
              </>
            )}

            {activeTab === 'seasons' && (
              <>
                <div className="sheet-grid cols-3">
                  {seasonCards.map((season) => (
                    <div key={season.id} className="sheet-tile">
                      <span className="sheet-badge">{season.status}</span>
                      <h3>{season.name}</h3>
                      <p>{season.dates}</p>
                      <p>{season.summary}</p>
                    </div>
                  ))}
                </div>
                <div className="sheet-actions">
                  <button
                    type="button"
                    className="sheet-btn-secondary"
                    onClick={() => navigate(navButtonTarget)}
                  >
                    {navButtonLabel}
                  </button>
                  <button
                    type="button"
                    className="sheet-btn-primary"
                    onClick={() => navigate(ctaTarget)}
                  >
                    {portalPath ? 'Enroll in Portal →' : 'Enroll for 2026 →'}
                  </button>
                </div>
              </>
            )}

            {activeTab === 'parents' && (
              <>
                <div className="sheet-grid cols-2">
                  <div className="sheet-tile">
                    <span className="sheet-badge">Registration</span>
                    <h3>Camper Enrollment</h3>
                    <p>Enroll children into Easter Break or summer periods and track confirmation status anytime.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Care & Safety</span>
                    <h3>Medical Records</h3>
                    <p>Submit allergies, medications, and emergency contacts directly to our camp nursing team.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Updates</span>
                    <h3>Live Camp Ticker</h3>
                    <p>Receive announcements, opening ceremony times, and Parent Visiting Day schedules.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Operations</span>
                    <h3>Rapid Check-In & Cabins</h3>
                    <p>Seamless arrival codes, age-grouped cabins, and certified counselor supervision.</p>
                  </div>
                </div>
                <div className="sheet-actions">
                  <button
                    type="button"
                    className="sheet-btn-secondary"
                    onClick={() => navigate(navButtonTarget)}
                  >
                    {portalPath ? 'Open Portal' : 'Sign In as Parent'}
                  </button>
                  <button
                    type="button"
                    className="sheet-btn-primary"
                    onClick={() => navigate(ctaTarget)}
                  >
                    {portalPath ? 'Go to Dashboard →' : 'Create Parent Account →'}
                  </button>
                </div>
              </>
            )}

            {activeTab === 'contact' && (
              <>
                <div className="sheet-grid cols-2">
                  <div className="sheet-tile">
                    <span className="sheet-badge">Location</span>
                    <h3>Aegean Gulf, Greece</h3>
                    <p>Nestled at the mountainfoot overlooking our quiet gulf and opposite coastal villages.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Camp Office</span>
                    <h3>Direct Support</h3>
                    <p>Email hello@filoxenia-camp.gr · Daily parent desk 09:00–19:00 EET.</p>
                  </div>
                </div>

                {contactSent ? (
                  <div className="sheet-tile" style={{ marginTop: '0.875rem' }}>
                    <span className="sheet-badge">Sent</span>
                    <h3>Thank you, {contactForm.name || 'Friend'}!</h3>
                    <p>Your note has been recorded for our camp coordinators. You can also write directly to hello@filoxenia-camp.gr.</p>
                  </div>
                ) : (
                  <form className="contact-form" onSubmit={handleContactSubmit}>
                    <div className="contact-row">
                      <input
                        type="text"
                        required
                        placeholder="Your name"
                        value={contactForm.name}
                        onChange={(e) => setContactForm((prev) => ({ ...prev, name: e.target.value }))}
                      />
                      <input
                        type="email"
                        required
                        placeholder="Your email address"
                        value={contactForm.email}
                        onChange={(e) => setContactForm((prev) => ({ ...prev, email: e.target.value }))}
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      placeholder="Ask about camp periods, cabins, or visiting days..."
                      value={contactForm.message}
                      onChange={(e) => setContactForm((prev) => ({ ...prev, message: e.target.value }))}
                    />
                    <div className="sheet-actions" style={{ marginTop: '0.35rem', paddingTop: '0.75rem' }}>
                      <a
                        href="mailto:hello@filoxenia-camp.gr"
                        className="sheet-btn-secondary"
                      >
                        Email Office
                      </a>
                      <button type="submit" className="sheet-btn-primary">
                        Send Inquiry
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <section className={`hero${isIn ? ' is-in' : ''}`} id="hero" ref={heroRef}>
        <div className="headline">
          <h1>
            <span className="l1 a rv" style={{ animationDelay: '.25s' }}>Where the mountain</span>
            <span className="l2 a rv" style={{ animationDelay: '.42s' }}>meets the Aegean</span>
          </h1>
        </div>

        <div className={`log-stage${wipeDone ? ' done' : ''}`} id="stage" ref={stageRef}>
          <div className="layer">
            <div className="pose">
              <img
                src={LOG_PLAIN}
                alt="Weathered fallen timber at Filoxenia mountainfoot"
                decoding="async"
              />
            </div>
          </div>
          <div className="layer reveal">
            <div className="pose">
              <img src={LOG_COLOUR} alt="" decoding="async" />
            </div>
          </div>
        </div>

        <div className="glass a fu" style={{ animationDelay: '.7s' }}>
          <p>{currentTab.copy}</p>
          <button
            type="button"
            className="glass-link"
            onClick={() => handleTabSelect('seasons')}
          >
            Explore 2026 Seasons →
          </button>
        </div>

        <div className="cta-block a fu" style={{ animationDelay: '.85s' }}>
          <p>Move across the timber to wake the moss and wildflowers of the mountainfoot, then step into summer at Filoxenia.</p>
          <button
            type="button"
            className="cta"
            onClick={() => navigate(ctaTarget)}
          >
            {ctaLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
