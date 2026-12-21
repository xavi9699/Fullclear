"use client";

import { useEffect, useState } from "react";
import { guardarPreferencias } from "@/app/acciones";

// Lluvia de mini logros en el fondo de la web.
// Las posiciones salen de un generador con semilla fija, así el servidor y el navegador
// pintan lo mismo. Todo se anima con CSS (solo transform), que es lo más ligero.

const STORAGE_KEY = "fc:lluvia";
export const RAIN_EVENT = "fc:lluvia-cambio";

const COLORS = ["#9AA3B2", "#9AA3B2", "#5FB37D", "#5B9BE0", "#5B9BE0", "#A77BE6", "#D9B25F", "#D9B25F"];

const SHAPES = [
  // trofeo
  <g key="t"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" /><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" /></g>,
  // estrella
  <path key="s" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  // medalla
  <g key="m"><circle cx="12" cy="14" r="6" /><path d="M8.5 9 6 3h4l2 4 2-4h4l-2.5 6" /></g>,
  // escudo con check
  <g key="e"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></g>,
  // hexágono (insignia)
  <path key="h" d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" />,
  // anillo de FullClear
  <g key="f"><path d="M17.16 4.63A9 9 0 1 0 20.69 9.67" /><path d="M7.6 12.4l3.2 3.2L21.2 5.2" /></g>,
];

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const DROPS = (() => {
  const r = rng(20261220);
  return Array.from({ length: 28 }, (_, i) => {
    const size = 14 + Math.round(r() * 18); // 14–32 px
    const depth = size / 32; // los grandes parecen más cercanos: caen más rápido y se ven más
    return {
      id: i,
      left: Math.round(r() * 1000) / 10, // %
      size,
      duration: Math.round(34 - depth * 16 + r() * 8), // s
      delay: -Math.round(r() * 40), // negativo: ya están repartidos al cargar
      sway: Math.round(10 + r() * 30), // px de vaivén lateral
      swayDuration: Math.round(5 + r() * 5),
      spin: Math.round((r() - 0.5) * 120), // grados de giro durante la caída
      opacity: Math.round((0.12 + depth * 0.2) * 100) / 100,
      color: COLORS[Math.floor(r() * COLORS.length)],
      shape: Math.floor(r() * SHAPES.length),
    };
  });
})();

/**
 * `accountPref`: preferencia guardada en la cuenta (si hay sesión y base de datos). Manda sobre la del navegador.
 */
export function AchievementRain({ accountPref = null }: { accountPref?: boolean | null }) {
  const [on, setOn] = useState(accountPref ?? true);

  useEffect(() => {
    const read = () => {
      try {
        if (accountPref !== null) localStorage.setItem(STORAGE_KEY, accountPref ? "on" : "off");
        setOn(localStorage.getItem(STORAGE_KEY) !== "off");
      } catch {}
    };
    read();
    const onChange = () => {
      try {
        setOn(localStorage.getItem(STORAGE_KEY) !== "off");
      } catch {}
    };
    window.addEventListener(RAIN_EVENT, onChange);
    return () => window.removeEventListener(RAIN_EVENT, onChange);
  }, [accountPref]);

  if (!on) return null;
  return (
    <div className="rain" aria-hidden="true">
      {DROPS.map((d) => (
        <span
          key={d.id}
          className="drop"
          style={{
            left: `${d.left}%`,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
            ["--spin" as string]: `${d.spin}deg`,
          }}
        >
          <span
            className="sway"
            style={{ animationDuration: `${d.swayDuration}s`, ["--sway" as string]: `${d.sway}px` }}
          >
            <svg
              width={d.size}
              height={d.size}
              viewBox="0 0 24 24"
              fill="none"
              stroke={d.color}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ opacity: d.opacity }}
            >
              {SHAPES[d.shape]}
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}

/** Cambia la lluvia y avisa a la página (y a la cuenta, si hay sesión). */
export function setRain(on: boolean, saveToAccount: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {}
  window.dispatchEvent(new Event(RAIN_EVENT));
  if (saveToAccount) guardarPreferencias({ rain: on }).catch(() => {});
}

/** Botón del pie de página para activar o desactivar la lluvia. */
export function RainToggle({ accountPref = null, loggedIn = false }: { accountPref?: boolean | null; loggedIn?: boolean }) {
  const [on, setOn] = useState(accountPref ?? true);
  useEffect(() => {
    const read = () => {
      try {
        setOn(localStorage.getItem(STORAGE_KEY) !== "off");
      } catch {}
    };
    read();
    window.addEventListener(RAIN_EVENT, read);
    return () => window.removeEventListener(RAIN_EVENT, read);
  }, []);
  return (
    <button
      type="button"
      className="linkish"
      style={{ color: "var(--muted)", fontSize: 13 }}
      onClick={() => setRain(!on, loggedIn)}
      aria-pressed={on}
    >
      Lluvia de logros: {on ? "activada" : "desactivada"}
    </button>
  );
}
