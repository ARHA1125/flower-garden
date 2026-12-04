import Image from 'next/image';
import Link from 'next/link';
import { Great_Vibes } from 'next/font/google';
import { THEMES, WHATSAPP_NUMBER, getOrderWhatsAppUrl } from '@/lib/templates';

const scriptFont = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
});

export default function LandingPage() {
  return (
    <main className="min-h-screen w-full overflow-x-hidden scroll-smooth">
      {/* =========================================================
          BAGIAN 1: HERO SECTION
      ========================================================= */}
      <section className="relative w-full min-h-screen bg-white flex flex-col justify-between overflow-hidden px-6 md:px-14 pt-8 pb-6">
        
        {/* Brand / Logo & Link Login Klien */}
        <header className="w-full max-w-7xl mx-auto z-20 flex items-center justify-between">
          <Link
            href="/"
            className={`${scriptFont.className} text-3xl md:text-4xl text-rose-800 tracking-wide inline-block`}
          >
            Flower Garden
          </Link>

          <Link
            href="/login"
            className="text-xs font-medium tracking-[0.2em] text-stone-700 hover:text-rose-800 uppercase transition"
          >
            Client Area
          </Link>
        </header>

        {/* Konten Visual Hero */}
        <div className="relative w-full max-w-7xl mx-auto flex-1 flex flex-col md:flex-row items-center justify-center my-auto py-4">
          <div className="relative w-[320px] sm:w-[420px] md:w-[540px] lg:w-[900px] aspect-square flex items-center justify-center z-10">
            <Image
              src="/images/Custom Digital Invitations.png"
              alt="Custom Digital Invitations"
              fill
              priority
              className="object-contain"
            />
          </div>

          <div className="relative w-[300px] sm:w-[390px] md:w-[480px] lg:w-[620px] aspect-square self-center md:self-end z-10 -mt-12 md:mt-0 md:-ml-20 lg:-ml-28 md:translate-y-4">
            <Image
              src="/images/Custom Digital Invitations2.png"
              alt="Fitur dan Keunggulan Undangan Digital"
              fill
              priority
              className="object-contain object-bottom"
            />
          </div>
        </div>
      </section>

      {/* =========================================================
          BAGIAN 2: KATALOG TEMA
      ========================================================= */}
      <section
        id="katalog"
        className="relative w-full min-h-screen flex justify-center py-16 px-6"
      >
        <div className="absolute inset-0 -z-10">
          <Image
            src="/images/Marcapágina Flores Acuarela Rosa 2x6.jpg"
            alt="Rose Floral Background"
            fill
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-white/45" />
        </div>

        <div className="w-full max-w-md flex flex-col items-center">
          <div className="text-center mb-12">
            <div className="w-12 h-[1px] bg-stone-500 mx-auto my-3" />
            <h1 className="text-xs text-stone-700 tracking-[0.2em] uppercase">
              Template Undangan Digital
            </h1>
          </div>

          <div className="w-full space-y-12">
            {THEMES.map((theme) => (
              <div
                key={theme.id}
                className="flex flex-col items-center text-center"
              >
                {/* Thumbnail Tema */}
                <div className="relative w-full aspect-[4/5] bg-white/60 backdrop-blur-sm rounded-xl mb-4 overflow-hidden">
                  <div className="w-full h-full flex items-center justify-center text-stone-500 text-xs tracking-wider uppercase">
                    {theme.title} Preview
                  </div>
                </div>

                {/* Nama / Status Tema */}
                <h3 className="text-xs font-semibold tracking-[0.2em] text-stone-900 uppercase mb-3">
                  {theme.available ? theme.title : 'tidak tersedia sementara'}
                </h3>

                {/* Tombol Review & Pesan */}
                {theme.available ? (
                  <div className="w-full grid grid-cols-2 gap-2.5">
                    <Link
                      href={theme.demoUrl ?? `/preview/${theme.slug}?to=Nama+Tamu`}
                      className="py-2.5 px-4 bg-white/80 backdrop-blur-sm text-stone-900 text-xs font-medium tracking-[0.2em] uppercase rounded-lg hover:bg-white transition"
                    >
                      Review
                    </Link>
                    <a
                      href={getOrderWhatsAppUrl(theme.title)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-4 bg-stone-900 text-white text-xs font-medium tracking-[0.2em] uppercase rounded-lg hover:bg-stone-800 transition"
                    >
                      Pesan
                    </a>
                  </div>
                ) : (
                  <button
                    disabled
                    className="w-full py-2.5 px-4 bg-stone-400/50 text-stone-600 text-xs font-medium tracking-[0.25em] uppercase rounded-lg cursor-not-allowed"
                  >
                    Review
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Footer CTA */}
          <footer className="w-full mt-16 pt-6 flex flex-col gap-3">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-stone-900 text-white text-center text-xs font-medium tracking-[0.25em] uppercase rounded-lg hover:bg-stone-800 transition"
            >
              LETS CONTACT
            </a>
            <a
              href="https://shopee.co.id"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-white/75 backdrop-blur-sm text-stone-900 text-center text-xs font-medium tracking-[0.25em] uppercase rounded-lg hover:bg-white transition"
            >
              SHOPEE
            </a>
          </footer>
        </div>
      </section>
    </main>
  );
}