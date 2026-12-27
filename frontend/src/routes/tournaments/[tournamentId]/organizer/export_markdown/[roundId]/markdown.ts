import { sideOf, type SlimPairing } from '#lib/model/Pairing.ts';
import { name_with_pronouns, Player } from '#lib/model/Player.ts';

export const MAX_MARKDOWN_PAGE_LENGTH = 2000;

function pairingPlayerMarkdown(
	pairing: SlimPairing,
	playerId: number | null,
	playersById: Map<number | null, Player>,
	isSingleSided: boolean
): string {
	// A bye has no player, and a blank one is shown as "(Bye)".
	const player = playersById.get(playerId) ?? new Player();
	const side = isSingleSided && player.id ? sideOf(pairing, playerId) : null;
	const sideLabel = side ? ` - (${side === 'corp' ? 'Corp' : 'Runner'})` : '';
	return `**${name_with_pronouns(player)}**${sideLabel}`;
}

export function generateMarkdownPages(
	format: string,
	roundNumber: number,
	pairings: SlimPairing[],
	playersById: Map<number | null, Player>,
	isSingleSided: boolean,
	maxLength = MAX_MARKDOWN_PAGE_LENGTH
): string[] {
	if (pairings.length === 0) {
		return [];
	}

	const pageHeader = `# ${format} - Round ${roundNumber} Pairings`;
	const pages: string[] = [];
	let currentPage = pageHeader;

	for (const pairing of pairings) {
		let tableMarkdown = `\n### Table ${pairing.table_number}`;
		tableMarkdown += `\n- ${pairingPlayerMarkdown(pairing, pairing.player1_id, playersById, isSingleSided)}`;
		tableMarkdown += `\n- ${pairingPlayerMarkdown(pairing, pairing.player2_id, playersById, isSingleSided)}`;

		if (currentPage.length + tableMarkdown.length >= maxLength) {
			pages.push(currentPage);
			currentPage = pageHeader;
		}

		currentPage += tableMarkdown;
	}

	pages.push(currentPage);
	return pages;
}
