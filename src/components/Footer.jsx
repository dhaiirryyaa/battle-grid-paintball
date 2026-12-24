import { MapPin, Clock } from 'lucide-react';

export default function Footer({ place,onOpenBooking }) {
  return (
    <footer className="bg-[#060606] border-t border-white/10 pt-14 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <a className="footer-logo" href="#home"><img src="/images/battle-grid.png" loading="lazy" alt="Battle Grid Paintball"/></a>
            <p className="mt-4 text-sm text-slate-400 max-w-md leading-relaxed">
              {place.description} · {place.area}
              Built for squads, birthdays, and high-energy corporate team-building events.
            </p>
            <button
              onClick={() => onOpenBooking()}
              className="cursor-pointer mt-5 inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-white bg-[#cd1320] hover:bg-[#e71a27] px-4 py-2 clip-tactical-sm transition-colors"
            >
              Book a Slot
            </button>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-mono text-xs uppercase tracking-[0.2em] text-slate-300 mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <a href="#activities" className="hover:text-[#ff555d] transition-colors">
                  Activities & Modes
                </a>
              </li>
              <li>
                <a href="#packages" className="hover:text-[#ff555d] transition-colors">
                  Packages & Pricing
                </a>
              </li>
              <li>
                <a href="#gallery" className="hover:text-[#ff555d] transition-colors">
                  Arena Gallery
                </a>
              </li>
              <li>
                <a href="#gear" className="hover:text-[#ff555d] transition-colors">
                  Gear & Safety
                </a>
              </li>
              <li>
                <a href="#location" className="hover:text-[#ff555d] transition-colors">
                  Directions & Map
                </a>
              </li>
              <li>
                <a href="#founders" className="hover:text-[#ff555d] transition-colors">
                  Meet the Co-Founders
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-mono text-xs uppercase tracking-[0.2em] text-slate-300 mb-4">
              Arena Info
            </h4>
            <div className="space-y-3 text-sm text-slate-400">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#ff555d] shrink-0 mt-0.5" />
                <span>{place.area}</span>
              </p>
              <p className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#ff555d] shrink-0 mt-0.5" />
                <span>{place.hours} (Daily)</span>
              </p>
              <a
                href={place.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block font-mono text-xs text-[#ff555d] hover:underline pt-1"
              >
                Open Google Maps →
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-slate-500">
          <p>© {new Date().getFullYear()} Battle Grid Paintball.</p>
          <a href="#" className="hover:text-volt">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
