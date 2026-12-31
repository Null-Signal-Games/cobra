import {
	DEFAULT_TIMER,
	type DeckCardInfo,
	type DeckInfo,
	type IdentityInfo,
	type NrdbPrintingDeckInfo,
	type PairingInfo,
	type PlayerInfo,
	type RoundInfo,
	type SelfReportInfo,
	type StageInfo,
	type StageSideIdentityStatInfo,
	type TournamentInfo
} from '#lib/api/v1ApiTypes.ts';
import { Deck, DeckDetails, type Card, type NrdbPrintingDeck } from '#lib/model/Deck.ts';
import type { IdentityName, IdentityNames } from '#lib/model/Identity.ts';
import { Player } from '#lib/model/Player.ts';
import type { SlimRound } from '#lib/model/Round.ts';
import type { SlimStage } from '#lib/model/Stage.ts';
import type { StageSideIdentityStat } from '#lib/model/Stats.ts';
import type { Tournament } from '#lib/model/Tournament.ts';
import type { SlimPairing } from '#lib/model/Pairing.ts';
import type { SlimSelfReport } from '#lib/model/ScoreReport.ts';

export class V1Adapter {
	adaptTournament(t: TournamentInfo): Tournament {
		const id = Number.parseInt(t.id, 10);

		if (Number.isNaN(id)) {
			throw new Error(`Invalid tournament id: ${t.id}`);
		}

		return {
			abr_code: t.attributes.abr_code,
			active_player_count: t.attributes.active_player_count,
			additional_prizes_description: t.attributes.additional_prizes_description,
			all_players_unlocked: t.attributes.all_players_unlocked,
			allow_self_reporting: t.attributes.allow_self_reporting,
			allow_streaming_opt_out: t.attributes.allow_streaming_opt_out,
			any_player_unlocked: t.attributes.any_player_unlocked,
			card_set_id: t.attributes.card_set_id,
			created_at: t.attributes.created_at,
			current_user_roles: t.attributes.current_user_roles,
			cut_deck_visibility: t.attributes.cut_deck_visibility,
			date: t.attributes.date,
			deckbuilding_restriction_id: t.attributes.deckbuilding_restriction_id,
			deckbuilding_restriction_name: t.attributes.deckbuilding_restriction_name,
			decklist_required: t.attributes.decklist_required,
			description: t.attributes.description,
			dropped_player_count: t.attributes.dropped_player_count,
			event_link: t.attributes.event_link,
			format_id: t.attributes.format_id,
			format_name: t.attributes.format_name,
			has_elimination_stage: t.attributes.has_elimination_stage,
			id,
			manual_seed: t.attributes.manual_seed,
			name: t.attributes.name,
			nrdb_deck_registration: t.attributes.nrdb_deck_registration,
			official_prize_kit_id: t.attributes.official_prize_kit_id,
			official_prize_kit_name: t.attributes.official_prize_kit_name,
			organizer_contact: t.attributes.organizer_contact,
			private: t.attributes.private,
			registration_closed: t.attributes.registration_closed,
			registration_starts: t.attributes.registration_starts,
			self_registration: t.attributes.self_registration,
			slug: t.attributes.slug,
			stage: t.attributes.stage,
			stream_url: t.attributes.stream_url,
			swiss_deck_visibility: t.attributes.swiss_deck_visibility,
			swiss_format: t.attributes.swiss_format,
			time_zone: t.attributes.time_zone,
			tournament_organizer: t.attributes.tournament_organizer,
			tournament_starts: t.attributes.tournament_starts,
			tournament_type_id: t.attributes.tournament_type_id,
			updated_at: t.attributes.updated_at,
			user_id: t.attributes.user_id
		};
	}

	adaptStage(s: StageInfo): SlimStage {
		const id = Number.parseInt(s.id, 10);

		if (Number.isNaN(id)) {
			throw new Error(`Invalid stage id: ${s.id}`);
		}
		return {
			id: id,
			tournament_id: s.attributes.tournament_id,
			name: s.attributes.name,
			number: s.attributes.number,
			format: s.attributes.format,
			is_single_sided: s.attributes.is_single_sided,
			is_elimination: s.attributes.is_elimination,
			view_decks: s.attributes.view_decks
		};
	}

	adaptStageSideIdentityStat(s: StageSideIdentityStatInfo): StageSideIdentityStat {
		return {
			stage_id: s.attributes.stage_id,
			side: s.attributes.side,
			identity: s.attributes.identity,
			faction: s.attributes.faction,
			num_players: s.attributes.num_players
		};
	}

	adaptRound(r: RoundInfo): SlimRound {
		const id = Number.parseInt(r.id, 10);

		if (Number.isNaN(id)) {
			throw new Error(`Invalid round id: ${r.id}`);
		}
		return {
			id: id,
			tournament_id: r.attributes.tournament_id,
			stage_id: r.attributes.stage_id,
			number: r.attributes.number,
			completed: r.attributes.completed,
			weight: r.attributes.weight,
			length_minutes: r.attributes.length_minutes,
			timer: r.attributes.timer ?? DEFAULT_TIMER
		};
	}

	adaptIdentityNames(identities: IdentityInfo[]): IdentityNames {
		const corp: IdentityName[] = [];
		const runner: IdentityName[] = [];

		for (const item of identities) {
			const entry: IdentityName = {
				label: item.attributes.autocomplete,
				value: item.attributes.name
			};
			if (item.attributes.side === 'corp') {
				corp.push(entry);
			} else if (item.attributes.side === 'runner') {
				runner.push(entry);
			}
		}

		corp.sort((a, b) => a.label.localeCompare(b.label));
		runner.sort((a, b) => a.label.localeCompare(b.label));

		return { corp, runner };
	}

	adaptPairing(p: PairingInfo): SlimPairing {
		const id = Number.parseInt(p.id, 10);

		if (Number.isNaN(id)) {
			throw new Error(`Invalid pairing id: ${p.id}`);
		}

		return {
			id: id,
			tournament_id: p.attributes.tournament_id,
			stage_id: p.attributes.stage_id,
			round_id: p.attributes.round_id,
			player1_id: p.attributes.player1_id,
			player2_id: p.attributes.player2_id,
			side: p.attributes.side,
			table_number: p.attributes.table_number,
			table_label: p.attributes.table_label,
			score1: p.attributes.score1,
			score1_corp: p.attributes.score1_corp,
			score1_runner: p.attributes.score1_runner,
			score2: p.attributes.score2,
			score2_corp: p.attributes.score2_corp,
			score2_runner: p.attributes.score2_runner,
			reported: p.attributes.reported,
			intentional_draw: p.attributes.intentional_draw,
			two_for_one: p.attributes.two_for_one,
			viewer_in_pairing: p.attributes.viewer_in_pairing,
			can_self_report: p.attributes.can_self_report
		};
	}

	adaptSelfReport(r: SelfReportInfo): SlimSelfReport {
		const id = Number.parseInt(r.id, 10);

		if (Number.isNaN(id)) {
			throw new Error(`Invalid self report id: ${r.id}`);
		}

		return {
			id: id,
			tournament_id: r.attributes.tournament_id,
			stage_id: r.attributes.stage_id,
			round_id: r.attributes.round_id,
			pairing_id: r.attributes.pairing_id,

			report_player_id: r.attributes.report_player_id,
			score1: r.attributes.score1,
			score2: r.attributes.score2,
			score1_corp: r.attributes.score1_corp,
			score2_corp: r.attributes.score2_corp,
			score1_runner: r.attributes.score1_runner,
			score2_runner: r.attributes.score2_runner,
			intentional_draw: r.attributes.intentional_draw
		};
	}

	adaptDeck(d: DeckInfo, cards: DeckCardInfo[]): Deck {
		const id = Number.parseInt(d.id, 10);

		if (Number.isNaN(id)) {
			throw new Error(`Invalid deck id: ${d.id}`);
		}

		const deck = new Deck();
		deck.details = new DeckDetails({
			id: id,
			player_id: d.attributes.player_id,
			user_id: d.attributes.user_id,
			side_id: d.attributes.side_id,
			name: d.attributes.name,
			identity_title: d.attributes.identity_title,
			identity_nrdb_card_id: d.attributes.identity_nrdb_card_id,
			identity_nrdb_printing_id: d.attributes.identity_nrdb_printing_id,
			faction_id: d.attributes.faction_id,
			min_deck_size: d.attributes.min_deck_size,
			max_influence: d.attributes.max_influence,
			nrdb_uuid: d.attributes.nrdb_uuid,
			created_at: d.attributes.created_at,
			updated_at: d.attributes.updated_at
		});
		deck.cards = cards.map((c) => this.adaptDeckCard(c));
		return deck;
	}

	adaptDeckCard(c: DeckCardInfo): Card {
		const id = Number.parseInt(c.id, 10);

		if (Number.isNaN(id)) {
			throw new Error(`Invalid deck card id: ${c.id}`);
		}

		return {
			id: id,
			deck_id: c.attributes.deck_id,
			title: c.attributes.title,
			quantity: c.attributes.quantity,
			influence: c.attributes.influence,
			influence_cost: c.attributes.influence_cost,
			card_type_id: c.attributes.card_type_id,
			faction_id: c.attributes.faction_id,
			nrdb_card_id: c.attributes.nrdb_card_id,
			nrdb_printing_id: c.attributes.nrdb_printing_id,
			created_at: '',
			updated_at: ''
		};
	}

	adaptNrdbPrintingDeck(d: NrdbPrintingDeckInfo): NrdbPrintingDeck {
		return {
			id: d.id,
			name: d.attributes.name,
			cards: d.attributes.cards,
			created_at: d.attributes.created_at,
			updated_at: d.attributes.updated_at
		};
	}

	adaptPlayer(p: PlayerInfo, included: IdentityInfo[] = []): Player {
		const id = Number.parseInt(p.id, 10);

		if (Number.isNaN(id)) {
			throw new Error(`Invalid player id: ${p.id}`);
		}

		const player = new Player();
		player.id = id;
		player.name = p.attributes.name;
		player.pronouns = p.attributes.pronouns ?? '';
		player.user_id = p.attributes.user_id;
		player.active = p.attributes.active;
		player.fixed_table_number = p.attributes.fixed_table_number ?? null;
		player.include_in_stream = p.attributes.include_in_stream ?? false;
		player.first_round_bye = p.attributes.first_round_bye ?? false;
		player.manual_seed = p.attributes.manual_seed ?? null;
		player.registration_locked = p.attributes.registration_locked ?? false;

		if (included.length > 0) {
			if (p.attributes.corp_identity_id) {
				const corp = included.find(
					(item) => item.id === String(p.attributes.corp_identity_id)
				);
				if (corp) {
					player.corp_id.name = corp.attributes.name;
					player.corp_id.faction = corp.attributes.faction;
				}
			}
			if (p.attributes.runner_identity_id) {
				const runner = included.find(
					(item) => item.id === String(p.attributes.runner_identity_id)
				);
				if (runner) {
					player.runner_id.name = runner.attributes.name;
					player.runner_id.faction = runner.attributes.faction;
				}
			}
		}

		return player;
	}
}

export const v1Adapter = new V1Adapter();
