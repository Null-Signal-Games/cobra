# frozen_string_literal: true

# Every path that creates a record below a tournament must store the ids of all of its ancestors.
# TODO(plural): Delete this with the PR that flips the new ids to non-nullable.
RSpec.describe 'Ancestor ids' do
  let(:tournament) { create(:tournament, player_count: 4) }
  let(:stage) { tournament.current_stage }
  let(:stage_ids) { { stage_id: stage.id, tournament_id: tournament.id } }

  describe 'pairings' do
    it 'are set by double-sided swiss' do
      expect(stage.pair_new_round!.pairings.reload).to be_present.and all(have_attributes(stage_ids))
    end

    it 'are set by single-sided swiss' do
      tournament = create(:tournament, :single_sided, player_count: 4)
      round = tournament.current_stage.pair_new_round!

      expect(round.pairings.reload)
        .to be_present.and all(have_attributes(stage_id: round.stage_id, tournament_id: tournament.id))
    end

    %i[single_elim double_elim].each do |format|
      it "are set by #{format}" do
        stage.pair_new_round!.update!(completed: true)
        cut = tournament.cut_to!(format, 4)

        expect(cut.pair_new_round!.pairings.reload)
          .to be_present.and all(have_attributes(stage_id: cut.id, tournament_id: tournament.id))
      end
    end

    it 'are set when the tournament organizer creates one' do
      round = create(:round, tournament:, stage:)
      player1, player2 = tournament.players.first(2)
      sign_in tournament.user

      post beta_tournament_round_pairings_path(tournament, round),
           params: { pairing: { player1_id: player1.id, player2_id: player2.id, table_number: 1 } }, as: :json

      expect(round.pairings.reload).to contain_exactly(have_attributes(stage_ids))
    end
  end

  it 'are set on self reports' do
    tournament.update!(allow_self_reporting: true)
    user = create(:user)
    round = create(:round, tournament:, stage:)
    player1, player2 = tournament.players.first(2)
    player1.update!(user:)
    pairing = round.pairings.create!(player1:, player2:, **stage_ids)
    sign_in user

    post report_beta_tournament_round_pairing_path(tournament, round, pairing),
         params: { pairing: { score1: 6, score2: 0 }, self_report: true }, as: :json

    expect(pairing.self_reports.reload).to contain_exactly(have_attributes(round_id: round.id, **stage_ids))
  end

  it 'are set on round timer activations' do
    round = create(:round, tournament:, stage:)
    round.timer.start!

    expect(round.round_timer_activations.reload).to contain_exactly(have_attributes(stage_ids))
  end

  it 'are set on standing rows' do
    stage.cache_standings!

    expect(stage.standing_rows.reload).to have_attributes(size: 4).and all(have_attributes(stage_ids))
  end

  it 'are set on table ranges' do
    sign_in tournament.user

    json_patch api_classic_tournament_stage_path(tournament, stage),
               stage: { table_ranges: [{ first_table: 1, last_table: 5 }, { first_table: 10, last_table: 20 }] }

    expect(stage.table_ranges.reload).to have_attributes(size: 2).and all(have_attributes(stage_ids))
  end

  it 'are set on decks and their cards' do
    tournament.update!(nrdb_deck_registration: true)
    player = tournament.players.first
    cards = [{ title: 'Hedge Fund', quantity: 3 }, { title: 'Ice Wall', quantity: 2 }]
    sign_in tournament.user

    json_patch beta_tournament_player_path(tournament, player),
               organiser_view: true, player: { name: player.name, corp_deck: { details: { name: 'Corp' }, cards: } }

    deck = player.decks.sole
    expect(deck.tournament_id).to eq(tournament.id)
    expect(deck.cards).to have_attributes(size: 2)
      .and all(have_attributes(player_id: player.id, tournament_id: tournament.id))
  end

  describe 'registrations' do
    it 'are set when cutting to elimination' do
      stage.pair_new_round!.update!(completed: true)
      cut = tournament.cut_to!(:double_elim, 4)

      expect(cut.registrations.reload)
        .to have_attributes(size: 4).and all(have_attributes(tournament_id: tournament.id))
    end

    it 'are set when the tournament organizer adds a stage' do
      sign_in tournament.user
      post beta_tournament_stages_path(tournament), as: :json

      expect(tournament.stages.reload.last.registrations)
        .to have_attributes(size: 4).and all(have_attributes(tournament_id: tournament.id))
    end

    it 'are set when a player is added' do
      sign_in tournament.user
      json_post beta_tournament_players_path(tournament), player: { name: 'spiderbro' }, organiser_view: true

      registration = tournament.players.find_by!(name: 'spiderbro').registrations.sole
      expect(registration).to have_attributes(stage_ids)
    end
  end
end
