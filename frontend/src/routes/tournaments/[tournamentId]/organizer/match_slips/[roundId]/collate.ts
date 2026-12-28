import { isBye, type SlimPairing } from '#lib/model/Pairing.ts';

export function sortByTableNumber(p1: SlimPairing, p2: SlimPairing): number {
	return p1.table_number - p2.table_number;
}

export function getProcessedPairings(
	pairings: SlimPairing[],
	collated: boolean,
	includeByes: boolean
): SlimPairing[] {
	const sorted = [...pairings].filter((p) => includeByes || !isBye(p)).sort(sortByTableNumber);
	if (!collated || sorted.length < 5) {
		return sorted;
	}

	const collatedPairings: SlimPairing[] = [];
	const period = Math.ceil(sorted.length / 4);
	for (let i = 0; i < period; i++) {
		for (let j = i; j < sorted.length; j += period) {
			collatedPairings.push(sorted[j]);
		}
	}

	return collatedPairings;
}
