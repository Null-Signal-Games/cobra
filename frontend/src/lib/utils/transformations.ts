// Transforms API data into the data structures needed by various pages.

import { isBye, resultFor, scoresFor, sideOf, type SlimPairing } from '#lib/model/Pairing.ts';
import type { SlimStage } from '#lib/model/Stage.ts';

export interface ScoreSummary {
	wins: number;
	losses: number;
	ties: number;
}

export interface MyTournamentSummary {
	total: ScoreSummary & { points: number };
	corp: ScoreSummary;
	runner: ScoreSummary;
	// Running swiss points after each finished pairing.
	pointsByPairingId: Map<number, number>;
}

// Summarizes one player's pairings, which must be in the order they were played.
export function CreateMyTournamentSummary(
	pairings: SlimPairing[],
	stagesById: Map<number, SlimStage>,
	playerId: number | null
): MyTournamentSummary {
	const total = { wins: 0, losses: 0, ties: 0, points: 0 };
	const corp = { wins: 0, losses: 0, ties: 0 };
	const runner = { wins: 0, losses: 0, ties: 0 };
	const pointsByPairingId = new Map<number, number>();
	let swissPoints = 0;

	for (const pairing of pairings) {
		const stage = stagesById.get(pairing.stage_id);
		const result = resultFor(pairing, playerId);
		if (!stage || !result) continue;

		const { mine, theirs } = scoresFor(pairing, playerId);
		total.points += mine.score;
		if (!stage.is_elimination) {
			swissPoints += mine.score;
			pointsByPairingId.set(pairing.id, swissPoints);
		}

		// A bye is a win, but not for either side.
		if (isBye(pairing)) {
			total.wins += 1;
			continue;
		}

		addScore(total, mine.score, theirs.score);
		if (stage.is_single_sided) {
			const side = sideOf(pairing, playerId);
			if (side) addScore(side === 'corp' ? corp : runner, mine.score, theirs.score);
		} else {
			addScore(corp, mine.corp, theirs.runner);
			addScore(runner, mine.runner, theirs.corp);
		}
	}

	return { total, corp, runner, pointsByPairingId };
}

function addScore(summary: ScoreSummary, mine: number, theirs: number) {
	if (mine > theirs) summary.wins += 1;
	else if (mine < theirs) summary.losses += 1;
	else summary.ties += 1;
}
