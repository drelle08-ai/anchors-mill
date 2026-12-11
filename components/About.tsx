export function About() {
  return (
    <section id="about" className="py-28 px-6 lg:px-10 bg-charcoal text-white">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-16 items-center">
        <div className="lg:col-span-6 relative">
          <div className="aspect-[4/5] overflow-hidden bg-charcoal">
            <img
              src="https://images.squarespace-cdn.com/content/v1/6936df470b902d320ef93d31/634cc85d-da77-4fd0-b76a-fec6ea3b8d38/So+there%27s+this+girl+Medium.jpeg"
              alt="Anchor's Mill craftsmanship"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-5 lg:col-start-8 space-y-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt-light">Our story</p>
          <blockquote className="font-display text-4xl md:text-5xl leading-tight">
            Rooted in Faith. <span className="text-cobalt-light">Crafted with Purpose.</span>
          </blockquote>
          <div className="space-y-5 text-base leading-relaxed text-white/80">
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
            <div className="space-y-3">
              <h3 className="font-display text-xl text-white">Why &ldquo;Anchor&rsquo;s Mill&rdquo;?</h3>
              <p>
                An anchor holds steady when the waters get rough. Scripture calls our hope in Christ &ldquo;an anchor of the soul,
                both sure and stedfast&rdquo; (Hebrews 6:19). A mill is where raw material is shaped into something useful, one
                careful step at a time. That&rsquo;s what we hope to be: a place where faith is built, and where every shirt carries
                a reminder of what keeps us grounded.
              </p>
            </div>
            <div className="space-y-3">
              <h3 className="font-display text-xl text-white">Made for the moments that bring people together</h3>
              <p>
                We create custom shirts for business teams, family reunions, church groups, holidays and family fun. Tell us about
                your event, and we&rsquo;ll help bring your idea to life, from a simple logo on the chest to names and dates across
                the back.
              </p>
            </div>
            <div className="space-y-3">
              <h3 className="font-display text-xl text-white">How it works</h3>
              <p>
                Send us your event date, how many shirts you need and your idea. We&rsquo;ll reply with a quote and a design proof,
                and nothing is printed until you approve it. Every order is printed by hand right here in Georgia.
              </p>
            </div>
            <p>
              Thank you for supporting our family business. We pray that what you wear reminds you, and everyone who sees it, that
              there is an anchor that holds
            </p>
          </div>
          <a href="#contact" className="inline-flex items-center gap-2 border border-white px-7 py-4 text-[11px] font-medium uppercase tracking-[0.22em] hover:bg-white hover:text-charcoal transition-colors">
            Get in touch <span aria-hidden="true">&#8599;</span>
          </a>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-20">
        <img
          src="/brand/our-story-collage.webp"
          alt="Anchor's Mill brand collage: the Faith and Matthew 9:22 designs, folded sweatshirts, a Jesus Over Everything tee and a Faith hoodie"
          loading="lazy"
          className="w-full h-auto"
        />
      </div>
    </section>
  )
}
