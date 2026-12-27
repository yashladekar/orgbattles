"use client";
import Link from "next/link";

interface TitleScreenProps {
  onStart: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export function TitleScreen({ onStart, muted, onToggleMute }: TitleScreenProps) {
  return (
    <div className="title-screen">
      <div className="title-kicker">GUILD OPERATIONS SIMULATOR</div>
      <h1 className="title-logo">ORGBATTLES</h1>
      <p className="title-tagline">Keep production alive. Ship features. Grow the guild.</p>

      <div className="title-roles">
        <div className="title-role">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="4" width="18" height="7" rx="2" />
            <rect x="3" y="13" width="18" height="7" rx="2" />
            <circle cx="7" cy="7.5" r="1" fill="currentColor" />
            <circle cx="7" cy="16.5" r="1" fill="currentColor" />
          </svg>
          <div>
            <b>Architect</b>
            <span>Drag Cache &amp; Load Balancer onto the pipeline</span>
          </div>
        </div>
        <div className="title-role">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 18h6M10 21h4" />
            <path d="M12 3a6 6 0 0 0-4 10.5c.6.5 1 1.2 1 2.5h6c0-1.3.4-2 1-2.5A6 6 0 0 0 12 3z" />
          </svg>
          <div>
            <b>Product Manager</b>
            <span>Build, ship, and squash bugs on the board</span>
          </div>
        </div>
        <div className="title-role">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18" />
            <path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" />
          </svg>
          <div>
            <b>Growth</b>
            <span>Launch campaigns &amp; close contracts against rivals</span>
          </div>
        </div>
      </div>

      <button className="start-button" onClick={onStart}>
        ENTER HQ
      </button>

      <Link href="/" className="studio-entry">Founder Studio · Untimed career →</Link>
      <div className="title-hints">
        Upgrade your HQ · run shifts to earn cash, users &amp; trophies · outgrow rival guilds
      </div>

      <button className="title-mute" onClick={onToggleMute} aria-label={muted ? "Unmute sound" : "Mute sound"}>
        {muted ? "SOUND OFF" : "SOUND ON"}
      </button>
    </div>
  );
}
