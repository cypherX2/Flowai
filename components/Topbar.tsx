"use client";

export default function Topbar() {
  return (
    <header className="h-[94px] border-b border-[#eeeaf5] bg-white flex items-center justify-between px-8">
      {/* Left */}
      <div>
        <div className="flex items-center gap-3 text-sm text-[#8b8798]">
          <span>My workflows</span>
          <span>›</span>
          <span>Inbox bestie</span>
        </div>

        <div className="flex items-center gap-3 mt-1">
          <h1 className="text-[27px] font-bold text-[#11102a]">Inbox bestie</h1>

          <div className="flex items-center gap-2 text-sm text-[#7b7788]">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            Saved
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-3 text-sm text-[#686477]">
          <span>Workflow</span>

          <div className="w-12 h-7 rounded-full bg-[#7c4df3] p-1">
            <div className="w-5 h-5 rounded-full bg-white ml-auto"></div>
          </div>
        </div>

        <button className="h-12 px-6 rounded-xl bg-[#7c4df3] text-white font-semibold shadow-lg shadow-purple-200 hover:bg-[#7043df] transition">
          ▶ &nbsp; Test workflow
        </button>

        <button className="w-12 h-12 rounded-xl border border-[#eeeaf5] bg-white">
          •••
        </button>

        <div className="w-11 h-11 rounded-full bg-[#171522] text-white flex items-center justify-center">
          N
        </div>
      </div>
    </header>
  );
}
