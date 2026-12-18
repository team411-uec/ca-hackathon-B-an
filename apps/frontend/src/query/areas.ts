import { apiClient } from "../client.ts";

export async function getAreas() {
    const res = await apiClient.areas.$get();

    if (res.status !== 200) {
        throw new Error(`Failed to fetch areas: ${res.status}`);
    }

    return res.json();
}
