import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import textLogo from "../assets/text-logo.png";
import Daun from "../assets/Daun.png";
import DaunBawah from "../assets/Daun_half.png";
import { fetchPlaces } from "../services/api";
import {
  FaPlug,
  FaWifi,
  FaUsers,
  FaMapMarkerAlt,
  FaArrowRight,
  FaBars,
  FaTimes,
  FaSun,
  FaMoon,
  FaSearch,
  FaStar,
  FaChevronDown,
} from "react-icons/fa";

const FALLBACK_PLACE_IMG =
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80";

function formatPlaceUpdatedAt(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return {
    dateTime: date.toISOString(),
    label: new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date),
  };
}

const features = [
  {
    icon: FaPlug,
    title: "Info Ketersediaan Colokan",
    desc: "Cek informasi colokan yang tersedia sebelum berangkat. Kelengkapan data bisa berbeda di tiap tempat.",
  },
  {
    icon: FaWifi,
    title: "Informasi Wi-Fi",
    desc: "Bandingkan informasi Wi-Fi yang tersedia agar kamu bisa memilih tempat sesuai kebutuhan.",
  },
  {
    icon: FaUsers,
    title: "Suasana & Kepadatan",
    desc: "Cari suasana yang cocok untuk fokus atau berkumpul, berdasarkan informasi yang tersedia dari komunitas.",
  },
  {
    icon: FaMapMarkerAlt,
    title: "Peta Interaktif",
    desc: "Jelajahi lokasi tempat dan lihat rute untuk merencanakan perjalananmu.",
  },
];

const steps = [
  {
    number: "01",
    title: "Cari Spot",
    desc: "Ketik lokasi, mood, atau kebutuhan kamu seperti: 'tenang buat fokus' atau 'colokan banyak'.",
  },
  {
    number: "02",
    title: "Bandingkan",
    desc: "Selasar menyaring tempat paling pas berdasarkan kecepatan WiFi, suasana, dan kepadatan.",
  },
  {
    number: "03",
    title: "Mulai Nugas",
    desc: "Tinggal berangkat, pilih meja favorit, dan selesaikan project-mu tanpa kendala.",
  },
];

const faqs = [
  {
    q: "Apakah data ketersediaan colokan & WiFi selalu akurat?",
    a: "Informasi dapat berubah dan kelengkapannya berbeda di tiap tempat. Gunakan detail dan ulasan yang tersedia sebagai panduan, lalu konfirmasi langsung ke tempat jika ada kebutuhan khusus.",
  },
  {
    q: "Apakah layanan Selasar ini gratis?",
    a: "Fitur pencarian tempat, informasi fasilitas, dan ulasan dapat digunakan tanpa biaya.",
  },
  {
    q: "Bisakah saya mendaftarkan cafe/space milik sendiri?",
    a: "Jika kamu mengelola kafe atau workspace dan ingin mengajukan kerja sama, hubungi tim Selasar melalui email kemitraan.",
  },
];

function RevealOnScroll({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    const supportsIntersectionObserver =
      typeof window.IntersectionObserver === "function";
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return !supportsIntersectionObserver || prefersReducedMotion;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-[800ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
        visible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-10 scale-95"
      } ${className} motion-reduce:opacity-100 motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:transition-none`}
    >
      {children}
    </div>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const [isLoaded, setIsLoaded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [openFaq, setOpenFaq] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [placesLoadError, setPlacesLoadError] = useState(false);
  const [placesRetry, setPlacesRetry] = useState(0);
  const [heroPlaceIndex, setHeroPlaceIndex] = useState(0);
  const heroPlaceDirectionRef = useRef(1);
  const heroViewportRef = useRef(null);
  const heroTrackRef = useRef(null);
  const [heroTrackOffset, setHeroTrackOffset] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const categories = [
    "Semua",
    ...new Set(places.map((place) => place.category).filter(Boolean)),
  ];
  const previewPlaces = places
    .filter(
      (place) =>
        activeCategory === "Semua" || place.category === activeCategory,
    )
    .slice(0, 3);
  const heroPlaces = places.slice(0, 10);

  const { darkMode: isDarkMode, toggleDarkMode } = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchPlaces({ sort: "popular" })
      .then((data) => {
        if (isMounted) setPlaces(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("[Landing] Gagal memuat tempat dari database:", err);
        setPlacesLoadError(true);
      })
      .finally(() => {
        if (isMounted) setPlacesLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [placesRetry]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const searchIntent = searchQuery.trim();
    navigate("/register", {
      state: searchIntent ? { searchIntent } : undefined,
    });
  };

  useEffect(() => {
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (heroPlaces.length < 2 || heroPaused || prefersReducedMotion) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setHeroPlaceIndex((currentIndex) => {
        let nextIndex = currentIndex + heroPlaceDirectionRef.current;

        if (nextIndex >= heroPlaces.length) {
          nextIndex = heroPlaces.length - 2;
          heroPlaceDirectionRef.current = -1;
        } else if (nextIndex < 0) {
          nextIndex = 1;
          heroPlaceDirectionRef.current = 1;
        }

        return Math.max(0, Math.min(heroPlaces.length - 1, nextIndex));
      });
    }, 3200);

    return () => window.clearInterval(interval);
  }, [heroPlaces.length, heroPaused]);

  useEffect(() => {
    const updateOffset = () => {
      const viewport = heroViewportRef.current;
      const track = heroTrackRef.current;
      if (!viewport || !track) return;

      const cards = track.querySelectorAll("[data-hero-place-card]");
      const activeCard = cards[heroPlaceIndex];
      if (!activeCard) {
        setHeroTrackOffset(0);
        return;
      }

      const cardTop = activeCard.offsetTop;
      const cardHeight = activeCard.offsetHeight;
      const centeredOffset = cardTop - (viewport.clientHeight - cardHeight) / 2;
      const maxOffset = Math.max(0, track.scrollHeight - viewport.clientHeight);
      setHeroTrackOffset(Math.max(0, Math.min(maxOffset, centeredOffset)));
    };

    updateOffset();
    window.addEventListener("resize", updateOffset);
    return () => window.removeEventListener("resize", updateOffset);
  }, [heroPlaceIndex, heroPlaces.length]);

  return (
    <div
      className={`relative min-h-screen bg-[#EBE7DF] dark:bg-[#1F1B18] overflow-x-hidden font-sans transition-colors duration-500 ${
        isLoaded ? "opacity-100" : "opacity-0"
      }`}
    >
      <style>{`
        @keyframes floatGlow {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1) rotate(0deg); }
          50% { transform: translate3d(18px, -24px, 0) scale(1.08) rotate(6deg); }
        }
        @keyframes floatLeaf {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(-10px, 14px, 0) rotate(-6deg); }
        }
        .animate-glow-float {
          animation: floatGlow 12s ease-in-out infinite alternate;
          will-change: transform;
        }
        .animate-leaf-float {
          animation: floatLeaf 8s ease-in-out infinite alternate;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-glow-float, .animate-leaf-float { animation: none; }
        }
      `}</style>

      {/* AMBIENT BACKGROUND GLOWS */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none transition-opacity duration-1000 select-none">
        <div className="absolute -top-28 -left-20 w-[30rem] h-[30rem] bg-gradient-to-br from-[#D9B382]/30 to-transparent dark:from-[#D9B382]/10 rounded-full blur-3xl animate-glow-float" />
        <div className="absolute top-1/4 -right-24 w-[28rem] h-[28rem] bg-gradient-to-bl from-[#594A42]/15 to-transparent dark:from-[#594A42]/30 rounded-full blur-3xl animate-glow-float" />
        <div className="absolute bottom-10 left-1/4 w-[24rem] h-[24rem] bg-gradient-to-tr from-[#8B6B4F]/20 to-transparent dark:from-[#8B6B4F]/15 rounded-full blur-3xl animate-glow-float" />
      </div>

      {/* HEADER NAVBAR */}
      <div className="fixed top-0 left-0 right-0 z-50 flex justify-center px-4 sm:px-6 pointer-events-none pt-4">
        <header
          className={`pointer-events-auto w-full transition-all duration-[600ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] relative ${
            scrolled
              ? "max-w-4xl bg-white/75 dark:bg-[#1F1B18]/75 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/50 dark:border-white/10 rounded-full mt-2"
              : "max-w-6xl bg-transparent mt-0 rounded-none border-transparent shadow-none"
          }`}
        >
          <nav
            className={`flex items-center justify-between transition-all duration-[600ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
              scrolled ? "h-16 px-6" : "h-24 px-2 sm:px-4"
            }`}
          >
            {/* Logo */}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="hover:scale-105 active:scale-95 transition-transform duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2 select-none"
              aria-label="Selasar Home"
            >
              <img
                src={textLogo}
                alt="Selasar"
                className={`w-auto object-contain transition-all duration-500 ${
                  scrolled ? "h-8" : "h-10"
                }`}
              />
            </button>

            {/* Menu Navigasi Desktop */}
            <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-[#594A42] dark:text-[#F5F2EB]">
              {["Fitur", "Cara Kerja", "Spot Populer", "Komunitas", "FAQ"].map(
                (item) => (
                  <button
                    key={item}
                    onClick={() =>
                      scrollTo(
                        item
                          .toLowerCase()
                          .replace(/\s+/g, "-")
                          .replace("spot-populer", "spot"),
                      )
                    }
                    className="relative group hover:text-[#8B6B4F] dark:hover:text-[#C4A876] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-4 rounded-sm"
                  >
                    {item}
                    <span className="absolute -bottom-1 left-1/2 w-0 h-0.5 bg-[#8B6B4F] dark:bg-[#C4A876] group-hover:w-full group-hover:left-0 transition-all duration-300 ease-out rounded-full" />
                  </button>
                ),
              )}
            </div>

            {/* Tombol Action Desktop */}
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={toggleDarkMode}
                aria-label="Ubah tema warna"
                className="relative w-10 h-10 flex items-center justify-center rounded-full bg-white/60 hover:bg-white dark:bg-[#2A2521]/60 dark:hover:bg-[#2A2521] text-[#594A42] dark:text-[#F5F2EB] shadow-sm hover:shadow transition-all active:scale-90 border border-white/60 dark:border-[#3D342D] overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
              >
                <div
                  className={`absolute transition-all duration-500 ${
                    isDarkMode
                      ? "opacity-100 rotate-0 scale-100"
                      : "opacity-0 -rotate-90 scale-50 translate-y-8"
                  }`}
                >
                  <FaSun size={16} className="text-amber-400" />
                </div>
                <div
                  className={`absolute transition-all duration-500 ${
                    !isDarkMode
                      ? "opacity-100 rotate-0 scale-100"
                      : "opacity-0 rotate-90 scale-50 -translate-y-8"
                  }`}
                >
                  <FaMoon size={16} />
                </div>
              </button>
              <div className="w-px h-6 bg-gray-300 dark:bg-[#3D342D] mx-1 transition-colors duration-500" />
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-full font-bold text-sm text-[#594A42] dark:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all duration-300 select-none"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="px-6 py-2.5 rounded-full font-bold text-sm bg-[#594A42] text-white hover:bg-[#433731] hover:shadow-lg hover:-translate-y-0.5 active:scale-95 transition-all duration-300 select-none"
              >
                Daftar Gratis
              </Link>
            </div>

            {/* Mobile View Toggle */}
            <div className="md:hidden flex items-center gap-2">
              <button
                onClick={toggleDarkMode}
                className="relative w-10 h-10 flex items-center justify-center rounded-full bg-[#594A42]/10 dark:bg-white/10 text-[#594A42] dark:text-[#F5F2EB] transition-colors active:scale-90 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
                aria-label="Ubah tema warna"
              >
                {isDarkMode ? (
                  <FaSun size={16} className="text-amber-400" />
                ) : (
                  <FaMoon size={16} />
                )}
              </button>
              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-[#594A42]/10 dark:bg-white/10 text-[#594A42] dark:text-[#F5F2EB] transition-colors active:scale-90 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
                aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation"
              >
                {mobileMenuOpen ? <FaTimes size={16} /> : <FaBars size={16} />}
              </button>
            </div>
          </nav>

          {/* Floating Mobile Menu */}
          <div
            id="mobile-navigation"
            aria-hidden={!mobileMenuOpen}
            inert={!mobileMenuOpen}
            className={`absolute top-full left-0 right-0 mt-3 mx-2 md:hidden overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] transform origin-top ${
              mobileMenuOpen
                ? "opacity-100 scale-y-100 pointer-events-auto shadow-2xl"
                : "opacity-0 scale-y-0 pointer-events-none"
            }`}
          >
            <div className="bg-white/95 dark:bg-[#2A2521]/95 backdrop-blur-2xl rounded-3xl border border-white/50 dark:border-[#3D342D] p-6 flex flex-col gap-3 shadow-xl">
              {["Fitur", "Cara Kerja", "Spot Populer", "Komunitas", "FAQ"].map(
                (item) => (
                  <button
                    key={item}
                    onClick={() =>
                      scrollTo(
                        item
                          .toLowerCase()
                          .replace(/\s+/g, "-")
                          .replace("spot-populer", "spot"),
                      )
                    }
                    className="text-left font-bold text-[#594A42] dark:text-[#F5F2EB] p-3 hover:bg-black/5 dark:hover:bg-white/5 rounded-xl transition-colors"
                  >
                    {item}
                  </button>
                ),
              )}
              <div className="h-px bg-gray-200 dark:bg-[#3D342D] my-1" />
              <Link
                to="/login"
                className="text-center font-bold text-[#594A42] dark:text-[#F5F2EB] py-3 hover:bg-black/5 dark:hover:bg-white/5 rounded-xl transition-colors select-none"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="text-center font-bold bg-[#594A42] text-white py-3.5 rounded-2xl active:scale-95 transition-transform shadow-md select-none"
              >
                Daftar Gratis
              </Link>
            </div>
          </div>
        </header>
      </div>

      <main className="relative z-10 pt-1">
        {/* HERO SECTION */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-20 grid md:grid-cols-2 gap-8 md:gap-12 items-center">
          <RevealOnScroll>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#594A42] dark:text-[#F5F2EB] leading-[1.15] mb-6 mt-20 tracking-tight">
              Temukan Sudut Nugas yang Pas, Kapan Aja
            </h1>
            {/* QUICK SEARCH BAR */}
            <form
              onSubmit={handleSearchSubmit}
              className="bg-white dark:bg-[#2A2521] p-2 sm:p-2.5 rounded-full shadow-xl border border-white/60 dark:border-[#3D342D] flex items-center gap-2 mb-2 transition-all hover:shadow-2xl"
            >
              <div className="pl-4 text-gray-400 select-none">
                <FaSearch size={18} aria-hidden="true" />
              </div>
              <input
                type="text"
                placeholder="Cari tempat nugas..."
                aria-label="Cari tempat nugas"
                aria-describedby="search-account-hint"
                maxLength={120}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-w-0 bg-transparent text-sm font-semibold text-[#594A42] dark:text-[#F5F2EB] placeholder-gray-500 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 px-5 sm:px-6 py-3 bg-[#594A42] text-white font-bold text-sm rounded-full hover:bg-[#433731] transition-all duration-300 shadow-md flex items-center gap-2 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
              >
                <span>Cari</span>
                <FaArrowRight size={12} aria-hidden="true" />
              </button>
            </form>
            <p
              id="search-account-hint"
              className="mb-6 pl-3 text-xs font-medium text-[#594A42]/80 dark:text-gray-300"
            >
              Masuk atau daftar untuk mulai mencari.
            </p>

            {/* Quick Mood Pills */}
            <div className="flex flex-wrap items-center gap-2 mb-6 md:mb-10 text-xs font-semibold text-[#8B6B4F] dark:text-[#C4A876] select-none">
              <span className="text-[#594A42]/80 dark:text-gray-300 font-medium">
                Populer:
              </span>
              {["Stopkontak 100%", "WiFi Fast", "Hening"].map((pill) => (
                <button
                  key={pill}
                  onClick={() => setSearchQuery(pill)}
                  className="px-3 py-1.5 rounded-full bg-white/50 dark:bg-[#2A2521]/50 border border-white/40 dark:border-[#3D342D] hover:bg-white dark:hover:bg-[#2A2521] transition-colors"
                >
                  {pill}
                </button>
              ))}
            </div>
          </RevealOnScroll>

          {/* PRODUCT PREVIEW */}
          <RevealOnScroll
            delay={150}
            className="relative mt-4 md:mt-12 lg:mt-16"
          >
            <div className="relative rounded-[2rem] border-4 border-white/70 bg-gradient-to-br from-[#D9B382] via-[#C4A876] to-[#8B6B4F] p-3 shadow-xl dark:border-[#3D342D]/80 sm:rounded-[2.5rem] sm:p-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
              >
                <div
                  aria-hidden="true"
                  className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/25 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#594A42]/20 blur-3xl"
                />
              </div>
              <div
                role="group"
                aria-label="Pratinjau tampilan Selasar"
                className="relative z-10 w-full rounded-3xl border border-white/70 bg-[#FBFAF7] p-4 shadow-2xl dark:border-[#3D342D] dark:bg-[#2A2521] sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold tracking-wide text-[#594A42] dark:text-[#F5F2EB]">
                      Selasar
                    </p>
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-300">
                      Pratinjau rekomendasi tempat
                    </p>
                  </div>
                  <FaMapMarkerAlt
                    className="text-[#8B6B4F] dark:text-[#C4A876]"
                    size={20}
                    aria-hidden="true"
                  />
                </div>

                <div
                  aria-hidden="true"
                  className="mb-3 flex items-center gap-3 rounded-full border border-[#D5D0C5] bg-white px-4 py-2.5 text-sm text-gray-600 shadow-sm dark:border-[#3D342D] dark:bg-[#1F1B18] dark:text-gray-300"
                >
                  <FaSearch size={14} />
                  <span>Cari tempat nugas...</span>
                </div>

                {heroPlaces.length > 0 ? (
                  <div
                    className="mb-2 flex items-center justify-between px-1"
                    aria-hidden="true"
                  >
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8B6B4F] dark:text-[#C4A876]">
                      Tempat populer
                    </p>
                    <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                      {heroPlaces.length} rekomendasi
                    </span>
                  </div>
                ) : null}

                {heroPlaces.length > 0 ? (
                  <div
                    ref={heroViewportRef}
                    className="hero-place-viewport h-[17rem] rounded-2xl px-1 sm:h-[18rem]"
                    onMouseEnter={() => setHeroPaused(true)}
                    onMouseLeave={() => setHeroPaused(false)}
                    onFocus={() => setHeroPaused(true)}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget)) {
                        setHeroPaused(false);
                      }
                    }}
                    aria-label="Rekomendasi kafe"
                  >
                    <div
                      ref={heroTrackRef}
                      className="hero-place-track flex flex-col gap-3"
                      style={{ transform: `translateY(-${heroTrackOffset}px)` }}
                      aria-live="off"
                    >
                      {heroPlaces.map((place, index) => (
                        <Link
                          key={place.id}
                          to="/register"
                          state={{ searchIntent: place.name }}
                          aria-label={`Masuk atau daftar untuk mencari ${place.name}`}
                          data-hero-place-card
                          onFocus={() => setHeroPlaceIndex(index)}
                          className="hero-place-card group grid shrink-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-[#E5E0D6] bg-white p-2.5 text-left shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] dark:border-[#3D342D] dark:bg-[#1F1B18] sm:grid-cols-[6rem_minmax(0,1fr)]"
                        >
                          <img
                            src={place.image || FALLBACK_PLACE_IMG}
                            alt=""
                            loading={index < 3 ? "eager" : "lazy"}
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src = FALLBACK_PLACE_IMG;
                            }}
                            className="h-20 w-[5.5rem] rounded-xl bg-[#EBE7DF] object-cover sm:w-24"
                          />
                          <span className="min-w-0">
                            <span className="flex items-start justify-between gap-2">
                              <span className="line-clamp-2 text-sm font-extrabold leading-snug text-[#594A42] group-hover:text-[#8B6B4F] dark:text-[#F5F2EB] dark:group-hover:text-[#C4A876]">
                                {place.name}
                              </span>
                              {Number(place.avg_rating) > 0 && (
                                <span className="shrink-0 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                  ★ {Number(place.avg_rating).toFixed(1)}
                                </span>
                              )}
                            </span>
                            <span className="mt-1 block truncate text-xs font-medium text-gray-600 dark:text-gray-300">
                              {place.city || "Lokasi belum tersedia"}
                            </span>
                            <span className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] font-semibold text-gray-700 dark:text-gray-200">
                              <span className="truncate rounded-lg bg-[#EBE7DF]/70 px-2 py-1.5 dark:bg-[#2A2521]">
                                Colokan ·{" "}
                                {place.colokanProbability || "Belum ada data"}
                              </span>
                              <span className="truncate rounded-lg bg-[#EBE7DF]/70 px-2 py-1.5 dark:bg-[#2A2521]">
                                Wi-Fi · {place.wifiStatus || "Belum ada data"}
                              </span>
                            </span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div
                    role="status"
                    className="rounded-2xl border border-dashed border-[#B8AA98] p-5 text-center text-sm font-medium text-[#594A42] dark:border-[#6E5B4C] dark:text-gray-300"
                  >
                    {placesLoading
                      ? "Memuat rekomendasi tempat..."
                      : "Rekomendasi tempat akan tampil di sini."}
                  </div>
                )}
              </div>
            </div>
          </RevealOnScroll>
        </section>

        {/* FITUR UNGGULAN */}
        <section
          id="fitur"
          className="scroll-mt-28 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20"
        >
          <RevealOnScroll className="text-center max-w-xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#594A42] dark:text-[#F5F2EB] mb-4">
              Pilih Tempat dengan Lebih Yakin
            </h2>
            <div className="w-20 h-1.5 bg-[#8B6B4F] dark:bg-[#C4A876] rounded-full mx-auto" />
          </RevealOnScroll>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <RevealOnScroll key={f.title} delay={i * 100}>
                <div className="group h-full bg-white/60 dark:bg-[#2A2521]/60 backdrop-blur-sm rounded-3xl p-8 shadow-sm hover:shadow-2xl hover:bg-white dark:hover:bg-[#2A2521] transition-all duration-500 hover:-translate-y-2 border border-white/50 dark:border-[#3D342D]/50 relative overflow-hidden">
                  <div className="absolute -right-10 -top-10 w-32 h-32 bg-[#D9B382]/10 rounded-full blur-2xl group-hover:bg-[#D9B382]/30 transition-colors" />
                  <div className="w-14 h-14 rounded-2xl bg-[#EBE7DF] dark:bg-[#1F1B18] text-[#8B6B4F] dark:text-[#C4A876] flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 select-none">
                    <f.icon size={24} />
                  </div>
                  <h3 className="font-extrabold text-lg text-[#594A42] dark:text-[#F5F2EB] mb-3">
                    {f.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed font-medium">
                    {f.desc}
                  </p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </section>

        {/* CARA KERJA */}
        <section
          id="cara-kerja"
          className="scroll-mt-28 py-24 my-10 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#D9B382]/10 to-transparent dark:via-[#D9B382]/5 select-none pointer-events-none" />
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <RevealOnScroll className="text-center max-w-xl mx-auto mb-16">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#594A42] dark:text-[#F5F2EB] mb-4">
                Tiga Langkah, Langsung Nugas
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                Alur cepat dari rebahan sampai produktif di meja favoritmu.
              </p>
            </RevealOnScroll>

            <div className="grid md:grid-cols-3 gap-12 relative">
              <div className="hidden md:block absolute top-12 left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-transparent via-[#8B6B4F]/40 to-transparent border-dashed select-none pointer-events-none" />
              {steps.map((s, i) => (
                <RevealOnScroll key={s.number} delay={i * 150}>
                  <div className="text-center relative group">
                    <div className="w-24 h-24 mx-auto bg-white dark:bg-[#2A2521] rounded-full shadow-lg border-4 border-[#EBE7DF] dark:border-[#1F1B18] flex items-center justify-center mb-6 group-hover:scale-110 group-hover:shadow-xl transition-all duration-300 z-10 relative select-none">
                      <span className="text-3xl font-extrabold text-[#8B6B4F] dark:text-[#C4A876]">
                        {s.number}
                      </span>
                    </div>
                    <h3 className="text-2xl font-bold text-[#594A42] dark:text-[#F5F2EB] mb-3">
                      {s.title}
                    </h3>
                    <p className="text-base text-gray-600 dark:text-gray-400 leading-relaxed max-w-xs mx-auto font-medium">
                      {s.desc}
                    </p>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>

        {/* SPOT POPULER */}
        <section
          id="spot"
          className="scroll-mt-28 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
        >
          <RevealOnScroll className="mb-8 flex flex-col items-start justify-between gap-4 sm:mb-10 sm:gap-6 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <h2 className="mb-2 text-2xl font-extrabold leading-tight text-[#594A42] dark:text-[#F5F2EB] sm:text-4xl">
                Tempat Populer untuk Nugas
              </h2>
              <div className="h-1.5 w-16 rounded-full bg-[#8B6B4F] dark:bg-[#C4A876]" />
            </div>

            <div className="w-full min-w-0 lg:w-auto">
              <div className="flex flex-wrap items-center gap-2 pb-1 select-none lg:flex-nowrap lg:justify-end">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    aria-pressed={activeCategory === cat}
                    className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold transition-all sm:px-4 ${
                      activeCategory === cat
                        ? "bg-[#594A42] text-white shadow-md"
                        : "bg-white/60 text-[#594A42] hover:bg-white dark:bg-[#2A2521]/60 dark:text-[#F5F2EB] dark:hover:bg-[#2A2521]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </RevealOnScroll>

          {placesLoading ? (
            <div
              role="status"
              className="rounded-3xl border border-[#D5D0C5] dark:border-[#3D342D] bg-white/70 dark:bg-[#2A2521]/70 p-10 text-center"
            >
              <p className="text-sm text-[#594A42] dark:text-[#F5F2EB]">
                Memuat rekomendasi tempat...
              </p>
            </div>
          ) : placesLoadError ? (
            <div
              role="alert"
              className="rounded-3xl border border-[#D5D0C5] dark:border-[#3D342D] bg-white/70 dark:bg-[#2A2521]/70 p-10 text-center"
            >
              <p className="text-sm text-[#594A42] dark:text-[#F5F2EB]">
                Rekomendasi tempat belum dapat dimuat. Periksa koneksi dan coba
                lagi.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPlacesLoading(true);
                  setPlacesLoadError(false);
                  setPlacesRetry((attempt) => attempt + 1);
                }}
                className="mt-4 rounded-full bg-[#594A42] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#433731] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
              >
                Coba lagi
              </button>
            </div>
          ) : previewPlaces.length === 0 ? (
            <div
              role="status"
              className="rounded-3xl border border-[#D5D0C5] dark:border-[#3D342D] bg-white/70 dark:bg-[#2A2521]/70 p-10 text-center"
            >
              <p className="text-sm text-[#594A42] dark:text-[#F5F2EB]">
                Belum ada tempat yang bisa ditampilkan untuk saat ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-8">
              {previewPlaces.map((place, i) => {
                const updatedAt = formatPlaceUpdatedAt(place.updated_at);
                return (
                  <RevealOnScroll key={place.id} delay={i * 100}>
                    <Link
                      to="/register"
                      state={{ searchIntent: place.name }}
                      aria-label={`Masuk atau daftar untuk mencari ${place.name}`}
                      className="bg-white/80 dark:bg-[#2A2521]/80 backdrop-blur-sm rounded-3xl shadow-sm hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 overflow-hidden border border-white dark:border-[#3D342D] group flex flex-col h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
                    >
                      <div className="relative h-48 overflow-hidden bg-[#EBE7DF] dark:bg-[#3D342D] sm:h-56">
                        <img
                          src={place.image || FALLBACK_PLACE_IMG}
                          alt={place.name}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_PLACE_IMG;
                          }}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60" />

                        <div className="absolute top-4 left-4 bg-white/90 dark:bg-[#2A2521]/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-extrabold text-[#594A42] dark:text-[#F5F2EB] shadow-sm uppercase tracking-widest select-none">
                          {place.city}
                        </div>

                        <div className="absolute bottom-3 left-4 flex items-center gap-2 select-none">
                          <span className="px-2 py-0.5 rounded bg-[#594A42]/90 text-white text-[10px] font-bold">
                            {place.is_open_24h
                              ? "Buka 24 jam"
                              : place.open_hour && place.close_hour
                                ? `${place.open_hour} - ${place.close_hour}`
                                : "Jam belum tersedia"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                        <div>
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <h3 className="line-clamp-2 min-w-0 break-words font-extrabold text-lg text-[#594A42] transition-colors group-hover:text-[#8B6B4F] dark:text-[#F5F2EB] sm:text-xl">
                              {place.name}
                            </h3>
                            <div
                              className="flex shrink-0 items-center gap-1 text-xs font-extrabold text-amber-500 select-none"
                              role="img"
                              aria-label={
                                Number(place.avg_rating) > 0
                                  ? `Rating ${Number(place.avg_rating).toFixed(1)} dari 5${
                                      Number(place.total_reviews) > 0
                                        ? ` dari ${place.total_reviews} ulasan`
                                        : ""
                                    }`
                                  : "Belum ada ulasan"
                              }
                            >
                              {Number(place.avg_rating) > 0 ? (
                                <>
                                  <FaStar size={12} aria-hidden="true" />
                                  {Number(place.avg_rating).toFixed(1)}
                                  {Number(place.total_reviews) > 0 && (
                                    <span>({place.total_reviews})</span>
                                  )}
                                </>
                              ) : (
                                "Belum ada ulasan"
                              )}
                            </div>
                          </div>

                          {place.overthinkingStatus && (
                            <div className="inline-block px-3 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-md text-xs font-bold mb-4">
                              {place.overthinkingStatus}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 font-semibold border-t border-gray-100 dark:border-[#3D342D] pt-4 mt-2">
                          <span className="flex items-center gap-1.5">
                            <FaPlug
                              className="text-[#8B6B4F] dark:text-[#C4A876]"
                              size={13}
                            />
                            {place.colokanProbability || "Belum ada data"}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <FaWifi
                              className="text-[#8B6B4F] dark:text-[#C4A876]"
                              size={13}
                            />
                            {place.wifiStatus || "Belum ada data"}
                          </span>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-bold text-[#8B6B4F] dark:border-[#3D342D] dark:text-[#C4A876]">
                          {updatedAt ? (
                            <span>
                              Profil diperbarui{" "}
                              <time dateTime={updatedAt.dateTime}>
                                {updatedAt.label}
                              </time>
                            </span>
                          ) : (
                            <span>Detail tempat</span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            Masuk atau daftar{" "}
                            <FaArrowRight size={10} aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </RevealOnScroll>
                );
              })}
            </div>
          )}

          <div className="text-center mt-12 select-none">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-white dark:bg-[#2A2521] rounded-full text-sm font-extrabold text-[#594A42] dark:text-[#F5F2EB] shadow-md hover:shadow-xl border border-white dark:border-[#3D342D] hover:-translate-y-0.5 transition-all"
            >
              Lihat Semua Tempat <FaArrowRight size={12} />
            </Link>
          </div>
        </section>

        {/* KOMUNITAS */}
        <section
          id="komunitas"
          className="scroll-mt-28 py-24 bg-gradient-to-b from-transparent via-white/40 to-transparent dark:via-black/20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="relative overflow-hidden rounded-[2.5rem] border border-white/60 dark:border-[#3D342D] bg-white/70 dark:bg-[#2A2521]/70 p-8 sm:p-12 shadow-sm">
                <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#D9B382]/20 blur-3xl" />
                <div className="relative z-10 mx-auto max-w-2xl text-center">
                  <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9B382]/20 text-[#8B6B4F] dark:text-[#C4A876]">
                    <FaUsers size={24} aria-hidden="true" />
                  </div>
                  <h2 className="mb-4 text-3xl font-extrabold text-[#594A42] dark:text-[#F5F2EB] sm:text-4xl">
                    Pengalamanmu Bisa Membantu Orang Lain
                  </h2>
                  <p className="mb-8 text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-300 sm:text-base">
                    Setelah mengunjungi sebuah tempat, bagikan ulasan tentang
                    fasilitas dan suasananya agar orang lain punya informasi
                    saat memilih spot.
                  </p>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#594A42] px-7 py-3.5 text-sm font-extrabold text-white shadow-md transition-all hover:bg-[#433731] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
                  >
                    Gabung Komunitas <FaArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section
          id="faq"
          className="scroll-mt-28 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20"
        >
          <RevealOnScroll className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#594A42] dark:text-[#F5F2EB] mb-4">
              Sering Ditanyakan (FAQ)
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
              Masih ragu? Temukan jawaban cepat untuk pertanyaanmu di sini.
            </p>
          </RevealOnScroll>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <RevealOnScroll key={idx} delay={idx * 80}>
                <div className="bg-white/70 dark:bg-[#2A2521]/70 backdrop-blur-sm rounded-2xl border border-white dark:border-[#3D342D] overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    aria-expanded={openFaq === idx}
                    aria-controls={`faq-answer-${idx}`}
                    className="w-full text-left p-6 font-bold text-[#594A42] dark:text-[#F5F2EB] flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8B6B4F]"
                  >
                    <span id={`faq-question-${idx}`}>{faq.q}</span>
                    <FaChevronDown
                      className={`shrink-0 transition-transform duration-300 ${
                        openFaq === idx
                          ? "rotate-180 text-[#8B6B4F]"
                          : "text-gray-400"
                      }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div
                      id={`faq-answer-${idx}`}
                      role="region"
                      aria-labelledby={`faq-question-${idx}`}
                      className="px-6 pb-6 text-sm text-gray-600 dark:text-gray-300 leading-relaxed border-t border-gray-100 dark:border-[#3D342D]/50 pt-4"
                    >
                      {faq.a}
                      {idx === 2 && (
                        <a
                          href="mailto:partner@selasar.app?subject=Kemitraan%20Spot%20Selasar"
                          className="ml-1 font-bold text-[#8B6B4F] underline underline-offset-2 dark:text-[#C4A876]"
                        >
                          Hubungi tim kemitraan.
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </section>

        {/* CALL TO ACTION */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <RevealOnScroll>
            <div className="relative bg-gradient-to-br from-[#594A42] to-[#382E28] rounded-[2.5rem] sm:rounded-[3rem] px-6 py-16 sm:px-20 text-center overflow-hidden shadow-2xl group cursor-default">
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none">
                <div className="absolute -top-24 -left-24 w-64 h-64 bg-white/5 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-1000" />
                <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-white/5 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-1000" />
              </div>

              <img
                src={Daun}
                alt=""
                aria-hidden="true"
                className="absolute -top-8 -right-6 w-32 sm:w-40 opacity-15 pointer-events-none select-none z-0 animate-leaf-float"
              />
              <img
                src={DaunBawah}
                alt=""
                aria-hidden="true"
                className="absolute -bottom-6 -left-6 w-28 sm:w-36 opacity-15 pointer-events-none select-none rotate-180 z-0 animate-leaf-float"
              />

              <div className="relative z-10">
                <h2 className="text-3xl sm:text-5xl font-extrabold text-white mb-6 tracking-tight">
                  Siap Nugas Tanpa Drama?
                </h2>
                <p className="text-[#D9C7B8] text-base sm:text-lg max-w-lg mx-auto mb-10 font-medium">
                  Daftar gratis untuk mulai menemukan tempat yang sesuai dengan
                  kebutuhanmu.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center select-none">
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-white text-[#594A42] rounded-full font-extrabold text-lg hover:bg-[#F5F2EB] hover:scale-105 active:scale-95 transition-all shadow-xl"
                  >
                    Daftar Sekarang <FaArrowRight size={16} />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-transparent text-white rounded-full font-bold border-2 border-white/30 hover:bg-white/10 active:scale-95 transition-all"
                  >
                    Sudah Punya Akun
                  </Link>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 bg-white/50 dark:bg-[#1F1B18]/50 border-t border-gray-200 dark:border-[#3D342D] mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center sm:items-start gap-2">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Kembali ke atas"
              className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
            >
              <img
                src={textLogo}
                alt="Selasar"
                className="h-8 w-auto object-contain transition-transform hover:scale-105"
              />
            </button>
            <p className="text-xs text-gray-500 font-semibold">
              Tempat nyaman, ide berkembang.
            </p>
          </div>
          <p className="text-xs text-gray-400 font-medium">
            © {new Date().getFullYear()} Selasar. Hak cipta dilindungi.
          </p>
          <nav
            aria-label="Navigasi footer"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm font-bold text-[#8B6B4F] dark:text-[#C4A876]"
          >
            {["Fitur", "Cara Kerja", "Spot Populer", "Komunitas", "FAQ"].map(
              (item) => (
                <button
                  key={item}
                  onClick={() =>
                    scrollTo(
                      item
                        .toLowerCase()
                        .replace(/\s+/g, "-")
                        .replace("spot-populer", "spot"),
                    )
                  }
                  className="rounded-sm transition-colors hover:text-[#594A42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2 dark:hover:text-[#F5F2EB]"
                >
                  {item}
                </button>
              ),
            )}
            <a
              href="mailto:partner@selasar.app?subject=Kemitraan%20Spot%20Selasar"
              className="rounded-sm transition-colors hover:text-[#594A42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2 dark:hover:text-[#F5F2EB]"
            >
              Kemitraan
            </a>
            <Link
              to="/register"
              className="rounded-sm transition-colors hover:text-[#594A42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2 dark:hover:text-[#F5F2EB]"
            >
              Daftar
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
