import { describe, expect, it } from 'vitest';
import { groupBy } from './groupBy.ts';

describe('groupBy', () => {
	it('groups items by key, keeping their order', () => {
		const rounds = [
			{ id: 3, stage_id: 1 },
			{ id: 1, stage_id: 2 },
			{ id: 2, stage_id: 1 }
		];

		expect(groupBy(rounds, (r) => r.stage_id)).toEqual(
			new Map([
				[
					1,
					[
						{ id: 3, stage_id: 1 },
						{ id: 2, stage_id: 1 }
					]
				],
				[2, [{ id: 1, stage_id: 2 }]]
			])
		);
	});

	it('returns an empty map when there are no items', () => {
		expect(groupBy([], (item) => item).size).toBe(0);
	});
});
