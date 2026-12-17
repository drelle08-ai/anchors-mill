const PILLARS = [
  {
    title: 'Why “Anchor’s Mill”?',
    body: 'An anchor holds steady when the waters get rough. Scripture calls our hope in Christ “an anchor of the soul, both sure and stedfast” (Hebrews 6:19). A mill is where raw material is shaped into something useful, one careful step at a time. That’s what we hope to be: a place where faith is built, and where every shirt carries a reminder of what keeps us grounded.',
  },
  {
    title: 'Made for the moments that bring people together',
    body: 'We create custom shirts for business teams, family reunions, church groups, holidays and family fun. Tell us about your event, and we’ll help bring your idea to life, from a simple logo on the chest to names and dates across the back.',
  },
  {
    title: 'How it works',
    body: 'Send us your event date, how many shirts you need and your idea. We’ll reply with a quote and a design proof, and nothing is printed until you approve it. Every order is printed by hand right here in Georgia.',
  },
]

export function About() {
  return (
    <section id="about" className="py-28 px-6 lg:px-10 bg-charcoal text-white">
      <div className="max-w-6xl mx-auto text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt-light">Our story</p>
        <blockquote className="mt-6 font-display text-4xl md:text-6xl leading-tight">
          Rooted in Faith. <span className="text-cobalt-light">Crafted with Purpose.</span>
        </blockquote>
        <div className="mx-auto mt-8 max-w-3xl space-y-5 text-base md:text-lg leading-relaxed text-white/80">
          <p>
            Welcome to Anchor&rsquo;s Mill Apparel, a Christian small business born from a deep passion for creating. Our story
            began when a former teacher stepped away from the classroom to prioritize her health and build a meaningful
            work-from-home business.
          </p>
          <p>
            Today, that same heart for teaching and serving others goes into every item we make. Our mission is to craft
            inspirational pieces that help you share your faith, alongside thoughtful custom creations tailored just for you.
            Whether you are looking for daily encouragement or a personalized gift, we are honored to serve you.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-20 grid gap-12 md:grid-cols-3">
        {PILLARS.map((pillar) => (
          <div key={pillar.title} className="border-t border-white/20 pt-6 space-y-4">
            <h3 className="font-display text-2xl leading-snug text-white">{pillar.title}</h3>
            <p className="text-base leading-relaxed text-white/80">{pillar.body}</p>
          </div>
        ))}
      </div>

      <div className="max-w-6xl mx-auto mt-20">
        <img
          src="/brand/our-story-collage.webp"
          alt="Anchor's Mill brand collage: the Faith and Matthew 9:22 designs, folded sweatshirts, a Jesus Over Everything tee and a Faith hoodie"
          loading="lazy"
          className="w-full h-auto"
        />
      </div>

      <div className="max-w-3xl mx-auto mt-20 text-center space-y-8">
        <p className="text-base md:text-lg leading-relaxed text-white/80">
          Thank you for supporting our family business. We pray that what you wear reminds you, and everyone who sees it, that
          there is an anchor that holds you close to Christ.
        </p>
        <a
          href="/quote"
          className="inline-flex items-center gap-2 border border-white px-7 py-4 text-[11px] font-medium uppercase tracking-[0.22em] hover:bg-white hover:text-charcoal transition-colors"
        >
          Get in touch <span aria-hidden="true">&#8599;</span>
        </a>
      </div>
    </section>
  )
}
