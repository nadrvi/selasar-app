import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaArrowUp,
  FaEnvelope,
  FaMapMarkerAlt,
} from "react-icons/fa";
import textLogo from "../assets/text-logo.png";

const NAV_ITEMS = [
  ["Fitur", "fitur"],
  ["Cara Kerja", "cara-kerja"],
  ["Spot Populer", "spot"],
  ["Komunitas", "komunitas"],
  ["FAQ", "faq"],
];

export default function CinematicFooter({ onNavigate }) {
  return (
    <footer
      className="fixed inset-x-0 bottom-0 z-0 h-[620px] overflow-hidden bg-[#1F1B18] text-white sm:h-[420px]"
      aria-label="Footer Selasar"
    >
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at 50% 115%, rgba(217,179,130,0.20) 0%, rgba(217,179,130,0.06) 28%, transparent 62%)",
        }}
      />
      <div
        className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full bg-[#594A42]/20 blur-[90px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex h-full max-w-6xl flex-col px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-7 sm:px-8 sm:py-10 lg:px-8">
        <div className="grid flex-1 content-start items-start gap-5 md:grid-cols-[1.25fr_0.75fr_0.75fr] md:gap-8">
          <div>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Kembali ke atas"
              className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B382] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F1B18]"
            >
              <img
                src={textLogo}
                alt="Selasar"
                className="h-9 w-auto object-contain brightness-0 invert"
              />
            </button>
            <p className="mt-5 max-w-sm text-2xl font-extrabold leading-tight tracking-tight text-[#F5F2EB] sm:text-3xl">
              Temukan tempat nyaman.
              <br />
              Biar ide bisa tumbuh.
            </p>
            <Link
              to="/register"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D9B382] px-5 py-3 text-sm font-extrabold text-[#1F1B18] transition-transform hover:-translate-y-0.5 hover:bg-[#E8C79F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F1B18] active:scale-95"
            >
              Mulai Nugas <FaArrowRight size={12} aria-hidden="true" />
            </Link>
          </div>

          <nav aria-label="Navigasi footer" className="grid grid-cols-2 gap-x-6 gap-y-3 md:block">
            <p className="col-span-2 mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#D9B382] md:mb-4">
              Jelajahi
            </p>
            {NAV_ITEMS.map(([label, id]) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="mb-0 block rounded-sm py-1 text-left text-sm font-bold text-[#D7CEC6] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B382] md:mb-2"
              >
                {label}
              </button>
            ))}
          </nav>

          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-[#D9B382]">
              Hubungi
            </p>
            <a
              href="mailto:partner@selasar.app?subject=Kemitraan%20Spot%20Selasar"
              className="flex items-start gap-3 rounded-lg text-sm font-bold text-[#D7CEC6] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B382]"
            >
              <FaEnvelope className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>partner@selasar.app</span>
            </a>
            <div className="mt-4 flex items-start gap-3 text-sm font-medium leading-relaxed text-[#AFA59C]">
              <FaMapMarkerAlt className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>Temukan tempat nugas terbaik di sekitarmu.</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-5">
          <p className="text-xs font-medium text-[#AFA59C]">
            © {new Date().getFullYear()} Selasar. Hak cipta dilindungi.
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Kembali ke atas"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[#D9B382] transition-all hover:border-[#D9B382]/50 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B382]"
          >
            <FaArrowUp size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
