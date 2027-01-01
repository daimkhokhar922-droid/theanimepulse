import { AudioLines, Mail } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import ClubSidebar from "@/components/ClubSidebar";
import Navbar, { type NavbarProps } from "@/components/Navbar";

interface SiteFrameProps {
  children: ReactNode;
  className?: string;
  navbarProps?: NavbarProps;
  showFooter?: boolean;
}

export default function SiteFrame({
  children,
  className = "",
  navbarProps,
  showFooter = true,
}: SiteFrameProps) {
  return (
    <div className={`site-shell ${className}`.trim()}>
      <ClubSidebar />
      <Navbar {...navbarProps} />
      <div className="site-frame-main">{children}</div>
      {showFooter && (
        <footer className="site-footer">
          <div className="footer-brand">
            <Link aria-label="The Movies Club home" className="brand" href="/">
              <AudioLines aria-hidden="true" className="brand-mark" size={26} />
              <span className="brand-name"><b>THE</b> MOVIES <strong>CLUB</strong></span>
            </Link>
            <p>Your next favorite anime, K-drama, cartoon, or movie starts here.</p>
          </div>
          <div className="footer-links">
            <b>QUICK LINKS</b>
            <Link href="/">Home</Link>
            <Link href="/explore">Explore</Link>
            <Link href="/trending">Trending</Link>
            <Link href="/my-list">My List</Link>
          </div>
          <div className="footer-links">
            <b>SUPPORT</b>
            <Link href="/help">Help Center</Link>
            <a href="mailto:theanimepulse2@gmail.com">Contact Us</a>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
          </div>
          <div className="footer-connect">
            <b>STAY CONNECTED</b>
            <a aria-label="Email The Movies Club" href="mailto:theanimepulse2@gmail.com">
              <Mail aria-hidden="true" size={16} /> theanimepulse2@gmail.com
            </a>
          </div>
          <div className="footer-meta">
            <span>© 2027 The Movies Club. All rights reserved.</span>
            <Link href="/analytics">Site analytics</Link>
          </div>
        </footer>
      )}
    </div>
  );
}