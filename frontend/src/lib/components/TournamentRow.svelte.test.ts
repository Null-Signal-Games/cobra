import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTournamentsResponse } from '#lib/testing/fixtures.ts';
import { cleanup, render } from '@testing-library/svelte';
import TournamentRow from './TournamentRow.svelte';

const mockTournamentsResponse = makeTournamentsResponse([
	{ name: 'Tournament 1', current_user_role: 'organizer' },
	{ name: 'Tournament 2', current_user_role: 'player' },
	{ name: 'Tournament 3', current_user_role: null }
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
			info.attributes.current_user_role
				? `displays the ${info.attributes.current_user_role} badge`
				: 'does not display a user role badge',
			() => {
				const { queryByLabelText } = render(TournamentRow, { props: { tournament: info } });

				const userRoleBadge = queryByLabelText('user role');
				if (!info.attributes.current_user_role) {
					expect(userRoleBadge).toBeNull();
				} else if (info.attributes.current_user_role === 'organizer') {
					expect(userRoleBadge).toHaveTextContent('Organizer');
				} else if (info.attributes.current_user_role === 'player') {
					expect(userRoleBadge).toHaveTextContent('Player');
				}
			}
		);
	});
});
