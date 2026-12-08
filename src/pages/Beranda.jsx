import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import textLogo from "../assets/text-logo.png";
import SelasarMap from "../components/SelasarMap";
import {
  fetchPlaces,
  fetchPromos,
  toggleBookmarkAPI,
  checkinToPlace,
  checkoutFromPlace,
  fetchUserActiveCheckin,
  logActivityAPI,
} from "../services/api";
import {
  logVisit,
  toggleFavorite as toggleFavoriteStore,
  getFavorites as getStoredFavorites,
} from "../utils/activityStore";
import {
  FaTimes,
  FaPlug,
  FaWifi,
  FaUsers,
  FaLocationArrow,
  FaTag,
  FaCog,
  FaSearch,
  FaBookmark,
  FaRegBookmark,
  FaCheckCircle,
  FaDoorOpen,
} from "react-icons/fa";

import CommunityReviewModal from "../components/CommunityReviewModal";
import CommunityReviewsSection from "../components/CommunityReviewsSection";

const FALLBACK_PLACE_IMG =
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80";

const searchHints = [
  "Mau nugas di mana hari ini?",
  "Nyari colokan yang gampang?",
  "Butuh WiFi ngebut buat deadline?",
  "Pengen suasana yang tenang?",
  "Nongkrong sama temen yokks"
];

const headingTexts = [
  "Temukan Sudut Nugas yang Pas Buat Kamu",
  "Nugas Enak, Gak Perlu Ribet Cari Tempat",
  "Spot Favorit Buat Kejar Deadline",
  "Colokan Aman, WiFi Kenceng, Fokus Lancar",
  "Cari Tempat Nugas yang Cozy dan Tenang",
  "Nugas Sambil Ngopi, Kenapa Nggak?",
  "Tempat Nugas yang Bikin Kamu Betah Berlama-lama",
];

function RevealOnScroll({ children, delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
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
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      }`}
    >
      {children}
    </div>
  );
}

export default function Beranda() {
  const navigate = useNavigate();
  const [destination, setDestination] = useState(null);
  const [isSearchingTransition, setIsSearchingTransition] = useState(false);
  const [berandaQuery, setBerandaQuery] = useState("");
  const isTransitioning = Boolean(destination) || isSearchingTransition;
  const [isLoaded, setIsLoaded] = useState(false);

  const [activeFilter, setActiveFilter] = useState("Show Everything");
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [placesList, setPlacesList] = useState([]);
  const [isPlacesLoading, setIsPlacesLoading] = useState(true);
  const [placesLoadError, setPlacesLoadError] = useState("");
  const [promoList, setPromoList] = useState([]);
  const [isPromosLoading, setIsPromosLoading] = useState(true);
  const [promoLoadError, setPromoLoadError] = useState("");

  const [placeModalTab, setPlaceModalTab] = useState("info");
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
  const [reviewRefreshTrigger, setReviewRefreshTrigger] = useState(0);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("selasarUser") || "null");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let isMounted = true;
    fetchPlaces()
      .then((data) => {
        if (isMounted) setPlacesList(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("[Beranda] Gagal memuat tempat dari database:", err);
        setPlacesLoadError(err.message);
      })
      .finally(() => {
        if (isMounted) setIsPlacesLoading(false);
      });
    fetchPromos()
      .then((promos) => {
        if (!isMounted) return;
        setPromoList(
          promos.map((promo) => ({
            id: promo.id,
            title: promo.title,
            subtitle: promo.subtitle,
            detail: promo.detail,
            image: promo.image_url || FALLBACK_PLACE_IMG,
            brand: promo.brand_name || promo.place_name || null,
          })),
        );
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("[Beranda] Gagal memuat promo dari database:", err);
        setPromoLoadError(err.message);
      })
      .finally(() => {
        if (isMounted) setIsPromosLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const carouselRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [dragDistance, setDragDistance] = useState(0);
  const [activeSlide, setActiveSlide] = useState(0);

  const [greeting, setGreeting] = useState("halo, ");
  const [hintIndex, setHintIndex] = useState(0);
  const [headingIndex, setHeadingIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setHeadingIndex((i) => (i + 1) % headingTexts.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const [favorites, setFavorites] = useState(() => {
    try {
      return new Set(
        getStoredFavorites().map((f) => Number(f.id)),
      );
    } catch {
      return new Set();
    }
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [isCheckinLoading, setIsCheckinLoading] = useState(false);
  const [checkinMessage, setCheckinMessage] = useState("");

  useEffect(() => {
    if (!selectedPlace) {
      setIsCheckedIn(false);
      setCheckinMessage("");
      return;
    }
    const userIdentifier = currentUser?.id || currentUser?.uid || currentUser?.email;
    if (userIdentifier) {
      fetchUserActiveCheckin(userIdentifier)
        .then((active) => {
          setIsCheckedIn(active && Number(active.place_id) === Number(selectedPlace.id));
        })
        .catch(() => {});
    }
  }, [selectedPlace, currentUser]);

  const handleToggleFavorite = (place, e) => {
    e?.stopPropagation();
    if (!place) return;

    toggleFavoriteStore({
      source: "beranda",
      id: place.id,
      name: place.name,
      image: place.image,
      match: place.match,
    });

    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(place.id)) next.delete(place.id);
      else next.add(place.id);
      return next;
    });

    // Sinkronkan langsung ke database PostgreSQL (bookmarks table)
    const userIdentifier = currentUser?.id || currentUser?.uid || currentUser?.email;
    if (userIdentifier) {
      toggleBookmarkAPI(userIdentifier, place.id).catch((err) => {
        console.warn("[Beranda] Toggle bookmark DB error:", err.message);
      });
    }
  };

  const handleCheckinToggle = async () => {
    const userIdentifier = currentUser?.id || currentUser?.uid || currentUser?.email;
    if (!userIdentifier) {
      setCheckinMessage("Silakan masuk/login terlebih dahulu untuk check-in.");
      return;
    }

    if (!selectedPlace) return;

    setIsCheckinLoading(true);
    setCheckinMessage("");

    try {
      if (isCheckedIn) {
        await checkoutFromPlace(userIdentifier, selectedPlace.id);
        setIsCheckedIn(false);
        setCheckinMessage("Check-out berhasil! Terima kasih sudah nugas di sini.");
        setSelectedPlace((prev) =>
          prev ? { ...prev, visitors: Math.max(0, (prev.visitors || 1) - 1) } : null,
        );
      } else {
        await checkinToPlace(userIdentifier, selectedPlace.id);
        setIsCheckedIn(true);
        setCheckinMessage("Check-in berhasil! Selamat nugas di sini ☕");
        setSelectedPlace((prev) =>
          prev ? { ...prev, visitors: (prev.visitors || 0) + 1 } : null,
        );
      }
    } catch (err) {
      setCheckinMessage(err.message || "Gagal memperbarui status check-in.");
    } finally {
      setIsCheckinLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), 30);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (destination) {
      const timer = setTimeout(() => {
        if (typeof destination === "string") {
          navigate(destination);
        } else {
          navigate(destination.path, destination.options);
        }
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [destination, navigate]);

  useEffect(() => {
    const hour = new Date().getHours();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (hour < 10) setGreeting("Pagi yang cerah,");
    else if (hour < 15) setGreeting("Siang ini,");
    else if (hour < 18) setGreeting("Sore ini,");
    else setGreeting("Malam ini,");
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setHintIndex((i) => (i + 1) % searchHints.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedPlace(null);
        setSelectedBanner(null);
      }
    };
    document.body.style.overflow =
      selectedPlace || selectedBanner ? "hidden" : "unset";
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPlace, selectedBanner]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (carouselRef.current && !isDragging) {
        const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          carouselRef.current.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          carouselRef.current.scrollBy({
            left: clientWidth * 0.8,
            behavior: "smooth",
          });
        }
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [isDragging]);

  const onDragStart = (e) => {
    setIsDragging(true);
    setDragDistance(0);
    setStartX(e.pageX || e.touches[0].pageX - carouselRef.current.offsetLeft);
    setScrollLeft(carouselRef.current.scrollLeft);
  };

  const onDragEnd = () => {
    setIsDragging(false);
  };

  const onDragMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX || e.touches[0].pageX - carouselRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    setDragDistance(Math.abs(walk));
    carouselRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleCarouselScroll = () => {
    if (!carouselRef.current || promoList.length === 0) return;
    const { scrollLeft, scrollWidth } = carouselRef.current;
    const slideWidth = scrollWidth / promoList.length;
    const index = Math.round(scrollLeft / slideWidth);
    setActiveSlide(Math.max(0, Math.min(index, promoList.length - 1)));
  };

  const goToSlide = (index) => {
    if (!carouselRef.current || promoList.length === 0) return;
    const slideWidth = carouselRef.current.scrollWidth / promoList.length;
    carouselRef.current.scrollTo({
      left: slideWidth * index,
      behavior: "smooth",
    });
  };

  const handleBannerClick = (banner) => {
    if (dragDistance < 10) {
      setSelectedBanner(banner);
    }
  };


  const handleSelectPlace = (place) => {
    logVisit({
      source: "beranda",
      id: place.id,
      name: place.name,
      image: place.image,
      subtitle: place.city,
      match: place.match,
    });
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem("selasarUser") || "null");
      setCurrentUser(user);
    } catch {
      /* ignore */
    }

    // Catat log kunjungan ke PostgreSQL activity_logs
    const userIdentifier = user?.id || user?.uid || user?.email;
    if (userIdentifier) {
      logActivityAPI({
        uid: userIdentifier,
        place_id: place.id,
        event_type: "visit",
        metadata: { source: "beranda", place_name: place.name },
      }).catch(() => {});
    }

    setPlaceModalTab("info");
    setSelectedPlace(place);
  };

  const triggerSearchTransition = (targetQuery) => {
    const queryToUse =
      typeof targetQuery === "string" ? targetQuery : berandaQuery;
    const navState = { query: queryToUse, autoFocus: true };

    if (typeof document !== "undefined" && "startViewTransition" in document) {
      document.startViewTransition(() => {
        navigate("/searching", { state: navState });
      });
    } else {
      setIsSearchingTransition(true);
      setTimeout(() => {
        navigate("/searching", { state: navState });
      }, 280);
    }
  };

  const handleNavigate = (path, options = {}) => {
    if (typeof document !== "undefined" && "startViewTransition" in document) {
      document.startViewTransition(() => {
        navigate(path, options);
      });
    } else {
      setDestination({ path, options });
    }
  };

  const resetFilters = () => {
    setActiveFilter("Show Everything");
    setShowFavoritesOnly(false);
  };

  const filteredPlaces = placesList.filter((place) => {
    const cityMatch =
      activeFilter === "Show Everything" || place.city === activeFilter;
    const favMatch = !showFavoritesOnly || favorites.has(place.id);
    return cityMatch && favMatch;
  });

  return (
    <div
      className={`relative min-h-screen bg-[#EBE7DF] dark:bg-[#1F1B18] pb-12 select-none font-sans overflow-x-hidden transition-colors duration-500 ${
        isLoaded ? "opacity-100" : "opacity-0"
      } transition-opacity duration-700 ease-out`}
    >
      <style>{`
        @keyframes blobFloat {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(20px, -26px) scale(1.05); }
        }
        @keyframes blobFloatSlow {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-24px, 22px) scale(1.07); }
        }
        .animate-blob-float { animation: blobFloat 12s ease-in-out infinite; }
        .animate-blob-float-slow { animation: blobFloatSlow 16s ease-in-out infinite; }
        @keyframes fadeInHint {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-hint { animation: fadeInHint 0.5s ease-out; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        @media (prefers-reduced-motion: reduce) {
          .animate-blob-float, .animate-blob-float-slow, .animate-fade-in-hint { animation: none; }
        }
      `}</style>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-28 -left-20 w-96 h-96 bg-[#D9B382]/20 dark:bg-[#D9B382]/10 rounded-full blur-3xl animate-blob-float" />
        <div className="absolute top-1/4 -right-24 w-[26rem] h-[26rem] bg-[#594A42]/10 dark:bg-[#594A42]/20 rounded-full blur-3xl animate-blob-float-slow" />
        <div className="absolute bottom-10 left-1/4 w-72 h-72 bg-[#8B6B4F]/10 dark:bg-[#8B6B4F]/15 rounded-full blur-3xl animate-blob-float" />
      </div>

      <div className="relative z-10">
        <nav
          className={`px-4 sm:px-6 py-4 sm:py-6 flex justify-between items-center max-w-7xl mx-auto relative transition-all duration-300 ease-out ${
            isTransitioning
              ? "opacity-0 -translate-y-2 pointer-events-none"
              : "opacity-100 translate-y-0"
          }`}
        >
          <div className="w-11 sm:w-[76px] shrink-0"></div>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform duration-300 hover:scale-105">
            <img
              src={textLogo}
              alt="Selasar Logo"
              style={{ viewTransitionName: "selasar-logo" }}
              className="h-14 sm:h-16 w-auto object-contain"
            />
          </div>
          <Link
            to="/settings"
            aria-label="Buka pengaturan"
            title="Pengaturan"
            className="outline-none group shrink-0 rounded-full focus-visible:ring-2 focus-visible:ring-[#8B6B4F] focus-visible:ring-offset-2"
          >
            <div className="w-11 h-11 sm:w-[76px] sm:h-[34px] bg-[#594A42] rounded-full p-1 flex items-center justify-center sm:justify-end shadow-md transition-all duration-300 ease-out group-hover:bg-[#433731] group-active:scale-95">
              <div className="w-8 h-8 sm:w-[26px] sm:h-[26px] bg-[#EBE7DF] rounded-full flex items-center justify-center shadow-md text-[#594A42] transition-all duration-300 ease-out group-hover:bg-white group-hover:scale-105">
                <FaCog
                  size={16}
                  className="sm:text-[14px] animate-[spin_12s_linear_infinite] group-hover:animate-none"
                />
              </div>
            </div>
          </Link>
        </nav>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 flex flex-col items-center">
          <div
            className={`text-center mb-6 transition-all duration-300 ease-out ${
              isTransitioning
                ? "opacity-0 -translate-y-2 pointer-events-none"
                : "opacity-100 translate-y-0"
            }`}
          >
            <p className="text-[#8B6B4F] dark:text-[#C4A876] text-xs font-bold uppercase tracking-[0.2em] mb-2">
              {greeting}
            </p>
            <h1
              key={headingIndex}
              className="text-2xl md:text-[1.75rem] font-bold text-[#594A42] dark:text-[#F5F2EB] leading-snug animate-fade-in-hint min-h-[2.5rem] md:min-h-[3.5rem]"
            >
              {headingTexts[headingIndex]}
            </h1>
          </div>

          {/* INTERACTIVE REAL-TIME MAP PREVIEW */}
          <div
            className={`w-full transition-all duration-300 ease-out ${
              isTransitioning
                ? "opacity-0 scale-[0.99] pointer-events-none"
                : "opacity-100 scale-100"
            }`}
          >
            {isPlacesLoading || placesLoadError || placesList.length === 0 ? (
              <div
                role={placesLoadError ? "alert" : "status"}
                className="min-h-72 flex items-center justify-center rounded-3xl bg-white/70 dark:bg-[#2A2521]/70 border border-[#D5D0C5] dark:border-[#3D342D] p-6 text-center"
              >
                <p className="text-sm text-[#594A42] dark:text-[#F5F2EB]">
                  {isPlacesLoading
                    ? "Memuat tempat dari database..."
                    : placesLoadError
                      ? `Gagal memuat tempat: ${placesLoadError}`
                      : "Belum ada tempat aktif di database."}
                </p>
              </div>
            ) : (
              <SelasarMap
                places={filteredPlaces}
                activeCity={activeFilter}
                selectedPlaceId={selectedPlace?.id}
                onSelectPlace={(place) => handleSelectPlace(place)}
                mode="preview"
                onOpenFullMap={() =>
                  handleNavigate("/map", { state: { city: activeFilter } })
                }
              />
            )}
          </div>

          <div
            className={`w-full mt-8 mb-2 transition-all duration-300 ease-out ${
              isTransitioning
                ? "opacity-0 -translate-y-1 pointer-events-none"
                : "opacity-100 translate-y-0"
            }`}
          >
            <div
              ref={carouselRef}
              onMouseDown={onDragStart}
              onMouseUp={onDragEnd}
              onMouseLeave={onDragEnd}
              onMouseMove={onDragMove}
              onScroll={handleCarouselScroll}
              onTouchStart={onDragStart}
              onTouchEnd={onDragEnd}
              onTouchMove={onDragMove}
              className="flex overflow-x-auto hide-scrollbar gap-4 pb-4 cursor-grab active:cursor-grabbing"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {promoList.length === 0 ? (
                <div className="w-full min-h-48 md:min-h-52 flex items-center justify-center rounded-3xl bg-[#E5DFCF]/50 dark:bg-[#332C27] shrink-0">
                  <p className="text-sm text-[#594A42] dark:text-[#F5F2EB]">
                    {isPromosLoading
                      ? "Memuat promo..."
                      : promoLoadError
                        ? `Gagal memuat promo: ${promoLoadError}`
                        : "Belum ada promo aktif saat ini."}
                  </p>
                </div>
              ) : (
                promoList.map((banner) => (
                <div
                  key={banner.id}
                  onClick={() => handleBannerClick(banner)}
                  className="min-w-[85%] sm:min-w-[70%] md:min-w-[45%] lg:min-w-[40%] relative h-48 md:h-52 rounded-3xl overflow-hidden shadow-md group shrink-0"
                >
                  <img
                    src={banner.image || FALLBACK_PLACE_IMG}
                    alt={banner.title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_PLACE_IMG;
                    }}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 pointer-events-none"
                    draggable="false"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none"></div>
                  <div className="absolute bottom-0 left-0 p-5 w-full pointer-events-none">
                    <h3 className="text-white font-bold text-lg md:text-xl mb-1 drop-shadow-md leading-tight">
                      {banner.title}
                    </h3>
                    <p className="text-gray-200 text-xs md:text-sm font-medium drop-shadow-md line-clamp-1">
                      {banner.subtitle}
                    </p>
                  </div>
                  <div className="absolute top-4 left-4 bg-red-600/90 backdrop-blur-sm text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    Promo
                  </div>
                </div>
                ))
              )}
            </div>

            <div className="flex justify-center gap-2 mb-6">
              {promoList.map((_, i) => (
                <button
                  key={i}
                  onClick={() => goToSlide(i)}
                  aria-label={`Ke promo ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    activeSlide === i
                      ? "w-6 bg-[#594A42] dark:bg-[#C4A876]"
                      : "w-1.5 bg-[#594A42]/30 dark:bg-[#C4A876]/30 hover:bg-[#594A42]/50 dark:hover:bg-[#C4A876]/50"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* SEARCH BAR SECTION WITH FLUID TRANSITION */}
          <div className="w-full max-w-xl z-20 flex flex-col items-center my-1">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                triggerSearchTransition(berandaQuery);
              }}
              style={{ viewTransitionName: "selasar-search-bar" }}
              className={`flex w-full relative shadow-lg rounded-full bg-white dark:bg-[#2A2521] border border-gray-300 dark:border-[#3D342D] h-14 transition-all duration-300 ease-out ${
                isSearchingTransition
                  ? "scale-[1.02] shadow-2xl ring-2 ring-[#594A42]/30 dark:ring-[#C4A876]/40 -translate-y-2 border-[#594A42] dark:border-[#C4A876]"
                  : "hover:shadow-xl hover:-translate-y-0.5 focus-within:ring-2 ring-[#594A42]/20 dark:ring-[#C4A876]/30"
              }`}
            >
              <div
                onClick={() => triggerSearchTransition(berandaQuery)}
                className="flex-1 relative flex items-center px-6 overflow-hidden rounded-l-full cursor-text"
              >
                <input
                  type="text"
                  value={berandaQuery}
                  onChange={(e) => setBerandaQuery(e.target.value)}
                  placeholder={searchHints[hintIndex]}
                  className="w-full bg-transparent text-sm font-semibold text-[#594A42] dark:text-[#F5F2EB] placeholder-gray-400 dark:placeholder-gray-500 outline-none"
                />
              </div>
              <button
                type="submit"
                aria-label="Cari Tempat"
                className="w-16 bg-[#E5DFCF] dark:bg-[#332C27] border-l border-gray-200 dark:border-[#3D342D] rounded-r-full flex items-center justify-center hover:bg-[#d5cebd] dark:hover:bg-[#3D342D] transition-colors active:bg-[#c4bcab] dark:active:bg-[#28221e] text-[#594A42] dark:text-[#F5F2EB] shrink-0"
              >
                <FaSearch size={16} />
              </button>
            </form>

            {/* Quick Search Tag Pills */}
            <div
              className={`flex flex-wrap items-center justify-center gap-2 mt-3.5 text-xs font-semibold text-[#8B6B4F] dark:text-[#C4A876] transition-all duration-300 ${
                isTransitioning
                  ? "opacity-0 -translate-y-1 pointer-events-none"
                  : "opacity-100 translate-y-0"
              }`}
            >
              <span className="text-gray-400 dark:text-gray-500 font-medium">
                Populer:
              </span>
              {[
                "Stopkontak Banyak",
                "WiFi Ngebut",
                "Tenang",
                "Buka 24 Jam",
              ].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => triggerSearchTransition(tag)}
                  className="px-3.5 py-1 rounded-full bg-white/70 dark:bg-[#2A2521]/70 border border-gray-200/80 dark:border-[#3D342D] hover:bg-white dark:hover:bg-[#2A2521] hover:border-[#8B6B4F] dark:hover:border-[#C4A876] transition-all hover:scale-105 active:scale-95 shadow-xs"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </main>

        {/* GRID DAFTAR TEMPAT */}
        <div
          className={`max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-300 ease-out ${
            isTransitioning
              ? "opacity-0 translate-y-4 pointer-events-none"
              : "opacity-100 translate-y-0"
          }`}
        >
          {!isPlacesLoading && !placesLoadError && filteredPlaces.length > 0 && (
            <p className="text-sm text-[#8B6B4F] dark:text-[#C4A876] font-medium mb-4">
              Menampilkan {filteredPlaces.length} tempat
              {activeFilter !== "Show Everything" ? ` di ${activeFilter}` : ""}
              {showFavoritesOnly ? " yang kamu favoritkan" : ""}
            </p>
          )}

          {isPlacesLoading || placesLoadError ? null : filteredPlaces.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
              {filteredPlaces.map((place, index) => (
                <RevealOnScroll key={place.id} delay={(index % 3) * 100}>
                  <div
                    onClick={() => handleSelectPlace(place)}
                    className="bg-white dark:bg-[#2A2521] rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-2 overflow-hidden border border-gray-100 dark:border-[#3D342D] flex flex-col cursor-pointer group"
                  >
                    <div className="h-48 overflow-hidden relative bg-[#EBE7DF] dark:bg-[#3D342D]">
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
                      <div className="absolute top-4 left-4 bg-white/90 dark:bg-[#2A2521]/90 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-bold text-[#594A42] dark:text-[#F5F2EB] shadow-sm uppercase tracking-wider">
                        {place.city}
                      </div>
                    </div>
                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-xl font-bold text-gray-800 dark:text-[#F5F2EB] group-hover:text-[#594A42] dark:group-hover:text-[#C4A876] transition-colors">
                            {place.name}
                          </h3>
                          <p className="text-sm text-green-700 dark:text-green-400 font-medium mt-0.5">
                            {place.overthinkingStatus}
                          </p>
                        </div>
                        <button
                          onClick={(e) => handleToggleFavorite(place, e)}
                          aria-label={
                            favorites.has(place.id)
                              ? "Hapus dari favorit"
                              : "Simpan ke favorit"
                          }
                          title={
                            favorites.has(place.id)
                              ? "Hapus dari favorit"
                              : "Simpan ke favorit"
                          }
                          className={`w-11 h-11 shrink-0 ml-3 rounded-xl flex items-center justify-center transition-all duration-300 active:scale-95 focus-visible:ring-2 focus-visible:ring-[#8B6B4F] ${
                            favorites.has(place.id)
                              ? "bg-[#594A42] text-white shadow-md"
                              : "bg-[#F3EFEA] dark:bg-[#332C27] text-[#594A42] dark:text-[#C4A876] hover:bg-[#EBE7DF] dark:hover:bg-[#40362F]"
                          }`}
                        >
                          {favorites.has(place.id) ? (
                            <FaBookmark size={17} />
                          ) : (
                            <FaRegBookmark size={17} />
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-sm text-gray-600 dark:text-gray-300 mt-auto bg-gray-50 dark:bg-[#1F1B18] p-4 rounded-2xl group-hover:bg-[#F5F2EB] dark:group-hover:bg-[#332C27] transition-colors">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">🔊</span>{" "}
                          <span className="font-medium">
                            {place.noiseLevel || "Belum ada data"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">📶</span>{" "}
                          <span className="font-medium">
                            {place.wifiStatus || "Belum ada data"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 col-span-2 border-t border-gray-200 dark:border-[#3D342D] pt-2 mt-1">
                          <span className="text-lg">👥</span>{" "}
                          <span className="font-medium">
                            {place.visitors == null
                              ? "Data pengunjung belum tersedia"
                              : `${place.visitors} Orang lagi nugas`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 px-6 bg-white/40 dark:bg-[#2A2521]/40 rounded-3xl border-2 border-dashed border-[#D5D0C5] dark:border-[#3D342D]">
              <div className="text-5xl mb-4">
                {placesList.length === 0 ? "📍" : showFavoritesOnly ? "🔖" : "🔍"}
              </div>
              <h3 className="text-lg font-bold text-[#594A42] dark:text-[#F5F2EB] mb-2 text-center">
                {placesList.length === 0
                  ? "Belum ada tempat terdaftar"
                  : showFavoritesOnly
                  ? "Belum ada tempat favorit"
                  : "Belum ada tempat yang cocok"}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 text-center max-w-xs">
                {placesList.length === 0
                  ? "Belum ada tempat aktif di database."
                  : showFavoritesOnly
                  ? "Tap ikon bookmark di kartu tempat buat nyimpen spot andalan kamu."
                  : "Coba ubah filter kota, atau lihat semua tempat yang tersedia."}
              </p>
              {placesList.length > 0 && (
                <button
                  onClick={resetFilters}
                  className="px-6 py-2.5 bg-[#594A42] text-white rounded-full text-sm font-semibold hover:bg-[#433731] active:scale-95 transition-all shadow-sm"
                >
                  Reset Filter
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {selectedPlace && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#445234]/40 backdrop-blur-sm transition-opacity duration-300 px-4"
          onClick={() => setSelectedPlace(null)}
        >
          <div
            className="bg-white dark:bg-[#2A2521] rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row w-full max-w-4xl max-h-[90vh] md:max-h-[85vh] animate-scale-in relative border border-gray-100 dark:border-[#3D342D]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedPlace(null)}
              className="absolute top-4 right-4 z-20 w-10 h-10 bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-[#EFE7E2] dark:hover:bg-[#3D342D] hover:text-[#8B6B4F] dark:hover:text-[#C4A876] hover:rotate-90 transition-all duration-300 shadow-sm cursor-pointer"
            >
              <FaTimes size={18} />
            </button>
            <div className="w-full md:w-[42%] h-[200px] sm:h-[240px] md:h-auto overflow-hidden relative shrink-0 bg-[#EBE7DF] dark:bg-[#3D342D]">
              <img
                src={selectedPlace.image || FALLBACK_PLACE_IMG}
                alt={selectedPlace.name}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_PLACE_IMG;
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="px-3 py-1 bg-white/90 dark:bg-[#2A2521]/90 backdrop-blur-sm text-[#594A42] dark:text-[#F5F2EB] font-bold text-xs rounded-lg shadow-sm uppercase">
                  {selectedPlace.city}
                </span>
                <span className="px-3 py-1 bg-emerald-500 text-white font-bold text-xs rounded-lg shadow-sm">
                  {selectedPlace.category}
                </span>
              </div>
            </div>
            <div className="flex-1 p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-start justify-between gap-3 mb-1 pr-10">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#5E4B45] dark:text-[#F5F2EB]">
                    {selectedPlace.name}
                  </h2>
                  <button
                    onClick={(e) => handleToggleFavorite(selectedPlace, e)}
                    aria-label="Simpan favorit"
                    className={`p-2 rounded-full transition-all duration-300 cursor-pointer ${
                      favorites.has(selectedPlace.id)
                        ? "text-[#8B6B4F] dark:text-[#C4A876]"
                        : "text-gray-400 hover:text-[#8B6B4F] dark:hover:text-[#C4A876]"
                    }`}
                  >
                    {favorites.has(selectedPlace.id) ? (
                      <FaBookmark size={22} />
                    ) : (
                      <FaRegBookmark size={22} />
                    )}
                  </button>
                </div>
                <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400 font-medium mb-3">
                  {selectedPlace.overthinkingStatus}
                </div>

                {/* Tab Navigation */}
                <div className="flex items-center gap-4 mb-4 border-b border-gray-100 dark:border-[#3D342D] pb-2 text-xs sm:text-sm">
                  <button
                    onClick={() => setPlaceModalTab("info")}
                    className={`pb-1 font-bold transition-all cursor-pointer ${
                      placeModalTab === "info"
                        ? "text-[#8B6B4F] dark:text-[#C4A876] border-b-2 border-[#8B6B4F] dark:border-[#C4A876]"
                        : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    }`}
                  >
                    Ringkasan Tempat
                  </button>
                  <button
                    onClick={() => setPlaceModalTab("reviews")}
                    className={`pb-1 font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      placeModalTab === "reviews"
                        ? "text-[#8B6B4F] dark:text-[#C4A876] border-b-2 border-[#8B6B4F] dark:border-[#C4A876]"
                        : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    }`}
                  >
                    <span>Ulasan Komunitas</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#8B6B4F]/10 text-[#8B6B4F] dark:bg-[#C4A876]/20 dark:text-[#C4A876]">
                      WFC
                    </span>
                  </button>
                </div>

                {placeModalTab === "info" ? (
                  <>
                    {selectedPlace.description && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
                        {selectedPlace.description}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-3 sm:gap-4 mt-4 text-sm text-[#5E4B45] dark:text-[#F5F2EB]">
                      <div className="bg-[#F4EFE8] dark:bg-[#1F1B18] p-3.5 sm:p-4 rounded-2xl">
                        <p className="font-bold flex items-center gap-2 mb-1 text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
                          <FaPlug className="text-[#8B6B4F] dark:text-[#C4A876]" />{" "}
                          Colokan
                        </p>
                        <p className="font-semibold text-xs sm:text-sm">
                          {selectedPlace.colokanProbability}
                        </p>
                      </div>
                      <div className="bg-[#F4EFE8] dark:bg-[#1F1B18] p-3.5 sm:p-4 rounded-2xl">
                        <p className="font-bold flex items-center gap-2 mb-1 text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
                          <FaWifi className="text-[#8B6B4F] dark:text-[#C4A876]" />{" "}
                          WiFi
                        </p>
                        <p className="font-semibold text-xs sm:text-sm">
                          {selectedPlace.wifiStatus || "Belum ada data"}
                        </p>
                      </div>
                      <div className="bg-[#F4EFE8] dark:bg-[#1F1B18] p-3.5 sm:p-4 rounded-2xl">
                        <p className="font-bold flex items-center gap-2 mb-1 text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
                          🔊 Suasana
                        </p>
                        <p className="font-semibold text-xs sm:text-sm">
                          {selectedPlace.noiseLevel || "Belum ada data"}
                        </p>
                      </div>
                      <div className="bg-[#F4EFE8] dark:bg-[#1F1B18] p-3.5 sm:p-4 rounded-2xl">
                        <p className="font-bold flex items-center gap-2 mb-1 text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
                          <FaUsers className="text-[#8B6B4F] dark:text-[#C4A876]" />{" "}
                          Kepadatan
                        </p>
                        <p className="font-semibold text-xs sm:text-sm">
                          {selectedPlace.visitors == null
                            ? "Data pengunjung belum tersedia"
                            : `${selectedPlace.visitors} Orang`}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <CommunityReviewsSection
                    placeId={selectedPlace.id}
                    placeName={selectedPlace.name}
                    currentUser={currentUser}
                    onOpenWriteReview={() => setIsReviewFormOpen(true)}
                    refreshTrigger={reviewRefreshTrigger}
                  />
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-gray-100 dark:border-[#3D342D] flex flex-col sm:flex-row justify-between items-center gap-3">
                <button
                  onClick={handleCheckinToggle}
                  disabled={isCheckinLoading}
                  className={`w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-xs sm:text-sm cursor-pointer transition-all shadow-md active:scale-95 ${
                    isCheckedIn
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-[#8B6B4F] text-white hover:bg-[#735840]"
                  }`}
                >
                  {isCheckinLoading ? (
                    "Memproses..."
                  ) : isCheckedIn ? (
                    <>
                      <FaCheckCircle /> Sedang Nugas di Sini (Check-out)
                    </>
                  ) : (
                    <>
                      <FaDoorOpen /> Check-in di Spot Ini
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    if (selectedPlace?.lat && selectedPlace?.lng) {
                      window.open(
                        `https://www.google.com/maps/dir/?api=1&destination=${selectedPlace.lat},${selectedPlace.lng}`,
                        "_blank",
                      );
                    } else {
                      window.open(
                        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          selectedPlace.name + " " + selectedPlace.city,
                        )}`,
                        "_blank",
                      );
                    }
                  }}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-[#594A42] text-white rounded-xl font-bold hover:bg-[#433731] active:scale-95 transition-all shadow-md hover:shadow-lg cursor-pointer text-xs sm:text-sm"
                >
                  <FaLocationArrow /> Rute ke Sini
                </button>
              </div>
              {checkinMessage && (
                <p className="mt-2 text-xs text-center sm:text-left font-medium text-[#8B6B4F] dark:text-[#C4A876]">
                  {checkinMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Community Review Form Modal */}
      {isReviewFormOpen && selectedPlace && (
        <CommunityReviewModal
          isOpen={isReviewFormOpen}
          onClose={() => setIsReviewFormOpen(false)}
          place={selectedPlace}
          currentUser={currentUser}
          onSuccess={() => {
            setReviewRefreshTrigger((prev) => prev + 1);
            setPlaceModalTab("reviews");
          }}
        />
      )}

      {selectedBanner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#445234]/60 backdrop-blur-md transition-opacity duration-300 px-4"
          onClick={() => setSelectedBanner(null)}
        >
          <div
            className="bg-white dark:bg-[#2A2521] rounded-3xl shadow-2xl overflow-hidden w-full max-w-lg animate-scale-in relative flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedBanner(null)}
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-black/70 hover:rotate-90 transition-all duration-300 shadow-sm"
            >
              <FaTimes size={18} />
            </button>
            <div className="w-full h-56 sm:h-64 overflow-hidden relative bg-[#EBE7DF] dark:bg-[#3D342D]">
              <img
                src={selectedBanner.image || FALLBACK_PLACE_IMG}
                alt={selectedBanner.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_PLACE_IMG;
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-0 w-full h-1/2 bg-gradient-to-t from-black/60 to-transparent"></div>
            </div>
            <div className="p-6 md:p-8 flex flex-col flex-1 bg-[#fdfcfa] dark:bg-[#2A2521]">
              <div className="flex items-center gap-2 mb-3">
                <span className="bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                  <FaTag size={10} /> Penawaran Spesial
                </span>
                {selectedBanner.brand && (
                  <span className="text-[#8B6B4F] dark:text-[#C4A876] text-xs font-bold border border-[#8B6B4F] dark:border-[#C4A876] px-3 py-1 rounded-full">
                    {selectedBanner.brand}
                  </span>
                )}
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-[#594A42] dark:text-[#F5F2EB] mb-2 leading-tight">
                {selectedBanner.title}
              </h2>
              <p className="text-[#8B6B4F] dark:text-[#C4A876] font-bold text-sm md:text-base mb-4">
                {selectedBanner.subtitle}
              </p>
              <div className="bg-[#EBE7DF] dark:bg-[#1F1B18] p-5 rounded-2xl mb-6">
                <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed font-medium">
                  {selectedBanner.detail}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
