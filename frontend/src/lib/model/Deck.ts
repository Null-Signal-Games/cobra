import type { Printing } from '#lib/api/v1ApiTypes.ts';

export interface Card {
	id: number;
	title: string;
	quantity: number;
	influence: number;
	nrdb_card_id: string;
	nrdb_printing_id: string | null;
	card_type_id: string;
	faction_id: string;
	influence_cost: number;
}

export class DeckDetails {
	id = 0;
	player_id: number | null = null;
	side_id: string | null = null;
	name: string | null = null;
	identity_title: string | null = null;
	min_deck_size: number | null = null;
	max_influence: number | null = null;
	nrdb_uuid: string | null = null;
	identity_nrdb_card_id: string | null = null;
	identity_nrdb_printing_id: string | null = null;
	user_id: number | null = null;
	faction_id: string | null = null;
	mine: boolean | null = null;
	player_name: string | null = null;

	constructor(init?: Partial<DeckDetails>) {
		Object.assign(this, init);
	}
}

export class Deck {
	details = new DeckDetails();
	cards: Card[] = [];

	constructor(side_id?: string) {
		this.details = new DeckDetails({ side_id: side_id ?? null });
	}
}

// A deck from the user's NetrunnerDB account. The id is its NetrunnerDB UUID.
export interface NrdbPrintingDeck {
	id: string;
	name: string;
	cards: { nrdb_printing_id: string; quantity: number }[];
}

export interface CardSearchOption {
	label: string;
	value: Printing;
}

export function cardRequestObject(card: Card) {
	const { id, ...newCard } = card;

	return newCard;
}

export function deckRequestObject(deck: Deck) {
	const { id, user_id, player_id, player_name, ...details } = deck.details;

	return {
		details,
		cards: deck.cards.map((c) => cardRequestObject(c))
	};
}
