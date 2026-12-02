"use client";

import { useState } from "react";
import DashboardWelcome from "@/components/features/dashboard/DashboardWelcome";
import ServiceCard from "@/components/ui/ServiceCard";
import { SERVICES } from "@/constants/services";

export default function DashboardServiceExplorer({ userName }: { userName: string }) {
  const [searchQuery, setSearchQuery] = useState("");
  const trimmed = searchQuery.trim().toLowerCase();

  const filteredServices = trimmed
    ? SERVICES.filter((service) =>
        `${service.name} ${service.title} ${service.description}`.toLowerCase().includes(trimmed),
      )
    : SERVICES;

  return (
    <>
      <DashboardWelcome
        userName={userName}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <section className="mt-13 sm:mt-[clamp(40px,5vw,56px)]" aria-labelledby="dashboard-services-title">
        <div className="mb-7 hidden flex-col gap-[10px] sm:mb-8 sm:flex">
          <h2
            id="dashboard-services-title"
            className="text-[24px] font-bold leading-normal text-brand-primary sm:text-[30px]"
          >
            Layanan MySuka
          </h2>
          <p className="text-sm font-normal leading-normal text-ink-muted sm:text-[18px]">
            Pilih layanan sesuai kebutuhan Anda. Satu akun untuk mengakses semua layanan
          </p>
        </div>

        {filteredServices.length > 0 ? (
          <ul className="grid list-none grid-cols-3 justify-items-center gap-x-5 gap-y-6 p-0 sm:grid-cols-2 sm:justify-items-stretch sm:gap-x-[25px] sm:gap-y-[32px] lg:grid-cols-3">
            {filteredServices.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </ul>
        ) : (
          <div className="rounded-[10px] bg-surface p-8 text-center shadow-[0_4px_5px_rgba(0,0,0,0.1)]">
            <p className="text-sm font-medium text-ink">
              Tidak ada layanan yang cocok dengan &ldquo;{searchQuery.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-3 cursor-pointer rounded-full border border-border bg-page px-4 py-1.5 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-primary-soft"
            >
              Reset pencarian
            </button>
          </div>
        )}
      </section>
    </>
  );
}
