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
    copy: 'Nestled at the foot of a majestic mountain looming over our Greek village, Filoxenia rests on a quiet, azure gulf facing charming coastal villages across the water.',
  },
  {
    id: 'location',
    label: 'Location',
    copy: 'Where the mountain meets the Aegean Sea — explore sheltered gulf waters, mountainfoot hiking trails, and sunlit village panoramas.',
  },
  {
    id: 'periods',
    label: 'Periods',
    copy: 'Enroll campers across our 2026 Easter Break and June–September summer sessions with tailored age groups, cabins, and early-bird pricing.',
  },
  {
    id: 'portal',
    label: 'Portal',
    copy: 'One unified Filoxenia Camp Management System for families and camp staff — registrations, medical forms, cabins, rapid check-in, and announcements.',
  },
  {
    id: 'contact',
    label: 'Contact',
    copy: 'Filoxenia Camp Management System · Greek Seaside & Mountainfoot Camp. Reach our camp office anytime at contact@filoxenia.com.',
  },
];

const DEFAULT_PERIODS = [
  {
    id: 'easter',
    name: 'Easter Break 2026',
    dates: 'Apr 10 – Apr 20, 2026',
    status: 'Active',
    summary: 'Capacity 80 campers · €150 (€130 early bird)',
  },
  {
    id: 'june',
    name: 'June 2026',
    dates: 'Jun 1 – Jun 30, 2026',
    status: 'Active',
    summary: 'Capacity 150 campers · €250 (€220 early bird)',
  },
  {
    id: 'july',
    name: 'July 2026',
    dates: 'Jul 1 – Jul 31, 2026',
    status: 'Active',
    summary: 'Peak Aegean summer session · Waterfront, trails & campfires',
  },
  {
    id: 'august',
    name: 'August 2026',
    dates: 'Aug 1 – Aug 31, 2026',
    status: 'Active',
    summary: 'Opening Ceremony (Aug 15) · Parent Visiting Day (Aug 22)',
  },
  {
    id: 'september',
    name: 'September 2026',
    dates: 'Sep 1 – Sep 30, 2026',
    status: 'Active',
    summary: 'Capacity 150 campers · €250 (€220 early bird)',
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

  const periodCards =
    livePeriods.length > 0
      ? livePeriods.map((p) => ({
          id: p.id,
          name: p.name,
          dates: `${new Date(p.start_date).toLocaleDateString()} – ${new Date(p.end_date).toLocaleDateString()}`,
          status: p.status === 'active' ? 'Active' : p.status || 'Open',
          summary: `Capacity ${p.capacity} campers${p.price ? ` · €${p.price}` : ''}${p.early_bird_price ? ` (€${p.early_bird_price} early bird)` : ''}`,
        }))
      : DEFAULT_PERIODS;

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
                <div className="sheet-eyebrow">Filoxenia · Camp Management System</div>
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

            {activeTab === 'location' && (
              <>
                <div className="sheet-grid cols-3">
                  <div className="sheet-tile">
                    <span className="sheet-badge">Gulf</span>
                    <h3>Seaside Gulf</h3>
                    <p>Step right off the camp and into the sheltered, azure waters of our private and beautiful gulf.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Mountainfoot</span>
                    <h3>Towering Peaks</h3>
                    <p>Explore the grand mountainfoot that naturally protects our village, offering breathtaking hiking trails.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Views</span>
                    <h3>Village Panoramas</h3>
                    <p>Experience spectacular, sun-drenched views of the picturesque villages resting on the opposite shoreline.</p>
                  </div>
                </div>
                <div className="sheet-actions">
                  <button
                    type="button"
                    className="sheet-btn-secondary"
                    onClick={() => setActiveTab('periods')}
                  >
                    View Camp Periods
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

            {activeTab === 'periods' && (
              <>
                <div className="sheet-grid cols-3">
                  {periodCards.map((period) => (
                    <div key={period.id} className="sheet-tile">
                      <span className="sheet-badge">{period.status}</span>
                      <h3>{period.name}</h3>
                      <p>{period.dates}</p>
                      <p>{period.summary}</p>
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
                    {portalPath ? 'Enroll in Portal →' : 'Enroll a Camper →'}
                  </button>
                </div>
              </>
            )}

            {activeTab === 'portal' && (
              <>
                <div className="sheet-grid cols-2">
                  <div className="sheet-tile">
                    <span className="sheet-badge">Parents</span>
                    <h3>Parent Portal</h3>
                    <p>Register campers for seasonal periods, update medical & allergy forms, and track Opening Ceremony & Visiting Day dates.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Check-In & Groups</span>
                    <h3>Cabins & Rapid Check-In</h3>
                    <p>Organize campers into cabins and activity groups with rapid drop-off check-in and unique registration codes.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Health & Safety</span>
                    <h3>Medical, HACCP & Fire Safety</h3>
                    <p>Track allergies, medications, kitchen temperature logs, incident reports, and camp safety compliance.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Billing</span>
                    <h3>Payments & Invoices (APY)</h3>
                    <p>Manage session balances, payment tracking, APY invoicing, and live parent broadcast announcements.</p>
                  </div>
                </div>
                <div className="sheet-actions">
                  <button
                    type="button"
                    className="sheet-btn-secondary"
                    onClick={() => navigate(navButtonTarget)}
                  >
                    {portalPath ? 'Open Portal' : 'Sign In / 1-Click Demo'}
                  </button>
                  <button
                    type="button"
                    className="sheet-btn-primary"
                    onClick={() => navigate(ctaTarget)}
                  >
                    {portalPath ? 'Go to Dashboard →' : 'Create Account →'}
                  </button>
                </div>
              </>
            )}

            {activeTab === 'contact' && (
              <>
                <div className="sheet-grid cols-2">
                  <div className="sheet-tile">
                    <span className="sheet-badge">Greece</span>
                    <h3>Aegean Gulf & Mountainfoot</h3>
                    <p>Situated at the mountainfoot overlooking our quiet gulf and coastal villages across the water.</p>
                  </div>
                  <div className="sheet-tile">
                    <span className="sheet-badge">Camp Office</span>
                    <h3>Parent & Admin Desk</h3>
                    <p>Email contact@filoxenia.com · For enrollment, medical records, and seasonal camp inquiries.</p>
                  </div>
                </div>

                {contactSent ? (
                  <div className="sheet-tile" style={{ marginTop: '0.875rem' }}>
                    <span className="sheet-badge">Sent</span>
                    <h3>Thank you, {contactForm.name || 'Parent'}!</h3>
                    <p>Your inquiry has been noted for our camp coordinators. You can also write directly to contact@filoxenia.com.</p>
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
                      placeholder="Ask about camp periods, registrations, cabins, or visiting days..."
                      value={contactForm.message}
                      onChange={(e) => setContactForm((prev) => ({ ...prev, message: e.target.value }))}
                    />
                    <div className="sheet-actions" style={{ marginTop: '0.35rem', paddingTop: '0.75rem' }}>
                      <a
                        href="mailto:contact@filoxenia.com"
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
            <span className="l1 a rv" style={{ animationDelay: '.25s' }}>Where the Mountain</span>
            <span className="l2 a rv" style={{ animationDelay: '.42s' }}>Meets the Aegean</span>
          </h1>
        </div>

        <div className={`log-stage${wipeDone ? ' done' : ''}`} id="stage" ref={stageRef}>
          <div className="layer">
            <div className="pose">
              <img
                src={LOG_PLAIN}
                alt="Filoxenia coastal pine and mountainfoot camp nature view"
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
            onClick={() => handleTabSelect('location')}
          >
            Explore Features →
          </button>
        </div>

        <div className="cta-block a fu" style={{ animationDelay: '.85s' }}>
          <p>Enroll campers across seasonal sessions, manage medical records, and stay connected with our Greek seaside camp.</p>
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
