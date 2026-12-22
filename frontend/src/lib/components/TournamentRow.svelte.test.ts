import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTournamentsResponse } from '#lib/testing/fixtures.ts';
import { cleanup, render } from '@testing-library/svelte';
import TournamentRow from './TournamentRow.svelte';

const mockTournamentsResponse = makeTournamentsResponse([
	{ name: 'Tournament 1', current_user_roles: ['organizer'] },
	{ name: 'Tournament 2', current_user_roles: ['player'] },
	{ name: 'Tournament 3', current_user_roles: ['organizer', 'player'] },
	{ name: 'Tournament 4', current_user_roles: null }
]);

vi.mock('#lib/api/v1.ts', () => ({
	v1Api: {
		loadTournaments: vi.fn(),
		tournamentsApiUrl: vi.fn(() => '/api/v1/public/tournaments?default')
	}
}));

describe('TournamentRow', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		cleanup();
	});

	describe.each(mockTournamentsResponse.data)('', (info) => {
		it(
			info.attributes.current_user_roles
				? `displays the ${info.attributes.current_user_roles} badge(s)`
				: 'does not display a user role badge',
			() => {
				const { queryAllByLabelText } = render(TournamentRow, {
					props: { tournament: info }
				});

				const userRoleBadge = queryAllByLabelText('user role');
				if (!info.attributes.current_user_roles) {
					expect(userRoleBadge).toStrictEqual([]);
				} else {
					if (info.attributes.current_user_roles.includes('organizer')) {
						expect(
							userRoleBadge.some((e) => e.textContent?.includes('Organizer'))
						).toBe(true);
					}
					if (info.attributes.current_user_roles.includes('player')) {
						expect(userRoleBadge.some((e) => e.textContent?.includes('Player'))).toBe(
							true
						);
					}
				}
			}
		);
	});
});
