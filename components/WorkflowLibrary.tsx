"use client";

import { useState } from "react";

const workflows = [
  {
    title: "Smart Email Drafter",
    description: "Draft replies with AI",
    steps: "4 steps",
    icon: "✉",
    color: "bg-blue-50 text-blue-500",
  },
  {
    title: "Spam Sweeper",
    description: "Clean your inbox daily",
    steps: "3 steps",
    icon: "▣",
    color: "bg-orange-50 text-orange-500",
  },
  {
    title: "VIP WhatsApp Alert",
    description: "Never miss what matters",
    steps: "5 steps",
    icon: "◉",
    color: "bg-green-50 text-green-500",
  },
];

export default function WorkflowLibrary() {
  const [search, setSearch] = useState("");

  const filteredWorkflows = workflows.filter((workflow) =>
    workflow.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <aside className="w-[310px] shrink-0 border-r border-[#ebe8f2] bg-white p-6">
      {/* Heading */}
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-[0.15em] text-[#8b5cf6]">
            GET STARTED
          </p>

          <h2 className="mt-2 text-xl font-semibold text-[#171525]">
            Pick a little helper
          </h2>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0eaff]">
          ✨
        </div>
      </div>

      {/* Search */}
      <div className="mb-5 flex items-center rounded-xl bg-[#f5f3f8] px-4 py-3">
        <span className="mr-2 text-[#9b97a8]">⌕</span>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search automations"
          className="w-full bg-transparent text-sm text-[#171525] outline-none placeholder:text-[#aaa6b5]"
        />
      </div>

      {/* Workflow cards */}
      <div className="space-y-3">
        {filteredWorkflows.map((workflow) => (
          <button
            key={workflow.title}
            className="w-full rounded-2xl border border-[#e8e4ef] bg-white p-4 text-left shadow-sm transition hover:-translate-y-[1px] hover:shadow-md"
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${workflow.color}`}
              >
                {workflow.icon}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#252233]">
                    {workflow.title}
                  </h3>

                  <span className="text-[#aaa6b5]">›</span>
                </div>

                <p className="mt-1 text-xs text-[#898595]">
                  {workflow.description}
                </p>

                <span className="mt-2 inline-block rounded-md bg-[#f0eaff] px-2 py-1 text-[10px] font-semibold text-[#7954e8]">
                  {workflow.steps}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Browse templates */}
      <button className="mt-4 w-full rounded-xl border border-dashed border-[#d9d3e4] py-3 text-sm font-medium text-[#6f6a80] hover:bg-[#faf9fc]">
        ▦ &nbsp; Browse all templates
      </button>

      {/* Pro tip */}
      <div className="mt-6 rounded-2xl border border-[#f2dfad] bg-[#fff9e8] p-4">
        <div className="flex gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe8a8]">
            ⚡
          </div>

          <div>
            <p className="text-xs font-bold text-[#6f5a25]">Pro tip</p>

            <p className="mt-1 text-xs leading-5 text-[#8d7950]">
              Each step does one thing. Simple steps make powerful flows.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
