import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';

import CompleteDataContext from '../Context';
import { ANDROID_PAGE_PATH } from '../config/androidApp';

const DISMISSED_KEY = 'wyre.androidBannerDismissed';

function isDismissed() {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

const PhoneIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <rect x="5" y="1.75" width="10" height="16.5" rx="2.25" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8.5 15.25h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M10 5.5v5.25m0 0-2-2m2 2 2-2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Promo card at the bottom of the sidebar, linking to the /android download page. */
function AndroidAppBanner() {
  const { setIsSidebarOpen } = useContext(CompleteDataContext);
  const [hidden, setHidden] = useState(isDismissed);

  if (hidden) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // storage unavailable: hide for this visit only
    }
    setHidden(true);
  };

  return (
    <div className="android-banner">
      <div className="android-banner__top">
        <span className="android-banner__icon">
          <PhoneIcon />
        </span>
        <button type="button" className="android-banner__close" onClick={dismiss} aria-label="Dismiss">
          <CloseIcon />
        </button>
      </div>
      <p className="android-banner__title">Get the Wyre app</p>
      <p className="android-banner__text">Critical alerts and live site data on your Android phone.</p>
      <Link
        to={ANDROID_PAGE_PATH}
        className="android-banner__button"
        onClick={() => setIsSidebarOpen?.(false)}
      >
        Download app
      </Link>
    </div>
  );
}

export default AndroidAppBanner;
