import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQS } from '../data/venueData';

export default function FAQ({outdoor}) {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section className="faq py-20 lg:py-24 bg-[#0c0c0c] border-t border-white/5">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="font-mono text-xs tracking-[0.25em] text-[#ff555d] uppercase mb-2">
            // Pre-Drop Intel
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white">
            Frequently Asked <span className="text-[#ff555d]">Questions</span>
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={faq.q}
                className={`border transition-colors clip-tactical-sm ${
                  isOpen
                    ? 'bg-[#181818] border-[#ef2530]/50'
                    : 'bg-[#151515] border-white/10 hover:border-white/25'
                }`}
              >
                <button
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  className="cursor-pointer w-full text-left px-5 sm:px-6 py-4 flex items-center justify-between gap-4"
                >
                  <span className="font-display text-base sm:text-lg font-bold text-white uppercase tracking-wide">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#ff555d] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 sm:px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-white/5 pt-3">
                    {outdoor&&faq.q.includes('rains')?'Electronic City is outdoors. Check conditions with the arena before travelling.':faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
