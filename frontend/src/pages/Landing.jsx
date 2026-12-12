import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
    actionLabel: 'Enroll for 2026 →',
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
    actionLabel: 'Sign in or register →',
    actionTo: '/register',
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
    const REV_LERP = 0.10; /* cursor reveal follow speed */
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

    const m = { x: -9999, y: -9999, tx: -9999, ty: -9999, seen: false };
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
    setVar('--mx', '-9999px');
    setVar('--my', '-9999px');

    function onPointerMove(e) {
      if (!m.seen && m.tx === -9999) {
        m.x = e.clientX;
        m.y = e.clientY;
      }
      m.seen = true;
      m.tx = e.clientX;
      m.ty = e.clientY;
      par.target = -clamp((e.clientX - W / 2) / (W / 2), -1, 1); /* cursor left -> log right, and vice versa */
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });

    /* hover-less devices: a gentle self-playing sweep along the log until the first touch */
    function demo(now) {
      const s = Math.sin(now / 1500);
      const x = W * (0.5 + 0.30 * s);
      const y = H * 0.49 + (x - W * 0.4362) * Math.tan(AXIS);
      m.tx = x;
      m.ty = y;
      if (m.x === -9999) {
        m.x = x;
        m.y = y;
      }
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

      /* cursor reveal (follows with a little lag) */
      if (m.tx !== -9999) {
        m.x += (m.tx - m.x) * REV_LERP;
        m.y += (m.ty - m.y) * REV_LERP;
        setVar('--mx', m.x.toFixed(1) + 'px');
        setVar('--my', m.y.toFixed(1) + 'px');
      }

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
      window.removeEventListener('pointermove', onPointerMove);
      stage.classList.remove('done');
      hero.classList.remove('is-in');
      setWipeDone(false);
      setIsIn(false);
    };
  }, []);

  return (
    <div className="filoxenia-landing">
      <nav>
        <div className="brand">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M12 22V10.5" fill="none" stroke="#161616" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M12 12.5C12 7.6 8.4 4.6 3.5 4.6c0 4.9 3.3 7.9 8.5 7.9z" fill="#3f7d4e" />
            <path d="M12 15.2c0-4.2 3-6.9 8.5-6.9 0 4.4-3.2 6.9-8.5 6.9z" fill="#161616" />
          </svg>
          <span>Filoxenia</span>
        </div>

        <div className="pill">
          {TAB_NOTES.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={activeTab === tab.id ? 'on' : undefined}
              onClick={() => setActiveTab(tab.id)}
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
                onClick={() => setActiveTab(tab.id)}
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
          {currentTab.actionLabel && currentTab.actionTo && (
            <Link
              to={currentTab.id === 'parents' && portalPath ? portalPath : currentTab.actionTo}
              className="glass-link"
            >
              {currentTab.id === 'parents' && user?.role && user.role !== 'parent' && portalPath
                ? 'Open Dashboard →'
                : currentTab.actionLabel}
            </Link>
          )}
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
