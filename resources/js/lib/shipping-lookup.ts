import ordersShipping from '@/routes/orders/shipping';

export type AddressCandidate = {
    display_name: string;
    latitude: number;
    longitude: number;
};

export async function searchShippingAddresses(
    query: string,
): Promise<AddressCandidate[]> {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
        return [];
    }

    const url = new URL(ordersShipping.search().url, window.location.origin);
    url.searchParams.set('q', trimmed);

    const res = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
        throw new Error('Address search failed');
    }

    const data = (await res.json()) as { results: AddressCandidate[] };

    return data.results;
}

export async function reverseShippingAddress(
    latitude: number,
    longitude: number,
): Promise<string | null> {
    const url = new URL(ordersShipping.reverse().url, window.location.origin);
    url.searchParams.set('latitude', String(latitude));
    url.searchParams.set('longitude', String(longitude));

    const res = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
        return null;
    }

    const data = (await res.json()) as { address: string | null };

    return data.address ?? null;
}
