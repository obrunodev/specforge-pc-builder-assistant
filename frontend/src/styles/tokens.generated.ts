/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.
 * Source: docs/design-system/tokens/tokens.json
 * Run `npm run tokens:build` to regenerate.
 */

export const designTokens = {
  meta: {
    name: "SpecForge Design Tokens",
    version: "1.0.0",
  },
  semantic: {
    color: {
      bg: {
        canvas: "#07090F",
        surface: "#0E131F",
        elevated: "#161D2E",
        interactive: "#232E47",
      },
      glass: {
        surface: "rgba(14, 19, 31, 0.78)",
        elevated: "rgba(22, 29, 46, 0.88)",
        highlight: "rgba(241, 245, 249, 0.06)",
      },
      border: {
        subtle: "rgba(226, 232, 240, 0.12)",
        strong: "rgba(226, 232, 240, 0.24)",
        focus: "#22D3EE",
      },
      text: {
        primary: "#F1F5F9",
        secondary: "#B6C2D9",
        muted: "#8B9BB8",
        inverse: "#07090F",
      },
      accent: {
        primary: "#22D3EE",
        primaryHover: "#67E8F9",
        primaryText: "#67E8F9",
        secondary: "#A78BFA",
      },
      status: {
        success: "#34D399",
        successBg: "rgba(52, 211, 153, 0.14)",
        warning: "#FBBF24",
        warningBg: "rgba(251, 191, 36, 0.14)",
        danger: "#F87171",
        dangerBg: "rgba(248, 113, 113, 0.14)",
        info: "#60A5FA",
        infoBg: "rgba(96, 165, 250, 0.14)",
      },
      riskTier: {
        max_performance: {
          main: "#FB7185",
          bg: "rgba(251, 113, 133, 0.14)",
          border: "rgba(251, 113, 133, 0.38)",
        },
        balanced: {
          main: "#38BDF8",
          bg: "rgba(56, 189, 248, 0.14)",
          border: "rgba(56, 189, 248, 0.38)",
        },
        zero_headache: {
          main: "#34D399",
          bg: "rgba(52, 211, 153, 0.14)",
          border: "rgba(52, 211, 153, 0.38)",
        },
      },
      priceBand: {
        entry: "#94A3B8",
        mainstream: "#38BDF8",
        advanced: "#A78BFA",
        enthusiast: "#F59E0B",
      },
    },
  },
  typography: {
    fontFamily: {
      display: ["Space Grotesk", "system-ui", "sans-serif"],
      sans: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      mono: ["JetBrains Mono", "ui-monospace", "monospace"],
    },
    fontSize: {
      caption: "12px",
      bodySm: "13px",
      monoMd: "14px",
      body: "15px",
      h3: "18px",
      h2: "22px",
      h1: "28px",
      display: "36px",
    },
    fontWeight: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    lineHeight: {
      tight: 1.15,
      snug: 1.3,
      normal: 1.5,
      relaxed: 1.6,
    },
  },
  spacing: {
    "0": "0px",
    "1": "4px",
    "2": "8px",
    "3": "12px",
    "4": "16px",
    "5": "20px",
    "6": "24px",
    "8": "32px",
    "10": "40px",
    "12": "48px",
    "16": "64px",
  },
  radius: {
    xs: "4px",
    sm: "8px",
    md: "12px",
    lg: "16px",
    xl: "24px",
    full: "9999px",
  },
  shadow: {
    glass: "0 12px 32px rgba(2, 6, 23, 0.55), inset 0 1px 0 rgba(241, 245, 249, 0.08)",
    elevated: "0 20px 48px rgba(2, 6, 23, 0.70)",
    glowCyan: "0 0 24px rgba(34, 211, 238, 0.28)",
    glowRisk: "0 0 24px rgba(251, 113, 133, 0.28)",
    focusRing: "0 0 0 2px #07090F, 0 0 0 4px #22D3EE",
  },
  blur: {
    none: "0px",
    glassSm: "8px",
    glassMd: "16px",
    glassLg: "24px",
  },
  opacity: {
    disabled: 0.45,
    muted: 0.72,
    glass: 0.78,
    glassHigh: 0.88,
  },
  zIndex: {
    scene: 0,
    sceneLabels: 10,
    hud: 20,
    mascot: 30,
    drawer: 40,
    modal: 50,
    toast: 60,
    tooltip: 70,
  },
  breakpoint: {
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1280px",
    "2xl": "1536px",
  },
  motion: {
    duration: {
      instant: "100ms",
      fast: "180ms",
      normal: "280ms",
      slow: "450ms",
      partSnap: "650ms",
      cameraFocus: "750ms",
      mascotMinState: "900ms",
    },
    easing: {
      standard: [0.22, 1, 0.36, 1],
      decelerate: [0, 0, 0.2, 1],
      accelerate: [0.4, 0, 1, 1],
      mechanical: [0.16, 1, 0.3, 1],
    },
  },
  three: {
    scene: {
      background: "#07090F",
      floorColor: "#0B101B",
      fogNear: 10,
      fogFar: 24,
    },
    material: {
      caseFrame: "#1A2233",
      caseInterior: "#101624",
      glassTint: "#94B8D8",
      glassOpacity: 0.16,
      pcbDark: "#151C2C",
      brushedMetal: "#94A3B8",
      copperAccent: "#D97757",
      mattePlastic: "#1E293B",
      emissiveDefault: "#22D3EE",
    },
    light: {
      keyColor: "#F8FAFC",
      keyIntensity: 2.2,
      fillColor: "#93C5FD",
      fillIntensity: 0.9,
      rimColor: "#22D3EE",
      rimIntensity: 1.6,
      ambientIntensity: 0.45,
    },
    rgbByRiskTier: {
      max_performance: {
        primary: "#FB7185",
        secondary: "#F59E0B",
      },
      balanced: {
        primary: "#38BDF8",
        secondary: "#22D3EE",
      },
      zero_headache: {
        primary: "#34D399",
        secondary: "#22D3EE",
      },
    },
    rgbByPriceBand: {
      entry: {
        intensity: 0.35,
        color: "#94A3B8",
      },
      mainstream: {
        intensity: 0.75,
        color: "#38BDF8",
      },
      advanced: {
        intensity: 1.15,
        color: "#A78BFA",
      },
      enthusiast: {
        intensity: 1.5,
        color: "#22D3EE",
      },
    },
  },
} as const;

export type DesignTokens = typeof designTokens;
