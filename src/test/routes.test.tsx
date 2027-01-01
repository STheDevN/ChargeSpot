import { it, vi, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Stations from "../pages/Stations";
import Detail from "../pages/StationDetail";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/components/StationMap", () => ({ default: () => null }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey: [key, id] }: { queryKey: string[] }) => {
    const site = {
      id: key === "stations" ? "site" : id,
      name: id === "ocm-123" ? "External site" : "Local site",
      evses: [],
      amenities: [],
      lat: 18.52,
      lng: 73.85,
    };
    return {
      data: key === "station-detail" ? site : key === "stations" ? [site] : [],
    };
  },
  keepPreviousData: null,
}));
for (const url of [
  "/stations",
  "/stations/12345678-1234-4123-8123-123456789abc",
  "/stations/ocm-123",
]) {
  it(url, () => {
    render(
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        initialEntries={[url]}
      >
        <Routes>
          <Route path="/stations" element={<Stations />} />
          <Route path="/stations/:id" element={<Detail />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      screen.getByText(url.includes("ocm") ? "External site" : "Local site"),
    ).toBeInTheDocument();
    if (url.includes("ocm"))
      expect(screen.queryByText("Report Issue")).toBeNull();
  });
}
