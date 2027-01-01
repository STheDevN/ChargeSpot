import { useNavigate } from "react-router-dom";
import { MapPin, Star, Zap, Clock, Navigation } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ChargingStation } from "@/types/station";

const StationCard = ({
  station,
  isSelected,
  isHovered,
  onMouseEnter,
  onMouseLeave,
  onClick,
}: {
  station: ChargingStation;
  isSelected?: boolean;
  isHovered?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onClick?: () => void;
}) => {
  const navigate = useNavigate();
  const allConnectors = station.evses?.flatMap((evse) => evse.connectors) || [];
  const available = allConnectors.filter(
    (c) => c.status === "available",
  ).length;
  const total = allConnectors.length;

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
      className={`group block glass rounded-xl overflow-hidden hover:shadow-lg hover:shadow-primary/10 transition-all duration-300 cursor-pointer ${
        isSelected
          ? "ring-2 ring-primary shadow-md"
          : isHovered
            ? "ring-1 ring-primary/50"
            : "border border-border"
      }`}
    >
      <div className="relative h-40 sm:h-48 overflow-hidden">
        <img
          src={station.image}
          alt={station.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 right-3">
          <Badge
            variant={
              allConnectors.every((c) => c.status === "unknown")
                ? "secondary"
                : available > 0
                  ? "default"
                  : "destructive"
            }
            className="text-xs shadow-md"
          >
            {!total || allConnectors.every((c) => c.status === "unknown")
              ? "Status unknown"
              : available + " available"}
          </Badge>
        </div>
      </div>
      <div className="p-4 sm:p-5">
        <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-1">
          {station.name}
        </h3>
        <div className="flex items-center gap-1 mt-1 text-muted-foreground text-sm line-clamp-1">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          {station.address}, {station.city}
        </div>
        <div className="flex items-center gap-4 mt-3">
          <div className="flex items-center gap-1 text-sm">
            <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
            <span className="font-medium text-foreground">
              {station.rating ?? "Unrated"}
            </span>
            <span className="text-muted-foreground">
              ({station.reviewCount || 0})
            </span>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {station.openHours}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {allConnectors
            .reduce((types, c) => {
              if (c.connector_type && !types.includes(c.connector_type))
                types.push(c.connector_type);
              return types;
            }, [] as string[])
            .map((type) => (
              <Badge
                key={type}
                variant="secondary"
                className="text-[10px] sm:text-xs font-normal"
              >
                <Zap className="h-3 w-3 mr-1" />
                {type}
              </Badge>
            ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Button
            variant={isSelected ? "default" : "secondary"}
            size="sm"
            className="flex-1 text-xs"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/stations/${station.id}`);
            }}
          >
            View Details
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 text-xs"
            asChild
            onClick={(e) => e.stopPropagation()}
          >
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Navigation className="h-3 w-3 mr-1" />
              Navigate
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default StationCard;
