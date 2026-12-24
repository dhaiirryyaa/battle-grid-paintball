const founders = [
  {
    name: 'Charan Kumar',
    background: 'Charan holds an MBA from Dayananda Sagar College, Bangalore. He wanted to start a business of his own that combined his interests in sports, entertainment and business development.',
    story: 'He saw an opportunity to build a paintball arena in the city. He helped develop the field, shaped the BattleGrid brand and listened to what players wanted from a day at the arena.',
  },
  {
    name: 'S Sujay',
    background: 'Sujay is a biotechnology graduate, HYROX Pro athlete and ultra-endurance enthusiast. Running ultramarathons taught him how much discipline it takes to keep going when a challenge gets tough.',
    story: 'He co-founded BattleGrid to give more people a chance to experience that kind of challenge. His goal is for anyone to step onto the field, try something unfamiliar and discover what they can do.',
  },
];

export default function Founders() {
  return (
    <section id="founders" aria-labelledby="founders-title" className="border-t border-white/10 bg-[#101010] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="founders-title" className="text-white">
          Meet the <span className="text-[#ff555d]">co-founders</span>
        </h2>
        <div className="mt-10 grid gap-10 md:grid-cols-2 lg:gap-20">
          {founders.map(({ name, background, story }) => (
            <article key={name} className="border-t border-white/20 pt-6">
              <h3 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{name}</h3>
              <p className="mt-2 font-mono text-xs uppercase tracking-widest text-[#ff555d]">Co-Founder, BattleGrid</p>
              <div className="mt-5 space-y-4 leading-7 text-slate-300">
                <p>{background}</p>
                <p>{story}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
