"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, Menu } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import AccountArea from "./AccountArea";
import logo from "../../../public/assets/images/web/Logo.webp";

export default function NavBarPage() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-40 flex justify-between items-center px-3 sm:px-6 h-16 bg-base-100/90 backdrop-blur border-b border-primary/25 text-base-content shrink-0">
      <div className="flex items-center gap-1 sm:gap-3">
        {/* Menu toggle: opens the full-screen Sidebar */}
        <label
          htmlFor="sidebar-flip"
          className="btn btn-ghost btn-circle cursor-pointer"
          aria-label="Open menu"
        >
          <Menu aria-hidden="true" className="h-6 w-6" />
        </label>

        {/* Logo and Branding */}
        <Link
          href="/"
          prefetch={false}
          className="flex items-center gap-2 rounded-field px-1 hover:text-primary transition-colors"
        >
          <Image
            src={logo}
            alt="ROC Library Logo"
            width={40}
            height={40}
            className="object-contain"
            priority
          />
          <span className="whitespace-nowrap font-semibold text-sm max-[359px]:hidden sm:text-lg">
            ROC <span className="text-primary">Library</span>
          </span>
        </Link>
      </div>

      <div className="flex items-center gap-1 sm:gap-3">
        <span className="hidden sm:inline text-sm text-base-content/60">by Bozm</span>
        <Link
          href="/donate"
          prefetch={false}
          aria-label="สนับสนุนผู้พัฒนา"
          className="btn btn-ghost btn-sm gap-1.5 text-primary"
        >
          <Heart aria-hidden="true" className="h-4 w-4" />
          <span className="hidden sm:inline">สนับสนุน</span>
        </Link>
        <ThemeToggle />
        <AccountArea compact />
      </div>
    </nav>
  );
}
