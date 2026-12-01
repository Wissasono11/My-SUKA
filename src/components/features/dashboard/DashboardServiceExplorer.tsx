"use client";

import { useState } from "react";
import DashboardWelcome from "@/components/features/dashboard/DashboardWelcome";
import SectionHeading from "@/components/ui/SectionHeading";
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

      <section className="mt-[clamp(48px,6vw,72px)]" aria-labelledby="dashboard-services-title">
        <SectionHeading
          id="dashboard-services-title"
          eyebrow="JELAJAHI EKOSISTEM KAMPUS"
          title="Layanan My-SUKA"
          description="Pilih layanan sesuai kebutuhan Anda. Satu akun untuk mengakses seluruh layanan."
          action={
            <span className="whitespace-nowrap rounded-pill border border-border bg-surface px-[11px] py-[7px] text-[11px] font-bold text-brand-primary">
              {filteredServices.length} layanan tersedia
            </span>
          }
        />

        {filteredServices.length > 0 ? (
          <ul className="grid list-none grid-cols-1 gap-[13px] p-0 sm:grid-cols-2 sm:gap-[18px] lg:grid-cols-3">
            {filteredServices.map((service, index) => (
              <ServiceCard key={service.id} service={service} index={index} />
            ))}
          </ul>
        ) : (
          <div className="rounded-[15px] border border-border bg-surface p-8 text-center">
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
