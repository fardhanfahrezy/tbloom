import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

type Coordinate = {
    latitude: number;
    longitude: number;
};

type Props = {
    storeLocation: Coordinate & { address?: string };
    destination: Coordinate | null;
    routeGeometry?: [number, number][];
    onSelectLocation?: (latitude: number, longitude: number) => void;
    interactive?: boolean;
    className?: string;
};

function createPinIcon(variant: 'store' | 'destination'): L.DivIcon {
    const fill = variant === 'store' ? '#3D2314' : '#B91C1C';
    const label = variant === 'store' ? 'Toko' : 'Tujuan';

    return L.divIcon({
        className: 'tbloom-map-pin',
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
            <span style="background:${fill};color:#FFFDF9;font-family:Poppins,sans-serif;font-size:11px;font-weight:600;padding:2px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);">${label}</span>
            <span style="width:12px;height:12px;margin-top:2px;border-radius:9999px;background:${fill};border:2px solid #FFFDF9;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
    });
}

export function DeliveryMap({
    storeLocation,
    destination,
    routeGeometry = [],
    onSelectLocation,
    interactive = true,
    className,
}: Props) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const storeMarkerRef = useRef<L.Marker | null>(null);
    const destMarkerRef = useRef<L.Marker | null>(null);
    const routeLayerRef = useRef<L.Polyline | null>(null);
    const onSelectRef = useRef(onSelectLocation);

    onSelectRef.current = onSelectLocation;

    useEffect(() => {
        if (!containerRef.current || mapRef.current) {
            return;
        }

        const initialCenter: [number, number] = destination
            ? [destination.latitude, destination.longitude]
            : [storeLocation.latitude, storeLocation.longitude];

        const map = L.map(containerRef.current, {
            center: initialCenter,
            zoom: 14,
            zoomControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
        }).addTo(map);

        const storeMarker = L.marker(
            [storeLocation.latitude, storeLocation.longitude],
            {
                icon: createPinIcon('store'),
            },
        ).addTo(map);

        if (storeLocation.address) {
            storeMarker.bindPopup(
                `<strong>Toko TBloom Cake</strong><br/>${storeLocation.address}`,
            );
        }

        if (interactive) {
            map.on('click', (event: L.LeafletMouseEvent) => {
                onSelectRef.current?.(
                    Number(event.latlng.lat.toFixed(7)),
                    Number(event.latlng.lng.toFixed(7)),
                );
            });
        }

        mapRef.current = map;
        storeMarkerRef.current = storeMarker;

        return () => {
            map.remove();
            mapRef.current = null;
            storeMarkerRef.current = null;
            destMarkerRef.current = null;
            routeLayerRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const map = mapRef.current;
        if (!map) {
            return;
        }

        storeMarkerRef.current?.setLatLng([
            storeLocation.latitude,
            storeLocation.longitude,
        ]);

        if (!destination) {
            destMarkerRef.current?.remove();
            destMarkerRef.current = null;
            routeLayerRef.current?.remove();
            routeLayerRef.current = null;
            map.setView([storeLocation.latitude, storeLocation.longitude], 14);

            return;
        }

        const destLatLng: [number, number] = [
            destination.latitude,
            destination.longitude,
        ];

        if (!destMarkerRef.current) {
            const marker = L.marker(destLatLng, {
                icon: createPinIcon('destination'),
                draggable: interactive,
            }).addTo(map);

            if (interactive) {
                marker.on('dragend', () => {
                    const pos = marker.getLatLng();
                    onSelectRef.current?.(
                        Number(pos.lat.toFixed(7)),
                        Number(pos.lng.toFixed(7)),
                    );
                });
            }

            destMarkerRef.current = marker;
        } else {
            destMarkerRef.current.setLatLng(destLatLng);
        }

        routeLayerRef.current?.remove();
        routeLayerRef.current = null;

        if (routeGeometry.length >= 2) {
            const polyline = L.polyline(routeGeometry, {
                color: '#3D2314',
                weight: 4,
                opacity: 0.85,
            }).addTo(map);

            routeLayerRef.current = polyline;
            map.fitBounds(polyline.getBounds(), { padding: [36, 36] });
        } else {
            const bounds = L.latLngBounds([
                [storeLocation.latitude, storeLocation.longitude],
                destLatLng,
            ]);
            map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
        }
    }, [storeLocation, destination, routeGeometry, interactive]);

    return (
        <div
            ref={containerRef}
            className={cn(
                'relative z-0 h-64 w-full overflow-hidden rounded-lg border border-border bg-muted/40 sm:h-72',
                className,
            )}
        />
    );
}
