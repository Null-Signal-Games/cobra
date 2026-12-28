import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v1Api } from '#lib/api/v1.ts';
import { makeLoadEvent } from '#lib/testing/loaders.ts';
import type { Player } from '#lib/model/Player.ts';
import { load } from './+page.ts';

vi.mock('#lib/api/v1.ts', () => ({
	v1Api: { loadIdentityNames: vi.fn(), loadPlayers: vi.fn() }
}));

describe('organizer players page load', () => {
	const identities = { corp: [], runner: [] };
	const player = (id: number, name: string, active: boolean, corp_identity_id?: number) => ({
		id: String(id),
		attributes: { tournament_id: 7, user_id: id, name, active, corp_identity_id }
	});

	beforeEach(() => {
		vi.resetAllMocks();
		vi.mocked(v1Api.loadIdentityNames).mockResolvedValue(identities);
	});

	it('splits active and dropped players, each sorted by name ignoring case', async () => {
		vi.mocked(v1Api.loadPlayers).mockResolvedValue({
			data: [
				player(1, 'spiderbro', true),
				player(2, 'lia', false),
				player(3, 'Plural', true),
				player(4, 'Evie', false),
				player(5, 'jo_z', true)
			]
		});
		const fetch = vi.fn<typeof globalThis.fetch>();

		const result = await load(makeLoadEvent({ params: { tournamentId: '7' }, fetch }));

		expect(v1Api.loadPlayers).toHaveBeenCalledWith(7, undefined, fetch);
		expect(result?.activePlayers.map((p: Player) => p.name)).toEqual([
			'jo_z',
			'Plural',
			'spiderbro'
		]);
		expect(result?.droppedPlayers.map((p: Player) => p.name)).toEqual(['Evie', 'lia']);
		expect(result?.identities).toBe(identities);
	});

	it("fills in the players' identities", async () => {
		vi.mocked(v1Api.loadPlayers).mockResolvedValue({
			data: [player(1, 'plural', true, 9)],
			included: [
				{
					id: '9',
					type: 'identities',
					attributes: { name: 'A Teia: IP Recovery', faction: 'jinteki' }
				}
			]
		} as never);

		const result = await load(makeLoadEvent({ params: { tournamentId: '7' } }));

		expect(result?.activePlayers[0].corp_id.name).toBe('A Teia: IP Recovery');
	});
});
