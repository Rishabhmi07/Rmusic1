"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  FaHome,
  FaSearch,
  FaHeart,
  FaPlus,
  FaListUl,
  FaCog,
} from "react-icons/fa";
import { setCreatePlaylistOpen } from "@/redux/features/librarySlice";
import BrandLogo from "./BrandLogo";

export default function Sidebar() {
  const pathname = usePathname();
  const dispatch = useDispatch();
  const { playlists, favorites } = useSelector((state) => state.library);

  const navLinks = [
    { href: "/", label: "Home", icon: FaHome },
    { href: "/search", label: "Search", icon: FaSearch },
    {
      href: "/favourites",
      label: "Favourites",
      icon: FaHeart,
      count: favorites.length || null,
    },
    { href: "/playlists", label: "Playlists", icon: FaListUl },
    { href: "/settings", label: "Settings", icon: FaCog },
  ];

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 bg-[#09090b] border-r border-zinc-800 h-screen sticky top-0 pb-24">
        <div className="px-5 h-16 flex items-center border-b border-zinc-800 shrink-0">
          <Link href="/" className="inline-flex items-center">
            <BrandLogo />
          </Link>
        </div>

        <nav className="p-3 space-y-0.5" aria-label="Primary">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors ${
                  active
                    ? "bg-[#18181b] text-zinc-100 font-medium"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-[#121214]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`text-sm ${
                      active ? "text-zinc-100" : "text-zinc-500"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.count ? (
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {item.count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="px-4 pt-4 pb-2 flex items-center justify-between border-t border-zinc-800 mt-1">
          <span className="text-xs font-medium text-zinc-500">Playlists</span>
          <button
            type="button"
            onClick={() => dispatch(setCreatePlaylistOpen(true))}
            title="New playlist"
            aria-label="New playlist"
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#18181b] transition-colors"
          >
            <FaPlus className="text-[11px]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
          {playlists.length === 0 ? (
            <button
              type="button"
              onClick={() => dispatch(setCreatePlaylistOpen(true))}
              className="w-full text-left px-3 py-2.5 rounded-md border border-dashed border-zinc-800 text-xs text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 transition-colors"
            >
              Create your first playlist
            </button>
          ) : (
            playlists.map((pl) => {
              const active = pathname === `/playlists/${pl.id}`;
              return (
                <Link
                  key={pl.id}
                  href={`/playlists/${pl.id}`}
                  className={`flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors ${
                    active
                      ? "bg-[#18181b] text-zinc-100 font-medium"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-[#121214]"
                  }`}
                >
                  <span className="truncate">{pl.name}</span>
                  <span className="text-xs text-zinc-500 ml-2 tabular-nums">
                    {pl.songs.length}
                  </span>
                </Link>
              );
            })
          )}
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Primary Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#121214] border-t border-zinc-800 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-14 px-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-md text-[10px] font-medium transition-colors ${
                  active
                    ? "text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Icon className="text-sm" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
