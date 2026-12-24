import { useState } from 'react';
import { Check, Zap, Users, Plus, Minus, ArrowRight, Calculator } from 'lucide-react';
import { minimum } from '../booking';
import { PACKAGE_MODES, EXTRA_AMMO_ADDON } from '../data/venueData';

export default function Packages({ capacity, onOpenBooking, packages, ammoPrice }) {
  const [mode, setMode] = useState('standard');
  const [selectedPkgId, setSelectedPkgId] = useState(packages[1].id);
  const [squadSize, setSquadSize] = useState(8);
  const [extraAmmoPacks, setExtraAmmoPacks] = useState(0);

  const activePkg = packages.find((p) => p.id === selectedPkgId) || packages[1];
  const basePrice = activePkg.pricePerPlayer[mode];
  const ammoCostPerPlayer = extraAmmoPacks * ammoPrice;
  const totalPerPlayer = basePrice + ammoCostPerPlayer;
  const grandTotal = totalPerPlayer * squadSize;
  const standardTotal =
    (activePkg.pricePerPlayer.standard + ammoCostPerPlayer) * squadSize;
  const savings = Math.max(0, standardTotal - grandTotal);

  const handleModeChange = (newMode) => {
    setMode(newMode);
    if (newMode === 'birthday' && squadSize < 8) setSquadSize(8);
    if (newMode === 'corporate' && squadSize < 12) setSquadSize(12);
  };

  return (
    <section id="packages" className="relative py-20 lg:py-28 bg-[#080808] border-t border-white/5">
      <div className="absolute inset-0 tactical-dots opacity-35 pointer-events-none" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <p className="font-mono text-xs tracking-[0.25em] text-[#ff555d] uppercase mb-2">
            // Clear, Upfront Pricing
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white">
            Loadout <span className="text-[#ff555d]">Packages</span>
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            Every package includes full protective gear, anti-fog mask, briefing, and referee.
            Choose your group type to see prices per player.
          </p>

          {/* Category Toggle */}
          <div className="mt-8 inline-flex flex-wrap justify-center gap-1.5 p-1.5 bg-[#151515] border border-white/10 rounded-lg">
            {PACKAGE_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => handleModeChange(m.id)}
                className={`cursor-pointer px-4 py-2 rounded-md text-xs sm:text-sm font-display font-semibold uppercase tracking-wider transition-all ${
                  mode === m.id
                    ? 'bg-[#cd1320] text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="mt-2 font-mono text-[11px] text-slate-400">
            {activePkg.rounds ? `Minimum ${minimum[mode]} players` : PACKAGE_MODES.find((m) => m.id === mode)?.note}
          </p>
        </div>

        {/* Package Cards */}
        <div className={packages.length===4?'grid sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch':'grid md:grid-cols-3 gap-6 items-stretch'}>
          {packages.map((pkg) => {
            const price = pkg.pricePerPlayer[mode];
            const isSelected = pkg.id === selectedPkgId;
            return (
              <div
                key={pkg.id}
                onClick={() => setSelectedPkgId(pkg.id)}
                className={`cursor-pointer relative flex flex-col justify-between p-6 sm:p-8 border transition-all duration-300 clip-tactical ${
                  pkg.popular
                    ? 'bg-[#181818] border-[#ef2530] shadow-xl shadow-[#ff444d]/10 md:-translate-y-2'
                    : isSelected
                    ? 'bg-[#181818] border-[#ef2530]/60'
                    : 'bg-[#151515]/90 border-white/10 hover:border-white/25'
                }`}
              >
                {pkg.popular && (
                  <div className="absolute top-0 right-5 bg-[#cd1320] text-white font-mono text-[10px] font-bold uppercase tracking-[0.2em] px-3 py-1 flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    {pkg.badge}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs text-slate-400 uppercase tracking-widest">
                      {!pkg.popular ? pkg.badge : 'Squad Favorite'}
                    </span>
                    <span className="font-mono text-xs text-[#ff555d] bg-[#cd1320]/10 px-2 py-0.5 rounded">
                      {pkg.pellets} Pellets
                    </span>
                  </div>

                  <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                    {pkg.name}
                  </h3>
                  <p className="text-xs font-mono text-slate-400 mt-1">{pkg.rounds ? pkg.rounds+' rounds' : pkg.duration}</p>

                  <div className="mt-5 flex flex-wrap items-baseline gap-1.5">
                    {pkg.originalPrice?.[mode]>price&&<del className="text-slate-400 text-lg">₹{pkg.originalPrice[mode]}</del>}
                    <span className="font-display text-4xl sm:text-5xl font-bold text-white">
                      ₹{price}
                    </span>
                    <span className="text-xs font-mono text-slate-400">/ player</span>
                  </div>
                  {price < pkg.pricePerPlayer.standard && (
                    <p className="text-xs font-mono text-[#ff555d] mt-1">
                      Save ₹{pkg.pricePerPlayer.standard - price}/player vs standard rate
                    </p>
                  )}

                  {pkg.description&&<p className="mt-4 text-sm text-slate-300 leading-relaxed">{pkg.description}</p>}

                  <ul className="mt-6 space-y-3 border-t border-white/10 pt-5">
                    {pkg.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-200">
                        <Check className="w-4 h-4 text-[#ff555d] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenBooking({
                      packageId: pkg.id,
                      occasion: mode,
                      squadSize,
                      extraAmmoPacks,
                    });
                  }}
                  className={`cursor-pointer mt-8 w-full py-3.5 font-display font-bold uppercase tracking-wider text-sm clip-tactical-sm flex items-center justify-center gap-2 transition-all active:scale-95 ${
                    pkg.popular
                      ? 'bg-[#cd1320] hover:bg-[#e71a27] text-white'
                      : 'bg-white/10 hover:bg-[#cd1320] text-white'
                  }`}
                >
                  Book {pkg.name}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Interactive Squad Cost Estimator */}
        <div className="mt-12 bg-[#151515] border border-white/10 clip-tactical p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            {/* Controls */}
            <div className="flex-1 space-y-6">
              <div className="flex items-center gap-2.5">
                <Calculator className="w-5 h-5 text-[#ff555d]" />
                <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white">
                  Squad Cost Estimator
                </h3>
                <span className="font-mono text-[10px] uppercase tracking-widest bg-white/10 text-slate-300 px-2 py-0.5 rounded">
                  Live
                </span>
              </div>

              {/* Squad Size Slider */}
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-slate-300 flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#ff555d]" />
                    Squad Size
                  </span>
                  <span className="font-mono font-bold text-[#ff555d] text-base">
                    {squadSize} Players
                  </span>
                </div>
                <input
                  type="range" disabled={minimum[mode]===capacity}
                  min={minimum[mode]}
                  max={capacity}
                  value={squadSize}
                  onChange={(e) => setSquadSize(Number(e.target.value))}
                  className="w-full volt-slider"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                  <span>{minimum[mode]}</span><span>{capacity}</span>
                </div>
              </div>

              {/* Extra Ammo Add-on */}
              <div className="flex flex-wrap items-center justify-between gap-4 bg-white/5 border border-white/10 p-4 rounded">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {EXTRA_AMMO_ADDON.label}{' '}
                    <span className="text-[#ff555d] font-mono text-xs ml-1">
                      +₹{ammoPrice}/player
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">{EXTRA_AMMO_ADDON.description}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setExtraAmmoPacks(Math.max(0, extraAmmoPacks - 1))}
                    className="cursor-pointer w-8 h-8 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                    aria-label="Decrease ammo packs"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-mono font-bold text-white w-5 text-center">
                    {extraAmmoPacks}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExtraAmmoPacks(Math.min(4, extraAmmoPacks + 1))}
                    className="cursor-pointer w-8 h-8 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                    aria-label="Increase ammo packs"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="lg:w-80 bg-black/50 border border-[#ef2530]/30 p-6 clip-tactical-sm shrink-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400">
                Estimated Total
              </p>
              <p className="mt-1 font-display text-4xl font-bold text-[#ff555d]">
                ₹{grandTotal.toLocaleString('en-IN')}
              </p>
              <div className="mt-3 space-y-1.5 text-xs font-mono text-slate-300 border-t border-white/10 pt-3">
                <div className="flex justify-between">
                  <span>Package:</span>
                  <span className="text-white">{activePkg.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total pellets/player:</span>
                  <span className="text-white">
                    {activePkg.pellets + extraAmmoPacks * 50}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Per player:</span>
                  <span className="text-white">₹{totalPerPlayer}</span>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between text-[#ff555d]">
                    <span>Group savings:</span>
                    <span>-₹{savings.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>
              <button
                onClick={() =>
                  onOpenBooking({
                    packageId: activePkg.id,
                    occasion: mode,
                    squadSize,
                    extraAmmoPacks,
                  })
                }
                className="cursor-pointer mt-5 w-full bg-[#cd1320] hover:bg-[#e71a27] text-white font-display font-bold uppercase tracking-wider text-sm py-3 clip-tactical-sm transition-all active:scale-95"
              >
                Lock This Estimate
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
