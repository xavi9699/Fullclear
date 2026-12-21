"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { destacarLogro, fijarJuego, guardarPreferencias } from "@/app/acciones";
import { setRain } from "./AchievementRain";
import { AchIcon } from "./ui";

export interface FeaturedItem {
  appid: number;
  apiname: string;
  name: string;
  gameName: string;
  icon: string;
  percent: number | null;
}

export interface PinnedItem {
  appid: number;
  name: string;
}

function Toggle({ label, help, checked, onChange }: { label: string; help: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="setting">
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="strong" style={{ display: "block" }}>{label}</span>
        <span className="muted" style={{ fontSize: 13 }}>{help}</span>
      </span>
      <input type="checkbox" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function SettingsPanel(props: {
  steamid: string;
  inRanking: boolean;
  rain: boolean;
  featured: FeaturedItem[];
  pinned: PinnedItem[];
  maxFeatured: number;
  maxPinned: number;
}) {
  const [inRanking, setInRanking] = useState(props.inRanking);
  const [rain, setRainState] = useState(props.rain);
  const [featured, setFeatured] = useState(props.featured);
  const [pinned, setPinned] = useState(props.pinned);
  const [saved, setSaved] = useState("");
  const [, start] = useTransition();

  const flash = (msg: string) => {
    setSaved(msg);
    setTimeout(() => setSaved(""), 2500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <p className="muted" aria-live="polite" style={{ fontSize: 13, minHeight: 18 }}>{saved}</p>

      <section className="card settings-card">
        <h2 style={{ fontSize: 20 }}>Perfil</h2>
        <Toggle
          label="Aparecer en el ranking"
          help="El ranking llegará en la próxima versión. Si lo desactivas, tu perfil no saldrá en él."
          checked={inRanking}
          onChange={(v) => {
            setInRanking(v);
            start(async () => {
              const r = await guardarPreferencias({ hideInRanking: !v });
              flash(r.ok ? "Guardado." : "No se ha podido guardar.");
            });
          }}
        />
        <Toggle
          label="Lluvia de logros"
          help="Los mini logros que caen por el fondo de la web. Se guarda en tu cuenta para todos tus dispositivos."
          checked={rain}
          onChange={(v) => {
            setRainState(v);
            setRain(v, true);
            flash("Guardado.");
          }}
        />
      </section>

      <section className="card settings-card">
        <div className="row-between">
          <h2 style={{ fontSize: 20 }}>Logros destacados</h2>
          <span className="muted" style={{ fontSize: 13 }}>{featured.length} de {props.maxFeatured}</span>
        </div>
        {featured.length === 0 ? (
          <p className="muted" style={{ fontSize: 14 }}>
            Aún no has elegido ninguno, así que en tu perfil salen tus logros más raros. Para elegir, entra en un juego y pulsa la
            estrella ☆ de un logro conseguido.
          </p>
        ) : (
          featured.map((f) => (
            <div key={f.appid + f.apiname} className="setting">
              <AchIcon src={f.icon} percent={f.percent} size={44} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="strong" style={{ display: "block" }}>{f.name}</span>
                <Link href={`/juego/${f.appid}`} className="muted" style={{ fontSize: 13 }}>{f.gameName}</Link>
              </span>
              <button
                type="button"
                className="btn"
                style={{ height: 36 }}
                onClick={() =>
                  start(async () => {
                    const r = await destacarLogro(f.appid, f.apiname, false);
                    if (r.ok) setFeatured((list) => list.filter((x) => !(x.appid === f.appid && x.apiname === f.apiname)));
                    flash(r.ok ? "Quitado de destacados." : "No se ha podido guardar.");
                  })
                }
              >
                Quitar
              </button>
            </div>
          ))
        )}
      </section>

      <section className="card settings-card">
        <div className="row-between">
          <h2 style={{ fontSize: 20 }}>Juegos fijados en la vitrina</h2>
          <span className="muted" style={{ fontSize: 13 }}>{pinned.length} de {props.maxPinned}</span>
        </div>
        {pinned.length === 0 ? (
          <p className="muted" style={{ fontSize: 14 }}>
            Ninguno. Para fijar un juego arriba de tu vitrina, entra en él y pulsa «Fijar en mi vitrina».
          </p>
        ) : (
          pinned.map((g) => (
            <div key={g.appid} className="setting">
              <span style={{ flex: 1, minWidth: 0 }}>
                <Link href={`/juego/${g.appid}`} className="strong">{g.name}</Link>
              </span>
              <button
                type="button"
                className="btn"
                style={{ height: 36 }}
                onClick={() =>
                  start(async () => {
                    const r = await fijarJuego(g.appid, false);
                    if (r.ok) setPinned((list) => list.filter((x) => x.appid !== g.appid));
                    flash(r.ok ? "Juego quitado de la vitrina." : "No se ha podido guardar.");
                  })
                }
              >
                Quitar
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
