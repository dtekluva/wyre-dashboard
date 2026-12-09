import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCode } from 'antd';

import LatestLogo from '../icons/LatestLogo';
import appIcon from '../images/wyre-android-app-icon.png';
import ANDROID_APP, { ANDROID_PAGE_PATH } from '../config/androidApp';

const FEATURES = [
  {
    title: 'Critical alerts that get through',
    text: 'Urgent alerts ring with an alarm tone, even when your phone is on silent.',
  },
  {
    title: 'Your sites at a glance',
    text: 'Energy, solar and battery for every branch, wherever you are.',
  },
  {
    title: 'Daily and weekly summaries',
    text: 'Usage, solar and battery updates delivered as notifications.',
  },
];

const STEPS = [
  {
    title: 'Tap “Download for Android”',
    text: (
      <>
        If your browser says the file might be harmful, tap <b>Download anyway</b>.
      </>
    ),
  },
  {
    title: 'Open the downloaded file',
    text: (
      <>
        Tap <b>Open</b> when the download finishes, or find the downloaded <b>.apk</b> file in your
        notifications or Downloads.
      </>
    ),
  },
  {
    title: 'Allow installs from your browser',
    text: (
      <>
        If you see <i>“For your security, your phone is not allowed to install unknown apps from this
        source”</i>, tap <b>Settings</b>, turn on <b>Allow from this source</b>, then go back.
      </>
    ),
  },
  {
    title: 'Tap Install',
    text: (
      <>
        If Google Play Protect shows a warning, tap <b>More details</b> → <b>Install anyway</b>. If it
        offers to scan the app, let it scan, then install.
      </>
    ),
  },
  {
    title: 'Open Wyre and sign in',
    text: 'Use your usual Wyre account, and allow notifications so you hear critical alerts.',
  },
];

function detectPlatform() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'android';
  // iPadOS reports a Mac user agent, so a touch-screen "Mac" counts as iOS too.
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  return 'desktop';
}

const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12" />
    <path d="m7 10 5 5 5-5" />
    <path d="M5 21h14" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

// Store logos for the "coming soon" badges. When the apps are live, swap these
// badges for the official ones and link them to the store listings.
const GooglePlayLogo = () => (
  <svg viewBox="0 0 22 24" aria-hidden="true">
    <path d="M2 1.2 12 12 2 22.8c-.5-.3-.8-.9-.8-1.6V2.8c0-.7.3-1.3.8-1.6Z" fill="#00C3FF" />
    <path d="M2 1.2c.6-.3 1.3-.3 2 .1l12.6 7.3L12 12 2 1.2Z" fill="#00E676" />
    <path d="M2 22.8 12 12l4.6 3.4L4 22.7c-.7.4-1.4.4-2 .1Z" fill="#FF3D57" />
    <path d="M16.6 8.6 20 10.6c1.1.6 1.1 2.2 0 2.8l-3.4 2L12 12l4.6-3.4Z" fill="#FFC400" />
  </svg>
);

const AppleLogo = () => (
  <svg viewBox="64 64 896 896" aria-hidden="true">
    <path
      fill="currentColor"
      d="M747.4 535.7c-.4-68.2 30.5-119.6 92.9-157.5-34.9-50-87.7-77.5-157.3-82.8-65.9-5.2-138 38.4-164.4 38.4-27.9 0-91.7-36.6-141.9-36.6C273.1 298.8 163 379.8 163 544.6c0 48.7 8.9 99 26.7 150.8 23.8 68.2 109.6 235.3 199.1 232.6 46.8-1.1 79.9-33.2 140.8-33.2 59.1 0 89.7 33.2 141.9 33.2 90.3-1.3 167.9-153.2 190.5-221.6-121.1-57.1-114.6-167.2-114.6-170.7zm-105.1-305c50.7-60.2 46.1-115 44.6-134.7-44.8 2.6-96.6 30.5-126.1 64.8-32.5 36.8-51.6 82.3-47.5 133.6 48.4 3.7 92.6-21.2 129-63.7z"
    />
  </svg>
);

function StoreBadge({ logo, caption, store, variant }) {
  return (
    <div className={`wfa-store wfa-store--${variant}`} aria-label={`${store}, coming soon`}>
      <span className="wfa-store__logo">{logo}</span>
      <span className="wfa-store__text">
        <span className="wfa-store__caption">{caption}</span>
        <span className="wfa-store__name">{store}</span>
      </span>
    </div>
  );
}

function WyreForAndroid() {
  const platform = useMemo(detectPlatform, []);
  const [downloadStarted, setDownloadStarted] = useState(false);
  const stepsRef = useRef(null);
  const pageUrl = `${window.location.origin}${ANDROID_PAGE_PATH}`;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Wyre for Android';
    window.scrollTo(0, 0);
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const onDownload = () => {
    setDownloadStarted(true);
    window.setTimeout(() => {
      stepsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 400);
  };

  return (
    <div className="wfa">
      <header className="wfa-topbar">
        <Link to="/" className="wfa-topbar__logo" aria-label="Wyre home">
          <LatestLogo />
        </Link>
        <Link to="/" className="wfa-topbar__link">
          Go to dashboard
        </Link>
      </header>

      <section className="wfa-hero">
        <div className="wfa-hero__main">
          <div className="wfa-hero__brand">
            <img src={appIcon} alt="" className="wfa-hero__icon" />
            <span className="wfa-pill">New</span>
          </div>
          <h1 className="wfa-hero__title">Wyre for Android</h1>
          <p className="wfa-hero__lead">
            Monitor your energy, solar and battery from your phone, and get alerts the moment something
            needs your attention.
          </p>

          <ul className="wfa-features">
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <span className="wfa-features__check">
                  <CheckIcon />
                </span>
                <span>
                  <strong>{feature.title}</strong>
                  <span>{feature.text}</span>
                </span>
              </li>
            ))}
          </ul>

          {platform === 'ios' && (
            <p className="wfa-notice">
              This app is for Android phones. The iPhone app is coming soon to the App Store.
            </p>
          )}
          {downloadStarted && (
            <p className="wfa-notice wfa-notice--success">
              Your download has started. Follow the steps below to install it.
            </p>
          )}

          <a
            className="wfa-download"
            href={ANDROID_APP.apkUrl}
            download="wyre.apk"
            onClick={onDownload}
          >
            <DownloadIcon />
            Download for Android
          </a>
          <p className="wfa-meta">
            Version {ANDROID_APP.version} · {ANDROID_APP.sizeLabel} · Updated {ANDROID_APP.updatedLabel} ·{' '}
            {ANDROID_APP.minAndroidLabel}
          </p>
        </div>

        {platform === 'desktop' && (
          <aside className="wfa-qr">
            <QRCode value={pageUrl} size={176} color="#5c3592" bordered={false} />
            <p className="wfa-qr__title">On a computer?</p>
            <p className="wfa-qr__text">Scan with your Android phone&rsquo;s camera to open this page there.</p>
          </aside>
        )}
      </section>

      <section className="wfa-grid" ref={stepsRef}>
        <div className="wfa-card">
          <h2>How to install</h2>
          <ol className="wfa-steps">
            {STEPS.map((step) => (
              <li key={step.title}>
                <strong>{step.title}</strong>
                <span>{step.text}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="wfa-card">
          <h2>Good to know</h2>
          <p>
            Android shows these messages for every app that doesn&rsquo;t come from the Play Store. You only
            need to allow it once.
          </p>
          <p>
            <b>Updating:</b> download the new version from this page and install it over the old one. You
            stay signed in.
          </p>
          <p>
            <b>Your account:</b> sign in with the same email and password you use on this dashboard.
          </p>
        </div>
      </section>

      <section className="wfa-stores" aria-label="Coming soon to the app stores">
        <div className="wfa-stores__row">
          <StoreBadge logo={<GooglePlayLogo />} caption="Coming soon on" store="Google Play" variant="play" />
          <StoreBadge logo={<AppleLogo />} caption="Coming soon on the" store="App Store" variant="apple" />
        </div>
      </section>

      <footer className="wfa-footer">© {new Date().getFullYear()} Wyre</footer>
    </div>
  );
}

export default WyreForAndroid;
