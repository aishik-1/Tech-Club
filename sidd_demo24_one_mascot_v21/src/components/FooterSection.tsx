import { CLUB_META } from '../data/club';
import { Github, Instagram, Linkedin, Mail } from 'lucide-react';

export default function FooterSection() {
  return (
    <footer
      id="contact"
      className="relative w-full pt-16 pb-12 border-t border-[#34d399]/25 bg-[#030d09]/78 backdrop-blur-md shadow-[inset_0_1px_0_rgba(103,232,249,0.12)] select-none"
      aria-label="Site Footer"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* GIANT EXTRUDED WORDMARK */}
        <div className="w-full flex items-center justify-center my-8 overflow-hidden">
          <span className="font-display font-black text-5xl min-[400px]:text-6xl sm:text-8xl md:text-9xl lg:text-[10rem] tracking-tight leading-none wordmark-extrusion opacity-90 select-none">
            B<span className="text-[#67E8F9]">/</span>Stack
          </span>
        </div>

        {/* Navigation & Social Links */}
        <div className="glass glow-cyan rounded-2xl px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <p className="font-body text-sm text-[#E6EDF7] font-semibold">
              {CLUB_META.heroSubtitle}
            </p>
            <p className="font-mono text-xs text-[#A7A3C7] mt-1">
              B/Algo · B/Uild · B/Hack · B/Dev · {CLUB_META.established}
            </p>
          </div>

          {/* Social icons */}
          <div className="flex items-center space-x-3">
            <a
              href={CLUB_META.socials.github}
              target="_blank"
              rel="noreferrer"
              className="glass-chip p-3 rounded-full text-[#E6EDF7] hover:text-[#67E8F9] transition-all hover:scale-105"
              aria-label="GitHub"
            >
              <Github className="w-5 h-5" />
            </a>
            <a
              href={CLUB_META.socials.instagram}
              target="_blank"
              rel="noreferrer"
              className="glass-chip p-3 rounded-full text-[#E6EDF7] hover:text-[#67E8F9] transition-all hover:scale-105"
              aria-label="Instagram"
            >
              <Instagram className="w-5 h-5" />
            </a>
            <a
              href={CLUB_META.socials.linkedin}
              target="_blank"
              rel="noreferrer"
              className="glass-chip p-3 rounded-full text-[#E6EDF7] hover:text-[#67E8F9] transition-all hover:scale-105"
              aria-label="LinkedIn"
            >
              <Linkedin className="w-5 h-5" />
            </a>
            <a
              href={`mailto:${CLUB_META.socials.email}`}
              className="glass-chip p-3 rounded-full text-[#E6EDF7] hover:text-[#67E8F9] transition-all hover:scale-105"
              aria-label="Email"
            >
              <Mail className="w-5 h-5" />
            </a>
          </div>
        </div>

        {/* Copyright & Disclaimer */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-[#A7A3C7]/70 gap-4">
          <div>
            © 20XX B/Stack Tech Club. Built with passion by student builders.
          </div>
          <div>
            Bosscoder School of Technology · Autonomous Student Chapter
          </div>
        </div>
      </div>
    </footer>
  );
}
