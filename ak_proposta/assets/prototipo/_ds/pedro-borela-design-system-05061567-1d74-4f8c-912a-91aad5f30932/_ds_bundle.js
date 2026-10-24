/* @ds-bundle: {"format":4,"namespace":"PedroBorelaDesignSystem_050615","components":[{"name":"CpButton","sourcePath":"components/campanha/CpButton.jsx"},{"name":"CpMaterialCard","sourcePath":"components/campanha/CpMaterialCard.jsx"},{"name":"CpNavLink","sourcePath":"components/campanha/CpNavLink.jsx"},{"name":"CpProposalCard","sourcePath":"components/campanha/CpProposalCard.jsx"},{"name":"CpSectionHeading","sourcePath":"components/campanha/CpSectionHeading.jsx"},{"name":"CpSocialLink","sourcePath":"components/campanha/CpSocialLink.jsx"},{"name":"FeButton","sourcePath":"components/flori/FeButton.jsx"},{"name":"FeField","sourcePath":"components/flori/FeField.jsx"},{"name":"FeModal","sourcePath":"components/flori/FeModal.jsx"},{"name":"FeOrderCard","sourcePath":"components/flori/FeOrderCard.jsx"},{"name":"FeProductCard","sourcePath":"components/flori/FeProductCard.jsx"},{"name":"FeSectionCard","sourcePath":"components/flori/FeSectionCard.jsx"},{"name":"FeStatusBadge","sourcePath":"components/flori/FeStatusBadge.jsx"},{"name":"FeTimeline","sourcePath":"components/flori/FeTimeline.jsx"},{"name":"FeToast","sourcePath":"components/flori/FeToast.jsx"},{"name":"GsAnimatedTitle","sourcePath":"components/gsap/GsAnimatedTitle.jsx"},{"name":"GsAudioIndicator","sourcePath":"components/gsap/GsAudioIndicator.jsx"},{"name":"GsBentoCard","sourcePath":"components/gsap/GsBentoCard.jsx"},{"name":"GsBentoTilt","sourcePath":"components/gsap/GsBentoTilt.jsx"},{"name":"GsButton","sourcePath":"components/gsap/GsButton.jsx"},{"name":"GsLoader","sourcePath":"components/gsap/GsLoader.jsx"},{"name":"GsNavLink","sourcePath":"components/gsap/GsNavLink.jsx"},{"name":"MlButton","sourcePath":"components/mindloop/MlButton.jsx"},{"name":"MlEmailCapture","sourcePath":"components/mindloop/MlEmailCapture.jsx"},{"name":"MlEyebrow","sourcePath":"components/mindloop/MlEyebrow.jsx"},{"name":"MlGlass","sourcePath":"components/mindloop/MlGlass.jsx"},{"name":"MlLogo","sourcePath":"components/mindloop/MlLogo.jsx"},{"name":"PfArrowButton","sourcePath":"components/portfolio/PfArrowButton.jsx"},{"name":"PfButton","sourcePath":"components/portfolio/PfButton.jsx"},{"name":"PfField","sourcePath":"components/portfolio/PfField.jsx"},{"name":"PfFieldButton","sourcePath":"components/portfolio/PfFieldButton.jsx"},{"name":"PfGridCard","sourcePath":"components/portfolio/PfGridCard.jsx"},{"name":"PfSocialIcon","sourcePath":"components/portfolio/PfSocialIcon.jsx"},{"name":"PfTechLogo","sourcePath":"components/portfolio/PfTechLogo.jsx"}],"sourceHashes":{"components/campanha/CpButton.jsx":"c26a21ce63c5","components/campanha/CpMaterialCard.jsx":"0305fe313554","components/campanha/CpNavLink.jsx":"ea5f4f7e2daa","components/campanha/CpProposalCard.jsx":"bc5863e32d40","components/campanha/CpSectionHeading.jsx":"4c7f393c6e48","components/campanha/CpSocialLink.jsx":"2e3425cda0b4","components/flori/FeButton.jsx":"6ebc993590b2","components/flori/FeField.jsx":"52a7a84688a4","components/flori/FeModal.jsx":"cb10736511e4","components/flori/FeOrderCard.jsx":"f18e6f1c0284","components/flori/FeProductCard.jsx":"d65186bb88a1","components/flori/FeSectionCard.jsx":"57a4e248e53a","components/flori/FeStatusBadge.jsx":"aaf8345769c2","components/flori/FeTimeline.jsx":"118e4cb273d4","components/flori/FeToast.jsx":"2b3922cb823c","components/gsap/GsAnimatedTitle.jsx":"293e42e038a9","components/gsap/GsAudioIndicator.jsx":"192d8b5c7ba1","components/gsap/GsBentoCard.jsx":"203657f0c390","components/gsap/GsBentoTilt.jsx":"4a9f2b85d186","components/gsap/GsButton.jsx":"6d3bb7231930","components/gsap/GsLoader.jsx":"48711026d6d6","components/gsap/GsNavLink.jsx":"08fd94d65668","components/mindloop/MlButton.jsx":"68233a149455","components/mindloop/MlEmailCapture.jsx":"8c60b92beea8","components/mindloop/MlEyebrow.jsx":"cab8e9c524c9","components/mindloop/MlGlass.jsx":"76b4dd9309bf","components/mindloop/MlLogo.jsx":"9c2b13be1962","components/portfolio/PfArrowButton.jsx":"4597f3872881","components/portfolio/PfButton.jsx":"73229ba5606c","components/portfolio/PfField.jsx":"5fae845434b5","components/portfolio/PfFieldButton.jsx":"d26fbcea61bb","components/portfolio/PfGridCard.jsx":"5112445e7bc9","components/portfolio/PfSocialIcon.jsx":"505fc0e45b04","components/portfolio/PfTechLogo.jsx":"c203f7e11ac0","ui_kits/_shared/lucide-icon.js":"b4426e8bf239","ui_kits/campanha/campanha-sections.jsx":"0f06d93f851f","ui_kits/flori-erp/erp-screens.jsx":"6a9141714fff","ui_kits/flori-shop/shop-vitrine.jsx":"99450819ad8f","ui_kits/gsap/gsap-sections.jsx":"820d5f75ff4f","ui_kits/mindloop/mindloop-sections.jsx":"4f07879f7cc1","ui_kits/portfolio/portfolio-sections.jsx":"d90c19e6d58f"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.PedroBorelaDesignSystem_050615 = window.PedroBorelaDesignSystem_050615 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/campanha/CpButton.jsx
try { (() => {
function CpButton({
  children,
  variant = 'yellow',
  icon,
  size = 'md',
  href,
  onClick,
  style
}) {
  const [h, setH] = React.useState(false);
  const V = {
    yellow: {
      background: 'var(--cp-yellow)',
      color: 'var(--cp-blue)',
      border: '2px solid transparent',
      boxShadow: h ? 'var(--cp-shadow-yellow)' : 'none',
      transform: h ? 'translateY(-2px)' : 'none'
    },
    green: {
      background: 'var(--cp-green)',
      color: '#fff',
      border: '2px solid transparent',
      boxShadow: h ? 'var(--cp-shadow-green)' : 'none',
      transform: h ? 'translateY(-2px)' : 'none'
    },
    outline: {
      background: h ? 'rgba(255,255,255,.1)' : 'transparent',
      color: '#fff',
      border: '2px solid ' + (h ? '#fff' : 'rgba(255,255,255,.7)')
    },
    card: {
      background: h ? 'var(--cp-blue)' : 'transparent',
      color: '#fff',
      border: '2px solid ' + (h ? 'var(--cp-blue)' : '#fff'),
      fontWeight: 700
    }
  }[variant];
  const pad = size === 'sm' ? '8px 20px' : '12px 28px';
  const Tag = href ? 'a' : 'button';
  return /*#__PURE__*/React.createElement(Tag, {
    href: href,
    onClick: onClick,
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 9999,
      padding: pad,
      fontFamily: 'var(--cp-font)',
      fontWeight: 800,
      fontSize: size === 'sm' ? 14 : 16,
      textDecoration: 'none',
      cursor: 'pointer',
      transition: 'transform .2s ease, box-shadow .2s ease, background .2s ease, border-color .2s ease',
      ...V,
      ...style
    }
  }, children, icon);
}
Object.assign(__ds_scope, { CpButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/campanha/CpButton.jsx", error: String((e && e.message) || e) }); }

// components/campanha/CpMaterialCard.jsx
try { (() => {
function CpMaterialCard({
  number,
  title,
  description,
  linkLabel = 'Baixar',
  icon,
  href = '#'
}) {
  const [h, setH] = React.useState(false);
  const acc = h ? 'var(--cp-blue)' : 'var(--cp-yellow)';
  return /*#__PURE__*/React.createElement("article", {
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      borderRadius: 16,
      border: '1px solid ' + (h ? 'var(--cp-yellow)' : 'rgba(255,255,255,.2)'),
      padding: 24,
      background: h ? 'var(--cp-yellow)' : 'var(--cp-blue)',
      color: h ? 'var(--cp-blue)' : '#fff',
      boxShadow: h ? 'var(--cp-shadow-material)' : 'none',
      transform: h ? 'translateY(-6px)' : 'none',
      transition: 'transform .25s ease, background .25s ease, border-color .25s ease, box-shadow .25s ease, color .25s ease',
      fontFamily: 'var(--cp-font)'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 30,
      fontWeight: 800,
      color: acc
    }
  }, number), /*#__PURE__*/React.createElement("h3", {
    style: {
      margin: '24px 0 0',
      fontSize: 20,
      fontWeight: 800
    }
  }, title), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '12px 0 0',
      minHeight: 64,
      fontSize: 14,
      lineHeight: 1.625,
      color: h ? 'var(--cp-blue)' : 'rgba(255,255,255,.72)'
    }
  }, description), /*#__PURE__*/React.createElement("a", {
    href: href,
    style: {
      marginTop: 24,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      fontWeight: 800,
      color: acc,
      textDecoration: 'none'
    }
  }, linkLabel, icon));
}
Object.assign(__ds_scope, { CpMaterialCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/campanha/CpMaterialCard.jsx", error: String((e && e.message) || e) }); }

// components/campanha/CpNavLink.jsx
try { (() => {
function CpNavLink({
  children,
  href = '#'
}) {
  const [h, setH] = React.useState(false);
  return /*#__PURE__*/React.createElement("a", {
    href: href,
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      position: 'relative',
      color: h ? 'var(--cp-yellow)' : '#fff',
      fontFamily: 'var(--cp-font)',
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: '.025em',
      textDecoration: 'none',
      transition: 'color .25s ease'
    }
  }, children, /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: '-0.55rem',
      height: 3,
      borderRadius: 999,
      background: 'var(--cp-yellow)',
      transform: h ? 'scaleX(1)' : 'scaleX(0)',
      transition: 'transform .25s ease'
    }
  }));
}
Object.assign(__ds_scope, { CpNavLink });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/campanha/CpNavLink.jsx", error: String((e && e.message) || e) }); }

// components/campanha/CpProposalCard.jsx
try { (() => {
const HEX = {
  blue: '#1443cb',
  green: '#00a551',
  yellow: '#ffc400'
};
function CpProposalCard({
  category,
  title,
  summary,
  color = 'blue',
  image,
  cta = 'Conhecer Mais Sobre',
  icon,
  onClick
}) {
  const c = HEX[color] || color;
  return /*#__PURE__*/React.createElement("article", {
    style: {
      position: 'relative',
      overflow: 'hidden',
      borderRadius: 16,
      backgroundColor: c,
      backgroundImage: 'linear-gradient(135deg, ' + c + 'e6 0%, ' + c + 'b3 100%)' + (image ? ", url('" + image + "')" : ''),
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      padding: 40,
      color: '#fff',
      boxShadow: 'var(--shadow-lg)',
      fontFamily: 'var(--cp-font)'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'relative',
      fontSize: 14,
      fontWeight: 800,
      letterSpacing: '.1em'
    }
  }, category), /*#__PURE__*/React.createElement("h3", {
    style: {
      position: 'relative',
      margin: '12px 0 0',
      fontSize: 36,
      fontWeight: 800,
      lineHeight: 1.1
    }
  }, title), /*#__PURE__*/React.createElement("p", {
    style: {
      position: 'relative',
      margin: '16px 0 0',
      maxWidth: 448,
      lineHeight: 1.625,
      color: 'rgba(255,255,255,.85)'
    }
  }, summary), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      marginTop: 32
    }
  }, /*#__PURE__*/React.createElement(CardBtn, {
    onClick: onClick,
    icon: icon
  }, cta)));
}
function CardBtn({
  children,
  icon,
  onClick
}) {
  const [h, setH] = React.useState(false);
  return /*#__PURE__*/React.createElement("button", {
    onClick: onClick,
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      borderRadius: 9999,
      border: '2px solid ' + (h ? 'var(--cp-blue)' : '#fff'),
      background: h ? 'var(--cp-blue)' : 'transparent',
      padding: '8px 20px',
      fontWeight: 700,
      color: '#fff',
      cursor: 'pointer',
      fontFamily: 'inherit',
      fontSize: 16,
      transition: 'all .15s'
    }
  }, children, icon);
}
Object.assign(__ds_scope, { CpProposalCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/campanha/CpProposalCard.jsx", error: String((e && e.message) || e) }); }

// components/campanha/CpSectionHeading.jsx
try { (() => {
function CpSectionHeading({
  eyebrow,
  title,
  tone = 'dark',
  children,
  style
}) {
  const light = tone === 'light';
  return /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: 'var(--cp-font)',
      ...style
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '0 0 12px',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      fontSize: 14,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 'var(--cp-tracking-eyebrow)',
      color: light ? 'var(--cp-yellow)' : 'var(--cp-ink)'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      height: 4,
      width: 32,
      background: light ? 'var(--cp-yellow)' : 'var(--cp-green)'
    }
  }), eyebrow), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: 0,
      fontSize: 48,
      lineHeight: 1.1,
      fontWeight: 800,
      color: light ? '#fff' : 'var(--cp-blue)'
    }
  }, title), children);
}
Object.assign(__ds_scope, { CpSectionHeading });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/campanha/CpSectionHeading.jsx", error: String((e && e.message) || e) }); }

// components/campanha/CpSocialLink.jsx
try { (() => {
function CpSocialLink({
  src,
  label,
  href = '#'
}) {
  const [h, setH] = React.useState(false);
  return /*#__PURE__*/React.createElement("a", {
    href: href,
    "aria-label": label,
    target: "_blank",
    rel: "noopener noreferrer",
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      display: 'inline-flex',
      height: 28,
      width: 28,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 999,
      background: h ? 'var(--cp-yellow)' : 'rgba(255,255,255,.12)',
      transform: h ? 'translateY(-2px)' : 'none',
      transition: 'transform .2s ease, background .2s ease'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: src,
    alt: "",
    style: {
      height: 16,
      width: 16,
      objectFit: 'contain',
      filter: h ? 'brightness(0)' : 'brightness(0) invert(1)',
      transition: 'filter .2s ease'
    }
  }));
}
Object.assign(__ds_scope, { CpSocialLink });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/campanha/CpSocialLink.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeButton.jsx
try { (() => {
function FeButton({
  children,
  variant = 'primary',
  square = false,
  disabled = false,
  icon,
  onClick,
  type = 'button',
  style
}) {
  const [h, setH] = React.useState(false);
  const primary = variant === 'primary';
  return /*#__PURE__*/React.createElement("button", {
    type: type,
    disabled: disabled,
    onClick: onClick,
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      padding: '8px 16px',
      borderRadius: square ? 0 : 8,
      fontSize: 14,
      fontWeight: 500,
      fontFamily: 'inherit',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? .5 : 1,
      transition: 'all 150ms cubic-bezier(.4,0,.2,1)',
      background: primary ? h && !disabled ? 'var(--fe-green-800)' : 'var(--fe-green-900)' : h ? 'var(--fe-gray-50)' : '#fff',
      color: primary ? '#fff' : 'var(--fe-gray-700)',
      border: primary ? '1px solid transparent' : '1px solid var(--fe-gray-300)',
      ...style
    }
  }, icon, children);
}
Object.assign(__ds_scope, { FeButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeButton.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeField.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function FeField({
  label,
  as = 'input',
  square = false,
  options = [],
  children,
  ...rest
}) {
  const [f, setF] = React.useState(false);
  const Tag = as;
  const st = {
    width: '100%',
    boxSizing: 'border-box',
    borderRadius: square ? 0 : 8,
    border: '1px solid ' + (f ? 'transparent' : 'var(--fe-gray-300)'),
    padding: '8px 12px',
    fontSize: 14,
    fontFamily: 'inherit',
    background: '#fff',
    color: 'var(--fe-gray-800)',
    outline: 'none',
    boxShadow: f ? '0 0 0 2px var(--fe-green-700)' : 'none',
    transition: 'all 150ms',
    resize: as === 'textarea' ? 'none' : undefined
  };
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: 'block'
    }
  }, label && /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'block',
      fontSize: 14,
      fontWeight: 500,
      color: 'var(--fe-gray-700)',
      marginBottom: 4
    }
  }, label), /*#__PURE__*/React.createElement(Tag, _extends({}, rest, {
    onFocus: () => setF(true),
    onBlur: () => setF(false),
    style: st
  }), as === 'select' ? children || options.map(o => /*#__PURE__*/React.createElement("option", {
    key: o,
    value: o
  }, o)) : undefined));
}
Object.assign(__ds_scope, { FeField });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeField.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeModal.jsx
try { (() => {
const W = {
  sm: 384,
  md: 448,
  lg: 512,
  xl: 576,
  '2xl': 672,
  '3xl': 768
};
function FeModal({
  open = true,
  onClose,
  title,
  size = 'md',
  contained = false,
  children
}) {
  React.useEffect(() => {
    if (!open) return;
    const h = e => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: contained ? 'absolute' : 'fixed',
      inset: 0,
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-label": "Fechar",
    onClick: onClose,
    style: {
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,.5)',
      border: 'none',
      cursor: 'default'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      background: '#fff',
      borderRadius: 12,
      boxShadow: 'var(--shadow-xl)',
      width: '100%',
      maxWidth: W[size] || W.md,
      margin: '0 16px',
      padding: 24
    }
  }, title && /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: 18,
      fontWeight: 600,
      color: 'var(--fe-gray-800)',
      margin: '0 0 16px'
    }
  }, title), children));
}
Object.assign(__ds_scope, { FeModal });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeModal.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeProductCard.jsx
try { (() => {
function FeProductCard({
  name,
  price,
  originalPrice,
  image,
  badge,
  badgeSubtext,
  entrega = 'amanhã',
  onClick
}) {
  const [h, setH] = React.useState(false);
  return /*#__PURE__*/React.createElement("div", {
    onClick: onClick,
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      display: 'block',
      cursor: 'pointer',
      fontFamily: 'var(--fe-font-shop-body)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      marginBottom: 12,
      aspectRatio: '6 / 7',
      overflow: 'hidden',
      background: 'var(--fe-ivory-2)',
      border: '1px solid rgba(229,231,235,.6)'
    }
  }, image && /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: name,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      transition: 'transform 500ms',
      transform: h ? 'scale(1.05)' : 'none'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: h ? 'rgba(0,0,0,.05)' : 'transparent',
      transition: 'background 300ms'
    }
  }), badge && /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: 8,
      left: 8,
      zIndex: 10,
      display: 'flex',
      flexDirection: 'column',
      background: 'rgba(255,255,255,.95)',
      border: '1px solid rgba(229,231,235,.8)',
      padding: '6px 10px',
      lineHeight: 1.25
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 800,
      textTransform: 'uppercase',
      color: 'var(--fe-gray-900)'
    }
  }, badge), badgeSubtext && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      fontWeight: 600,
      color: 'var(--fe-gray-600)'
    }
  }, badgeSubtext)), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      bottom: 8,
      left: 8,
      right: 8,
      zIndex: 10,
      background: 'rgba(255,255,255,.95)',
      border: '1px solid var(--fe-gray-100)',
      padding: '4px 8px',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: 'var(--fe-gray-600)',
      fontWeight: 500
    }
  }, "Dispon\xEDvel para entrega ", /*#__PURE__*/React.createElement("strong", {
    style: {
      fontWeight: 800,
      color: 'var(--fe-gray-900)'
    }
  }, entrega)))), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '0 4px'
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      margin: '0 0 4px',
      fontSize: 14,
      fontWeight: 800,
      letterSpacing: '.05em',
      textTransform: 'uppercase',
      color: 'var(--fe-gray-900)',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      fontFamily: 'var(--fe-font-shop-body)'
    }
  }, name), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 12,
      color: 'var(--fe-gray-600)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'var(--fe-gray-500)'
    }
  }, "a partir de"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 800,
      color: 'var(--fe-gray-900)'
    }
  }, price), originalPrice && /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600,
      color: 'var(--fe-sale)',
      textDecoration: 'line-through'
    }
  }, originalPrice))));
}
Object.assign(__ds_scope, { FeProductCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeProductCard.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeSectionCard.jsx
try { (() => {
function FeSectionCard({
  title,
  children,
  square = false,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#fff',
      borderRadius: square ? 0 : 12,
      boxShadow: 'var(--shadow-sm)',
      border: '1px solid var(--fe-gray-100)',
      padding: 20,
      marginBottom: 16,
      ...style
    }
  }, title && /*#__PURE__*/React.createElement("h3", {
    style: {
      fontSize: 16,
      fontWeight: 600,
      color: 'var(--fe-green-900)',
      margin: '0 0 16px',
      paddingBottom: 8,
      borderBottom: '1px solid var(--fe-gray-100)'
    }
  }, title), children);
}
Object.assign(__ds_scope, { FeSectionCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeSectionCard.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeStatusBadge.jsx
try { (() => {
const MAP = {
  pendente: ['Pendente', 'pendente'],
  em_preparo: ['Em preparo', 'preparo'],
  pronto: ['Pronto', 'pronto'],
  saiu_entrega: ['Saiu p/ entrega', 'saiu'],
  entregue: ['Entregue', 'entregue'],
  retirado: ['Retirado', 'entregue'],
  vendido: ['Vendido', 'vendido'],
  cancelado: ['Cancelado', 'cancelado']
};
function FeStatusBadge({
  status = 'pendente'
}) {
  const [label, k] = MAP[status] || MAP.pendente;
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 9999,
      fontSize: 12,
      fontWeight: 500,
      lineHeight: '16px',
      background: 'var(--fe-st-' + k + '-bg)',
      color: 'var(--fe-st-' + k + '-fg)'
    }
  }, label);
}
Object.assign(__ds_scope, { FeStatusBadge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeStatusBadge.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeOrderCard.jsx
try { (() => {
const pill = (bg, fg, extra) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '2px 6px',
  borderRadius: 9999,
  background: bg,
  color: fg,
  fontWeight: 600,
  ...extra
});
function FeOrderCard({
  codigo,
  cliente,
  telefone,
  status = 'pendente',
  valor,
  tipo = 'entrega',
  data,
  impresso = false,
  vendedor,
  pago,
  atrasado = false,
  hoje = false,
  criadoEm,
  onClick
}) {
  const [h, setH] = React.useState(false);
  return /*#__PURE__*/React.createElement("div", {
    onClick: onClick,
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      borderRadius: 12,
      border: '1px solid ' + (atrasado ? '#FCA5A5' : 'var(--fe-gray-100)'),
      background: atrasado ? '#FEF2F2' : '#fff',
      boxShadow: h ? 'var(--shadow-md)' : 'var(--shadow-sm)',
      transition: 'box-shadow 150ms',
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fontWeight: 600,
      color: 'var(--fe-green-900)',
      fontSize: 14
    }
  }, codigo), atrasado && /*#__PURE__*/React.createElement("span", {
    style: pill('#FEE2E2', '#B91C1C', {
      fontSize: 12
    })
  }, "Atrasado"), hoje && /*#__PURE__*/React.createElement("span", {
    style: pill('#FEF3C7', '#B45309', {
      fontSize: 12
    })
  }, "Hoje")), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '2px 0 0',
      color: 'var(--fe-gray-800)',
      fontWeight: 500
    }
  }, cliente), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '2px 0 0',
      color: 'var(--fe-gray-400)',
      fontSize: 12
    }
  }, telefone)), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'right',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.FeStatusBadge, {
    status: status
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '4px 0 0',
      color: 'var(--fe-green-900)',
      fontWeight: 600
    }
  }, valor), pago && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '4px 0 0',
      fontSize: 9,
      fontWeight: 900,
      textTransform: 'uppercase',
      letterSpacing: '.05em',
      color: 'var(--fe-emerald-600)'
    }
  }, "\u2713 Pago"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 8,
      marginTop: 12,
      fontSize: 12,
      color: 'var(--fe-gray-500)'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      textTransform: 'uppercase',
      letterSpacing: '.025em'
    }
  }, tipo), data && /*#__PURE__*/React.createElement("span", null, data), tipo !== 'balcao' && (impresso ? /*#__PURE__*/React.createElement("span", {
    style: pill('#DCFCE7', '#15803D')
  }, "Impresso") : /*#__PURE__*/React.createElement("span", {
    style: pill('#FFEDD5', '#C2410C')
  }, "N\xE3o impresso")), vendedor && /*#__PURE__*/React.createElement("span", {
    style: pill('#E0F2FE', '#075985', {
      fontWeight: 500,
      border: '1px solid #BAE6FD'
    })
  }, vendedor), criadoEm && /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: 'auto'
    }
  }, criadoEm))));
}
Object.assign(__ds_scope, { FeOrderCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeOrderCard.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeTimeline.jsx
try { (() => {
function FeTimeline({
  steps = ['Recebido', 'Em Preparo', 'Pronto', 'Saiu para entrega', 'Entregue'],
  current = 0
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0
    }
  }, /*#__PURE__*/React.createElement("style", null, '@keyframes fe-pulse{0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,.4)}70%{box-shadow:0 0 0 8px rgba(34,197,94,0)}}'), steps.map((s, i) => {
    const done = i < current,
      now = i === current;
    return /*#__PURE__*/React.createElement("div", {
      key: s,
      style: {
        display: 'flex',
        gap: 12,
        alignItems: 'stretch'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 24,
        height: 24,
        boxSizing: 'border-box',
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 12,
        fontWeight: 700,
        background: done ? 'var(--fe-emerald-600)' : '#fff',
        color: '#fff',
        border: done ? 'none' : now ? '2px solid var(--fe-emerald-600)' : '2px solid #E2E8F0',
        animation: now ? 'fe-pulse 2s infinite' : 'none'
      }
    }, done ? '✓' : ''), i < steps.length - 1 && /*#__PURE__*/React.createElement("div", {
      style: {
        width: 2,
        flex: 1,
        minHeight: 20,
        background: done ? 'var(--fe-emerald-600)' : '#E2E8F0'
      }
    })), /*#__PURE__*/React.createElement("p", {
      style: {
        margin: '2px 0 16px',
        fontSize: 14,
        fontWeight: now ? 700 : 500,
        color: done || now ? 'var(--fe-gray-800)' : 'var(--fe-gray-400)'
      }
    }, s));
  }));
}
Object.assign(__ds_scope, { FeTimeline });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeTimeline.jsx", error: String((e && e.message) || e) }); }

// components/flori/FeToast.jsx
try { (() => {
const BG = {
  success: 'var(--fe-toast-success)',
  error: 'var(--fe-toast-error)',
  warning: 'var(--fe-toast-warning)'
};
const IC = {
  success: '✓',
  error: '✕',
  warning: '!'
};
function FeToast({
  type = 'success',
  message,
  onClose
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: 12,
      padding: '12px 16px',
      borderRadius: 12,
      boxShadow: 'var(--shadow-lg)',
      fontSize: 14,
      fontWeight: 500,
      maxWidth: 384,
      width: 'max-content',
      background: BG[type],
      color: '#fff'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      flexShrink: 0,
      width: 20,
      height: 20,
      borderRadius: 9999,
      background: 'rgba(255,255,255,.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 12,
      fontWeight: 700,
      marginTop: 2
    }
  }, IC[type]), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      lineHeight: 1.375
    }
  }, message), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      flexShrink: 0,
      opacity: .7,
      marginLeft: 4,
      background: 'none',
      border: 'none',
      color: 'inherit',
      cursor: 'pointer',
      fontSize: 14
    }
  }, "\u2715"));
}
Object.assign(__ds_scope, { FeToast });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/flori/FeToast.jsx", error: String((e && e.message) || e) }); }

// components/gsap/GsAnimatedTitle.jsx
try { (() => {
function GsAnimatedTitle({
  title,
  color = '#fff',
  fontSize = 96,
  align = 'center',
  play
}) {
  const ref = React.useRef(null);
  const [shown, setShown] = React.useState(false);
  React.useEffect(() => {
    if (play !== undefined) {
      setShown(!!play);
      return;
    }
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setShown(e.isIntersecting), {
      threshold: .2
    });
    io.observe(el);
    return () => io.disconnect();
  }, [play]);
  let n = 0;
  return /*#__PURE__*/React.createElement("div", {
    ref: ref,
    className: "gs-special",
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      textTransform: 'uppercase',
      lineHeight: .8,
      color,
      fontSize,
      fontFamily: 'var(--gs-font-display)',
      fontWeight: 900,
      textAlign: align
    }
  }, /*#__PURE__*/React.createElement("style", null, '.gs-special b{font-family:zentry;font-feature-settings:"ss01" on;font-weight:inherit}'), title.split('<br />').map((line, li) => /*#__PURE__*/React.createElement("div", {
    key: li,
    style: {
      display: 'flex',
      justifyContent: 'center',
      flexWrap: 'wrap',
      maxWidth: '100%',
      gap: 12,
      padding: '0 40px',
      perspective: 1000
    }
  }, line.trim().split(' ').map((w, wi) => {
    const d = n++ * 20;
    return /*#__PURE__*/React.createElement("span", {
      key: wi,
      dangerouslySetInnerHTML: {
        __html: w
      },
      style: {
        display: 'inline-block',
        opacity: shown ? 1 : 0,
        transform: shown ? 'translate3d(0,0,0) rotateY(0deg) rotateX(0deg)' : 'translate3d(10px,51px,-60px) rotateY(60deg) rotateX(-40deg)',
        transformOrigin: '50% 50% -150px',
        transition: 'opacity 500ms cubic-bezier(.45,0,.55,1) ' + d + 'ms, transform 500ms cubic-bezier(.45,0,.55,1) ' + d + 'ms',
        willChange: 'opacity, transform'
      }
    });
  }))));
}
Object.assign(__ds_scope, { GsAnimatedTitle });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/gsap/GsAnimatedTitle.jsx", error: String((e && e.message) || e) }); }

// components/gsap/GsAudioIndicator.jsx
try { (() => {
function GsAudioIndicator({
  active = false,
  onClick
}) {
  return /*#__PURE__*/React.createElement("button", {
    onClick: onClick,
    "aria-label": "\xC1udio",
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      height: 20,
      padding: 0
    }
  }, /*#__PURE__*/React.createElement("style", null, '@keyframes gs-ind{0%{height:4px;transform:translateY(0)}50%{height:16px;transform:translateY(-4px)}100%{height:4px;transform:translateY(0)}}'), [1, 2, 3, 4].map(b => /*#__PURE__*/React.createElement("div", {
    key: b,
    style: {
      height: 4,
      width: 1,
      borderRadius: 9999,
      background: '#fff',
      transition: 'all 200ms ease-in-out',
      animation: active ? 'gs-ind .5s ease infinite' : 'none',
      animationDelay: b * .1 + 's'
    }
  })));
}
Object.assign(__ds_scope, { GsAudioIndicator });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/gsap/GsAudioIndicator.jsx", error: String((e && e.message) || e) }); }

// components/gsap/GsBentoCard.jsx
try { (() => {
function GsBentoCard({
  title,
  description,
  image,
  video,
  background,
  titleColor = 'var(--gs-blue-50)',
  children
}) {
  const v = React.useRef(null);
  return /*#__PURE__*/React.createElement("div", {
    className: "gs-special",
    onMouseEnter: () => v.current && v.current.play(),
    onMouseLeave: () => {
      if (v.current) {
        v.current.pause();
        v.current.currentTime = 0;
      }
    },
    style: {
      position: 'relative',
      width: '100%',
      height: '100%',
      background: background || 'transparent'
    }
  }, /*#__PURE__*/React.createElement("style", null, '.gs-special b{font-family:zentry;font-feature-settings:"ss01" on;font-weight:inherit}'), video && /*#__PURE__*/React.createElement("video", {
    ref: v,
    src: video,
    loop: true,
    muted: true,
    playsInline: true,
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'cover'
    }
  }), !video && image && /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: "",
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'cover'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      zIndex: 10,
      display: 'flex',
      height: '100%',
      boxSizing: 'border-box',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: 20,
      color: titleColor
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: 0,
      textTransform: 'uppercase',
      fontSize: 60,
      lineHeight: 1,
      fontWeight: 900,
      fontFamily: 'var(--gs-font-display)'
    },
    dangerouslySetInnerHTML: {
      __html: title
    }
  }), description && /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 12,
      maxWidth: 256,
      fontSize: 16,
      fontFamily: 'var(--gs-font-body)'
    }
  }, description)), children));
}
Object.assign(__ds_scope, { GsBentoCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/gsap/GsBentoCard.jsx", error: String((e && e.message) || e) }); }

// components/gsap/GsBentoTilt.jsx
try { (() => {
function GsBentoTilt({
  children,
  bordered = true,
  style
}) {
  const ref = React.useRef(null);
  const [t, setT] = React.useState('');
  const move = e => {
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    setT('perspective(700px) rotateX(' + (y - .5) * 5 + 'deg) rotateY(' + (x - .5) * -5 + 'deg) scale3d(.97,.97,.97)');
  };
  return /*#__PURE__*/React.createElement("div", {
    ref: ref,
    onMouseMove: move,
    onMouseLeave: () => setT(''),
    style: {
      position: 'relative',
      overflow: 'hidden',
      borderRadius: 6,
      border: bordered ? 'var(--gs-border-hsla)' : 'none',
      transition: 'transform 300ms cubic-bezier(0,0,.2,1)',
      transform: t,
      ...style
    }
  }, children);
}
Object.assign(__ds_scope, { GsBentoTilt });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/gsap/GsBentoTilt.jsx", error: String((e && e.message) || e) }); }

// components/gsap/GsButton.jsx
try { (() => {
const TONES = {
  blue: 'var(--gs-blue-50)',
  yellow: 'var(--gs-yellow-300)',
  white: '#FFFFFF',
  violet: 'var(--gs-violet-300)'
};
function GsButton({
  title,
  leftIcon,
  rightIcon,
  tone = 'blue',
  onClick,
  style
}) {
  return /*#__PURE__*/React.createElement("button", {
    onClick: onClick,
    style: {
      position: 'relative',
      zIndex: 10,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      width: 'fit-content',
      cursor: 'pointer',
      overflow: 'hidden',
      borderRadius: 9999,
      padding: '12px 28px',
      color: '#000',
      background: TONES[tone] || tone,
      border: 'none',
      ...style
    }
  }, leftIcon, /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'relative',
      display: 'inline-flex',
      overflow: 'hidden',
      fontFamily: 'var(--gs-font-ui)',
      fontSize: 12,
      textTransform: 'uppercase'
    }
  }, title), rightIcon);
}
Object.assign(__ds_scope, { GsButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/gsap/GsButton.jsx", error: String((e && e.message) || e) }); }

// components/gsap/GsLoader.jsx
try { (() => {
const CSS = '@keyframes gs-spin{to{transform:rotate(360deg)}}@keyframes gs-w1{0%,100%{transform:translateY(0) scale(1);opacity:1}50%{transform:translateY(-66%) scale(.65);opacity:.8}}@keyframes gs-w2{0%,100%{transform:translateY(0) scale(1);opacity:1}50%{transform:translateY(66%) scale(.65);opacity:.8}}';
function GsLoader({
  size = 35,
  color = 'var(--gs-loader)',
  speed = .8
}) {
  const dot = (pos, after) => /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      height: '100%',
      width: '30%',
      ...pos
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      width: '100%',
      height: 0,
      paddingBottom: '100%',
      background: color,
      borderRadius: '50%',
      ...after
    }
  }));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      display: 'inline-block',
      width: size,
      height: size,
      animation: 'gs-spin ' + speed * 2.5 + 's infinite linear'
    }
  }, /*#__PURE__*/React.createElement("style", null, CSS), dot({
    bottom: '5%',
    left: 0,
    transform: 'rotate(60deg)',
    transformOrigin: '50% 85%'
  }, {
    bottom: 0,
    left: 0,
    animation: 'gs-w1 ' + speed + 's infinite ease-in-out',
    animationDelay: speed * -.3 + 's'
  }), dot({
    bottom: '5%',
    right: 0,
    transform: 'rotate(-60deg)',
    transformOrigin: '50% 85%'
  }, {
    bottom: 0,
    left: 0,
    animation: 'gs-w1 ' + speed + 's infinite ease-in-out',
    animationDelay: speed * -.15 + 's'
  }), dot({
    bottom: '-5%',
    left: 0,
    transform: 'translateX(116.666%)'
  }, {
    top: 0,
    left: 0,
    animation: 'gs-w2 ' + speed + 's infinite ease-in-out'
  }));
}
Object.assign(__ds_scope, { GsLoader });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/gsap/GsLoader.jsx", error: String((e && e.message) || e) }); }

// components/gsap/GsNavLink.jsx
try { (() => {
function GsNavLink({
  children,
  href = '#',
  dark = false
}) {
  const [h, setH] = React.useState(false);
  return /*#__PURE__*/React.createElement("a", {
    href: href,
    onMouseEnter: () => setH(true),
    onMouseLeave: () => setH(false),
    style: {
      position: 'relative',
      fontFamily: 'var(--gs-font-ui)',
      fontSize: 12,
      textTransform: 'uppercase',
      color: 'var(--gs-blue-50)',
      textDecoration: 'none',
      cursor: 'pointer'
    }
  }, children, /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'absolute',
      left: 0,
      bottom: -2,
      height: 2,
      width: '100%',
      background: dark ? 'var(--gs-neutral-800)' : '#fff',
      transformOrigin: h ? 'bottom left' : 'bottom right',
      transform: h ? 'scaleX(1)' : 'scaleX(0)',
      transition: 'transform 300ms cubic-bezier(.65,.05,.36,1)'
    }
  }));
}
Object.assign(__ds_scope, { GsNavLink });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/gsap/GsNavLink.jsx", error: String((e && e.message) || e) }); }

// components/mindloop/MlEyebrow.jsx
try { (() => {
function MlEyebrow({
  children
}) {
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'block',
      fontFamily: 'var(--ml-font-sans)',
      fontSize: 12,
      letterSpacing: 3,
      textTransform: 'uppercase',
      color: 'var(--ml-muted-foreground)',
      marginBottom: 16
    }
  }, children);
}
Object.assign(__ds_scope, { MlEyebrow });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/mindloop/MlEyebrow.jsx", error: String((e && e.message) || e) }); }

// components/mindloop/MlGlass.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function MlGlass({
  children,
  radius = 9999,
  padding = 0,
  style,
  as = 'div',
  ...rest
}) {
  const Tag = as;
  return /*#__PURE__*/React.createElement(Tag, _extends({}, rest, {
    style: {
      position: 'relative',
      overflow: 'hidden',
      background: 'var(--ml-glass-bg)',
      backgroundBlendMode: 'luminosity',
      backdropFilter: 'blur(4px)',
      WebkitBackdropFilter: 'blur(4px)',
      border: 'none',
      boxShadow: 'var(--ml-glass-inset)',
      borderRadius: radius,
      padding,
      ...style
    }
  }), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      borderRadius: 'inherit',
      padding: 1.4,
      background: 'var(--ml-glass-rim)',
      WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
      WebkitMaskComposite: 'xor',
      mask: 'linear-gradient(#fff 0 0) content-box exclude, linear-gradient(#fff 0 0)',
      pointerEvents: 'none'
    }
  }), children);
}
Object.assign(__ds_scope, { MlGlass });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/mindloop/MlGlass.jsx", error: String((e && e.message) || e) }); }

// components/mindloop/MlButton.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function MlButton({
  children,
  variant = 'solid',
  shape = 'rounded',
  onClick,
  style
}) {
  const [h, setH] = React.useState(false);
  const [p, setP] = React.useState(false);
  const pill = shape === 'pill';
  const base = {
    fontFamily: 'var(--ml-font-sans)',
    fontWeight: 500,
    fontSize: 16,
    cursor: 'pointer',
    border: 'none',
    borderRadius: pill ? 9999 : 8,
    padding: pill ? '12px 32px' : '14px 32px',
    transition: 'transform 150ms cubic-bezier(.4,0,.2,1)',
    transform: p ? 'scale(.95)' : h ? 'scale(1.05)' : 'none',
    ...style
  };
  const ev = {
    onClick,
    onMouseEnter: () => setH(true),
    onMouseLeave: () => {
      setH(false);
      setP(false);
    },
    onMouseDown: () => setP(true),
    onMouseUp: () => setP(false)
  };
  if (variant === 'glass') return /*#__PURE__*/React.createElement(__ds_scope.MlGlass, _extends({
    as: "button",
    radius: base.borderRadius
  }, ev, {
    style: {
      ...base,
      color: 'var(--ml-foreground)'
    }
  }), children);
  return /*#__PURE__*/React.createElement("button", _extends({}, ev, {
    style: {
      ...base,
      background: 'var(--ml-foreground)',
      color: 'var(--ml-background)',
      boxShadow: pill ? 'var(--ml-glow-sm)' : 'var(--ml-glow-md)'
    }
  }), children);
}
Object.assign(__ds_scope, { MlButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/mindloop/MlButton.jsx", error: String((e && e.message) || e) }); }

// components/mindloop/MlEmailCapture.jsx
try { (() => {
function MlEmailCapture({
  placeholder = 'Endereço de e-mail',
  cta = 'INSCREVER-SE',
  onSubmit
}) {
  const [v, setV] = React.useState('');
  return /*#__PURE__*/React.createElement(__ds_scope.MlGlass, {
    radius: 9999,
    padding: 8,
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      width: '100%',
      boxSizing: 'border-box'
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "email",
    value: v,
    onChange: e => setV(e.target.value),
    placeholder: placeholder,
    style: {
      background: 'transparent',
      border: 'none',
      color: 'var(--ml-foreground)',
      padding: '8px 16px',
      width: '100%',
      outline: 'none',
      fontFamily: 'var(--ml-font-sans)',
      fontSize: 16
    }
  }), /*#__PURE__*/React.createElement(__ds_scope.MlButton, {
    shape: "pill",
    onClick: () => onSubmit && onSubmit(v),
    style: {
      flexShrink: 0,
      marginLeft: 8
    }
  }, cta));
}
Object.assign(__ds_scope, { MlEmailCapture });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/mindloop/MlEmailCapture.jsx", error: String((e && e.message) || e) }); }

// components/mindloop/MlLogo.jsx
try { (() => {
function MlLogo({
  size = 'md',
  withText = true
}) {
  const lg = size === 'lg';
  const o = lg ? 40 : 28,
    i = lg ? 20 : 12;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      color: 'var(--ml-foreground)',
      fontFamily: 'var(--ml-font-sans)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: o,
      height: o,
      boxSizing: 'border-box',
      borderRadius: 9999,
      border: '2px solid rgba(255,255,255,.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: i,
      height: i,
      boxSizing: 'border-box',
      borderRadius: 9999,
      border: '1px solid rgba(255,255,255,.6)'
    }
  })), withText && /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 700,
      fontSize: 18,
      letterSpacing: '-0.025em'
    }
  }, "Mindloop"));
}
Object.assign(__ds_scope, { MlLogo });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/mindloop/MlLogo.jsx", error: String((e && e.message) || e) }); }

// components/portfolio/PfArrowButton.jsx
try { (() => {
function PfArrowButton({
  iconSrc,
  label = 'seta',
  onClick
}) {
  const [p, setP] = React.useState(false);
  return /*#__PURE__*/React.createElement("button", {
    "aria-label": label,
    onClick: onClick,
    onMouseDown: () => setP(true),
    onMouseUp: () => setP(false),
    onMouseLeave: () => setP(false),
    style: {
      width: 40,
      height: 40,
      padding: 12,
      border: 'none',
      cursor: 'pointer',
      borderRadius: 9999,
      backgroundImage: 'var(--pf-gradient-arrow)',
      backgroundColor: 'transparent',
      transform: p ? 'scale(.95)' : 'none',
      transition: 'all 150ms',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: iconSrc,
    alt: label,
    style: {
      width: 16,
      height: 16
    }
  }));
}
Object.assign(__ds_scope, { PfArrowButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/portfolio/PfArrowButton.jsx", error: String((e && e.message) || e) }); }

// components/portfolio/PfButton.jsx
try { (() => {
function PfButton({
  children,
  beam = false,
  fullWidth = false,
  onClick,
  style
}) {
  const [p, setP] = React.useState(false);
  return /*#__PURE__*/React.createElement("button", {
    onClick: onClick,
    onMouseDown: () => setP(true),
    onMouseUp: () => setP(false),
    onMouseLeave: () => setP(false),
    style: {
      display: 'flex',
      gap: 16,
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      padding: 12,
      borderRadius: 6,
      background: 'var(--pf-black-300)',
      color: 'var(--pf-white)',
      border: 'none',
      fontFamily: 'var(--pf-font)',
      fontSize: 16,
      width: fullWidth ? '100%' : 'auto',
      transition: 'all 150ms cubic-bezier(.4,0,.2,1)',
      transform: p ? 'scale(.95)' : 'none',
      ...style
    }
  }, beam && /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'relative',
      display: 'flex',
      width: 12,
      height: 12
    }
  }, /*#__PURE__*/React.createElement("style", null, '@keyframes pf-ping{75%,100%{transform:scale(2);opacity:0}}'), /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'absolute',
      inset: 0,
      borderRadius: 9999,
      background: 'var(--pf-beam-ring)',
      opacity: .75,
      animation: 'pf-ping 1s cubic-bezier(0,0,.2,1) infinite'
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'relative',
      display: 'inline-flex',
      width: 12,
      height: 12,
      borderRadius: 9999,
      background: 'var(--pf-beam)'
    }
  })), children);
}
Object.assign(__ds_scope, { PfButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/portfolio/PfButton.jsx", error: String((e && e.message) || e) }); }

// components/portfolio/PfField.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function PfField({
  label,
  multiline = false,
  rows = 5,
  ...rest
}) {
  const Tag = multiline ? 'textarea' : 'input';
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      fontFamily: 'var(--pf-font)'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 18,
      color: 'var(--pf-white-600)'
    }
  }, label), /*#__PURE__*/React.createElement(Tag, _extends({
    rows: multiline ? rows : undefined
  }, rest, {
    style: {
      width: '100%',
      boxSizing: 'border-box',
      background: 'var(--pf-black-300)',
      padding: '8px 20px',
      minHeight: 56,
      borderRadius: 8,
      border: 'none',
      fontSize: 18,
      color: 'var(--pf-white-800)',
      fontFamily: 'inherit',
      boxShadow: '0 25px 50px -12px #0E0E10',
      outline: 'none',
      resize: 'vertical'
    }
  })));
}
Object.assign(__ds_scope, { PfField });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/portfolio/PfField.jsx", error: String((e && e.message) || e) }); }

// components/portfolio/PfFieldButton.jsx
try { (() => {
function PfFieldButton({
  children,
  iconSrc,
  disabled,
  onClick,
  type = 'submit'
}) {
  return /*#__PURE__*/React.createElement("button", {
    type: type,
    disabled: disabled,
    onClick: onClick,
    style: {
      background: 'var(--pf-black-500)',
      padding: '8px 20px',
      minHeight: 48,
      borderRadius: 8,
      border: 'none',
      boxShadow: '0 25px 50px -12px #0E0E10',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      fontSize: 18,
      color: 'var(--pf-white)',
      gap: 12,
      fontFamily: 'var(--pf-font)',
      cursor: 'pointer',
      opacity: disabled ? .6 : 1
    }
  }, children, iconSrc && /*#__PURE__*/React.createElement("img", {
    src: iconSrc,
    alt: "",
    style: {
      width: 10,
      height: 10,
      objectFit: 'contain',
      filter: 'invert(1) brightness(0)'
    }
  }));
}
Object.assign(__ds_scope, { PfFieldButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/portfolio/PfFieldButton.jsx", error: String((e && e.message) || e) }); }

// components/portfolio/PfGridCard.jsx
try { (() => {
function PfGridCard({
  image,
  imageHeight = 276,
  imageFit = 'contain',
  title,
  children,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      border: '1px solid var(--pf-black-300)',
      background: 'var(--pf-black-200)',
      borderRadius: 8,
      padding: 28,
      display: 'flex',
      flexDirection: 'column',
      gap: 20,
      fontFamily: 'var(--pf-font)',
      ...style
    }
  }, image && /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: "",
    style: {
      width: '100%',
      height: imageHeight,
      objectFit: imageFit
    }
  }), /*#__PURE__*/React.createElement("div", null, title && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '0 0 8px',
      fontSize: 20,
      fontWeight: 600,
      color: 'var(--pf-white)'
    }
  }, title), /*#__PURE__*/React.createElement("div", {
    style: {
      color: '#AFB0B6',
      fontSize: 16,
      lineHeight: 1.5
    }
  }, children)));
}
Object.assign(__ds_scope, { PfGridCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/portfolio/PfGridCard.jsx", error: String((e && e.message) || e) }); }

// components/portfolio/PfSocialIcon.jsx
try { (() => {
function PfSocialIcon({
  src,
  label,
  href = '#'
}) {
  return /*#__PURE__*/React.createElement("a", {
    href: href,
    "aria-label": label,
    target: "_blank",
    rel: "noreferrer",
    style: {
      width: 48,
      height: 48,
      borderRadius: 9999,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      background: 'var(--pf-black-300)',
      border: '1px solid var(--pf-black-200)'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: src,
    alt: label,
    style: {
      width: '50%',
      height: '50%'
    }
  }));
}
Object.assign(__ds_scope, { PfSocialIcon });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/portfolio/PfSocialIcon.jsx", error: String((e && e.message) || e) }); }

// components/portfolio/PfTechLogo.jsx
try { (() => {
function PfTechLogo({
  src,
  alt = ''
}) {
  return /*#__PURE__*/React.createElement("div", {
    title: alt,
    style: {
      width: 40,
      height: 40,
      boxSizing: 'border-box',
      borderRadius: 6,
      padding: 8,
      background: 'rgba(245,245,245,.1)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: src,
    alt: alt,
    style: {
      maxWidth: '100%',
      maxHeight: '100%'
    }
  }));
}
Object.assign(__ds_scope, { PfTechLogo });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/portfolio/PfTechLogo.jsx", error: String((e && e.message) || e) }); }

// ui_kits/_shared/lucide-icon.js
try { (() => {
// Renders a Lucide icon (UMD global) inside a React-owned span without React touching the SVG.
(function () {
  function pascal(n) {
    return n.split('-').map(function (s) {
      return s[0].toUpperCase() + s.slice(1);
    }).join('');
  }
  window.LIcon = function LIcon(p) {
    var size = p.size || 16;
    return React.createElement('span', {
      style: Object.assign({
        display: 'inline-flex',
        width: size,
        height: size,
        flexShrink: 0
      }, p.style || {}),
      ref: function (el) {
        if (!el || !window.lucide) return;
        var k = el.getAttribute('data-i');
        if (k === p.name) return;
        el.innerHTML = '';
        var ic = lucide.icons[pascal(p.name)];
        if (!ic) return;
        var svg = lucide.createElement(ic);
        svg.setAttribute('width', size);
        svg.setAttribute('height', size);
        if (p.strokeWidth) svg.setAttribute('stroke-width', p.strokeWidth);
        el.appendChild(svg);
        el.setAttribute('data-i', p.name);
      }
    });
  };
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/_shared/lucide-icon.js", error: String((e && e.message) || e) }); }

// ui_kits/campanha/campanha-sections.jsx
try { (() => {
const {
  CpButton,
  CpSectionHeading,
  CpMaterialCard,
  CpProposalCard,
  CpSocialLink,
  CpNavLink
} = window.PedroBorelaDesignSystem_050615;
const CA = '../../assets/campanha/';
const REMOTE = 'https://www.marcelocrivella.org/campanha2026/uploads/';
const cpWrap = {
  maxWidth: 1280,
  margin: '0 auto',
  padding: '0 32px',
  boxSizing: 'border-box'
};
const cpSocial = ['facebook', 'instagram', 'youtube', 'tiktok'];
const Ic = (n, s = 18) => /*#__PURE__*/React.createElement(LIcon, {
  name: n,
  size: s,
  strokeWidth: 2.5
});
function CpSocials() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, cpSocial.map(n => /*#__PURE__*/React.createElement(CpSocialLink, {
    key: n,
    src: CA + 'social-' + n + '.webp',
    label: n
  })), /*#__PURE__*/React.createElement(CpSocialLink, {
    src: CA + 'social-x.svg',
    label: "X"
  }));
}
function CpNav() {
  const [sh, setSh] = React.useState(false);
  React.useEffect(() => {
    const f = () => setSh(window.scrollY > 8);
    window.addEventListener('scroll', f, {
      passive: true
    });
    return () => window.removeEventListener('scroll', f);
  }, []);
  return /*#__PURE__*/React.createElement("nav", {
    style: {
      position: 'sticky',
      top: 0,
      zIndex: 50,
      borderBottom: '1px solid rgba(255,255,255,.1)',
      background: 'rgba(20,67,203,.95)',
      padding: '16px 32px',
      color: '#fff',
      backdropFilter: 'blur(12px)',
      boxShadow: sh ? 'var(--shadow-lg)' : 'none',
      transition: 'box-shadow .2s'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1280,
      margin: '0 auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 24
    }
  }, /*#__PURE__*/React.createElement("a", {
    href: "#inicio"
  }, /*#__PURE__*/React.createElement("img", {
    src: CA + 'logo-nav.webp',
    alt: "Logo Marcelo Crivella",
    style: {
      height: 60,
      width: 'auto',
      objectFit: 'contain',
      display: 'block'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 24
    }
  }, ['INÍCIO', 'PROPOSTAS', 'NOTÍCIAS', 'AGENDA', 'VÍDEOS', 'MATERIAIS', 'REDES', 'PARTICIPE'].map(l => /*#__PURE__*/React.createElement(CpNavLink, {
    key: l,
    href: '#' + l
  }, l))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(CpSocials, null), /*#__PURE__*/React.createElement(CpButton, {
    size: "sm",
    href: "#participe"
  }, "Quero Doar"))));
}
function CpHero() {
  return /*#__PURE__*/React.createElement("header", {
    id: "inicio",
    style: {
      position: 'relative',
      overflow: 'hidden',
      paddingTop: 96,
      paddingBottom: 128,
      color: '#fff',
      clipPath: 'polygon(0 0, 100% 0, 100% 93%, 0 100%)',
      backgroundImage: "var(--cp-hero-overlay), url('" + REMOTE + "5cc70280955ba36162c442e435b5a9bf.jpg')",
      backgroundColor: 'var(--cp-blue)',
      backgroundSize: 'cover',
      backgroundPosition: 'center bottom'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      left: -96,
      bottom: 0,
      width: 224,
      height: 224,
      borderRadius: 999,
      background: 'rgba(0,165,81,.3)',
      filter: 'blur(64px)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      ...cpWrap,
      display: 'grid',
      gridTemplateColumns: '1.02fr .98fr',
      alignItems: 'center',
      gap: 48
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      zIndex: 10
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '0 0 20px',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      fontSize: 14,
      fontWeight: 800,
      letterSpacing: '.18em',
      color: 'var(--cp-yellow)'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 32,
      height: 4,
      background: 'var(--cp-yellow)'
    }
  }), "O SENADOR DA GENTE"), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: '0 0 20px',
      fontSize: 72,
      fontWeight: 800,
      lineHeight: 1.04
    }
  }, "L\xC1 EM CASA TODO MUNDO VOTA!"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '0 0 32px',
      maxWidth: 576,
      fontSize: 20,
      lineHeight: 1.625,
      color: 'rgba(255,255,255,.8)'
    }
  }, "Experi\xEAncia, di\xE1logo e presen\xE7a para construir solu\xE7\xF5es que melhoram a vida das fam\xEDlias CRIST\xC3S 100."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(CpButton, {
    href: "#propostas",
    icon: Ic('arrow-right')
  }, "O QUE DEFENDEMOS"), /*#__PURE__*/React.createElement(CpButton, {
    variant: "outline",
    icon: Ic('arrow-up-right')
  }, "Mostre seu apoio nas redes"))), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      display: 'flex',
      justifyContent: 'flex-end'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      right: 0,
      top: '25%',
      width: 384,
      height: 384,
      borderRadius: 999,
      background: 'rgba(255,196,0,.2)',
      filter: 'blur(64px)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      bottom: 16,
      right: 64,
      width: 160,
      height: 160,
      boxSizing: 'border-box',
      borderRadius: 999,
      border: '18px solid rgba(0,165,81,.5)'
    }
  }), /*#__PURE__*/React.createElement("img", {
    className: "hero-photo",
    src: CA + 'hero-photo.webp',
    alt: "Marcelo Crivella sorrindo, usando terno azul claro",
    style: {
      position: 'relative',
      zIndex: 10,
      maxHeight: 610,
      width: 'auto',
      objectFit: 'contain'
    }
  }))));
}
const cpProposals = [['Fundo de Participação', 'Crivella Propõe Revisão do Fundo de Participação para o Rio de Janeiro', 'Proposta visa corrigir distorções na distribuição de recursos federais para fortalecer o financiamento da segurança pública e investimentos no estado.', 'green', 'c7c49196f187138b470d2fca1080441d.jpg'], ['Liberdade Religiosa', 'Respeito à fé, à consciência e à liberdade de cada brasileiro', 'O princípio é garantir que pessoas de todas as religiões tenham respeitado o direito de acreditar, se expressar e exercer suas convicções.', 'blue', 'ee50e3eefbfd8cf6eb7b5258e54a3c59.jpg'], ['Educação Integral', 'Mais educação, oportunidades e preparação para o futuro.', 'A educação é apresentada como instrumento de transformação social, com atenção à ampliação das oportunidades para crianças e jovens.', 'yellow', 'c4067e052e4d4a6c2571b7ca191e12b2.jpg'], ['Saúde Pública', 'Saúde Pública', 'A prioridade é uma saúde capaz de oferecer prevenção, diagnóstico, tratamento e atendimento com dignidade à população.', 'green', '1e9d9d0aedc2fd0e77e6ffa601ce016c.jpg']];
function CpProposals({
  onOpen
}) {
  const track = React.useRef(null);
  const [a, setA] = React.useState(0);
  const go = i => {
    const n = (i + cpProposals.length) % cpProposals.length;
    setA(n);
    const c = track.current.children[n];
    track.current.scrollTo({
      left: c.offsetLeft - (track.current.clientWidth - c.clientWidth) / 2,
      behavior: 'smooth'
    });
  };
  const arrow = {
    borderRadius: 999,
    background: 'var(--cp-blue)',
    padding: '8px 16px',
    color: '#fff',
    border: 'none',
    cursor: 'pointer',
    display: 'flex'
  };
  return /*#__PURE__*/React.createElement("section", {
    id: "propostas",
    style: {
      overflow: 'hidden',
      background: 'var(--cp-surface)',
      padding: '96px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: cpWrap
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 40,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      gap: 20
    }
  }, /*#__PURE__*/React.createElement(CpSectionHeading, {
    eyebrow: "PRIORIDADES",
    title: "As Principais Bandeiras"
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      maxWidth: 448,
      fontSize: 14,
      lineHeight: 1.625,
      color: 'var(--cp-ink)',
      margin: 0
    }
  }, "Um compromisso com as pessoas e com o futuro do Rio de Janeiro")), /*#__PURE__*/React.createElement("div", {
    ref: track,
    className: "hide-scrollbar",
    style: {
      display: 'flex',
      gap: 24,
      overflowX: 'auto',
      paddingBottom: 20,
      scrollSnapType: 'x mandatory'
    }
  }, cpProposals.map(([c, t, s, col, img], i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      minWidth: 560,
      maxWidth: 560,
      scrollSnapAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement(CpProposalCard, {
    category: c.toUpperCase(),
    title: t,
    summary: s,
    color: col,
    image: REMOTE + img,
    icon: Ic('arrow-right'),
    onClick: () => onOpen(t)
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, cpProposals.map((_, i) => /*#__PURE__*/React.createElement("button", {
    key: i,
    onClick: () => go(i),
    style: {
      height: 10,
      width: i === a ? 32 : 10,
      borderRadius: 999,
      border: 'none',
      cursor: 'pointer',
      background: i === a ? 'var(--cp-green)' : 'rgba(58,63,75,.25)',
      transition: 'all .2s'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    style: arrow,
    onClick: () => go(a - 1)
  }, Ic('arrow-left')), /*#__PURE__*/React.createElement("button", {
    style: arrow,
    onClick: () => go(a + 1)
  }, Ic('arrow-right'))))));
}
function CpMaterials() {
  const m = [['Kit para impressão', 'Artes e materiais prontos para imprimir e compartilhar.', 'Baixar material'], ['Jingle de campanha', 'A mensagem da campanha para levar a todos os lugares.', 'Baixar jingle'], ['Logomarca de campanha', 'Identidade visual oficial para suas artes e publicações.', 'Baixar logo'], ['Fotos oficiais', 'Para divulgação nas redes e nos grupos de WhatsApp.', 'Baixar fotos']];
  return /*#__PURE__*/React.createElement("section", {
    id: "materiais",
    style: {
      position: 'relative',
      overflow: 'hidden',
      padding: '96px 0',
      color: '#fff',
      backgroundImage: 'var(--cp-materials-overlay)',
      backgroundColor: 'var(--cp-blue)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: cpWrap
  }, /*#__PURE__*/React.createElement(CpSectionHeading, {
    tone: "light",
    eyebrow: "CENTRAL DE MATERIAIS",
    title: "Baixe materiais de campanha.",
    style: {
      marginBottom: 40,
      maxWidth: 768
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 20,
      maxWidth: 672,
      lineHeight: 1.625,
      color: 'rgba(255,255,255,.8)'
    }
  }, "Escolha o material que voc\xEA precisa para divulgar a mensagem em sua comunidade, nas redes sociais e nos grupos de WhatsApp.")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(4, minmax(0,1fr))',
      gap: 16
    }
  }, m.map(([t, d, l], i) => /*#__PURE__*/React.createElement(CpMaterialCard, {
    key: t,
    number: String(i + 1).padStart(2, '0'),
    title: t,
    description: d,
    linkLabel: l,
    icon: Ic('download')
  })))));
}
function CpFooter() {
  return /*#__PURE__*/React.createElement("footer", {
    style: {
      position: 'relative',
      overflow: 'hidden',
      borderTop: '10px solid var(--cp-yellow)',
      background: 'var(--cp-blue)',
      padding: '64px 0 32px',
      color: '#fff'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      opacity: .2,
      backgroundImage: 'repeating-linear-gradient(-12deg, transparent 0, transparent 28px, rgb(255 255 255 / 0.12) 29px, transparent 30px)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      ...cpWrap,
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '.9fr 1.1fr 1fr',
      gap: 64
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("img", {
    src: CA + 'logo-footer.webp',
    alt: "Logo",
    style: {
      height: 96,
      width: 'auto',
      objectFit: 'contain'
    }
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '0 0 20px',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: '.18em',
      color: 'var(--cp-yellow)'
    }
  }, "SOBRE O SITE"), /*#__PURE__*/React.createElement("p", {
    style: {
      maxWidth: 448,
      fontSize: 14,
      lineHeight: 1.625,
      color: 'rgba(255,255,255,.75)',
      margin: 0
    }
  }, "Marcelo Crivella para o Senado pelo Rio de Janeiro. Trabalho, di\xE1logo e compromisso com as fam\xEDlias."), /*#__PURE__*/React.createElement("dl", {
    style: {
      marginTop: 24,
      fontSize: 14,
      color: 'rgba(255,255,255,.75)'
    }
  }, /*#__PURE__*/React.createElement("dt", {
    style: {
      fontWeight: 800,
      color: '#fff',
      marginBottom: 4
    }
  }, "CNPJ"), /*#__PURE__*/React.createElement("dd", {
    style: {
      margin: '0 0 16px'
    }
  }, "68.557.163/0001-03"), /*#__PURE__*/React.createElement("dt", {
    style: {
      fontWeight: 800,
      color: '#fff',
      marginBottom: 4
    }
  }, "Coliga\xE7\xE3o"), /*#__PURE__*/React.createElement("dd", {
    style: {
      margin: 0
    }
  }, "CORAGEM PARA MUDAR - REPUBLICANOS / DEMOCRATA"))), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: '1px solid rgba(255,255,255,.15)',
      paddingLeft: 40
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: CA + 'logo-partido.webp',
    alt: "Republicanos",
    style: {
      height: 56,
      width: 'auto'
    }
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: 20,
      fontSize: 14,
      lineHeight: 1.625,
      color: 'rgba(255,255,255,.65)'
    }
  }, "Partido Republicanos 10. Trabalho, di\xE1logo e compromisso com as fam\xEDlias."), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 24
    }
  }, /*#__PURE__*/React.createElement(CpSocials, null)))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 48,
      display: 'flex',
      justifyContent: 'space-between',
      gap: 16,
      borderTop: '1px solid rgba(255,255,255,.15)',
      paddingTop: 24,
      fontSize: 12,
      color: 'rgba(255,255,255,.5)'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0
    }
  }, "MARCELO CRIVELLA \u2022 PARA SENADOR \xC9 100"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0
    }
  }, "\xA9 2026 Todos os direitos reservados | CNPJ: 68.557.163/0001-03"))));
}
function CpFloating() {
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("a", {
    href: "#participe",
    style: {
      position: 'fixed',
      bottom: 24,
      left: 24,
      zIndex: 40,
      width: 48,
      height: 48,
      borderRadius: 999,
      background: 'var(--cp-green)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: 'var(--shadow-xl)'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: CA + 'social-whatsapp.webp',
    style: {
      width: 26,
      height: 26,
      filter: 'brightness(0) invert(1)'
    }
  })), /*#__PURE__*/React.createElement("a", {
    href: "#inicio",
    style: {
      position: 'fixed',
      bottom: 24,
      right: 24,
      zIndex: 40,
      width: 48,
      height: 48,
      borderRadius: 999,
      background: 'var(--cp-blue)',
      color: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: 'var(--shadow-xl)',
      fontSize: 20,
      fontWeight: 700,
      textDecoration: 'none'
    }
  }, "\u2191"));
}
Object.assign(window, {
  CpNav,
  CpHero,
  CpProposals,
  CpMaterials,
  CpFooter,
  CpFloating
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/campanha/campanha-sections.jsx", error: String((e && e.message) || e) }); }

// ui_kits/flori-erp/erp-screens.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const {
  FeButton,
  FeStatusBadge,
  FeToast,
  FeModal,
  FeField,
  FeSectionCard,
  FeOrderCard,
  FeTimeline
} = window.PedroBorelaDesignSystem_050615;
const FA = '../../assets/flori/';
const L = (n, s = 15) => /*#__PURE__*/React.createElement(LIcon, {
  name: n,
  size: s
});
function FeNavbar({
  view,
  setView
}) {
  const [dd, setDd] = React.useState(false);
  const tab = (id, label, icon) => {
    const a = view === id;
    return /*#__PURE__*/React.createElement("button", {
      key: id,
      onClick: () => setView(id),
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '8px 16px',
        borderRadius: 6,
        fontSize: 14,
        fontWeight: 500,
        whiteSpace: 'nowrap',
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'inherit',
        background: a ? '#fff' : 'transparent',
        color: a ? '#1B5E20' : '#DCFCE7'
      }
    }, icon, label);
  };
  return /*#__PURE__*/React.createElement("header", {
    style: {
      background: '#1B5E20',
      boxShadow: 'var(--shadow-md)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1024,
      margin: '0 auto',
      padding: '0 16px',
      height: 64,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#fff',
      borderRadius: 6,
      padding: '4px 8px'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: FA + 'NaturezaemFlores.png',
    alt: "Natureza em Flores",
    style: {
      height: 28,
      display: 'block'
    }
  })), /*#__PURE__*/React.createElement("nav", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setDd(!dd),
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      padding: '8px 16px',
      borderRadius: 6,
      fontSize: 14,
      fontWeight: 500,
      border: 'none',
      background: view === 'novo' ? '#fff' : 'transparent',
      color: view === 'novo' ? '#1B5E20' : '#DCFCE7',
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Novo Pedido ", L('chevron-down', 13)), dd && /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: '100%',
      left: 0,
      marginTop: 4,
      width: 144,
      background: '#fff',
      borderRadius: 8,
      boxShadow: 'var(--shadow-lg)',
      border: '1px solid #F3F4F6',
      overflow: 'hidden',
      zIndex: 50
    }
  }, ['Entrega', 'Retirada', 'Balcão'].map(f => /*#__PURE__*/React.createElement("a", {
    key: f,
    onClick: () => {
      setDd(false);
      setView('novo');
    },
    style: {
      display: 'block',
      padding: '10px 16px',
      fontSize: 14,
      color: '#374151',
      cursor: 'pointer'
    }
  }, f)))), tab('caixa', 'Caixa Diário', L('wallet')), tab('dashboard', 'Dashboard'), tab('pedidos', 'Pedidos'), tab('rastreio', 'Rastreio (cliente)'), /*#__PURE__*/React.createElement("span", {
    style: {
      width: 32,
      height: 32,
      borderRadius: 999,
      marginLeft: 6,
      background: 'rgba(22,101,52,.8)',
      boxShadow: '0 0 0 1px #16A34A',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#DCFCE7'
    }
  }, L('user', 18)))));
}
const feSeed = [{
  codigo: 'NF-0412',
  cliente: 'Ana Souza',
  telefone: '(33) 99912-3456',
  status: 'em_preparo',
  valor: 'R$ 189,90',
  tipo: 'entrega',
  data: '24/09 — 14h',
  vendedor: 'Júlia',
  hoje: true,
  criadoEm: '23/09 09:12',
  pago: true
}, {
  codigo: 'NF-0409',
  cliente: 'Carlos Menezes',
  telefone: '(33) 98877-1020',
  status: 'pendente',
  valor: 'R$ 95,00',
  tipo: 'retirada',
  data: '22/09 — 10h',
  atrasado: true,
  criadoEm: '21/09 16:40'
}, {
  codigo: 'NF-0415',
  cliente: 'Mariana Lopes',
  telefone: '(33) 99101-7788',
  status: 'saiu_entrega',
  valor: 'R$ 249,00',
  tipo: 'entrega',
  data: '24/09 — 16h',
  impresso: true,
  vendedor: 'Rafa',
  criadoEm: '24/09 08:02',
  pago: true
}, {
  codigo: 'NF-0416',
  cliente: 'Balcão',
  telefone: '',
  status: 'vendido',
  valor: 'R$ 42,00',
  tipo: 'balcao',
  criadoEm: '24/09 10:31',
  pago: true
}];
const feStatusOrder = [['pendente', 'Pendente'], ['em_preparo', 'Em preparo'], ['pronto', 'Pronto'], ['saiu_entrega', 'Saiu p/ entrega'], ['entregue', 'Entregue'], ['cancelado', 'Cancelado']];
function FePedidos({
  toast
}) {
  const [orders, setOrders] = React.useState(feSeed);
  const [aba, setAba] = React.useState('agendados');
  const [q, setQ] = React.useState('');
  const [sel, setSel] = React.useState(null);
  const list = orders.filter(o => (aba === 'agendados' ? o.tipo !== 'balcao' : true) && (o.cliente + o.codigo).toLowerCase().includes(q.toLowerCase()));
  const setStatus = s => {
    setOrders(os => os.map(o => o.codigo === sel.codigo ? {
      ...o,
      status: s
    } : o));
    toast('Status de ' + sel.codigo + ' atualizado', 'success');
    setSel(null);
  };
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 20,
      fontWeight: 700,
      color: '#14532D',
      margin: 0
    }
  }, "Pedidos"), /*#__PURE__*/React.createElement(FeButton, {
    icon: L('printer', 14),
    variant: "secondary",
    onClick: () => toast('Lote enviado para a impressora', 'success')
  }, "Imprimir lote")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 4,
      background: '#fff',
      border: '1px solid #F3F4F6',
      borderRadius: 10,
      padding: 4,
      marginBottom: 12,
      width: 'fit-content'
    }
  }, [['agendados', 'Agendados'], ['hoje', 'Criados hoje']].map(([k, l]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => setAba(k),
    style: {
      padding: '6px 14px',
      borderRadius: 8,
      border: 'none',
      fontSize: 14,
      fontWeight: 600,
      fontFamily: 'inherit',
      cursor: 'pointer',
      background: aba === k ? '#14532D' : 'transparent',
      color: aba === k ? '#fff' : '#4B5563'
    }
  }, l))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement(FeField, {
    placeholder: "Buscar por cliente, telefone ou c\xF3digo",
    value: q,
    onChange: e => setQ(e.target.value)
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, list.map(o => /*#__PURE__*/React.createElement(FeOrderCard, _extends({
    key: o.codigo
  }, o, {
    onClick: () => setSel(o)
  })))), /*#__PURE__*/React.createElement(FeModal, {
    open: !!sel,
    onClose: () => setSel(null),
    title: sel ? 'Alterar status — ' + sel.codigo : '',
    size: "sm"
  }, sel && /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, feStatusOrder.map(([k]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => setStatus(k),
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '10px 12px',
      borderRadius: 8,
      border: '1px solid ' + (sel.status === k ? '#15803D' : '#E5E7EB'),
      background: sel.status === k ? '#F0FDF4' : '#fff',
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(FeStatusBadge, {
    status: k
  }), sel.status === k && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: '#15803D',
      fontWeight: 600
    }
  }, "atual"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'flex-end',
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement(FeButton, {
    variant: "secondary",
    onClick: () => setSel(null)
  }, "Fechar")))));
}
function FeNovoPedido({
  toast
}) {
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 20,
      fontWeight: 700,
      color: '#14532D',
      margin: '0 0 16px'
    }
  }, "Novo pedido \u2014 Entrega"), /*#__PURE__*/React.createElement(FeSectionCard, {
    title: "Cliente"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(FeField, {
    label: "Nome",
    placeholder: "Nome do cliente"
  }), /*#__PURE__*/React.createElement(FeField, {
    label: "Telefone",
    placeholder: "(33) 9 9999-9999"
  }))), /*#__PURE__*/React.createElement(FeSectionCard, {
    title: "Destinat\xE1rio e entrega"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(FeField, {
    label: "Data",
    type: "date"
  }), /*#__PURE__*/React.createElement(FeField, {
    label: "Hor\xE1rio",
    as: "select",
    options: ['Manhã', 'Tarde', '14h', '16h']
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: 'span 2'
    }
  }, /*#__PURE__*/React.createElement(FeField, {
    label: "Endere\xE7o",
    placeholder: "Rua, n\xFAmero, bairro"
  })))), /*#__PURE__*/React.createElement(FeSectionCard, {
    title: "Cart\xE3o"
  }, /*#__PURE__*/React.createElement(FeField, {
    label: "Mensagem do cart\xE3o",
    as: "textarea",
    rows: 3,
    placeholder: "Com carinho\u2026"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(FeButton, {
    variant: "secondary"
  }, "Salvar rascunho"), /*#__PURE__*/React.createElement(FeButton, {
    onClick: () => toast('Pedido NF-0417 criado', 'success')
  }, "Criar pedido")));
}
function FeRastreio() {
  const [cur, setCur] = React.useState(3);
  const bg = cur >= 4 ? 'rgba(236,253,245,.5)' : cur === 3 ? 'rgba(255,251,235,.5)' : 'rgba(248,250,252,.5)';
  return /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 420,
      margin: '0 auto'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#fff',
      borderRadius: 16,
      boxShadow: 'var(--shadow-lg)',
      border: '1px solid #F3F4F6',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: bg,
      padding: 24,
      textAlign: 'center',
      borderBottom: '1px solid #F3F4F6'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: FA + 'iconef.png',
    style: {
      width: 48,
      height: 48,
      objectFit: 'contain'
    }
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '8px 0 0',
      fontSize: 12,
      color: '#6B7280',
      textTransform: 'uppercase',
      letterSpacing: '.05em'
    }
  }, "Pedido NF-0415"), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: '4px 0 0',
      fontSize: 20,
      color: '#1F2937'
    }
  }, ['Recebemos seu pedido', 'Estamos preparando', 'Pronto!', 'Saiu para entrega', 'Entregue com carinho'][cur])), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24
    }
  }, /*#__PURE__*/React.createElement(FeTimeline, {
    current: cur
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      justifyContent: 'center',
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement(FeButton, {
    variant: "secondary",
    onClick: () => setCur(c => Math.max(0, c - 1))
  }, "\u25C0 Etapa"), /*#__PURE__*/React.createElement(FeButton, {
    onClick: () => setCur(c => Math.min(4, c + 1))
  }, "Etapa \u25B6")));
}
Object.assign(window, {
  FeNavbar,
  FePedidos,
  FeNovoPedido,
  FeRastreio
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/flori-erp/erp-screens.jsx", error: String((e && e.message) || e) }); }

// ui_kits/flori-shop/shop-vitrine.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const {
  FeProductCard,
  FeButton
} = window.PedroBorelaDesignSystem_050615;
const SA = '../../assets/flori/';
const shopProducts = [{
  name: 'Buquê de rosas vermelhas',
  price: 'R$ 129,90',
  originalPrice: 'R$ 149,90',
  badge: 'SAVE R$ 20,00',
  badgeSubtext: '+ chocolates grátis'
}, {
  name: 'Arranjo campestre',
  price: 'R$ 99,90',
  badge: 'Novidade'
}, {
  name: 'Orquídea phalaenopsis',
  price: 'R$ 159,00'
}, {
  name: 'Cesta café da manhã',
  price: 'R$ 219,00',
  entrega: 'hoje'
}];
function ShopHeader({
  count,
  onCart
}) {
  const nav = {
    fontSize: 14,
    fontWeight: 600,
    letterSpacing: '.025em',
    color: '#374151',
    textTransform: 'uppercase',
    textDecoration: 'none'
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#1B5E20',
      color: '#fff',
      textAlign: 'center',
      fontSize: 12,
      fontWeight: 600,
      padding: '8px 16px',
      letterSpacing: '.05em'
    }
  }, "ENTREGA NO MESMO DIA PARA PEDIDOS AT\xC9 14H"), /*#__PURE__*/React.createElement("header", {
    style: {
      position: 'sticky',
      top: 0,
      zIndex: 40,
      background: '#fff',
      borderBottom: '1px solid #F3F4F6'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1152,
      margin: '0 auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '14px 40px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 48
    }
  }, /*#__PURE__*/React.createElement("a", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: SA + 'SimboloLaranja.png',
    style: {
      width: 40,
      height: 40,
      objectFit: 'cover'
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 24,
      fontWeight: 800,
      letterSpacing: '-0.025em',
      color: '#1B5E20',
      fontFamily: 'var(--fe-font-shop-title)'
    }
  }, "Natureza em Flores")), /*#__PURE__*/React.createElement("nav", {
    style: {
      display: 'flex',
      gap: 24
    }
  }, ['Buquês', 'Arranjos', 'Cestas', 'Ocasiões'].map(l => /*#__PURE__*/React.createElement("a", {
    key: l,
    href: "#",
    style: nav
  }, l)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      color: '#374151'
    }
  }, /*#__PURE__*/React.createElement(LIcon, {
    name: "search",
    size: 20
  }), /*#__PURE__*/React.createElement(LIcon, {
    name: "user",
    size: 20
  }), /*#__PURE__*/React.createElement("button", {
    onClick: onCart,
    style: {
      position: 'relative',
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      color: '#374151'
    }
  }, /*#__PURE__*/React.createElement(LIcon, {
    name: "shopping-bag",
    size: 20
  }), count > 0 && /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'absolute',
      top: -6,
      right: -8,
      background: '#1B5E20',
      color: '#fff',
      fontSize: 10,
      fontWeight: 700,
      borderRadius: 999,
      minWidth: 16,
      height: 16,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, count))))));
}
function ShopHero() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      position: 'relative',
      height: 420,
      background: 'url(' + SA + 'login_floral_cover.png) center/cover',
      display: 'flex',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'linear-gradient(90deg, rgba(255,255,255,.92) 0%, rgba(255,255,255,.6) 45%, transparent 70%)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      maxWidth: 1152,
      margin: '0 auto',
      padding: '0 40px',
      width: '100%'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: '.15em',
      color: '#15803D',
      margin: '0 0 12px'
    }
  }, "COLE\xC7\xC3O PRIMAVERA"), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontFamily: 'var(--fe-font-shop-title)',
      fontSize: 52,
      fontWeight: 800,
      letterSpacing: '-0.02em',
      lineHeight: 1.05,
      color: '#1a1a1a',
      margin: '0 0 16px',
      maxWidth: 520
    }
  }, "Flores para todas as ocasi\xF5es"), /*#__PURE__*/React.createElement("p", {
    style: {
      color: '#4B5563',
      maxWidth: 420,
      margin: '0 0 24px'
    }
  }, "Emo\xE7\xF5es para toda vida \u2014 entregues com carinho em Manhua\xE7u e regi\xE3o."), /*#__PURE__*/React.createElement(FeButton, {
    square: true,
    style: {
      padding: '12px 28px'
    }
  }, "Ver buqu\xEAs")));
}
function ShopGrid({
  onAdd
}) {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      maxWidth: 1152,
      margin: '0 auto',
      padding: '56px 40px'
    }
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      fontFamily: 'var(--fe-font-shop-title)',
      textAlign: 'center',
      fontSize: 28,
      fontWeight: 700,
      letterSpacing: '-0.02em',
      margin: '0 0 32px'
    }
  }, "Mais vendidos"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(4, minmax(0,1fr))',
      gap: 24
    }
  }, shopProducts.map((p, i) => /*#__PURE__*/React.createElement("div", {
    key: p.name
  }, /*#__PURE__*/React.createElement(FeProductCard, _extends({}, p, {
    image: SA + (i % 2 ? 'login_floral_cover.png' : 'login_floral_cover.png'),
    onClick: () => onAdd(p)
  }))))));
}
function ShopCart({
  items,
  onClose
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 60
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: onClose,
    style: {
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,.4)'
    }
  }), /*#__PURE__*/React.createElement("aside", {
    style: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      width: 380,
      background: '#fff',
      padding: 24,
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
      boxSizing: 'border-box'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      fontFamily: 'var(--fe-font-shop-title)',
      margin: 0,
      fontSize: 20
    }
  }, "Seu carrinho"), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      background: 'none',
      border: 'none',
      fontSize: 18,
      cursor: 'pointer'
    }
  }, "\u2715")), items.length === 0 ? /*#__PURE__*/React.createElement("p", {
    style: {
      color: '#6B7280'
    }
  }, "Seu carrinho est\xE1 vazio.") : items.map((p, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      borderBottom: '1px solid #F3F4F6',
      paddingBottom: 12,
      fontSize: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 700,
      textTransform: 'uppercase',
      fontSize: 12,
      letterSpacing: '.05em'
    }
  }, p.name), /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 800
    }
  }, p.price))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 'auto'
    }
  }, /*#__PURE__*/React.createElement(FeButton, {
    square: true,
    style: {
      width: '100%',
      padding: 14
    }
  }, "Finalizar compra"))));
}
Object.assign(window, {
  ShopHeader,
  ShopHero,
  ShopGrid,
  ShopCart
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/flori-shop/shop-vitrine.jsx", error: String((e && e.message) || e) }); }

// ui_kits/gsap/gsap-sections.jsx
try { (() => {
const {
  GsButton,
  GsAnimatedTitle,
  GsBentoTilt,
  GsBentoCard,
  GsLoader,
  GsNavLink,
  GsAudioIndicator
} = window.PedroBorelaDesignSystem_050615;
const GA = '../../assets/gsap/';
const Arrow = () => /*#__PURE__*/React.createElement(LIcon, {
  name: "navigation",
  size: 12,
  style: {
    transform: 'rotate(45deg)'
  }
});
const special = {
  fontFamily: 'var(--gs-font-display)',
  fontWeight: 900,
  textTransform: 'uppercase'
};
function GsNavbar() {
  const [on, setOn] = React.useState(false);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      left: 24,
      right: 24,
      top: 16,
      zIndex: 50,
      height: 64
    }
  }, /*#__PURE__*/React.createElement("nav", {
    style: {
      display: 'flex',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      boxSizing: 'border-box'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 28
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: GA + 'logo.png',
    style: {
      width: 40
    }
  }), /*#__PURE__*/React.createElement(GsButton, {
    title: "Produtos",
    rightIcon: /*#__PURE__*/React.createElement(Arrow, null)
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 40
    }
  }, ['Nexus', 'Vault', 'Prólogo', 'Sobre', 'Contato'].map(n => /*#__PURE__*/React.createElement(GsNavLink, {
    key: n
  }, n)), /*#__PURE__*/React.createElement(GsAudioIndicator, {
    active: on,
    onClick: () => setOn(!on)
  }))));
}
function GsHero() {
  const [loading, setLoading] = React.useState(true);
  const [clip, setClip] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    const s = () => setClip(window.scrollY > 40);
    window.addEventListener('scroll', s);
    return () => {
      clearTimeout(t);
      window.removeEventListener('scroll', s);
    };
  }, []);
  const h = {
    ...special,
    fontSize: 192,
    lineHeight: 1,
    margin: 0
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      height: '100vh',
      minHeight: 720,
      width: '100%',
      overflow: 'hidden'
    }
  }, loading && /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#F5F3FF'
    }
  }, /*#__PURE__*/React.createElement(GsLoader, null)), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      zIndex: 10,
      height: '100%',
      width: '100%',
      overflow: 'hidden',
      borderRadius: clip ? '0 0 40% 10%' : 8,
      clipPath: clip ? 'polygon(20% 0%, 80% 0%, 97% 82%, 3% 90%)' : 'polygon(0 0,100% 0,100% 100%,0 100%)',
      transition: 'clip-path .9s cubic-bezier(.45,0,.55,1), border-radius .9s',
      background: '#DFDFF2 url(' + GA + 'about.webp) center/cover'
    }
  }, /*#__PURE__*/React.createElement("h1", {
    className: "gs-special",
    style: {
      ...h,
      position: 'absolute',
      bottom: 20,
      right: 20,
      color: 'var(--gs-blue-75)'
    }
  }, "G", /*#__PURE__*/React.createElement("b", null, "a"), "ming"), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      left: 0,
      top: 0,
      marginTop: 96,
      padding: '0 40px'
    }
  }, /*#__PURE__*/React.createElement("h1", {
    className: "gs-special",
    style: {
      ...h,
      color: 'var(--gs-blue-100)'
    }
  }, "redefi", /*#__PURE__*/React.createElement("b", null, "n"), "e"), /*#__PURE__*/React.createElement("p", {
    style: {
      marginBottom: 20,
      maxWidth: 256,
      fontFamily: 'var(--gs-font-robert)',
      color: 'var(--gs-blue-100)'
    }
  }, "Entre para o a camada Metagame", /*#__PURE__*/React.createElement("br", null), "Libere a economia de jogos"), /*#__PURE__*/React.createElement(GsButton, {
    title: "Ver trailer",
    tone: "yellow",
    leftIcon: /*#__PURE__*/React.createElement(Arrow, null)
  }))), /*#__PURE__*/React.createElement("h1", {
    className: "gs-special",
    style: {
      ...h,
      position: 'absolute',
      bottom: 20,
      right: 20,
      color: '#000'
    }
  }, "G", /*#__PURE__*/React.createElement("b", null, "a"), "ming"));
}
function GsAbout() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: '100%',
      minHeight: '100vh'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      margin: '144px 0 32px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 20
    }
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      fontFamily: 'var(--gs-font-ui)',
      fontSize: 10,
      textTransform: 'uppercase',
      margin: 0
    }
  }, "Bem vindo ao Zentry"), /*#__PURE__*/React.createElement(GsAnimatedTitle, {
    color: "#000",
    title: "Descub<b>r</b>a as mai<b>o</b>res aventuras de <br /> mundos compartilhados"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 544,
      textAlign: 'center',
      fontFamily: 'var(--gs-font-body)',
      fontSize: 18,
      marginTop: 24
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0
    }
  }, "O jogo dos jogos come\xE7a - sua vida, agora um MMORPG \xE9pico"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      color: '#737373'
    }
  }, "Zentry une cada jogador de diversos jogos e plataformas"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'center',
      paddingBottom: 80
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: '60vh',
      width: '30vw',
      minWidth: 384,
      borderRadius: 24,
      overflow: 'hidden',
      border: '1px solid #000'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: GA + 'about.webp',
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'cover'
    }
  }))));
}
function GsFeatures() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      background: '#000',
      paddingBottom: 208
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1280,
      margin: '0 auto',
      padding: '0 40px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '128px 20px'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontFamily: 'var(--gs-font-body)',
      fontSize: 18,
      color: 'var(--gs-blue-50)',
      margin: 0
    }
  }, "Dentro do metagame"), /*#__PURE__*/React.createElement("p", {
    style: {
      maxWidth: 448,
      fontFamily: 'var(--gs-font-body)',
      fontSize: 18,
      color: 'var(--gs-blue-50)',
      opacity: .5
    }
  }, "Mergulhe em um universo de produtos conectados, onde cada jogo alimenta uma camada maior de recompensas.")), /*#__PURE__*/React.createElement(GsBentoTilt, {
    style: {
      marginBottom: 28,
      height: '65vh'
    }
  }, /*#__PURE__*/React.createElement(GsBentoCard, {
    title: "radia<b>n</b>t",
    image: GA + 'entrance.webp',
    description: "Uma plataforma cruzada de apps de metagame, tornando suas atividade atrav\xE9s de jogos Web2 e Web3 em uma aventura recompensadora"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      height: '135vh',
      gridTemplateColumns: '1fr 1fr',
      gridTemplateRows: 'repeat(3,1fr)',
      gap: 28
    }
  }, /*#__PURE__*/React.createElement(GsBentoTilt, {
    style: {
      gridRow: 'span 2'
    }
  }, /*#__PURE__*/React.createElement(GsBentoCard, {
    title: "Zig<b>m</b>a",
    image: GA + 'swordman.webp',
    description: "Uma cole\xE7\xE3o NFT inspirada no game e anime - O ip prim\xE1rio para expans\xE3o."
  })), /*#__PURE__*/React.createElement(GsBentoTilt, null, /*#__PURE__*/React.createElement(GsBentoCard, {
    title: "n<b>e</b>xus",
    image: GA + 'gallery-1.webp',
    description: "Um hub social gamificado adicionando uma nova dimens\xE3o de jogar para intera\xE7\xF5es sociais e comunidades Web3."
  })), /*#__PURE__*/React.createElement(GsBentoTilt, null, /*#__PURE__*/React.createElement(GsBentoCard, {
    title: "az<b>u</b>l",
    image: GA + 'stones.webp',
    description: "Um hub social gamificado adicionando uma nova dimens\xE3o de jogar."
  })), /*#__PURE__*/React.createElement(GsBentoTilt, {
    bordered: false
  }, /*#__PURE__*/React.createElement(GsBentoCard, {
    title: "M<b>a</b>is em br<b>e</b>ve!",
    background: "var(--gs-violet-300)",
    titleColor: "#000"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      alignSelf: 'flex-end',
      margin: 20
    }
  }, /*#__PURE__*/React.createElement(LIcon, {
    name: "navigation",
    size: 64,
    style: {
      transform: 'rotate(45deg)',
      color: '#000'
    }
  })))), /*#__PURE__*/React.createElement(GsBentoTilt, {
    bordered: false
  }, /*#__PURE__*/React.createElement("img", {
    src: GA + 'contact-2.webp',
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'cover'
    }
  })))));
}
function GsContact() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '80px 0',
      padding: '0 40px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      borderRadius: 8,
      background: '#000',
      padding: '96px 0',
      color: 'var(--gs-blue-50)',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: GA + 'contact-1.webp',
    style: {
      position: 'absolute',
      left: 80,
      top: 0,
      width: 288,
      clipPath: 'polygon(25% 0%, 74% 0, 69% 64%, 34% 73%)'
    }
  }), /*#__PURE__*/React.createElement("img", {
    src: GA + 'swordman-partial.webp',
    style: {
      position: 'absolute',
      right: 40,
      top: 40,
      width: 320
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontFamily: 'var(--gs-font-ui)',
      fontSize: 10,
      textTransform: 'uppercase',
      marginBottom: 40
    }
  }, "Junte-se ao Zentry"), /*#__PURE__*/React.createElement(GsAnimatedTitle, {
    fontSize: 80,
    title: "Vamos constr<b>u</b>ir <br />uma nova er<b>a</b> <br /> de jogos juntos"
  }), /*#__PURE__*/React.createElement(GsButton, {
    title: "Entrar em contato",
    tone: "white",
    style: {
      marginTop: 40
    }
  }))));
}
function GsFooter() {
  return /*#__PURE__*/React.createElement("footer", {
    style: {
      width: '100%',
      background: 'var(--gs-violet-300)',
      padding: '16px 0',
      color: '#000'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1280,
      margin: '0 auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 16px',
      fontSize: 14,
      fontWeight: 300
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0
    }
  }, "\xA9 Pedro 2025, Todos os direitos reservados."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16
    }
  }, ['github', 'instagram', 'linkedin'].map(n => /*#__PURE__*/React.createElement("a", {
    key: n,
    href: "#",
    style: {
      color: '#000'
    }
  }, /*#__PURE__*/React.createElement(LIcon, {
    name: n,
    size: 16
  })))), /*#__PURE__*/React.createElement("a", {
    href: "#",
    style: {
      color: '#000',
      textDecoration: 'none'
    }
  }, "Pol\xEDtica de privacidade")));
}
Object.assign(window, {
  GsNavbar,
  GsHero,
  GsAbout,
  GsFeatures,
  GsContact,
  GsFooter
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gsap/gsap-sections.jsx", error: String((e && e.message) || e) }); }

// ui_kits/mindloop/mindloop-sections.jsx
try { (() => {
const {
  MlButton,
  MlGlass,
  MlLogo,
  MlEmailCapture,
  MlEyebrow
} = window.PedroBorelaDesignSystem_050615;
const MA = '../../assets/mindloop/';
const VID = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';
const mlPad = {
  padding: '0 112px',
  boxSizing: 'border-box'
};
const serif = {
  fontFamily: 'var(--ml-font-serif)',
  fontStyle: 'italic',
  fontWeight: 400
};
function MlFade({
  delay = 0,
  children,
  style
}) {
  const ref = React.useRef(null);
  const [v, setV] = React.useState(false);
  React.useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setV(true);
        io.disconnect();
      }
    }, {
      rootMargin: '-100px'
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return /*#__PURE__*/React.createElement("div", {
    ref: ref,
    style: {
      opacity: v ? 1 : 0,
      transform: v ? 'none' : 'translateY(20px)',
      transition: 'opacity .6s ease-out ' + delay + 's, transform .6s ease-out ' + delay + 's',
      ...style
    }
  }, children);
}
function MlNavbar() {
  const link = {
    color: 'var(--ml-muted-foreground)',
    textDecoration: 'none'
  };
  return /*#__PURE__*/React.createElement("nav", {
    style: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 50,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      ...mlPad,
      paddingTop: 16,
      paddingBottom: 16,
      mixBlendMode: 'difference'
    }
  }, /*#__PURE__*/React.createElement(MlLogo, null), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 24,
      fontSize: 14,
      fontWeight: 500
    }
  }, ['Início', 'Como Funciona', 'Filosofia', 'Casos de Uso'].map((l, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: l
  }, i > 0 && /*#__PURE__*/React.createElement("span", {
    style: {
      color: '#3F3F46'
    }
  }, "\u2022"), /*#__PURE__*/React.createElement("a", {
    href: "#",
    style: link
  }, l)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12
    }
  }, ['instagram', 'linkedin', 'twitter'].map(n => /*#__PURE__*/React.createElement(MlGlass, {
    key: n,
    as: "a",
    href: "#",
    style: {
      width: 40,
      height: 40,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff'
    }
  }, /*#__PURE__*/React.createElement(LIcon, {
    name: n,
    size: 16
  })))));
}
function MlHero({
  onSubscribe
}) {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      position: 'relative',
      width: '100%',
      height: '100vh',
      minHeight: 720,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-end',
      paddingBottom: 48
    }
  }, /*#__PURE__*/React.createElement("video", {
    autoPlay: true,
    loop: true,
    muted: true,
    playsInline: true,
    src: VID + 'hf_20260325_120549_0cd82c36-56b3-4dd9-b190-069cfc3a623f.mp4',
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      background: '#111'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 256,
      background: 'linear-gradient(to top,#000,transparent)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      zIndex: 10,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      padding: '128px 16px 0',
      marginBottom: 80
    }
  }, /*#__PURE__*/React.createElement(MlFade, {
    delay: .1,
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      marginBottom: 24
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex'
    }
  }, [1, 2, 3].map(n => /*#__PURE__*/React.createElement("img", {
    key: n,
    src: MA + 'avatar-' + n + '.png',
    style: {
      width: 32,
      height: 32,
      borderRadius: 999,
      border: '2px solid #000',
      objectFit: 'cover',
      marginLeft: n > 1 ? -8 : 0
    }
  }))), /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'var(--ml-muted-foreground)',
      fontSize: 14,
      fontWeight: 500
    }
  }, "Mais de 7.000 pessoas j\xE1 inscritas")), /*#__PURE__*/React.createElement(MlFade, {
    delay: .2
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: 96,
      fontWeight: 500,
      letterSpacing: -2,
      margin: '0 0 24px',
      lineHeight: 1
    }
  }, "Inspire-se ", /*#__PURE__*/React.createElement("span", {
    style: {
      ...serif,
      paddingRight: 8
    }
  }, "Conosco"))), /*#__PURE__*/React.createElement(MlFade, {
    delay: .3
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 18,
      color: 'var(--ml-hero-subtitle)',
      maxWidth: 672,
      margin: 0,
      padding: '8px 16px'
    }
  }, "Junte-se ao nosso feed para atualiza\xE7\xF5es significativas, not\xEDcias sobre tecnologia e uma jornada compartilhada em dire\xE7\xE3o \xE0 profundidade e dire\xE7\xE3o.")), /*#__PURE__*/React.createElement(MlFade, {
    delay: .4,
    style: {
      marginTop: 48,
      width: '100%',
      maxWidth: 512,
      padding: '0 16px',
      boxSizing: 'border-box'
    }
  }, /*#__PURE__*/React.createElement(MlEmailCapture, {
    onSubmit: onSubscribe
  }))));
}
function MlSearchChanged() {
  const items = [['ChatGPT', 'icon-chatgpt.png', 'IA generativa mudando fluxos de trabalho para sempre.'], ['Perplexity', 'icon-perplexity.png', 'Mecanismo de informação com insights contextuais profundos.'], ['Google AI', 'icon-google.png', 'Busca reinventada com as capacidades do Gemini.']];
  return /*#__PURE__*/React.createElement("section", {
    style: {
      ...mlPad,
      paddingTop: 256,
      paddingBottom: 36
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1280,
      margin: '0 auto',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(MlFade, {
    delay: .1
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: 96,
      fontWeight: 500,
      textAlign: 'center',
      letterSpacing: -2,
      margin: '0 0 24px',
      lineHeight: 1
    }
  }, "A busca ", /*#__PURE__*/React.createElement("span", {
    style: serif
  }, "mudou."), " E voc\xEA?")), /*#__PURE__*/React.createElement(MlFade, {
    delay: .2
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: 'var(--ml-muted-foreground)',
      fontSize: 18,
      maxWidth: 672,
      textAlign: 'center',
      margin: '0 auto 96px'
    }
  }, "Pare de depender do antigo contexto da internet. As pessoas est\xE3o lendo conte\xFAdo onde a informa\xE7\xE3o as encontra, em vez de pesquisar. Prepare-se para ser encontrado.")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3,1fr)',
      gap: 32,
      marginBottom: 80,
      width: '100%'
    }
  }, items.map(([n, ic, d], i) => /*#__PURE__*/React.createElement(MlFade, {
    key: n,
    delay: .3 + i * .1,
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement(MlGlass, {
    radius: 16,
    padding: 4,
    style: {
      width: 200,
      height: 200,
      marginBottom: 32,
      boxSizing: 'border-box'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: MA + ic,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      borderRadius: 12
    }
  })), /*#__PURE__*/React.createElement("h3", {
    style: {
      fontWeight: 600,
      fontSize: 16,
      margin: '0 0 8px'
    }
  }, n), /*#__PURE__*/React.createElement("p", {
    style: {
      color: 'var(--ml-muted-foreground)',
      fontSize: 14,
      maxWidth: 250,
      margin: 0
    }
  }, d)))), /*#__PURE__*/React.createElement("p", {
    style: {
      color: 'var(--ml-muted-foreground)',
      fontSize: 14,
      fontStyle: 'italic'
    }
  }, "\"Se voc\xEA n\xE3o responder \xE0s perguntas, outra pessoa responder\xE1.\"")));
}
function MlSolution() {
  const f = [['Feed Curado', 'Estruturado algoritmicamente para promover profundidade e foco sobre rolagens rápidas infinitas.'], ['Ferramentas para Escritores', 'Monetize, organize e engaje sua base de inscritos com configuração mínima.'], ['Comunidade', 'Camadas de discussão integradas sobre leituras de formato longo, promovendo conexão.'], ['Distribuição', 'Mecanismo inteligente de polinização cruzada garantindo que seu conteúdo seja visto pelas mentes certas.']];
  return /*#__PURE__*/React.createElement("section", {
    style: {
      ...mlPad,
      paddingTop: 176,
      paddingBottom: 176,
      borderTop: '1px solid hsl(0 0% 20% / .3)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1280,
      margin: '0 auto'
    }
  }, /*#__PURE__*/React.createElement(MlEyebrow, null, "SOLU\xC7\xC3O"), /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: 60,
      fontWeight: 500,
      letterSpacing: '-0.025em',
      margin: '0 0 64px'
    }
  }, "A plataforma para conte\xFAdo ", /*#__PURE__*/React.createElement("span", {
    style: {
      ...serif,
      paddingRight: 4
    }
  }, "significativo")), /*#__PURE__*/React.createElement(MlGlass, {
    radius: 16,
    padding: 8,
    style: {
      width: '100%',
      aspectRatio: '3 / 1',
      marginBottom: 80,
      boxSizing: 'border-box'
    }
  }, /*#__PURE__*/React.createElement("video", {
    autoPlay: true,
    loop: true,
    muted: true,
    playsInline: true,
    src: VID + 'hf_20260325_125119_8e5ae31c-0021-4396-bc08-f7aebeb877a2.mp4',
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      borderRadius: 12,
      background: '#111'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(4,1fr)',
      gap: 32
    }
  }, f.map(([t, d]) => /*#__PURE__*/React.createElement("div", {
    key: t
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      fontWeight: 600,
      fontSize: 16,
      margin: '0 0 8px'
    }
  }, t), /*#__PURE__*/React.createElement("p", {
    style: {
      color: 'var(--ml-muted-foreground)',
      fontSize: 14,
      margin: 0
    }
  }, d))))));
}
function MlCTA() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      position: 'relative',
      height: 800,
      borderTop: '1px solid hsl(0 0% 20% / .3)',
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(ellipse at center, #1d2624 0%, #000 70%)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,.45)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      zIndex: 10,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      maxWidth: 672,
      padding: '0 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 32
    }
  }, /*#__PURE__*/React.createElement(MlLogo, {
    size: "lg",
    withText: false
  })), /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: 72,
      ...serif,
      margin: '0 0 24px',
      lineHeight: 1
    }
  }, "Comece sua Jornada"), /*#__PURE__*/React.createElement("p", {
    style: {
      color: 'var(--ml-muted-foreground)',
      fontSize: 18,
      margin: '0 0 40px'
    }
  }, "Junte-se a uma comunidade crescente de leitores e escritores que valorizam o foco, o insight e o design belamente simples."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(MlButton, null, "Inscreva-se Agora"), /*#__PURE__*/React.createElement(MlButton, {
    variant: "glass"
  }, "Comece a Escrever"))));
}
function MlFooter() {
  return /*#__PURE__*/React.createElement("footer", {
    style: {
      ...mlPad,
      paddingTop: 48,
      paddingBottom: 48,
      borderTop: '1px solid hsl(0 0% 20% / .3)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: 14,
      color: 'var(--ml-muted-foreground)'
    }
  }, /*#__PURE__*/React.createElement("div", null, "\xA9 2026 Mindloop. Todos os direitos reservados."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 32
    }
  }, ['Privacidade', 'Termos', 'Contato'].map(l => /*#__PURE__*/React.createElement("a", {
    key: l,
    href: "#",
    style: {
      color: 'inherit',
      textDecoration: 'none'
    }
  }, l))));
}
Object.assign(window, {
  MlNavbar,
  MlHero,
  MlSearchChanged,
  MlSolution,
  MlCTA,
  MlFooter
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/mindloop/mindloop-sections.jsx", error: String((e && e.message) || e) }); }

// ui_kits/portfolio/portfolio-sections.jsx
try { (() => {
const {
  PfButton,
  PfGridCard,
  PfArrowButton,
  PfTechLogo,
  PfField,
  PfFieldButton,
  PfSocialIcon
} = window.PedroBorelaDesignSystem_050615;
const PA = '../../assets/portfolio/';
const pfWrap = {
  maxWidth: 1280,
  margin: '0 auto',
  padding: '0 40px',
  boxSizing: 'border-box'
};
const pfHead = {
  fontSize: 36,
  fontWeight: 600,
  margin: 0,
  background: 'var(--pf-gradient-text)',
  WebkitBackgroundClip: 'text',
  color: 'transparent'
};
function PfNavbar() {
  const links = ['Início', 'Sobre', 'Projetos', 'Stack', 'Experiência', 'Contato'];
  return /*#__PURE__*/React.createElement("header", {
    style: {
      position: 'sticky',
      top: 0,
      zIndex: 50,
      background: 'rgba(0,0,0,.9)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      ...pfWrap,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '20px 40px'
    }
  }, /*#__PURE__*/React.createElement("a", {
    href: "#home",
    style: {
      color: '#A3A3A3',
      fontWeight: 700,
      fontSize: 20,
      textDecoration: 'none'
    }
  }, "Pedro Borela"), /*#__PURE__*/React.createElement("ul", {
    style: {
      display: 'flex',
      gap: 24,
      listStyle: 'none',
      margin: 0,
      padding: 0
    }
  }, links.map(l => /*#__PURE__*/React.createElement("li", {
    key: l
  }, /*#__PURE__*/React.createElement("a", {
    href: '#' + l,
    style: {
      color: '#A3A3A3',
      fontSize: 16,
      textDecoration: 'none'
    },
    onMouseEnter: e => e.target.style.color = '#fff',
    onMouseLeave: e => e.target.style.color = '#A3A3A3'
  }, l))))));
}
function PfHero() {
  return /*#__PURE__*/React.createElement("section", {
    id: "home",
    style: {
      minHeight: 640,
      position: 'relative',
      display: 'flex',
      flexDirection: 'column'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      ...pfWrap,
      width: '100%',
      marginTop: 120,
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 30,
      fontWeight: 500,
      color: '#fff',
      margin: 0
    }
  }, "Ol\xE1, eu sou o Pedro ", /*#__PURE__*/React.createElement("span", {
    className: "waving-hand"
  }, "\uD83E\uDD18")), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 60,
      fontWeight: 900,
      lineHeight: 1.5,
      margin: 0,
      background: 'var(--pf-gradient-text)',
      WebkitBackgroundClip: 'text',
      color: 'transparent'
    }
  }, "Desenvolvimento full-stack, dados e interfaces")), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      margin: '24px 40px',
      border: '1px dashed #1C1C21',
      borderRadius: 8,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#62646C',
      fontSize: 14
    }
  }, "Cena 3D (HackerRoom \xB7 React logo \xB7 an\xE9is \xB7 cubo) \u2014 renderizada em Three.js no site real"), /*#__PURE__*/React.createElement("div", {
    style: {
      ...pfWrap,
      width: '100%',
      paddingBottom: 28
    }
  }, /*#__PURE__*/React.createElement("a", {
    href: "#Projetos"
  }, /*#__PURE__*/React.createElement(PfButton, {
    beam: true,
    style: {
      minWidth: 384
    }
  }, "Ver projetos"))));
}
function PfAbout() {
  const [copied, setCopied] = React.useState(false);
  return /*#__PURE__*/React.createElement("section", {
    id: "Sobre",
    style: {
      ...pfWrap,
      margin: '80px auto'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0,1fr))',
      gap: 20
    }
  }, /*#__PURE__*/React.createElement(PfGridCard, {
    image: PA + 'grid1.png',
    title: "Desenvolvimento full-stack"
  }, "Na Origenow, desenvolvo sistemas internos, integra\xE7\xF5es de APIs e webhooks para conectar ferramentas de opera\xE7\xE3o, comunica\xE7\xE3o e m\xEDdia."), /*#__PURE__*/React.createElement(PfGridCard, {
    image: PA + 'grid2.png',
    title: "Forma\xE7\xE3o e atua\xE7\xE3o t\xE9cnica"
  }, "Sou t\xE9cnico em Redes e graduando em Sistemas de Informa\xE7\xE3o no IF Sudeste MG. Trabalho principalmente com React, Next.js, Node.js, Three.js e GSAP."), /*#__PURE__*/React.createElement(PfGridCard, {
    title: "Manhua\xE7u, Minas Gerais"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: 200,
      borderRadius: 24,
      background: 'radial-gradient(circle at 50% 50%, #1C1C21, #010103 70%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#62646C',
      fontSize: 13,
      marginBottom: 16
    }
  }, "Globo 3D (react-globe.gl)"), "Atuo presencialmente em Manhua\xE7u e de forma remota em outros projetos.", /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 40
    }
  }, /*#__PURE__*/React.createElement(PfButton, {
    beam: true,
    fullWidth: true
  }, "Entrar em contato"))), /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: 'span 2'
    }
  }, /*#__PURE__*/React.createElement(PfGridCard, {
    image: PA + 'grid3.png',
    imageHeight: 266,
    title: "Trabalho e pesquisa"
  }, "Durante o curso de Sistemas de Informa\xE7\xE3o, participei de pesquisas sobre jogos digitais aplicados ao ensino de ingl\xEAs e do desenvolvimento de uma plataforma de realidade virtual, apresentada em Salvador.")), /*#__PURE__*/React.createElement(PfGridCard, {
    image: PA + 'grid4.png',
    imageHeight: 126,
    imageFit: "cover"
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      textAlign: 'center',
      margin: '0 0 8px'
    }
  }, "Contato direto"), /*#__PURE__*/React.createElement("div", {
    onClick: () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    },
    style: {
      cursor: 'pointer',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: PA + (copied ? 'tick.svg' : 'copy.svg'),
    alt: "copiar"
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 22,
      fontWeight: 500,
      margin: 0,
      background: 'var(--pf-gradient-text)',
      WebkitBackgroundClip: 'text',
      color: 'transparent'
    }
  }, "pborela2014@gmail.com")))));
}
const pfProjects = [{
  title: 'Trilha Fashion',
  desc: 'Landing do programa oficial de aceleração TikTok Shop para vendedores de moda.',
  sub: 'Next.js, React e Tailwind, com foco em conversão e performance.',
  tags: ['react.svg', 'tailwindcss.png', 'typescript.png']
}, {
  title: 'Consulta em Massa TTS',
  desc: 'Sistema de pesquisa e analytics de marketplace da Origenow.',
  sub: 'Next.js, Node e PostgreSQL para consultas em lote e dashboards.',
  tags: ['react.svg', 'typescript.png']
}, {
  title: 'Memória Sineira MG',
  desc: 'Acervo digital do ofício de sineiro em Ouro Preto e Mariana.',
  sub: 'Next.js, Cloudflare Workers e D1.',
  tags: ['react.svg', 'tailwindcss.png']
}];
function PfProjects() {
  const [i, setI] = React.useState(0);
  const p = pfProjects[i];
  const go = d => setI(x => (x + d + pfProjects.length) % pfProjects.length);
  return /*#__PURE__*/React.createElement("section", {
    id: "Projetos",
    style: {
      ...pfWrap,
      margin: '80px auto'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: pfHead
  }, "Projetos"), /*#__PURE__*/React.createElement("p", {
    style: {
      color: '#AFB0B6',
      marginTop: 16,
      maxWidth: 768
    }
  }, "Sele\xE7\xE3o de sistemas, sites e aplica\xE7\xF5es desenvolvidos para e-commerce, opera\xE7\xF5es internas, pesquisa e patrim\xF4nio cultural."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 20,
      marginTop: 48
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      gap: 20,
      padding: 40,
      boxShadow: '0 25px 50px -12px #0E0E10',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: PA + 'spotlight1.png',
    alt: "",
    style: {
      position: 'absolute',
      top: 0,
      right: 0,
      width: '100%',
      height: 384,
      objectFit: 'cover',
      borderRadius: 12
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      padding: 12,
      width: 'fit-content',
      borderRadius: 8,
      backdropFilter: 'blur(64px)',
      background: '#13202F',
      border: '0.2px solid #11212D'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: PA + 'project-logo1.png',
    alt: "",
    style: {
      width: 40,
      height: 40
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      gap: 20,
      color: '#AFB0B6',
      margin: '20px 0'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: '#fff',
      fontSize: 24,
      fontWeight: 600,
      margin: 0
    }
  }, p.title), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0
    }
  }, p.desc), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0
    }
  }, p.sub)), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12
    }
  }, p.tags.map(t => /*#__PURE__*/React.createElement(PfTechLogo, {
    key: t,
    src: PA + t
  }))), /*#__PURE__*/React.createElement("a", {
    href: "#",
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      color: '#AFB0B6',
      textDecoration: 'none'
    }
  }, "Ver projeto ", /*#__PURE__*/React.createElement("img", {
    src: PA + 'arrow-up.png',
    style: {
      width: 12,
      height: 12
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      display: 'flex',
      justifyContent: 'space-between',
      marginTop: 28
    }
  }, /*#__PURE__*/React.createElement(PfArrowButton, {
    iconSrc: PA + 'left-arrow.png',
    onClick: () => go(-1)
  }), /*#__PURE__*/React.createElement(PfArrowButton, {
    iconSrc: PA + 'right-arrow.png',
    onClick: () => go(1)
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      border: '1px solid #1C1C21',
      background: '#0E0E10',
      borderRadius: 8,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#62646C',
      fontSize: 14,
      minHeight: 420
    }
  }, "Monitor 3D exibindo a capa de \"", p.title, "\"")));
}
function PfContact() {
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const submit = e => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 1200);
  };
  return /*#__PURE__*/React.createElement("section", {
    id: "Contato",
    style: {
      ...pfWrap,
      margin: '80px auto'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      minHeight: 760,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'url(' + PA + 'terminal.png) center/contain no-repeat'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 576,
      width: '100%',
      padding: '0 40px',
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: pfHead
  }, "Contato"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 18,
      color: '#AFB0B6',
      marginTop: 12
    }
  }, "Entre em contato para conversar sobre desenvolvimento de sites, sistemas, integra\xE7\xF5es ou outros projetos digitais."), /*#__PURE__*/React.createElement("form", {
    onSubmit: submit,
    style: {
      marginTop: 48,
      display: 'flex',
      flexDirection: 'column',
      gap: 28
    }
  }, /*#__PURE__*/React.createElement(PfField, {
    label: "Nome",
    placeholder: "Ex.: Maria Silva"
  }), /*#__PURE__*/React.createElement(PfField, {
    label: "E-mail",
    placeholder: "Ex.: maria@empresa.com.br"
  }), /*#__PURE__*/React.createElement(PfField, {
    label: "Mensagem",
    multiline: true,
    placeholder: "Descreva brevemente o seu projeto."
  }), /*#__PURE__*/React.createElement(PfFieldButton, {
    iconSrc: PA + 'arrow-up.png',
    disabled: loading
  }, loading ? 'Enviando...' : sent ? 'Sua mensagem foi enviada!' : 'Enviar mensagem')))));
}
function PfFooter() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      ...pfWrap,
      paddingTop: 28,
      paddingBottom: 12,
      borderTop: '1px solid #1C1C21',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 20,
      color: '#62646C'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", null, "pborela2014@gmail.com"), /*#__PURE__*/React.createElement("span", null, "|"), /*#__PURE__*/React.createElement("span", null, "Manhua\xE7u, MG")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(PfSocialIcon, {
    src: PA + 'github.svg',
    label: "GitHub"
  }), /*#__PURE__*/React.createElement(PfSocialIcon, {
    src: PA + 'instagram.svg',
    label: "Instagram"
  }), /*#__PURE__*/React.createElement(PfSocialIcon, {
    src: PA + 'twitter.svg',
    label: "X"
  })), /*#__PURE__*/React.createElement("p", null, "\xA9 2026 Pedro Borela. Todos os direitos reservados"));
}
Object.assign(window, {
  PfNavbar,
  PfHero,
  PfAbout,
  PfProjects,
  PfContact,
  PfFooter
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/portfolio/portfolio-sections.jsx", error: String((e && e.message) || e) }); }

__ds_ns.CpButton = __ds_scope.CpButton;

__ds_ns.CpMaterialCard = __ds_scope.CpMaterialCard;

__ds_ns.CpNavLink = __ds_scope.CpNavLink;

__ds_ns.CpProposalCard = __ds_scope.CpProposalCard;

__ds_ns.CpSectionHeading = __ds_scope.CpSectionHeading;

__ds_ns.CpSocialLink = __ds_scope.CpSocialLink;

__ds_ns.FeButton = __ds_scope.FeButton;

__ds_ns.FeField = __ds_scope.FeField;

__ds_ns.FeModal = __ds_scope.FeModal;

__ds_ns.FeOrderCard = __ds_scope.FeOrderCard;

__ds_ns.FeProductCard = __ds_scope.FeProductCard;

__ds_ns.FeSectionCard = __ds_scope.FeSectionCard;

__ds_ns.FeStatusBadge = __ds_scope.FeStatusBadge;

__ds_ns.FeTimeline = __ds_scope.FeTimeline;

__ds_ns.FeToast = __ds_scope.FeToast;

__ds_ns.GsAnimatedTitle = __ds_scope.GsAnimatedTitle;

__ds_ns.GsAudioIndicator = __ds_scope.GsAudioIndicator;

__ds_ns.GsBentoCard = __ds_scope.GsBentoCard;

__ds_ns.GsBentoTilt = __ds_scope.GsBentoTilt;

__ds_ns.GsButton = __ds_scope.GsButton;

__ds_ns.GsLoader = __ds_scope.GsLoader;

__ds_ns.GsNavLink = __ds_scope.GsNavLink;

__ds_ns.MlButton = __ds_scope.MlButton;

__ds_ns.MlEmailCapture = __ds_scope.MlEmailCapture;

__ds_ns.MlEyebrow = __ds_scope.MlEyebrow;

__ds_ns.MlGlass = __ds_scope.MlGlass;

__ds_ns.MlLogo = __ds_scope.MlLogo;

__ds_ns.PfArrowButton = __ds_scope.PfArrowButton;

__ds_ns.PfButton = __ds_scope.PfButton;

__ds_ns.PfField = __ds_scope.PfField;

__ds_ns.PfFieldButton = __ds_scope.PfFieldButton;

__ds_ns.PfGridCard = __ds_scope.PfGridCard;

__ds_ns.PfSocialIcon = __ds_scope.PfSocialIcon;

__ds_ns.PfTechLogo = __ds_scope.PfTechLogo;

})();
