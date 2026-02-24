import { useState, useEffect, useRef } from 'react';
import './landingpage.css';
import Logo from "../src/assests/reviseLoop-logo.png";
import MainPage from './MainPage';

const LandingPage = () => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });
 const [view, setView] = useState<
    | "welcome"
    | "dashboard"
    | "add"
    | "all-learnings"
    | "review"
    | "knowledge-health"
    | "settings"
    | "terms"
    | "privacy"
  >(() => {
    const path = window.location.pathname;
    if (path === "/terms") return "terms";
    if (path === "/privacy") return "privacy";
    return "welcome";
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          }
        });
      },
      { threshold: 0.1 }
    );

    const els = document.querySelectorAll('.animate-on-scroll');
    els.forEach(el => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <div className="App">
      {/* ── Navbar ── */}
      

      {/* ── Hero ── */}
      <div className="hero-wrap">
        <div className="hero-glow" />
        <div className="hero">
          <div className="hero-text">
            <div className="hero-badge fade-up" style={{ animationDelay: '0s' }}>
              <span className="badge-dot" />
              Based on Ebbinghaus Forgetting Curve Science
            </div>
            <h1 className="fade-up" style={{ animationDelay: '0.1s' }}>
              You Learn It.<br />
              We Help You <span className="teal-text">Keep It.</span>
            </h1>
            <p className="hero-sub fade-up" style={{ animationDelay: '0.2s' }}>
              ReviseLoop reminds you to revisit what you learn — at exactly the
              right time, before your brain forgets it. No more re-reading
              everything from scratch. Just smart, effortless review.
            </p>
            <div className="hero-actions fade-up" style={{ animationDelay: '0.3s' }}>
              <a href="#" className="btn-secondary">
                See How It Works
              </a>
            </div>
            <p className="hero-note fade-up" style={{ animationDelay: '0.4s' }}>
              ✓ Free to use &nbsp;•&nbsp; </p>
          </div>

          <div className="hero-visual fade-up" style={{ animationDelay: '0.25s' }}>
            <div className="mock-phone">
              <div className="mock-top">
                <div className="mock-greeting">
                  👋 Hello, Sunitha!
                  <span>3 items to review today</span>
                </div>
                <span className="mock-badge-count">3 due</span>
              </div>
              <button className="mock-review-btn">🔁 Review Now</button>
              <div className="mock-section-label">Recent Learnings</div>
              <div className="mock-items">
                <div className="mock-item">
                  <span className="mock-item-left">What is Break-even Point?</span>
                  <span className="mock-item-tag tag-today">Due today</span>
                </div>
                <div className="mock-item">
                  <span className="mock-item-left">Python: Decorators</span>
                  <span className="mock-item-tag tag-tomorrow">Tomorrow</span>
                </div>
                <div className="mock-item">
                  <span className="mock-item-left">Sleep &amp; Memory</span>
                  <span className="mock-item-tag tag-later">In 3 days</span>
                </div>
              </div>
              <div className="mock-streak">🔥 4-day review streak — keep going!</div>
            </div>
          </div>
        </div>
      </div>

     <MainPage/>


      {/* ── How It Works ── */}
      <div id="how" className="section">
        <div className="section-eyebrow">How It Works</div>
        <h2 className="section-h2">
          Three steps to never<br />forget again
        </h2>
        <p className="section-p">
          ReviseLoop is built on decades of memory science. It works with how
          your brain naturally retains information — not against it.
        </p>
        <div className="steps-grid">
          {[
            {
              num: 'Step 01', icon: '✏️', title: 'Log What You Learned',
              desc: 'After reading, watching, or attending anything — write it down in your own words. Title it, rate how hard it was, and mark if it\'s long-term important.',
            },
            {
              num: 'Step 02', icon: '🔔', title: 'Get Reminded at the Right Time',
              desc: 'We use the Spacing Effect to schedule reviews — 1 day, 3 days, 7 days, and further out. You get a nudge via WhatsApp or email right when you\'re about to forget.',
            },
            {
              num: 'Step 03', icon: '🔁', title: 'Review & Reinforce',
              desc: 'Open the reminder, read your note once, scroll to the end — done. Each review pushes the next interval further out. It becomes permanent memory with minimal effort.',
            },
            {
              num: 'Step 04', icon: '📈', title: 'Watch Your Knowledge Grow',
              desc: 'Track memory freshness scores, streaks, and your overall knowledge health. See at a glance which topics need attention and which are locked in forever.',
            },
          ].map(({ num, icon, title, desc }) => (
            <div className="step-card animate-on-scroll" key={num}>
              <div className="step-num">{num}</div>
              <span className="step-icon">{icon}</span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </div>
      {/* ── Science ── */}
      <div className="why-bg">
        <div className="why-inner">
          <div>
            <div className="section-eyebrow">The Science Behind It</div>
            <h2 className="section-h2">
              Your brain forgets.<br />We fight back.
            </h2>
            <div className="why-points">
              {[
                {
                  icon: '🧠', title: 'The Forgetting Curve is real',
                  desc: 'Hermann Ebbinghaus proved in 1885 that we forget roughly 70% of new information within 24 hours — unless we actively review it at the right intervals.',
                },
                {
                  icon: '⏱️', title: 'Spacing beats cramming, every time',
                  desc: 'Reviewing information spread across growing intervals is far more effective than re-reading it all at once. ReviseLoop automates this spacing for you.',
                },
                {
                  icon: '✍️', title: 'Your own words make it stick',
                  desc: 'When you explain what you learned in your own words, your brain processes it at a deeper level — making it far easier to recall later.',
                },
                {
                  icon: '📲', title: 'Reminders that actually reach you',
                  desc: 'Unlike calendar alerts you ignore, ReviseLoop sends you a direct link to your exact note — reviewing takes under 2 minutes per topic.',
                },
              ].map(({ icon, title, desc }) => (
                <div className="why-point animate-on-scroll" key={title}>
                  <div className="wp-icon">{icon}</div>
                  <div>
                    <div className="wp-title">{title}</div>
                    <div className="wp-desc">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="curve-side">
            <div className="curve-card">
              <div className="curve-card-title">Memory Retention Over Time</div>
              <div className="curve-label-row">
                <span>100% retained</span>
                <span>Time →</span>
              </div>
              <svg className="curve" viewBox="0 0 300 140" preserveAspectRatio="none">
                <path
                  d="M 0 10 C 60 10 80 60 120 90 C 160 118 220 130 300 135"
                  stroke="#ef4444" strokeWidth="2" fill="none"
                  strokeDasharray="6 3" opacity="0.7"
                />
                <path
                  d="M 0 10 C 20 10 35 45 50 50 C 65 55 70 30 85 30 C 100 30 112 60 125 65 C 138 70 142 45 158 45 C 174 45 185 65 200 68 C 215 71 218 55 235 55 C 252 55 265 68 300 70"
                  stroke="#14b8a6" strokeWidth="2.5" fill="none"
                />
                {[
                  [50, 50], [85, 30], [125, 65],
                  [158, 45], [200, 68], [235, 55],
                ].map(([cx, cy]) => (
                  <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" fill="#14b8a6" />
                ))}
                <line x1="0" y1="135" x2="300" y2="135" stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
                <text x="2" y="148" fontSize="8" fill="#64748b" fontFamily="DM Sans">Day 1</text>
                <text x="248" y="148" fontSize="8" fill="#64748b" fontFamily="DM Sans">6 months</text>
              </svg>
              <div className="legend-row">
                <span className="legend-item without-review">
                  <span className="legend-line dashed" /> Without review
                </span>
                <span className="legend-item with-reviseloop">
                  <span className="legend-line solid" /> With ReviseLoop
                </span>
              </div>
              <div className="interval-tags">
                {['Day 1', 'Day 3', 'Day 7', 'Day 14', 'Day 30', 'Day 90'].map(d => (
                  <span className="int-tag" key={d}>{d}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── CTA ── */}
      <div className="cta-bg">
        <div className="cta-glow" />
        <div className="cta-content">
          <h2>
            Stop forgetting what<br />you worked hard to learn.
          </h2>
          <p>
            Join learners who are building real, lasting knowledge — one quick
            review at a time. It's free to start.
          </p>
          <div className="cta-btns">
            <a href="#" className="btn-secondary">
              Learn More
            </a>
          </div>
        </div>
      </div>

    </div>
  );
};

export default LandingPage;