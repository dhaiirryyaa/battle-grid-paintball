import { Shield, Eye, Crosshair, UserCheck, Umbrella, Sparkles } from 'lucide-react';
import { GEAR_ITEMS } from '../data/venueData';

const ICONS = [Eye, Shield, Crosshair, UserCheck, Umbrella, Sparkles];

export default function GearAndSafety({outdoor}) {
  return (
    <section id="gear" className="relative py-20 lg:py-24 bg-[#080808] border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <p className="font-mono text-xs tracking-[0.25em] text-[#ff555d] uppercase mb-2">
            // Zero Compromise
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white">
            Gear, Safety & <span className="text-[#ff555d]">Facilities</span>
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            Show up in comfortable clothes and closed-toe sports shoes—we supply every piece of
            protective gear, freshly sanitized before each drop.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {GEAR_ITEMS.filter(item=>!outdoor||item.code!=='TURF-05').map((item, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            return (
              <div
                key={item.code}
                className="bg-[#151515] border border-white/10 hover:border-[#ef2530]/45 p-6 clip-tactical-sm transition-colors group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 bg-[#cd1320]/10 border border-[#ef2530]/30 text-[#ff555d] flex items-center justify-center rounded-sm group-hover:bg-[#cd1320] group-hover:text-white transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-slate-500">
                    {item.code}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold uppercase text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.detail}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
