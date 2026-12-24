import { useState } from 'react';
import { Users, Clock, Flame, Target, CheckCircle2, Sparkles, ArrowUpRight } from 'lucide-react';
import { GAME_MODES } from '../data/venueData';

const scenes = { tdm: 'bg-cover.jpg', ctf: 'grid-6.webp', 'last-squad': 'grid-5.webp', corporate: 'bg-squads.jpg', birthday: 'grid-7.webp' };

export default function Activities({ capacity, onOpenBooking }) {
  function playerRange({minPlayers,maxPlayers}){
    const max=Math.min(capacity,maxPlayers);
    return (minPlayers===max?max:minPlayers+' – '+max)+' players';
  }
  const [selectedId, setSelectedId] = useState(GAME_MODES[0].id);
  const activeMode = GAME_MODES.find((m) => m.id === selectedId) || GAME_MODES[0];

  const handleBookMode = () => {
    if (activeMode.id === 'corporate') {
      onOpenBooking({ occasion: 'corporate', squadSize: Math.min(16,capacity) });
    } else if (activeMode.id === 'birthday') {
      onOpenBooking({ occasion: 'birthday', squadSize: 12 });
    } else {
      onOpenBooking({ occasion: 'standard', squadSize: 8 });
    }
  };

  return (
    <section id="activities" className="relative py-20 lg:py-28 bg-[#0c0c0c] border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="font-mono text-xs tracking-[0.25em] text-[#ff555d] uppercase mb-2">
              // Mission Briefing
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white">
              Arena <span className="text-[#ff555d]">Activities</span> & Modes
            </h2>
          </div>
          <p className="text-slate-400 max-w-md text-sm sm:text-base">
            Switch up your session every round. Our marshals coordinate game modes tailored to your
            squad size, experience level, and occasion.
          </p>
        </div>

        {/* Interactive layout */}
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Selector tabs */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {GAME_MODES.map((mode) => {
              const isActive = mode.id === selectedId;
              return (
                <button
                  key={mode.id}
                  onClick={() => setSelectedId(mode.id)}
                  className={`cursor-pointer text-left p-4 sm:p-5 border transition-all duration-200 clip-tactical-sm flex items-center justify-between gap-4 ${
                    isActive
                      ? 'bg-[#191919] border-[#ef2530]/70 shadow-lg shadow-[#ff444d]/5'
                      : 'bg-[#151515]/60 border-white/10 hover:border-white/25 hover:bg-[#141920]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="font-mono text-[10px] tracking-[0.2em] uppercase px-2 py-0.5 rounded-sm font-semibold"
                        style={{
                          backgroundColor: isActive ? `${mode.accent}22` : 'rgba(255,255,255,0.06)',
                          color: isActive ? mode.accent : '#94A3B8',
                        }}
                      >
                        {mode.code}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{playerRange(mode)}</span>
                    </div>
                    <h3
                      className={`font-display text-xl font-bold uppercase tracking-wide ${
                        isActive ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      {mode.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{mode.tagline}</p>
                  </div>
                  <div
                    className={`w-2.5 h-2.5 rounded-full shrink-0 transition-transform ${
                      isActive ? 'scale-125' : 'opacity-30'
                    }`}
                    style={{ backgroundColor: mode.accent }}
                  />
                </button>
              );
            })}
          </div>

          {/* Right: Active mode briefing card */}
          <div className="lg:col-span-7 bg-[#151515] border border-white/10 clip-tactical p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden">
            <div className="mode-image"><img loading="lazy" alt="" key={selectedId} src={`/images/${scenes[selectedId]}`} /></div>
            <div
              className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-[100px] opacity-20 pointer-events-none transition-colors duration-500"
              style={{ backgroundColor: activeMode.accent }}
            />
            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <span
                  className="font-mono text-xs uppercase tracking-[0.22em] px-3 py-1 rounded-sm font-semibold border"
                  style={{
                    color: activeMode.accent,
                    borderColor: `${activeMode.accent}44`,
                    backgroundColor: `${activeMode.accent}12`,
                  }}
                >
                  {activeMode.code} // Active Briefing
                </span>
                <div className="flex items-center gap-4 text-xs font-mono text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" style={{ color: activeMode.accent }} />
                    {activeMode.intensity}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {activeMode.duration}
                  </span>
                </div>
              </div>

              <h3 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
                {activeMode.name}
              </h3>
              <p className="mt-2 font-mono text-sm" style={{ color: activeMode.accent }}>
                {activeMode.tagline}
              </p>

              <p className="mt-5 text-slate-300 leading-relaxed text-sm sm:text-base">
                {activeMode.description}
              </p>

              <div className="mt-6 space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Match Highlights
                </p>
                {activeMode.objectives.map((obj) => (
                  <div key={obj} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <CheckCircle2
                      className="w-4 h-4 shrink-0 mt-0.5"
                      style={{ color: activeMode.accent }}
                    />
                    <span>{obj}</span>
                  </div>
                ))}
              </div>

              {/* Pro tip box */}
              <div className="mt-7 p-4 bg-black/40 border-l-2 border-white/20 flex items-start gap-3"
                style={{ borderLeftColor: activeMode.accent }}
              >
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" style={{ color: activeMode.accent }} />
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400 block">
                    Tactical Tip
                  </span>
                  <p className="text-sm text-slate-200 mt-0.5">{activeMode.proTip}</p>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm font-mono text-slate-300">
                <Users className="w-4 h-4 text-[#ff555d]" />
                <span>Recommended: {playerRange(activeMode)}</span>
              </div>
              <button
                onClick={handleBookMode}
                className="cursor-pointer inline-flex items-center gap-2 px-6 py-3 font-display font-bold uppercase tracking-wider text-sm text-black clip-tactical-sm transition-transform active:scale-95"
                style={{ backgroundColor: activeMode.accent }}
              >
                <Target className="w-4 h-4" />
                Play This Mode
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
