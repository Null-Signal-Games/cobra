import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { V1Api, v1Api } from '#lib/api/v1.ts';
import { DEFAULT_TIMER } from '#lib/api/v1ApiTypes.ts';
import { ApiBase } from '#lib/api/apiBase.ts';
import { globalMessages } from '#lib/utils/GlobalMessageState.svelte.ts';

describe('V1Api', () => {
	const mockFetch = vi.fn<typeof fetch>();
	let api: V1Api;

	function getFetchCall(callIndex = 0) {
		const [input, requestOptions] = mockFetch.mock.calls[callIndex];
		const url =
			typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		const headers = (requestOptions?.headers ?? {}) as Record<string, string>;
		return { url, requestOptions, headers };
	}

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	beforeEach(() => {
		// globalMessages are only written in the browser.
		vi.stubGlobal('window', {});
		vi.resetAllMocks();
		globalMessages.errors = [];
		const apiBase = new ApiBase('https://tournaments.nullsignal.games', mockFetch);
		api = new V1Api(apiBase);
	});

	it('exports a default singleton instance of V1Api', () => {
		expect(v1Api).toBeInstanceOf(V1Api);
	});

	describe('tournamentsApiUrl', () => {
		it('builds query with standard pagination and sorting when no type is provided', () => {
			const url = api.tournamentsApiUrl();
			const [path, queryString] = url.split('?');
			expect(path).toBe('/api/v1/public/tournaments');

			const params = new URLSearchParams(queryString);
			expect(params.get('page[size]')).toBe('10');
			expect(params.get('include')).toBe('tournament_type');
			expect(params.get('sort')).toBe('-date,name');
			expect(params.has('filter[tournament_type_id]')).toBe(false);
		});

		it('includes tournament type filter when specified', () => {
			const url = api.tournamentsApiUrl('42');
			const [path, queryString] = url.split('?');
			expect(path).toBe('/api/v1/public/tournaments');

			const params = new URLSearchParams(queryString);
			expect(params.get('filter[tournament_type_id]')).toBe('42');
		});
	});

	describe('loadTournaments', () => {
		it('fetches tournaments with JSON:API headers and returns data on 200', async () => {
			const mockResponse = {
				data: [{ id: '1', type: 'tournaments', attributes: { name: 'GNK' } }]
			};
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(mockResponse), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const result = await api.loadTournaments('/api/v1/public/tournaments', mockFetch);

			expect(result).toEqual(mockResponse);
			expect(mockFetch).toHaveBeenCalledTimes(1);
			const { headers } = getFetchCall();
			expect(headers.Accept).toBe('application/vnd.api+json');
		});

		it('pushes error to globalMessages and returns empty data on failure', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(null, { status: 500, statusText: 'Internal Server Error' })
			);

			const result = await api.loadTournaments('/api/v1/public/tournaments', mockFetch);

			expect(result).toEqual({ data: [] });
			expect(globalMessages.errors).toHaveLength(1);
			expect(globalMessages.errors[0]).toContain('Failed to load tournaments');
		});
	});

	describe('loadTournament', () => {
		it('fetches a single tournament with JSON:API headers', async () => {
			const mockResponse = {
				data: {
					id: '29',
					type: 'tournaments',
					attributes: {
						name: 'GNK',
						format_name: 'Standard',
						has_elimination_stage: true
					}
				}
			};
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(mockResponse), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const result = await api.loadTournament(29, mockFetch);

			expect(result.tournament.id).toBe(29);
			expect(result.tournament.name).toBe('GNK');
			expect(result.tournament.format_name).toBe('Standard');
			expect(result.tournament.has_elimination_stage).toBe(true);
			const { url, headers } = getFetchCall();
			expect(url).toContain('/api/v1/public/tournaments/29');
			expect(headers.Accept).toBe('application/vnd.api+json');
		});

		it('throws on failure', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(null, { status: 404, statusText: 'Not Found' })
			);

			await expect(api.loadTournament(29, mockFetch)).rejects.toThrow();
		});
	});

	describe('loadTournamentBySlug', () => {
		it('requests tournaments filtered by slug', async () => {
			const mockResponse = {
				data: [{ id: '10', type: 'tournaments', attributes: { slug: 'test-slug' } }]
			};
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(mockResponse), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const result = await api.loadTournamentBySlug('test-slug', mockFetch);

			expect(result).toEqual(mockResponse);
			const { url } = getFetchCall();
			const [, queryString] = url.split('?');
			const params = new URLSearchParams(queryString);
			expect(params.get('filter[slug]')).toBe('test-slug');
		});
	});

	describe('loadTournamentTypes', () => {
		it('fetches tournament types and returns data array on 200', async () => {
			const mockTypes = [{ id: '1', type: 'tournament_types', attributes: { name: 'GNK' } }];
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ data: mockTypes }), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const result = await api.loadTournamentTypes(mockFetch);

			expect(result).toEqual(mockTypes);
			const { headers } = getFetchCall();
			expect(headers.Accept).toBe('application/vnd.api+json');
		});

		it('pushes error to globalMessages and returns empty array on failure', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(null, { status: 500, statusText: 'Internal Server Error' })
			);

			const result = await api.loadTournamentTypes(mockFetch);

			expect(result).toEqual([]);
			expect(globalMessages.errors).toHaveLength(1);
			expect(globalMessages.errors[0]).toContain('Failed to load tournament types');
		});
	});

	describe('loadCurrentUser', () => {
		it('fetches current user with JSON:API headers and returns data on 200', async () => {
			const mockResponse = {
				data: {
					id: '42',
					type: 'users',
					attributes: {
						nrdb_id: 12345,
						nrdb_username: 'runner_one'
					}
				}
			};
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(mockResponse), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const result = await api.loadCurrentUser(mockFetch);

			expect(result).toEqual(mockResponse);
			const { url, headers } = getFetchCall();
			expect(url).toBe('https://tournaments.nullsignal.games/api/v1/private/user');
			expect(headers.Accept).toBe('application/vnd.api+json');
		});

		it('returns null on 401 or failure without pushing global error', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ errors: [{ status: '401' }] }), {
					status: 401,
					statusText: 'Unauthorized'
				})
			);

			const result = await api.loadCurrentUser(mockFetch);

			expect(result).toBeNull();
			expect(globalMessages.errors).toHaveLength(0);
		});
	});

	describe('loadIdentities', () => {
		it('fetches identities and returns data array on 200', async () => {
			const mockIdentities = [
				{
					id: '1',
					type: 'identities',
					attributes: {
						name: 'Haas-Bioroid: Precision Design',
						autocomplete: 'Haas-Bioroid: Precision Design',
						faction: 'haas-bioroid',
						nrdb_code: '30030',
						side: 'corp'
					}
				}
			];
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ data: mockIdentities }), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const result = await api.loadIdentities(mockFetch);

			expect(result).toEqual(mockIdentities);
			const { url, headers } = getFetchCall();
			expect(url).toBe('https://tournaments.nullsignal.games/api/v1/public/identities');
			expect(headers.Accept).toBe('application/vnd.api+json');
		});

		it('pushes error to globalMessages and returns empty array on failure', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(null, { status: 500, statusText: 'Internal Server Error' })
			);

			const result = await api.loadIdentities(mockFetch);

			expect(result).toEqual([]);
			expect(globalMessages.errors).toHaveLength(1);
			expect(globalMessages.errors[0]).toContain('Failed to load identities');
		});
	});

	describe('loadIdentityNames', () => {
		it('fetches identities and adapts them to IdentityNames', async () => {
			const mockIdentities = [
				{
					id: '1',
					type: 'identities',
					attributes: {
						name: 'Haas-Bioroid: Precision Design',
						autocomplete: 'Haas-Bioroid: Precision Design',
						faction: 'haas-bioroid',
						nrdb_code: '30030',
						side: 'corp'
					}
				}
			];
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ data: mockIdentities }), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const result = await api.loadIdentityNames(mockFetch);

			expect(result).toEqual({
				corp: [
					{
						label: 'Haas-Bioroid: Precision Design',
						value: 'Haas-Bioroid: Precision Design'
					}
				],
				runner: []
			});
		});
	});

	describe('playersApiUrl', () => {
		it('builds query with default include parameters', () => {
			const url = api.playersApiUrl(42);
			const [path, queryString] = url.split('?');
			expect(path).toBe('/api/v1/public/tournaments/42/players');

			const params = new URLSearchParams(queryString);
			expect(params.get('include')).toBe('corp_identity,runner_identity');
			expect(params.get('page[size]')).toBe('1000');
			expect(params.has('filter[user_id]')).toBe(false);
		});

		it('includes user_id filter when provided', () => {
			const url = api.playersApiUrl(42, { userId: 10 });
			const [path, queryString] = url.split('?');
			expect(path).toBe('/api/v1/public/tournaments/42/players');

			const params = new URLSearchParams(queryString);
			expect(params.get('filter[user_id]')).toBe('10');
			expect(params.get('include')).toBe('corp_identity,runner_identity');
		});
	});

	describe('loadPlayers', () => {
		it('fetches players with JSON:API headers and returns data on 200', async () => {
			const mockResponse = {
				data: [{ id: '5', type: 'players', attributes: { name: 'Evie' } }]
			};
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(mockResponse), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const result = await api.loadPlayers(42, undefined, mockFetch);

			expect(result).toEqual(mockResponse);
			expect(mockFetch).toHaveBeenCalledTimes(1);
			const { headers } = getFetchCall();
			expect(headers.Accept).toBe('application/vnd.api+json');
		});

		it('pushes error to globalMessages and returns empty data on failure', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(null, { status: 500, statusText: 'Internal Server Error' })
			);

			const result = await api.loadPlayers(42, undefined, mockFetch);

			expect(result).toEqual({ data: [] });
			expect(globalMessages.errors).toHaveLength(1);
			expect(globalMessages.errors[0]).toContain('Failed to load players');
		});
	});

	describe('loadPlayer', () => {
		it('fetches a single player from the public API without sideloading identities', async () => {
			const mockResponse = {
				data: {
					id: '5',
					type: 'players',
					attributes: {
						tournament_id: 42,
						user_id: 10,
						name: 'Evie',
						pronouns: 'she/her',
						active: true
					}
				},
				included: []
			};
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(mockResponse), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const player = await api.loadPlayer(42, 5, mockFetch);

			expect(player.id).toBe(5);
			expect(player.name).toBe('Evie');
			const { url, headers } = getFetchCall();
			const parsed = new URL(url);
			expect(parsed.pathname).toBe('/api/v1/public/tournaments/42/players/5');
			expect(parsed.searchParams.has('include')).toBe(false);
			expect(headers.Accept).toBe('application/vnd.api+json');
		});

		it('throws on failure', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(null, { status: 404, statusText: 'Not Found' })
			);

			await expect(api.loadPlayer(42, 5, mockFetch)).rejects.toThrow();
		});
	});

	describe('loadPlayerByUserId', () => {
		it('fetches players filtered by userId and adapts player when found', async () => {
			const mockResponse = {
				data: [
					{
						id: '5',
						type: 'players',
						attributes: {
							tournament_id: 42,
							user_id: 10,
							name: 'Evie',
							pronouns: 'she/her',
							active: true
						}
					}
				],
				included: [
					{
						id: '100',
						type: 'identities',
						attributes: {
							name: 'Haas-Bioroid: Precision Design',
							faction: 'haas-bioroid'
						}
					}
				]
			};
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(mockResponse), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const player = await api.loadPlayerByUserId(42, 10, mockFetch);

			expect(player.id).toBe(5);
			expect(player.name).toBe('Evie');
			expect(player.pronouns).toBe('she/her');
			expect(player.user_id).toBe(10);
		});

		it('returns default Player with id 0 and user_id when not found', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ data: [] }), {
					status: 200,
					headers: { 'Content-Type': 'application/vnd.api+json' }
				})
			);

			const player = await api.loadPlayerByUserId(42, 999, mockFetch);

			expect(player.id).toBe(0);
			expect(player.user_id).toBe(999);
		});
	});

	describe('loadCurrentRoundTimer', () => {
		it('has rounds and started timer', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						data: [
							{
								id: '9',
								type: 'rounds',
								attributes: {
									timer: {
										show: true,
										running: true,
										paused: false,
										started: true,
										state: {
											started: true,
											paused: false,
											finish_time: '2026-12-01T20:00:00.000Z'
										}
									}
								}
							}
						]
					})
				)
			);
			const timer = await api.loadCurrentRoundTimer(42, mockFetch);
			const { url } = getFetchCall();
			expect(url).toBe(
				'https://tournaments.nullsignal.games/api/v1/public/tournaments/42/rounds?sort=-id&page[size]=1&extra_fields[rounds]=timer'
			);
			expect(timer.running).toBe(true);
			expect(timer.state.finish_time).toBe('2026-12-01T20:00:00.000Z');
		});

		it('no rounds / no tournament returns default timer', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						data: []
					})
				)
			);
			const timer = await api.loadCurrentRoundTimer(42, mockFetch);
			const { url } = getFetchCall();
			expect(url).toBe(
				'https://tournaments.nullsignal.games/api/v1/public/tournaments/42/rounds?sort=-id&page[size]=1&extra_fields[rounds]=timer'
			);
			expect(timer).toBe(DEFAULT_TIMER);
		});

		it('returns the default timer when the request fails', async () => {
			mockFetch.mockResolvedValueOnce(new Response('', { status: 500 }));
			expect(await api.loadCurrentRoundTimer(42, mockFetch)).toEqual(DEFAULT_TIMER);
		});
	});

	describe('loadStages', () => {
		it('returns stages sorted by number', async () => {
			mockFetch.mockResolvedValueOnce(
				Response.json({
					data: [
						{ id: '12', type: 'stages', attributes: { number: 2 } },
						{ id: '11', type: 'stages', attributes: { number: 1 } }
					]
				})
			);

			const stages = await api.loadStages(42, mockFetch);

			expect(stages.map((s) => s.id)).toEqual([11, 12]);
			expect(getFetchCall().url).toBe(
				'https://tournaments.nullsignal.games/api/v1/public/tournaments/42/stages'
			);
		});
	});

	describe('loadTableCountWarning', () => {
		it("returns the current stage's warning", async () => {
			mockFetch.mockResolvedValueOnce(
				Response.json({
					data: [{ id: '12', attributes: { table_count_warning: 'Not enough tables' } }]
				})
			);

			expect(await api.loadTableCountWarning(42, mockFetch)).toBe('Not enough tables');
			const url = new URL(getFetchCall().url);
			expect(url.pathname).toBe('/api/v1/public/tournaments/42/stages');
			expect(Object.fromEntries(url.searchParams)).toEqual({
				sort: '-number',
				'page[size]': '1',
				'extra_fields[stages]': 'table_count_warning'
			});
		});

		it.each([
			['there is no warning', { data: [{ id: '12', attributes: {} }] }, 200],
			['there are no stages', { data: [] }, 200],
			['the request fails', { error: 'Oh no' }, 500]
		])('returns null when %s', async (_, body, status) => {
			mockFetch.mockResolvedValueOnce(Response.json(body, { status }));

			expect(await api.loadTableCountWarning(42, mockFetch)).toBeNull();
		});
	});

	describe('loadRounds', () => {
		it('asks for the timer, which is not returned by default', async () => {
			mockFetch.mockResolvedValueOnce(
				Response.json({
					data: [{ id: '9', type: 'rounds', attributes: { stage_id: 11, number: 1 } }]
				})
			);

			const rounds = await api.loadRounds(42, mockFetch);

			expect(rounds).toMatchObject([{ id: 9, stage_id: 11, number: 1 }]);
			expect(getFetchCall().url).toBe(
				'https://tournaments.nullsignal.games/api/v1/public/tournaments/42/rounds?extra_fields[rounds]=timer'
			);
		});

		it('returns rounds sorted by stage id, then round number', async () => {
			mockFetch.mockResolvedValueOnce(
				Response.json({
					data: [
						{ id: '1', type: 'rounds', attributes: { stage_id: 12, number: 1 } },
						{ id: '2', type: 'rounds', attributes: { stage_id: 11, number: 2 } },
						{ id: '3', type: 'rounds', attributes: { stage_id: 11, number: 1 } }
					]
				})
			);

			const rounds = await api.loadRounds(42, mockFetch);

			expect(rounds.map((r) => r.id)).toEqual([3, 2, 1]);
		});
	});

	describe('loadStageSideIdentityStats', () => {
		it('returns the stats the page needs, sorted by faction and identity', async () => {
			const stat = {
				stage_id: 11,
				side: 'corp',
				identity: 'A Teia: IP Recovery',
				faction: 'jinteki',
				num_players: 2
			};
			mockFetch.mockResolvedValueOnce(
				Response.json({
					data: [{ id: '11:corp:5', attributes: { ...stat, tournament_id: 42 } }]
				})
			);

			expect(await api.loadStageSideIdentityStats(42, mockFetch)).toEqual([stat]);
			expect(getFetchCall().url).toBe(
				'https://tournaments.nullsignal.games/api/v1/public/tournaments/42/stage_side_identity_stats?sort=faction,identity'
			);
		});
	});

	describe('loadPairings', () => {
		it('returns pairings and their self reports separately', async () => {
			mockFetch.mockResolvedValueOnce(
				Response.json({
					data: [{ id: '5', attributes: { round_id: 9, player2_id: null } }],
					included: [{ id: '8', attributes: { pairing_id: 5, report_player_id: 3 } }]
				})
			);

			const { pairings, selfReports } = await api.loadPairings(42, undefined, mockFetch);

			expect(pairings).toMatchObject([{ id: 5, round_id: 9, player2_id: null }]);
			expect(selfReports).toMatchObject([{ id: 8, pairing_id: 5, report_player_id: 3 }]);
			const url = new URL(getFetchCall().url);
			expect(url.pathname).toBe('/api/v1/public/tournaments/42/pairings');
			expect(Object.fromEntries(url.searchParams)).toEqual({
				include: 'self_reports',
				'page[size]': '5000',
				sort: 'id'
			});
			expect(mockFetch).toHaveBeenCalledOnce();
		});

		it('follows the next links until every page is loaded', async () => {
			const page = (id: number, next?: string) =>
				Response.json({
					data: [{ id: String(id), attributes: { round_id: 9 } }],
					included: [{ id: String(id + 100), attributes: { pairing_id: id } }],
					links: { next }
				});
			const page2 = '/api/v1/public/tournaments/42/pairings?page[number]=2';
			const page3 = '/api/v1/public/tournaments/42/pairings?page[number]=3';
			mockFetch
				.mockResolvedValueOnce(page(1, page2))
				.mockResolvedValueOnce(page(2, page3))
				.mockResolvedValueOnce(page(3));

			const { pairings, selfReports } = await api.loadPairings(42, undefined, mockFetch);

			expect(pairings.map((p) => p.id)).toEqual([1, 2, 3]);
			expect(selfReports.map((r) => r.pairing_id)).toEqual([1, 2, 3]);
			expect(mockFetch).toHaveBeenCalledTimes(3);
			expect(getFetchCall(1).url).toBe(`https://tournaments.nullsignal.games${page2}`);
			expect(getFetchCall(2).url).toBe(`https://tournaments.nullsignal.games${page3}`);
		});

		it('throws if a later page fails, rather than returning only some pairings', async () => {
			mockFetch
				.mockResolvedValueOnce(
					Response.json({ data: [], links: { next: '/api/v1/public/next' } })
				)
				.mockResolvedValueOnce(Response.json({ error: 'Oh no' }, { status: 500 }));

			await expect(api.loadPairings(42, undefined, mockFetch)).rejects.toThrow('Oh no');
		});

		it('returns no self reports when none are included', async () => {
			mockFetch.mockResolvedValueOnce(Response.json({ data: [] }));

			expect(await api.loadPairings(42, undefined, mockFetch)).toEqual({
				pairings: [],
				selfReports: []
			});
		});

		it('filters by stage, round and user', async () => {
			mockFetch.mockResolvedValueOnce(Response.json({ data: [] }));

			await api.loadPairings(42, { stageId: 7, roundId: 9, userId: 3 }, mockFetch);

			expect(Object.fromEntries(new URL(getFetchCall().url).searchParams)).toEqual({
				include: 'self_reports',
				'page[size]': '5000',
				sort: 'id',
				'filter[stage_id]': '7',
				'filter[round_id]': '9',
				'filter[user_id]': '3'
			});
		});
	});

	describe('loadDecks', () => {
		it('returns decks with their own cards', async () => {
			mockFetch.mockResolvedValueOnce(
				Response.json({
					data: [
						{ id: '1', attributes: { player_id: 5, side_id: 'corp', name: 'Rush' } },
						{ id: '2', attributes: { player_id: 5, side_id: 'runner' } },
						{ id: '3', attributes: { player_id: 6, side_id: 'corp' } }
					],
					included: [
						{ id: '10', attributes: { deck_id: 1, title: 'Hedge Fund', quantity: 3 } },
						{ id: '11', attributes: { deck_id: 2, title: 'Sure Gamble' } },
						{ id: '12', attributes: { deck_id: 1, title: 'Ice Wall' } }
					]
				})
			);

			const decks = await api.loadDecks(42, undefined, mockFetch);

			expect(decks).toMatchObject([
				{
					details: { id: 1, player_id: 5, side_id: 'corp', name: 'Rush' },
					cards: [
						{ id: 10, title: 'Hedge Fund', quantity: 3 },
						{ id: 12, title: 'Ice Wall' }
					]
				},
				{ details: { id: 2 }, cards: [{ id: 11, title: 'Sure Gamble' }] },
				{ details: { id: 3 }, cards: [] }
			]);
			const url = new URL(getFetchCall().url);
			expect(url.pathname).toBe('/api/v1/public/tournaments/42/decks');
			expect(Object.fromEntries(url.searchParams)).toEqual({
				include: 'cards',
				'page[size]': '1000',
				sort: 'id'
			});
		});

		it('filters by player and side', async () => {
			mockFetch.mockResolvedValueOnce(Response.json({ data: [] }));

			expect(await api.loadDecks(42, { playerId: 5, sideId: 'corp' }, mockFetch)).toEqual([]);
			expect(Object.fromEntries(new URL(getFetchCall().url).searchParams)).toMatchObject({
				'filter[player_id]': '5',
				'filter[side_id]': 'corp'
			});
		});

		it('follows the next links until every page is loaded', async () => {
			const next = '/api/v1/public/tournaments/42/decks?page[number]=2';
			mockFetch
				.mockResolvedValueOnce(
					Response.json({ data: [{ id: '1', attributes: {} }], links: { next } })
				)
				.mockResolvedValueOnce(Response.json({ data: [{ id: '2', attributes: {} }] }));

			const decks = await api.loadDecks(42, undefined, mockFetch);

			expect(decks.map((d) => d.details.id)).toEqual([1, 2]);
			expect(getFetchCall(1).url).toBe(`https://tournaments.nullsignal.games${next}`);
		});
	});

	describe('loadNrdbPrintingDecks', () => {
		it("returns the signed-in user's NetrunnerDB decks", async () => {
			const attributes = {
				name: 'Rush',
				cards: [{ nrdb_printing_id: '30075', quantity: 3 }],
				created_at: '2026-01-01T10:00:00+00:00',
				updated_at: '2026-01-02T10:00:00+00:00'
			};
			mockFetch.mockResolvedValueOnce(
				Response.json({ data: [{ id: 'uuid-1', type: 'nrdb_printing_decks', attributes }] })
			);

			expect(await api.loadNrdbPrintingDecks(mockFetch)).toEqual([
				{ id: 'uuid-1', name: attributes.name, cards: attributes.cards }
			]);
			expect(getFetchCall().url).toBe(
				'https://tournaments.nullsignal.games/api/v1/private/user/nrdb_printing_decks'
			);
		});

		it('throws when NetrunnerDB is unavailable, so the page can offer to sign in again', async () => {
			mockFetch.mockResolvedValueOnce(
				Response.json(
					{ errors: [{ detail: 'Could not load decks from NetrunnerDB.' }] },
					{ status: 502 }
				)
			);

			await expect(api.loadNrdbPrintingDecks(mockFetch)).rejects.toThrow(
				'Could not load decks from NetrunnerDB.'
			);
		});
	});
});
