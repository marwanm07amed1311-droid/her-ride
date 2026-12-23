const paths = {
  home: (
    <>
      <path d="M3 10.6 12 3.2l9 7.4" />
      <path d="M5.4 9.4V20.8h13.2V9.4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </>
  ),
  heart: (
    <path d="M12 20.2s-7.6-4.4-7.6-9.4A4.3 4.3 0 0 1 12 7.9a4.3 4.3 0 0 1 7.6 2.9c0 5-7.6 9.4-7.6 9.4Z" />
  ),
  heartFilled: (
    <path
      d="M12 20.2s-7.6-4.4-7.6-9.4A4.3 4.3 0 0 1 12 7.9a4.3 4.3 0 0 1 7.6 2.9c0 5-7.6 9.4-7.6 9.4Z"
      fill="currentColor"
    />
  ),
  user: (
    <>
      <circle cx="12" cy="8.2" r="3.7" />
      <path d="M4.8 20.4c1.2-3.6 3.9-5.4 7.2-5.4s6 1.8 7.2 5.4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s6.4-5.6 6.4-10.4A6.4 6.4 0 0 0 5.6 10.6C5.6 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.4" r="2.3" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V4.2" />
      <path d="M6 4.8h11.6l-2 4 2 4H6" />
    </>
  ),
  car: (
    <>
      <path d="M4 16.4v2.2a.9.9 0 0 0 .9.9h1.4a.9.9 0 0 0 .9-.9v-2.2" />
      <path d="M16.8 16.4v2.2a.9.9 0 0 0 .9.9h1.4a.9.9 0 0 0 .9-.9v-2.2" />
      <path d="M3.6 16.4v-3.6c0-.6.3-1.1.8-1.3l1.3-4a2 2 0 0 1 1.9-1.3h8.8a2 2 0 0 1 1.9 1.3l1.3 4c.5.2.8.7.8 1.3v3.6" />
      <path d="M3.6 12.8h16.8" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M4.6 12h14.8" />
      <path d="m13.6 6.2 5.8 5.8-5.8 5.8" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.6" />
      <path d="m16 16 4.2 4.2" />
    </>
  ),
  x: (
    <>
      <path d="m6.4 6.4 11.2 11.2" />
      <path d="m17.6 6.4-11.2 11.2" />
    </>
  ),
  check: <path d="m4.8 12.6 4.6 4.6 9.8-10.4" />,
  dot: <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />,
  bell: (
    <>
      <path d="M6.6 9.6a5.4 5.4 0 0 1 10.8 0c0 4 1.4 5.6 1.4 5.6H5.2s1.4-1.6 1.4-5.6Z" />
      <path d="M10 18.4a2.1 2.1 0 0 0 4 0" />
    </>
  ),
  logout: (
    <>
      <path d="M14.6 4.6H6.4a1.6 1.6 0 0 0-1.6 1.6v11.6a1.6 1.6 0 0 0 1.6 1.6h8.2" />
      <path d="M15.4 12h5" />
      <path d="m17.6 8.8 3.2 3.2-3.2 3.2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.2 5 6v5.4c0 4.4 3 7.6 7 9.4 4-1.8 7-5 7-9.4V6l-7-2.8Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </>
  ),
  mail: (
    <>
      <rect x="3.2" y="5.4" width="17.6" height="13.2" rx="2.6" />
      <path d="m4.4 7.6 7.6 5.4 7.6-5.4" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12s3.4-6.2 9.2-6.2S21.2 12 21.2 12s-3.4 6.2-9.2 6.2S2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M4.4 8.4C3.3 9.7 2.8 12 2.8 12s3.4 6.2 9.2 6.2c1.4 0 2.7-.4 3.8-1" />
      <path d="M9.4 6.2A8.9 8.9 0 0 1 12 5.8c5.8 0 9.2 6.2 9.2 6.2s-.9 1.6-2.4 3" />
      <path d="m4.4 4.4 15.2 15.2" />
    </>
  ),
  clockSmall: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.6V12l3 1.9" />
    </>
  ),
  route: (
    <>
      <circle cx="6.4" cy="6.4" r="2.4" />
      <circle cx="17.6" cy="17.6" r="2.4" />
      <path d="M8.8 6.4h4.6a3.6 3.6 0 0 1 0 7.2h-2.8a3.6 3.6 0 0 0 0 7.2h4.6" />
    </>
  )
};

export function Icon({ name, size = 20, filled = false, style, className }) {
  const key = filled && name === 'heart' ? 'heartFilled' : name;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {paths[key] || null}
    </svg>
  );
}

export function Logo({ size = 40 }) {
  return (
    <div className="logo" style={{ width: size, height: size }}>
      <svg viewBox="0 0 32 32" width={size * 0.62} height={size * 0.62} aria-hidden="true">
        <path
          d="M16 3.4c-5.1 0-9.2 4-9.2 9.1 0 6.6 9.2 16.1 9.2 16.1s9.2-9.5 9.2-16.1c0-5.1-4.1-9.1-9.2-9.1Z"
          fill="#fff"
        />
        <circle cx="16" cy="12.4" r="4.6" fill="#C2145C" />
        <path d="M11.4 12.4h9.2" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function CarGlyph({ size = 34 }) {
  return (
    <svg viewBox="0 0 48 32" width={size} height={size * 0.72} aria-hidden="true">
      <path
        d="M4 22v-4.4c0-1 .6-1.9 1.6-2.3l2.2-6.2A3.6 3.6 0 0 1 11.2 7h14.4a3.6 3.6 0 0 1 3.4 2.1l2.2 6.2c1 .4 1.6 1.3 1.6 2.3V22"
        fill="#F8CBDD"
        stroke="#C2145C"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M4 17.6h28.8" stroke="#C2145C" strokeWidth="2" strokeLinecap="round" />
      <path d="M11.2 12.4h13.6" stroke="#C2145C" strokeWidth="2" strokeLinecap="round" />
      <circle cx="10.4" cy="22.4" r="2.6" fill="#C2145C" />
      <circle cx="26.4" cy="22.4" r="2.6" fill="#C2145C" />
    </svg>
  );
}
