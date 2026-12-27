import { describe, expect, it } from 'vitest';
import { makePlayer, makeSlimPairing, makeStage } from '#lib/testing/fixtures.ts';
import {
	generatePairingsByName,
	isBye,
	player2OnLeft,
	resultFor,
	scoresFor,
	sideOf,
	type PairingSide,
	type Side,
	type SlimPairing
} from './Pairing.ts';

const PLAYER1_ID = 10;
const PLAYER2_ID = 20;

function pairingWithSide(side: PairingSide | null): SlimPairing {
	return makeSlimPairing({ player1_id: PLAYER1_ID, player2_id: PLAYER2_ID, side });
}

describe('sideOf', () => {
	it.each<[PairingSide | null, Side | null, Side | null]>([
		['player1_is_corp', 'corp', 'runner'],
		['player1_is_runner', 'runner', 'corp'],
		[null, null, null]
	])('when side is %s, player 1 is %s and player 2 is %s', (side, player1Side, player2Side) => {
		const pairing = pairingWithSide(side);

		expect(sideOf(pairing, PLAYER1_ID)).toBe(player1Side);
		expect(sideOf(pairing, PLAYER2_ID)).toBe(player2Side);
	});
});

describe('player2OnLeft', () => {
	it.each<[boolean, PairingSide | null, boolean]>([
		[true, 'player1_is_runner', true],
		[true, 'player1_is_corp', false],
		[true, null, false],
		[false, 'player1_is_runner', false],
		[false, 'player1_is_corp', false],
		[false, null, false]
	])('when single-sided is %s and side is %s, returns %s', (isSingleSided, side, expected) => {
		const stage = makeStage({ is_single_sided: isSingleSided });

		expect(player2OnLeft(stage, pairingWithSide(side))).toBe(expected);
	});
});

describe('isBye', () => {
	it.each<[number | null, number | null, boolean]>([
		[PLAYER1_ID, PLAYER2_ID, false],
		[PLAYER1_ID, null, true],
		[null, PLAYER2_ID, true]
	])('when the player ids are %s and %s, returns %s', (player1_id, player2_id, expected) => {
		expect(isBye(makeSlimPairing({ player1_id, player2_id }))).toBe(expected);
	});
});

describe('scoresFor', () => {
	it("returns each player's own scores as mine", () => {
		// Every score is different so that a mix-up shows.
		const pairing = makeSlimPairing({
			player1_id: PLAYER1_ID,
			player2_id: PLAYER2_ID,
			score1: 1,
			score1_corp: 2,
			score1_runner: 3,
			score2: 4,
			score2_corp: 5,
			score2_runner: 6
		});
		const player1Scores = { score: 1, corp: 2, runner: 3 };
		const player2Scores = { score: 4, corp: 5, runner: 6 };

		expect(scoresFor(pairing, PLAYER1_ID)).toEqual({
			mine: player1Scores,
			theirs: player2Scores
		});
		expect(scoresFor(pairing, PLAYER2_ID)).toEqual({
			mine: player2Scores,
			theirs: player1Scores
		});
	});

	it('treats missing scores as 0', () => {
		const zero = { score: 0, corp: 0, runner: 0 };

		expect(scoresFor(pairingWithSide(null), PLAYER1_ID)).toEqual({ mine: zero, theirs: zero });
	});
});

describe('resultFor', () => {
	it.each([
		[6, 0, 'W', 'L'],
		[0, 6, 'L', 'W'],
		[3, 3, 'T', 'T'],
		[0, 0, 'T', 'T']
	])('when reported as %i-%i, player 1 gets %s and player 2 gets %s', (...args) => {
		const [score1, score2, player1Result, player2Result] = args;
		const pairing = makeSlimPairing({
			player1_id: PLAYER1_ID,
			player2_id: PLAYER2_ID,
			score1,
			score2,
			reported: true
		});

		expect(resultFor(pairing, PLAYER1_ID)).toBe(player1Result);
		expect(resultFor(pairing, PLAYER2_ID)).toBe(player2Result);
	});

	it('has no result until the pairing is reported', () => {
		expect(resultFor(pairingWithSide(null), PLAYER1_ID)).toBeNull();
	});

	it.each([
		['a bye', null, false],
		['a reported pairing', PLAYER2_ID, true]
	])('has no result for someone who is not in %s', (_, player2_id, reported) => {
		const pairing = makeSlimPairing({
			player1_id: PLAYER1_ID,
			player2_id,
			score1: 6,
			score2: 0,
			reported
		});

		expect(resultFor(pairing, 30)).toBeNull();
		expect(resultFor(pairing, null)).toBeNull();
	});

	it('counts a bye as a win, even when unreported', () => {
		const pairing = makeSlimPairing({ player1_id: PLAYER1_ID, player2_id: null });

		expect(resultFor(pairing, PLAYER1_ID)).toBe('W');
	});
});

describe('generatePairingsByName', () => {
	const playersById = new Map(
		[
			makePlayer({ id: 1, name: 'plural', pronouns: 'they/them' }),
			makePlayer({ id: 2, name: 'Spiderbro' }),
			makePlayer({ id: 3, name: 'lia' })
		].map((p) => [p.id, p])
	);

	it('lists each pairing under both players, sorted by name ignoring case', () => {
		const pairings = [
			makeSlimPairing({ id: 1, table_number: 1, player1_id: 2, player2_id: 1 }),
			makeSlimPairing({ id: 2, table_number: 2, player1_id: 3, player2_id: null })
		];

		expect(generatePairingsByName(pairings, playersById, false)).toEqual([
			{ pairingId: 2, tableNumber: 2, playerName: '(Bye)', opponentName: 'lia' },
			{ pairingId: 2, tableNumber: 2, playerName: 'lia', opponentName: '(Bye)' },
			{
				pairingId: 1,
				tableNumber: 1,
				playerName: 'plural (they/them)',
				opponentName: 'Spiderbro'
			},
			{
				pairingId: 1,
				tableNumber: 1,
				playerName: 'Spiderbro',
				opponentName: 'plural (they/them)'
			}
		]);
	});

	it('adds sides only when single-sided', () => {
		const pairings = [makeSlimPairing({ side: 'player1_is_runner' })];
		const names = (isSingleSided: boolean) =>
			generatePairingsByName(pairings, playersById, isSingleSided).map((r) => r.playerName);

		expect(names(true)).toEqual(['plural (they/them) (Runner)', 'Spiderbro (Corp)']);
		expect(names(false)).toEqual(['plural (they/them)', 'Spiderbro']);
	});

	it('returns no rows when there are no pairings', () => {
		expect(generatePairingsByName([], playersById, false)).toEqual([]);
	});
});
