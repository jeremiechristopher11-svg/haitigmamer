import React from "react";
import Marquee from "react-fast-marquee";

const items = ["eFootball", "FIFA · EA FC", "Free Fire", "PUBG Mobile", "Mobile Legends", "Call of Duty", "Valorant", "Genshin Impact"];

export default function GamesMarquee() {
  return (
    <div className="py-8 border-y border-white/5 bg-zinc-950/50 overflow-hidden">
      <Marquee gradient gradientColor="#09090B" gradientWidth={100} speed={40} pauseOnHover>
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-6 mx-8">
            <span className="text-4xl md:text-6xl font-black tracking-tighter text-transparent" style={{ WebkitTextStroke: "1px rgba(234,179,8,0.35)" }}>
              {it}
            </span>
            <span className="w-2 h-2 rounded-full bg-yellow-500/60" />
          </div>
        ))}
      </Marquee>
    </div>
  );
}
