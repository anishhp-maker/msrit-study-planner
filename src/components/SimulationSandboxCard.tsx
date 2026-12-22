"use client";

import { useState } from "react";

export function SimulationSandboxCard() {
  const [cie1, setCie1] = useState(25);
  const [cie2, setCie2] = useState(26);
  const [targetTotal, setTargetTotal] = useState(85);

  const cieAvg = Math.round(((cie1 + cie2) / 60) * 50);
  const requiredSee = Math.max(0, (targetTotal - cieAvg) * 2);
  const achievable = requiredSee <= 100 && targetTotal - cieAvg <= 50;

  return (
    <section className="apple-card p-[22px]">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          Score Simulator
        </h2>
        <span className="text-xs font-medium text-apple-subtle-light dark:text-apple-subtle-dark">CIE → SEE</span>
      </div>

      <div className="space-y-3.5">
        <label className="block">
          <div className="mb-1.5 flex justify-between text-[12.5px]">
            <span className="text-[#6e6e73] dark:text-[#a1a1a6]">CIE 1</span>
            <span className="tabular font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">{cie1} / 30</span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            value={cie1}
            onChange={(e) => setCie1(Number(e.target.value))}
            className="w-full accent-[#0071e3]"
          />
        </label>

        <label className="block">
          <div className="mb-1.5 flex justify-between text-[12.5px]">
            <span className="text-[#6e6e73] dark:text-[#a1a1a6]">CIE 2</span>
            <span className="tabular font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">{cie2} / 30</span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            value={cie2}
            onChange={(e) => setCie2(Number(e.target.value))}
            className="w-full accent-[#0071e3]"
          />
        </label>

        <label className="block">
          <div className="mb-1.5 flex justify-between text-[12.5px]">
            <span className="text-[#6e6e73] dark:text-[#a1a1a6]">Target Final</span>
            <span className="tabular font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">{targetTotal} / 100</span>
          </div>
          <input
            type="range"
            min={50}
            max={100}
            value={targetTotal}
            onChange={(e) => setTargetTotal(Number(e.target.value))}
            className="w-full accent-[#0071e3]"
          />
        </label>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-apple-border-light pt-4 dark:border-apple-border-dark">
        <div>
          <p className="text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">Internal (scaled)</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {cieAvg}
            <span className="text-[13px] font-normal text-apple-subtle-light dark:text-apple-subtle-dark"> / 50</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">Required SEE</p>
          <p
            className={`tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] ${
              achievable ? "text-[#248a3d] dark:text-[#30d158]" : "text-[#d70015] dark:text-[#ff453a]"
            }`}
          >
            {achievable ? requiredSee : "Unreachable"}
          </p>
        </div>
      </div>
    </section>
  );
}
