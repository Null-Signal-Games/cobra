import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { v1Api } from '#lib/api/v1.ts';
import { globalMessages } from '#lib/utils/GlobalMessageState.svelte.ts';
import { loadRoundsData } from '#lib/utils/roundsData.ts';
import { load } from './+layout.ts';

vi.mock('#lib/api/v1.ts', () => ({ v1Api: { loadTableCountWarning: vi.fn() } }));
vi.mock('#lib/utils/roundsData.ts', () => ({ loadRoundsData: vi.fn() }));

describe('organizer rounds layout load', () => {
	beforeEach(() => {
		// globalMessages are only written in the browser.
		vi.stubGlobal('window', {});
		globalMessages.warnings = ['An old warning'];
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		globalMessages.warnings = [];
	});

	it.each<[string, string | null, string[]]>([
		['shows the table count warning', 'Not enough tables', ['Not enough tables']],
		['clears an old warning when there is nothing to warn about', null, []]
	])('%s', async (_, warning, expected) => {
		const data = { stages: [] };
		vi.mocked(loadRoundsData).mockResolvedValue(data as never);
		vi.mocked(v1Api.loadTableCountWarning).mockResolvedValue(warning);

		const result = await load({ params: { tournamentId: '42' }, fetch } as never);

		expect(result).toEqual(data);
		expect(globalMessages.warnings).toEqual(expected);
	});
});
