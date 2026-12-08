// Iconițe SVG simple, desenate cu aceeași grosime de linie, folosite în locul simbolurilor text
const Svg = ({ size = 20, children, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
    {children}
  </svg>
);

// avion văzut de sus, cu botul spre dreapta
export const PlaneIcon = (p) => (
  <Svg {...p}>
    <path d="M21 12c0-.8-.7-1.4-1.5-1.4H14L9.5 3H7.6l2.2 7.6H5.4L3.8 8.2H2.4l1 3.8-1 3.8h1.4l1.6-2.4h4.4L7.6 21h1.9l4.5-7.6h5.5c.8 0 1.5-.6 1.5-1.4z" />
  </Svg>
);

export const SwapIcon = (p) => (
  <Svg {...p}>
    <path d="M7 4 3 8l4 4" /><path d="M3 8h14" /><path d="m17 20 4-4-4-4" /><path d="M21 16H7" />
  </Svg>
);

export const MenuIcon = (p) => (
  <Svg {...p}><path d="M4 7h16M4 12h16M4 17h16" /></Svg>
);

export const CloseIcon = (p) => (
  <Svg {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>
);

export const CheckIcon = (p) => (
  <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>
);
