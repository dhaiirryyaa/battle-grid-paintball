import { useState } from 'react';
import { MapPin, Clock, Navigation, Copy, Check, CalendarCheck } from 'lucide-react';
import { VENUE } from '../data/venueData';

export default function LocationSection({ onOpenBooking }) {
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(`${VENUE.name}, ${VENUE.address}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <section id="location" className="relative py-20 lg:py-28 bg-[#080808] border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Info Column */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="font-mono text-xs tracking-[0.25em] text-[#ff555d] uppercase mb-2">
                // Coordinates & Drop Zone
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white">
                Find The <span className="text-[#ff555d]">Arena</span>
              </h2>
              <p className="mt-3 text-slate-400 text-sm sm:text-base">
                Located in the heart of Rajarajeshwari Nagar, South Bengaluru—easy access with parking
                for squad vehicles and cabs.
              </p>

              <div className="mt-8 space-y-5">
                {/* Address */}
                <div className="bg-[#151515] border border-white/10 p-5 clip-tactical-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#ff555d] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                        Venue Address
                      </p>
                      <p className="mt-1 text-sm text-white leading-relaxed">{VENUE.address}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          onClick={handleCopyAddress}
                          className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-white transition-colors"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#ff555d]" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy Address
                            </>
                          )}
                        </button>
                        <a
                          href={VENUE.googleMapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded bg-[#cd1320]/15 hover:bg-[#cd1320]/25 text-[#ff555d] border border-[#ef2530]/30 transition-colors"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          Directions
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hours */}
                <div className="bg-[#151515] border border-white/10 p-5 clip-tactical-sm">
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-[#ff555d] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                        Operating Hours
                      </p>
                      <p className="mt-1 font-display text-xl font-bold text-white">
                        {VENUE.hours}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">{VENUE.days}</p>
                      <p className="text-xs text-red-300/90 mt-2 font-mono">
                        * {VENUE.arrivalNote}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={() => onOpenBooking()}
                className="cursor-pointer w-full bg-[#cd1320] hover:bg-[#e71a27] text-white font-display font-bold uppercase tracking-wider text-base py-4 clip-tactical-sm flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <CalendarCheck className="w-5 h-5" />
                Reserve Your Time Slot
              </button>
            </div>
          </div>

          {/* Embedded Map */}
          <div className="lg:col-span-7 bg-[#151515] border border-white/10 clip-tactical overflow-hidden min-h-[380px] relative">
            <iframe
              title="Battle Grid Paintball Location Map"
              src={`https://maps.google.com/maps?q=${VENUE.coordinates.lat},${VENUE.coordinates.lng}&z=16&output=embed`}
              className="w-full h-full min-h-[380px] grayscale-[45%] contrast-[1.1] invert-[90%] hue-rotate-180"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-[#080808]/92 backdrop-blur-md border border-[#ef2530]/30 px-4 py-3 flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] text-[#ff555d] tracking-widest uppercase">
                  GPS {VENUE.coordinates.lat.toFixed(4)}, {VENUE.coordinates.lng.toFixed(4)}
                </p>
                <p className="font-display text-sm font-bold text-white">{VENUE.name}</p>
              </div>
              <a
                href={VENUE.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="bg-[#cd1320] text-white font-mono text-[11px] font-bold px-3 py-1.5 rounded-sm shrink-0 hover:bg-[#e71a27] transition-colors"
              >
                Open Maps
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
