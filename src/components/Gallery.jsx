import { useState } from 'react';
import { Crosshair, Maximize2, Camera, Play } from 'lucide-react';
import GalleryBanner from './GalleryBanner';
import PhotoViewer from './PhotoViewer';
import { GALLERY_ITEMS } from '../data/venueData';

const clips = [
  ['rush','Break from cover','0:03'],
  ['cover','Holding the line','0:27'],
  ['field','Inside the arena','0:31'],
  ['flank','On the flank','0:35'],
  ['reset','Between rounds','0:07',true],
  ['squad','Squad roll call','0:02',true],
].map(([id,title,stat,wide])=>({id,title,stat,wide,category:'Videos',video:'/videos/'+id+'.mp4',imageUrl:'/videos/'+id+'.jpg'}));
const gearUp = {
  id: 'gear-up', title: 'Gear Up', stat: '0:11', category: 'Gear',
  video: '/videos/gear-up.mp4', imageUrl: '/videos/gear-up.jpg',
};
const media=[...clips,gearUp,...GALLERY_ITEMS];
const CATEGORIES = ['Videos','Instagram', 'All', 'Arena', 'Action', 'Gear', 'Squads'];

export default function Gallery() {
  const [filter, setFilter] = useState('Videos');
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const visibleItems = media.filter((item) => {
    if (filter === 'Videos') return Boolean(item.video);
    if (filter === 'Instagram') return Boolean(item.source);
    return filter === 'All' || item.category === filter;
  });

  return (
    <section id="gallery" className="relative pb-20 bg-[#0c0c0c] border-t border-white/5">
      <GalleryBanner viewerOpen={lightboxIdx!==null}/>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2 my-7">
            {CATEGORIES.map((cat) => (
              <button
                key={cat} aria-pressed={cat===filter}
                onClick={() => {
                  setFilter(cat);
                  setLightboxIdx(null);
                }}
                className={`cursor-pointer px-4 py-2 text-xs font-mono uppercase tracking-wider rounded border transition-all ${
                  filter === cat
                    ? 'bg-[#cd1320] text-white border-[#ef2530] font-bold'
                    : 'bg-[#151515] text-slate-300 border-white/10 hover:border-white/30'
                }`}
              >
                {cat}
              </button>
            ))}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {visibleItems.map((item, idx) => item.video ? (
            <button key={item.id} className={'clip-card '+(item.wide?'wide':'')+(filter==='Gear'?' col-span-2 sm:col-span-1 aspect-[4/5]!':'')} aria-label={'Play '+item.title} onClick={()=>setLightboxIdx(idx)}>
              <img loading="lazy" src={item.imageUrl} alt=""/>
              <span><Play fill="currentColor" size={16}/></span>
              <small>{item.stat}</small>
              <strong>{item.title}</strong>
            </button>
          ) : (
            <button
              key={item.id} data-photo={item.source ? "original" : "concept"}
              onClick={() => setLightboxIdx(idx)}
              className="col-span-2 sm:col-span-1 cursor-pointer group relative text-left aspect-[4/5] rounded-sm overflow-hidden border border-white/10 hover:border-[#ef2530]/60 transition-all duration-300 clip-tactical-sm focus:outline-none focus:ring-2 focus:ring-[#ff444d]"
            >
              {item.imageUrl ? (
                <img
                  loading="lazy" src={item.imageUrl}
                  alt={item.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient}`}>
                  <div className="absolute inset-0 tactical-grid opacity-60" />
                  <div
                    className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-[60px] opacity-30 group-hover:opacity-50 transition-opacity"
                    style={{ backgroundColor: item.accent }}
                  />
                  <Crosshair
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 opacity-[0.09] group-hover:opacity-20 group-hover:rotate-45 transition-all duration-500"
                    style={{ color: item.accent }}
                    strokeWidth={1}
                  />
                </div>
              )}

              {/* Overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/30 to-transparent" />

              {/* Top badges */}
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                <span
                  className="font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-1 bg-black/60 backdrop-blur-sm border border-white/10"
                  style={{ color: item.accent }}
                >
                  {item.source ? item.tag : 'AI · '+item.tag}
                </span>
                <span className="w-8 h-8 rounded bg-black/50 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Bottom caption */}
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest">
                  {item.category} • {item.stat}
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-white leading-snug group-hover:text-[#ff555d] transition-colors">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-300/90 line-clamp-2">{item.caption}</p>
              </div>
            </button>
          ))}
        </div>

        
        <div className="mt-6 flex items-center justify-center gap-2 text-xs font-mono text-slate-400 text-center">
          <Camera className="w-4 h-4 text-[#ff555d] shrink-0" />
          <a className="hover:text-white underline underline-offset-4" href="https://www.instagram.com/battlegridpaintball/" target="_blank" rel="noreferrer">More photos from @battlegridpaintball ↗</a>
        </div>
      </div>

      {lightboxIdx !== null && <PhotoViewer items={visibleItems} initial={lightboxIdx} onClose={()=>setLightboxIdx(null)}/>}
    </section>
  );
}
