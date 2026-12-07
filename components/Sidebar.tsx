
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { name: "Dashboard", href: "/", icon: "▦" },
  { name: "Workflows", href: "/workflows", icon: "◫" },
  { name: "Execution History", href: "/history", icon: "◷" },
  { name: "Settings", href: "/settings", icon: "⚙" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-[94px] min-h-screen bg-[#211d3d] flex flex-col items-center shrink-0">

      {/* FlowAI Logo */}
      <div className="flex items-center justify-center px-4 py-6">
        <Image
          src="/flowai-logo.png"
          alt="FlowAI"
          width={64}
          height={64}
          className="object-contain"
          priority
        />
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-5 mt-5">
        {navigation.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.name}
              href={item.href}
              title={item.name}
              aria-label={item.name}
              className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition ${
                active
                  ? "bg-white/15 text-white shadow-lg"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              {item.icon}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile */}
      <div className="mt-auto mb-6">
        <div className="w-11 h-11 rounded-full bg-[#f5c28b] flex items-center justify-center text-sm font-semibold text-[#211d3d]">
          AM
        </div>
      </div>

    </aside>
  );
}
