import { useState } from "react";
import type { ChargingStation } from "@/types/station";
import { recommend } from "@/lib/stations";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export function Planner({ sites }: { sites: ChargingStation[] }) {
  const [target, setTarget] = useState("");
  const [range, setRange] = useState(200);
  const [origin, setOrigin] = useState<number[]>();
  const dest = sites.find((s) => s.id === target);
  const result = dest && origin && recommend(origin, dest, sites, range);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Plan stop
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Find a charging stop</DialogTitle>
        <p>
          Choose your vehicle plug in the finder first. This estimates one stop
          using loaded stations with reported availability and a 20% range
          reserve. Check actual road distances and battery level before driving.
        </p>
        <label>
          Destination station
          <select
            className="block w-full bg-background"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="">Choose a destination</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.city}
              </option>
            ))}
          </select>
        </label>
        <label>
          Range per leg in km
          <Input
            type="number"
            min={1}
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
          />
        </label>
        <Button
          disabled={!dest || range <= 0}
          onClick={() => {
            if (!navigator.geolocation) return alert("Location unavailable");
            navigator.geolocation.getCurrentPosition(
              (p) => setOrigin([p.coords.latitude, p.coords.longitude]),
              () => alert("Location permission required"),
            );
          }}
        >
          Use current location
        </Button>
        {origin &&
          dest &&
          (result ? (
            <>
              <strong>{result.s.name}</strong>
              <p>
                Straight-line legs of {Math.ceil(result.leg)} and{" "}
                {Math.ceil(result.remaining)} km
              </p>
              <a
                className="underline"
                target="_blank"
                rel="noreferrer"
                href={`https://www.google.com/maps/dir/?api=1&origin=${origin.join(",")}&destination=${dest.lat},${dest.lng}&waypoints=${result.s.lat},${result.s.lng}&travelmode=driving`}
              >
                Verify route in Google Maps
              </a>
            </>
          ) : (
            <p>No matching stop in the current results.</p>
          ))}
      </DialogContent>
    </Dialog>
  );
}
