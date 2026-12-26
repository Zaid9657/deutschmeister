import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

/**
 * Shared action control, the twin of `.c4-button` on the static pages: a pill, weight 800, 16 px, flat, with a
 * transform-only press. A visitor who goes from the course page into the app meets the same button.
 */

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-pill min-h-11 font-extrabold leading-tight ' +
  'transition-transform duration-feedback ease-out-strong select-none ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:translate-y-0';

const PRESS = 'active:translate-y-px';

const VARIANTS = {
  coral: `border border-transparent bg-coral-accessible text-white hover:brightness-105 ${PRESS}`,
  primary: `border border-transparent bg-siegel text-white hover:bg-siegel-lift ${PRESS}`,
  secondary: `border border-rule bg-white text-ink hover:border-siegel hover:text-siegel-deep ${PRESS}`,
  ghost: 'text-graphite hover:bg-siegel-wash hover:text-siegel-deep',
  celebrate: `bg-siegel text-white hover:brightness-105 ${PRESS}`,
  // "Die Linie" keys (design-tokens.js, the section at the end). Since the v4
  // türkis palette `linie` and `primary` are the same colour family (one action
  // colour again); `ink` stays for the rare dark key.
  ink: `bg-ink text-white hover:bg-graphite ${PRESS}`,
  linie: `bg-linie text-linie-ink hover:bg-linie-deep ${PRESS}`,
  // The secondary key on a nacht ground (Layout.astro `dm-key-ghost-nacht`):
  // an outline, flat like `ghost`, whose rule lights up in the line's yellow.
  ghostNacht: 'border-[1.5px] border-nacht-rule bg-transparent text-nacht-text hover:border-linie',
};

// Another shape is swapped IN the base string rather than appended as a class: two radius utilities on one
// element are decided by their order in the emitted CSS, never by their order in className. For the same
// reason the padding and the type size live in SIZES only, never in BASE.
const SHAPES = { circle: 'rounded-full', clay: 'rounded-xl', pill: 'rounded-pill' };

const SIZES = {
  sm: 'px-4 py-2 text-[0.875rem]',
  md: 'px-5 py-2.5 text-base',
  lg: 'px-7 py-3.5 text-base',
};

const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', shape = 'pill', shimmer: _shimmer, to, href, type = 'button', className = '', children, ...rest },
  ref,
) {
  // `shimmer` marks the one main action of a screen. It used to draw a gloss that swept over the button; the
  // static pages never had it and it is gone (2026-12-26). The prop stays accepted, and must not reach the DOM.
  const classes = [
    BASE.replace('rounded-pill', SHAPES[shape] ?? SHAPES.pill),
    VARIANTS[variant] ?? VARIANTS.primary,
    SIZES[size] ?? SIZES.md,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // A link cannot be disabled: `disabled` on an <a> is ignored, so the "disabled" Continue on the
  // course home stayed clickable and looked enabled (the disabled: styles never matched). While a
  // `to` is disabled it renders as a disabled <button> — same look, really inert.
  if (to && rest.disabled) {
    return (
      <button ref={ref} type="button" className={classes} {...rest}>
        {children}
      </button>
    );
  }

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a ref={ref} href={href} className={classes} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <button ref={ref} type={type} className={classes} {...rest}>
      {children}
    </button>
  );
});

export default Button;
