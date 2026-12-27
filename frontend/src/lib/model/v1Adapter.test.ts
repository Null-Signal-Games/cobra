import { describe, expect, it } from 'vitest';
import { DEFAULT_TIMER, type TournamentInfo } from '../api/v1ApiTypes.ts';
import { Tournament } from '../model/Tournament.ts';
import { makeSlimPairing } from '#lib/testing/fixtures.ts';
import { v1Adapter } from '#lib/model/v1Adapter.ts';

describe('v1Adapter', () => {
	it('throws error for an invalid ID', () => {
		const tournament: TournamentInfo = {
			id: 'not-an-integer',
			attributes: new Tournament({})
		};

		expect(() => v1Adapter.adaptTournament(tournament)).toThrow();
	});

	it('accepts a valid TournamentInfo payload with required fields', () => {
		const tournament: TournamentInfo = {
			id: '123',
			attributes: new Tournament({
				name: 'Example',
				description: 'A tournament description',
				created_at: '2024-01-01T00:00:00.000Z',
				date: '2024-01-10T00:00:00.000Z',
				tournament_starts: '2024-01-10T00:00:00.000Z',
				registration_starts: '2024-01-08T00:00:00.000Z',
				organizer_contact: 'organizer@example.com'
			})
		};

		expect(v1Adapter.adaptTournament(tournament)).toMatchObject({
			id: 123,
			name: 'Example',
			description: 'A tournament description',
			created_at: '2024-01-01T00:00:00.000Z',
			date: '2024-01-10T00:00:00.000Z',
			tournament_starts: '2024-01-10T00:00:00.000Z',
			registration_starts: '2024-01-08T00:00:00.000Z',
			organizer_contact: 'organizer@example.com'
		});
	});

	it('allows TournamentInfo fields to be omitted when defaults are valid', () => {
		const tournament: TournamentInfo = {
			id: '456',
			attributes: new Tournament({})
		};

		expect(v1Adapter.adaptTournament(tournament)).toMatchObject({
			id: 456,
			name: '',
			description: null,
			created_at: '',
			date: '',
			tournament_starts: null,
			registration_starts: null,
			organizer_contact: null
		});
	});

	describe('adaptIdentityNames', () => {
		it('sorts and partitions identities into corp and runner identity names', () => {
			const identities = [
				{
					id: '1',
					type: 'identities',
					attributes: {
						name: 'Jinteki: Personal Evolution',
						autocomplete: 'Jinteki: Restoring Humanity',
						faction: 'jinteki',
						nrdb_code: '01067',
						side: 'corp'
					}
				},
				{
					id: '2',
					type: 'identities',
					attributes: {
						name: 'Haas-Bioroid: Precision Design',
						autocomplete: 'Haas-Bioroid: Precision Design',
						faction: 'haas-bioroid',
						nrdb_code: '30030',
						side: 'corp'
					}
				},
				{
					id: '3',
					type: 'identities',
					attributes: {
						name: 'Zahya Sadeghi: Versatile Smuggler',
						autocomplete: 'Zahya Sadeghi: Versatile Smuggler',
						faction: 'shaper',
						nrdb_code: '34001',
						side: 'runner'
					}
				},
				{
					id: '4',
					type: 'identities',
					attributes: {
						name: 'Topan: Ormas Leader',
						autocomplete: 'Topan: Ormas Leader',
						faction: 'anarch',
						nrdb_code: '34002',
						side: 'runner'
					}
				}
			];

			const result = v1Adapter.adaptIdentityNames(identities);

			expect(result).toEqual({
				corp: [
					{
						label: 'Haas-Bioroid: Precision Design',
						value: 'Haas-Bioroid: Precision Design'
					},
					{ label: 'Jinteki: Restoring Humanity', value: 'Jinteki: Personal Evolution' }
				],
				runner: [
					{ label: 'Topan: Ormas Leader', value: 'Topan: Ormas Leader' },
					{
						label: 'Zahya Sadeghi: Versatile Smuggler',
						value: 'Zahya Sadeghi: Versatile Smuggler'
					}
				]
			});
		});
	});

	describe('adaptPlayer', () => {
		it('throws error for an invalid ID', () => {
			const playerInfo = {
				id: 'bad-id',
				type: 'players',
				attributes: {
					tournament_id: 1,
					user_id: 10,
					name: 'Evie',
					pronouns: null,
					active: true,
					seed: null,
					fixed_table_number: null,
					manual_seed: null,
					first_round_bye: false,
					include_in_stream: false,
					registration_locked: false
				}
			};

			expect(() => v1Adapter.adaptPlayer(playerInfo)).toThrow();
		});

		it('adapts a player and formats name with pronouns', () => {
			const playerInfo = {
				id: '42',
				type: 'players',
				attributes: {
					tournament_id: 1,
					user_id: 10,
					name: 'Evie',
					pronouns: 'she/her',
					active: true,
					seed: null,
					fixed_table_number: 5,
					manual_seed: null,
					first_round_bye: false,
					include_in_stream: true,
					registration_locked: true
				}
			};

			const player = v1Adapter.adaptPlayer(playerInfo);

			expect(player.id).toBe(42);
			expect(player.name).toBe('Evie');
			expect(player.pronouns).toBe('she/her');
			expect(player.user_id).toBe(10);
			expect(player.fixed_table_number).toBe(5);
			expect(player.include_in_stream).toBe(true);
			expect(player.registration_locked).toBe(true);
			expect(player.active).toBe(true);
		});

		it('resolves corp and runner identities from included resources', () => {
			const playerInfo = {
				id: '42',
				type: 'players',
				attributes: {
					tournament_id: 1,
					user_id: 10,
					name: 'plural',
					pronouns: null,
					active: true,
					seed: null,
					fixed_table_number: null,
					manual_seed: null,
					first_round_bye: false,
					include_in_stream: false,
					registration_locked: false,
					corp_identity_id: 101,
					runner_identity_id: 102
				}
			};

			const included = [
				{
					id: '101',
					type: 'identities',
					attributes: {
						name: 'Haas-Bioroid: Precision Design',
						autocomplete: 'Haas-Bioroid: Precision Design',
						faction: 'haas-bioroid',
						nrdb_code: '30030',
						side: 'corp'
					}
				},
				{
					id: '102',
					type: 'identities',
					attributes: {
						name: 'Zahya Sadeghi: Versatile Smuggler',
						autocomplete: 'Zahya Sadeghi: Versatile Smuggler',
						faction: 'criminal',
						nrdb_code: '34001',
						side: 'runner'
					}
				}
			];

			const player = v1Adapter.adaptPlayer(playerInfo, included);

			expect(player.corp_id.name).toBe('Haas-Bioroid: Precision Design');
			expect(player.corp_id.faction).toBe('haas-bioroid');
			expect(player.runner_id.name).toBe('Zahya Sadeghi: Versatile Smuggler');
			expect(player.runner_id.faction).toBe('criminal');
		});
	});

	describe('adaptStage', () => {
		const attributes = {
			tournament_id: 42,
			number: 2,
			format: 'single_elim',
			name: 'Single Elim',
			is_single_sided: true,
			is_elimination: true,
			view_decks: true
		};

		it('throws error for an invalid ID', () => {
			expect(() =>
				v1Adapter.adaptStage({ id: 'not-an-integer', type: 'stages', attributes })
			).toThrow('Invalid stage id: not-an-integer');
		});

		it('adapts a stage', () => {
			expect(v1Adapter.adaptStage({ id: '7', type: 'stages', attributes })).toEqual({
				id: 7,
				...attributes
			});
		});
	});

	describe('adaptRound', () => {
		const attributes = {
			tournament_id: 42,
			stage_id: 7,
			number: 3,
			completed: true,
			weight: 0.5,
			length_minutes: 65
		};

		it('throws error for an invalid ID', () => {
			expect(() =>
				v1Adapter.adaptRound({ id: 'not-an-integer', type: 'rounds', attributes })
			).toThrow('Invalid round id: not-an-integer');
		});

		it('adapts a round with its timer', () => {
			const timer = { ...DEFAULT_TIMER, running: true };

			expect(
				v1Adapter.adaptRound({
					id: '9',
					type: 'rounds',
					attributes: { ...attributes, timer }
				})
			).toEqual({ id: 9, ...attributes, timer });
		});

		it('uses the default timer when there is none', () => {
			expect(v1Adapter.adaptRound({ id: '9', type: 'rounds', attributes }).timer).toBe(
				DEFAULT_TIMER
			);
		});
	});

	describe('adaptPairing', () => {
		// SlimPairing has the same fields as the API, plus a numeric id.
		const { id, ...attributes } = makeSlimPairing({
			id: 5,
			side: 'player1_is_corp',
			score1: 3
		});

		it('throws error for an invalid ID', () => {
			expect(() => v1Adapter.adaptPairing({ id: 'not-an-integer', attributes })).toThrow(
				'Invalid pairing id: not-an-integer'
			);
		});

		it('adapts a pairing', () => {
			expect(v1Adapter.adaptPairing({ id: '5', attributes })).toEqual({ id, ...attributes });
		});

		it('keeps a bye as a null player', () => {
			const bye = { ...attributes, player2_id: null };

			expect(v1Adapter.adaptPairing({ id: '5', attributes: bye }).player2_id).toBeNull();
		});
	});

	describe('adaptSelfReport', () => {
		const attributes = {
			tournament_id: 42,
			stage_id: 7,
			round_id: 9,
			pairing_id: 5,
			report_player_id: 3,
			score1: 3,
			score1_corp: 3,
			score1_runner: 0,
			score2: 0,
			score2_corp: 0,
			score2_runner: 0,
			intentional_draw: false
		};

		it('throws error for an invalid ID', () => {
			expect(() => v1Adapter.adaptSelfReport({ id: 'not-an-integer', attributes })).toThrow(
				'Invalid self report id: not-an-integer'
			);
		});

		it('adapts a self report', () => {
			expect(v1Adapter.adaptSelfReport({ id: '8', attributes })).toEqual({
				id: 8,
				...attributes
			});
		});
	});
});
