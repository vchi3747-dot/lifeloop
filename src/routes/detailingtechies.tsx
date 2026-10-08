import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Car,
  Sparkles,
  Droplets,
  Shield,
  Phone,
  Mail,
  MapPin,
  Clock,
  Star,
  ChevronLeft,
  ChevronRight,
  X,
  Wrench,
  PaintBucket,
  Gauge,
  Zap,
  CheckCircle2,
  Instagram,
  Facebook,
} from "lucide-react";

export const Route = createFileRoute("/detailingtechies")({
  head: () => ({
    meta: [
      { title: "DetailingTechies — Premium Car Detailing & Workshop" },
      {
        name: "description",
        content:
          "Professional car detailing, paint correction, ceramic coating, and workshop services. Bring your vehicle back to showroom condition.",
      },
      { property: "og:title", content: "DetailingTechies — Premium Car Detailing & Workshop" },
      {
        property: "og:description",
        content:
          "Premium car detailing and workshop services. Interior & exterior detailing, paint correction, ceramic coating, and mechanical services.",
      },
    ],
  }),
  component: CarDetailingPage,
});

/* ──────────────── DATA ──────────────── */

const services = [
  {
    id: "exterior-wash",
    icon: Droplets,
    title: "Exterior Wash & Wax",
    description:
      "Thorough hand wash, clay bar treatment, and premium wax finish for a deep, lasting shine.",
    duration: "1-2 hrs",
    popular: false,
  },
  {
    id: "interior-detail",
    icon: Sparkles,
    title: "Interior Deep Clean",
    description:
      "Full interior vacuuming, steam cleaning, leather conditioning, and dashboard restoration.",
    duration: "2-3 hrs",
    popular: false,
  },
  {
    id: "full-detail",
    icon: Car,
    title: "Full Detailing Package",
    description:
      "Complete inside-out detailing — exterior wash, wax, clay bar, interior deep clean, and Odour elimination.",
    duration: "4-5 hrs",
    popular: true,
  },
  {
    id: "paint-correction",
    icon: PaintBucket,
    title: "Paint Correction",
    description:
      "Machine polishing to remove swirl marks, scratches, and oxidation. Restores original paint clarity.",
    duration: "5-6 hrs",
    popular: false,
  },
  {
    id: "ceramic-coating",
    icon: Shield,
    title: "Ceramic Coating",
    description:
      "9H ceramic coating for long-lasting protection against UV, chemicals, and scratches. Up to 2 years.",
    duration: "6-8 hrs",
    popular: true,
  },
  {
    id: "ppf",
    icon: Shield,
    title: "Paint Protection Film",
    description:
      "Transparent urethane film to protect high-impact areas from stone chips and minor abrasions.",
    duration: "1-2 days",
    popular: false,
  },
];

const workshopServices = [
  {
    icon: Wrench,
    title: "General Service",
    description: "Engine oil, filter replacement, fluid top-ups, and multi-point inspection.",
  },
  {
    icon: Gauge,
    title: "Brake Service",
    description: "Brake pad replacement, rotor resurfacing, and brake fluid flush.",
  },
  {
    icon: Zap,
    title: "Electrical Diagnostics",
    description: "Full electrical system scan, battery check, and alternator testing.",
  },
  {
    icon: PaintBucket,
    title: "Dent & Paint",
    description: "PDR (Paintless Dent Removal), scratch repair, and touch-up painting.",
  },
];

const galleryImages = [
  {
    id: 1,
    title: "BMW 3-Series — Full Detail",
    category: "Exterior",
    color: "from-blue-900 to-slate-900",
    before: "Swirled, dull paint with water spots",
    after: "Mirror-like finish with deep gloss",
  },
  {
    id: 2,
    title: "Mercedes Interior Restoration",
    category: "Interior",
    color: "from-amber-900 to-slate-900",
    before: "Stained leather, dusty dashboard",
    after: "Pristine leather, conditioned surfaces",
  },
  {
    id: 3,
    title: "Audi A4 — Ceramic Coating",
    category: "Coating",
    color: "from-emerald-900 to-slate-900",
    before: "Faded paint with light scratches",
    after: "Hydrophobic, glass-like surface",
  },
  {
    id: 4,
    title: "Thar Wrangler — Paint Correction",
    category: "Paint",
    color: "from-red-900 to-slate-900",
    before: "Deep swirl marks from automatic wash",
    after: "Flawless, swirl-free finish",
  },
  {
    id: 5,
    title: "Creta — Interior Deep Clean",
    category: "Interior",
    color: "from-purple-900 to-slate-900",
    before: "Food stains and pet hair everywhere",
    after: "Factory-fresh interior condition",
  },
  {
    id: 6,
    title: "Fortuner — Full Detail + Coating",
    category: "Full Detail",
    color: "from-cyan-900 to-slate-900",
    before: "Muddy, neglected exterior and interior",
    after: "Showroom-ready from every angle",
  },
];

const testimonials = [
  {
    name: "Rahul Sharma",
    vehicle: "BMW 320d",
    rating: 5,
    text: "Absolutely incredible work! My car looks better than the day I bought it. The ceramic coating is worth every rupee.",
  },
  {
    name: "Priya Menon",
    vehicle: "Mercedes GLC",
    rating: 5,
    text: "The interior restoration was phenomenal. They removed years of stains I thought were permanent. Highly recommend!",
  },
  {
    name: "Arjun Patel",
    vehicle: "Thar Wrangler",
    rating: 5,
    text: "Best detailing shop in the city. Professional team, transparent pricing, and the results speak for themselves.",
  },
  {
    name: "Sneha Kapoor",
    vehicle: "Hyundai Creta",
    rating: 4,
    text: "Great service and attention to detail. Will definitely come back for the ceramic coating next time.",
  },
];

const steps = [
  {
    step: 1,
    title: "Book Online",
    description: "Choose your service and pick a convenient time slot.",
  },
  {
    step: 2,
    title: "Drop Off",
    description: "Bring your vehicle to our workshop or opt for pickup.",
  },
  { step: 3, title: "We Work", description: "Our experts work on your car with premium products." },
  {
    step: 4,
    title: "Drive Happy",
    description: "Inspect the results and drive away with a showroom-fresh car.",
  },
];

/* ──────────────── COMPONENTS ──────────────── */

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <a href="#hero" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400">
            <Car className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">
            Detailing<span className="text-cyan-400">Techies</span>
          </span>
        </a>
        <div className="hidden items-center gap-8 md:flex">
          {["Services", "Workshop", "Gallery", "About", "Contact"].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-cyan-400"
            >
              {item}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <a
            href="#contact"
            className="rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:shadow-cyan-500/40 sm:px-5 sm:text-sm"
          >
            Book Now
          </a>
          <button
            type="button"
            className="text-slate-300 md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>
      </div>
      {menuOpen && (
        <div className="border-t border-white/10 bg-slate-950/95 px-4 pb-4 md:hidden">
          {["Services", "Workshop", "Gallery", "About", "Contact"].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              onClick={() => setMenuOpen(false)}
              className="block py-3 text-sm font-medium text-slate-300 transition-colors hover:text-cyan-400"
            >
              {item}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}

function HeroSection() {
  return (
    <section
      id="hero"
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950"
    >
      {/* Animated background elements */}
      <div className="absolute inset-0">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/10 blur-3xl" />
      </div>
      {/* Grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-sm font-medium text-cyan-400">
          <Sparkles className="h-4 w-4" />
          Premium Car Care Since 2018
        </div>
        <h1 className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-6xl lg:text-7xl">
          Your Car Deserves{" "}
          <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-300 bg-clip-text text-transparent">
            Showroom Shine
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400 sm:text-xl">
          Professional car detailing and workshop services. From ceramic coating to full interior
          restoration — we bring your vehicle back to life.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <a
            href="#services"
            className="rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:scale-105 hover:shadow-cyan-500/40"
          >
            Explore Services
          </a>
          <a
            href="#contact"
            className="rounded-full border border-white/20 px-8 py-3.5 text-base font-semibold text-white transition-all hover:border-cyan-400/50 hover:bg-white/5"
          >
            Book Appointment
          </a>
        </div>

        {/* Stats */}
        <div className="mx-auto mt-16 grid max-w-3xl grid-cols-3 gap-8 border-t border-white/10 pt-10">
          {[
            { value: "5,000+", label: "Cars Detailed" },
            { value: "4.9★", label: "Google Rating" },
            { value: "7+", label: "Years Experience" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-2xl font-bold text-white sm:text-3xl">{stat.value}</div>
              <div className="mt-1 text-xs text-slate-400 sm:text-sm">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ServiceCard({ service }: { service: (typeof services)[0] }) {
  const Icon = service.icon;
  return (
    <div
      className={`group relative rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 ${
        service.popular
          ? "border-cyan-500/40 bg-gradient-to-b from-cyan-500/10 to-slate-900/80 shadow-lg shadow-cyan-500/10"
          : "border-white/10 bg-slate-900/60 hover:border-cyan-500/30 hover:bg-slate-900/80"
      }`}
    >
      {service.popular && (
        <div className="absolute -top-3 left-6 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
          Most Popular
        </div>
      )}
      <div
        className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
          service.popular
            ? "bg-cyan-500/20 text-cyan-400"
            : "bg-white/5 text-slate-400 group-hover:bg-cyan-500/10 group-hover:text-cyan-400"
        }`}
      >
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-white">{service.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">{service.description}</p>
      <div className="mt-4">
        <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-slate-400">
          <Clock className="mr-1 inline h-3 w-3" />
          {service.duration}
        </span>
      </div>
      <a
        href="#contact"
        className={`mt-5 block w-full rounded-xl py-2.5 text-center text-sm font-semibold transition-all ${
          service.popular
            ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40"
            : "border border-white/10 text-slate-300 hover:border-cyan-500/30 hover:bg-cyan-500/10 hover:text-cyan-400"
        }`}
      >
        Book Now
      </a>
    </div>
  );
}

function ServicesSection() {
  return (
    <section id="services" className="bg-slate-950 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-sm font-medium text-cyan-400">
            <Sparkles className="h-4 w-4" />
            Detailing Services
          </div>
          <h2 className="text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            Choose Your Package
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-400">
            From a quick wash to a complete transformation — we have the right package for every
            budget and need.
          </p>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0">
          {services.map((service) => (
            <div key={service.id} className="min-w-[280px] snap-start sm:min-w-[320px] lg:min-w-0">
              <ServiceCard service={service} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkshopSection() {
  return (
    <section id="workshop" className="bg-gradient-to-b from-slate-900 to-slate-950 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm font-medium text-amber-400">
              <Wrench className="h-4 w-4" />
              Workshop Services
            </div>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">More Than Just Detailing</h2>
            <p className="mt-4 text-slate-400">
              Our in-house workshop handles everything from routine maintenance to complex repairs.
              Certified technicians, genuine parts, and honest pricing.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {workshopServices.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.title}
                  className="rounded-xl border border-white/10 bg-slate-900/60 p-5 transition-all hover:border-amber-500/30 hover:bg-slate-900/80"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-white">{svc.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{svc.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function GallerySection() {
  const [lightbox, setLightbox] = useState<number | null>(null);

  return (
    <section id="gallery" className="bg-slate-950 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-sm font-medium text-cyan-400">
            <PaintBucket className="h-4 w-4" />
            Our Work
          </div>
          <h2 className="text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            Before & After Gallery
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-400">
            See the transformation we bring to every vehicle. Click any card to view details.
          </p>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0">
          {galleryImages.map((img) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setLightbox(img.id)}
              className="group relative min-w-[260px] snap-start overflow-hidden rounded-2xl border border-white/10 transition-all hover:-translate-y-1 hover:border-cyan-500/30 hover:shadow-lg hover:shadow-cyan-500/10 sm:min-w-[300px] lg:min-w-0"
            >
              <div
                className={`flex aspect-[4/3] items-center justify-center bg-gradient-to-br ${img.color}`}
              >
                <Car className="h-16 w-16 text-white/20 transition-transform group-hover:scale-110" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <span className="mb-1 inline-block rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-xs font-medium text-cyan-400">
                  {img.category}
                </span>
                <h3 className="text-sm font-semibold text-white">{img.title}</h3>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 text-white/70 hover:text-white"
            onClick={() => setLightbox(null)}
          >
            <X className="h-8 w-8" />
          </button>
          <button
            type="button"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              const idx = galleryImages.findIndex((g) => g.id === lightbox);
              const prev = idx > 0 ? idx - 1 : galleryImages.length - 1;
              setLightbox(galleryImages[prev].id);
            }}
          >
            <ChevronLeft className="h-10 w-10" />
          </button>
          <button
            type="button"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              const idx = galleryImages.findIndex((g) => g.id === lightbox);
              const next = idx < galleryImages.length - 1 ? idx + 1 : 0;
              setLightbox(galleryImages[next].id);
            }}
          >
            <ChevronRight className="h-10 w-10" />
          </button>
          <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const img = galleryImages.find((g) => g.id === lightbox);
              if (!img) return null;
              return (
                <div className="overflow-hidden rounded-2xl border border-white/10">
                  <div
                    className={`flex aspect-video items-center justify-center bg-gradient-to-br ${img.color}`}
                  >
                    <Car className="h-24 w-24 text-white/20" />
                  </div>
                  <div className="bg-slate-900 p-6">
                    <span className="mb-2 inline-block rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-medium text-cyan-400">
                      {img.category}
                    </span>
                    <h3 className="text-xl font-bold text-white">{img.title}</h3>
                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div className="rounded-xl bg-red-500/10 p-4">
                        <div className="text-xs font-semibold uppercase tracking-wider text-red-400">
                          Before
                        </div>
                        <p className="mt-1 text-sm text-slate-300">{img.before}</p>
                      </div>
                      <div className="rounded-xl bg-emerald-500/10 p-4">
                        <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                          After
                        </div>
                        <p className="mt-1 text-sm text-slate-300">{img.after}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}

function ProcessSection() {
  return (
    <section className="bg-gradient-to-b from-slate-900 to-slate-950 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">How It Works</h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-400">
            Four simple steps to a showroom-fresh car.
          </p>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.step} className="relative text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-xl font-bold text-white shadow-lg shadow-cyan-500/25">
                {s.step}
              </div>
              {i < steps.length - 1 && (
                <div className="absolute left-[60%] top-7 hidden h-px w-full bg-gradient-to-r from-cyan-500/40 to-transparent lg:block" />
              )}
              <h3 className="text-lg font-semibold text-white">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{s.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  return (
    <section className="bg-slate-950 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">What Our Customers Say</h2>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="min-w-[260px] snap-start rounded-2xl border border-white/10 bg-slate-900/60 p-6 transition-all hover:border-cyan-500/20 sm:min-w-[300px] lg:min-w-0"
            >
              <div className="mb-3 flex gap-0.5">
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-sm leading-relaxed text-slate-300">"{t.text}"</p>
              <div className="mt-4 border-t border-white/10 pt-4">
                <div className="font-semibold text-white">{t.name}</div>
                <div className="text-xs text-slate-500">{t.vehicle}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <section id="about" className="bg-gradient-to-b from-slate-900 to-slate-950 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="relative">
            <div className="aspect-[4/3] rounded-2xl bg-gradient-to-br from-blue-900/50 to-cyan-900/50 border border-white/10 flex items-center justify-center">
              <Car className="h-32 w-32 text-white/10" />
            </div>
            <div className="absolute -bottom-6 -right-6 rounded-2xl border border-white/10 bg-slate-900/90 p-4 backdrop-blur-xl">
              <div className="text-2xl font-bold text-cyan-400">7+</div>
              <div className="text-xs text-slate-400">Years of Excellence</div>
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Passionate About Perfection
            </h2>
            <p className="mt-6 text-slate-400 leading-relaxed">
              At DetailingTechies, we don't just clean cars — we restore them. Founded in 2018, our
              team of certified detailers uses only premium products and cutting-edge techniques to
              deliver results that exceed expectations.
            </p>
            <p className="mt-4 text-slate-400 leading-relaxed">
              Whether it's a daily commuter or a luxury vehicle, every car gets the same meticulous
              attention to detail. Our workshop is equipped with the latest tools and staffed by
              experienced mechanics who treat every vehicle as their own.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-4">
              {[
                "Certified Technicians",
                "Premium Products Only",
                "Transparent Pricing",
                "Satisfaction Guaranteed",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-cyan-400" />
                  <span className="text-sm text-slate-300">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactSection() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <section id="contact" className="bg-slate-950 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-sm font-medium text-cyan-400">
            <Phone className="h-4 w-4" />
            Get In Touch
          </div>
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Book Your Appointment</h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-400">
            Fill out the form below or reach us directly. We'll get back to you within 30 minutes.
          </p>
        </div>
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Contact Info */}
          <div className="space-y-6 lg:col-span-2">
            {[
              {
                icon: Phone,
                label: "Call Us",
                value: "+91 98765 43210",
                sub: "Mon–Sat, 9 AM – 7 PM",
              },
              {
                icon: Mail,
                label: "Email",
                value: "hello@detailingtechies.in",
                sub: "Reply within 2 hours",
              },
              {
                icon: MapPin,
                label: "Workshop",
                value: "123, Industrial Area Phase 2",
                sub: "Bangalore, Karnataka 560058",
              },
              {
                icon: Clock,
                label: "Working Hours",
                value: "Mon – Sat: 9 AM – 7 PM",
                sub: "Sunday: By appointment only",
              },
            ].map((info) => {
              const Icon = info.icon;
              return (
                <div key={info.label} className="flex gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {info.label}
                    </div>
                    <div className="mt-0.5 font-medium text-white">{info.value}</div>
                    <div className="text-sm text-slate-400">{info.sub}</div>
                  </div>
                </div>
              );
            })}
            <div className="flex gap-3 pt-4">
              <a
                href="#"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition-colors hover:border-pink-500/30 hover:text-pink-400"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition-colors hover:border-blue-500/30 hover:text-blue-400"
              >
                <Facebook className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Form */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 lg:col-span-3">
            {submitted ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20">
                  <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-white">Booking Request Sent!</h3>
                <p className="mt-2 text-slate-400">
                  We'll contact you shortly to confirm your appointment.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-300">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Your name"
                      className="w-full rounded-xl border border-white/10 bg-slate-800/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-300">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-white/10 bg-slate-800/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">
                    Vehicle Details
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Toyota Innova 2022"
                    className="w-full rounded-xl border border-white/10 bg-slate-800/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">
                    Service Needed
                  </label>
                  <select
                    required
                    className="w-full rounded-xl border border-white/10 bg-slate-800/50 px-4 py-2.5 text-sm text-white outline-none transition-colors focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50"
                  >
                    <option value="">Select a service</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                    <option value="workshop">Workshop Service</option>
                    <option value="custom">Custom / Not Sure</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    className="w-full rounded-xl border border-white/10 bg-slate-800/50 px-4 py-2.5 text-sm text-white outline-none transition-colors focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">
                    Additional Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Any specific requirements or questions..."
                    className="w-full resize-none rounded-xl border border-white/10 bg-slate-800/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:shadow-cyan-500/40"
                >
                  Request Appointment
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/10 bg-slate-950 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400">
              <Car className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold text-white">
              Detailing<span className="text-cyan-400">Techies</span>
            </span>
          </div>
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} DetailingTechies Detailing & Workshop. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ──────────────── WHATSAPP BUTTON ──────────────── */

const WHATSAPP_NUMBER = "919441253747";
const WHATSAPP_MESSAGE = encodeURIComponent(
  "Hi DetailingTechies! I'd like to book a car detailing service.",
);

function WhatsAppButton() {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50 sm:bottom-8 sm:right-8">
      {/* Tooltip */}
      <div
        className={`absolute bottom-full right-0 mb-3 whitespace-nowrap rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-2xl transition-all duration-300 ${
          showTooltip ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
        }`}
      >
        Chat with us on WhatsApp!
        <div className="absolute -bottom-1.5 right-6 h-3 w-3 rotate-45 border-b border-r border-white/10 bg-slate-900" />
      </div>

      {/* Button */}
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}?text=${WHATSAPP_MESSAGE}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="group flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] shadow-lg shadow-[#25D366]/30 transition-all duration-300 hover:scale-110 hover:shadow-[#25D366]/50 sm:h-16 sm:w-16"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        {/* Pulse rings */}
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#25D366] opacity-20" />
        <span
          className="absolute inline-flex h-[calc(100%+12px)] w-[calc(100%+12px)] animate-ping rounded-full bg-[#25D366] opacity-10"
          style={{ animationDelay: "0.5s" }}
        />

        {/* WhatsApp SVG icon */}
        <svg
          className="relative h-7 w-7 text-white transition-transform duration-300 group-hover:scale-110 sm:h-8 sm:w-8"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </div>
  );
}

/* ──────────────── PAGE ──────────────── */

function CarDetailingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <HeroSection />
      <ServicesSection />
      <WorkshopSection />
      <GallerySection />
      <ProcessSection />
      <TestimonialsSection />
      <AboutSection />
      <ContactSection />
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
