# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'Public API Pairings' do
  let!(:user) { create(:user) }
  let!(:tournament) { create(:tournament, private: false, user: user) }
  let!(:stage) { create(:stage, tournament: tournament) }
  let!(:round) { create(:round, tournament: tournament, stage: stage, number: 1) }
  let!(:player1) { create(:player, tournament: tournament) }
  let!(:player2) { create(:player, tournament: tournament) }
  let!(:pairing) do
    create(
      :pairing,
      round: round,
      player1: player1,
      player2: player2,
      table_number: 1,
      score1: 3,
      score2: 0,
      side: :player1_is_corp
    )
  end

  describe 'GET /api/v1/public/tournaments/:tournament_id/pairings' do
    it 'succeeds and lists pairings' do
      json = api_num_results("/api/v1/public/tournaments/#{tournament.id}/pairings", 1)
      expect(json['data'].first['id']).to eq(pairing.id.to_s)
    end

    it 'returns the correct self link containing the actual tournament ID' do
      json = api_num_results("/api/v1/public/tournaments/#{tournament.id}/pairings", 1)
      expect(json['data'].first['links']['self']).to include("/tournaments/#{tournament.id}/pairings/")
      expect(json['data'].first['links']['self']).not_to include(':tournament_id')
    end

    it 'includes the round if requested' do
      get "/api/v1/public/tournaments/#{tournament.id}/pairings", params: { include: 'round' }

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['included']).to contain_exactly(include('type' => 'rounds', 'id' => round.id.to_s))
    end

    it 'includes both players if requested' do
      get "/api/v1/public/tournaments/#{tournament.id}/pairings", params: { include: 'player1,player2' }

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['included']).to contain_exactly(
        include('type' => 'players', 'id' => player1.id.to_s),
        include('type' => 'players', 'id' => player2.id.to_s)
      )
    end

    it 'leaves the player empty for a bye when including players' do
      bye_as_player2 = create(:pairing, round:, player1:, player2: nil)
      bye_as_player1 = create(:pairing, round:, player1: nil, player2:)

      get "/api/v1/public/tournaments/#{tournament.id}/pairings", params: { include: 'player1,player2' }

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['included']).to contain_exactly(
        include('type' => 'players', 'id' => player1.id.to_s, 'attributes' => include('name' => player1.name)),
        include('type' => 'players', 'id' => player2.id.to_s, 'attributes' => include('name' => player2.name))
      )

      relationships = jsonapi_body['data'].to_h { |p| [p['id'].to_i, p['relationships']] }
      expect(relationships[bye_as_player2.id]['player1']['data']).to eq('type' => 'players', 'id' => player1.id.to_s)
      expect(relationships[bye_as_player2.id]['player2']['data']).to be_nil
      expect(relationships[bye_as_player1.id]['player1']['data']).to be_nil
      expect(relationships[bye_as_player1.id]['player2']['data']).to eq('type' => 'players', 'id' => player2.id.to_s)
    end

    it 'allows up to 5,000 pairings per page' do
      get "/api/v1/public/tournaments/#{tournament.id}/pairings", params: { page: { size: 5000 } }

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['links']).not_to have_key('next')
    end

    it 'links to the next page, keeping the includes, filters and sort' do
      second = create(:pairing, round:, player1:, player2:)
      third = create(:pairing, round:, player1:, player2:)
      other_round = create(:round, stage:, number: 2)
      create(:pairing, round: other_round, player1:, player2:)
      SelfReport.create!(tournament:, stage:, round:, pairing:, report_player_id: user.id, score1: 3, score2: 0)
      sign_in_api(user)

      get "/api/v1/public/tournaments/#{tournament.id}/pairings",
          params: { include: 'self_reports', filter: { round_id: round.id }, sort: '-id', page: { size: 2 } }
      expect(jsonapi_body['data'].pluck('id')).to eq([third.id.to_s, second.id.to_s])

      get jsonapi_body['links']['next']
      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['data'].pluck('id')).to eq([pairing.id.to_s])
      expect(jsonapi_body['included'].pluck('type')).to eq(['self_reports'])
      expect(jsonapi_body['links']).not_to have_key('next')
    end

    describe 'filter[user_id]' do
      let(:plural) { create(:user) }
      let(:plural_player) { create(:player, tournament:, user: plural) }
      let(:round2) { create(:round, stage:, number: 2) }
      let!(:as_player1) { create(:pairing, round:, player1: plural_player, player2:) }
      let!(:as_player2) { create(:pairing, round: round2, player1:, player2: plural_player) }

      def pairing_ids_for(user_id)
        get "/api/v1/public/tournaments/#{tournament.id}/pairings", params: { filter: { user_id: } }
        expect(response).to have_http_status(:ok)
        jsonapi_body['data'].pluck('id')
      end

      it "returns the user's pairings, whether player 1 or player 2" do
        expect(pairing_ids_for(plural.id)).to contain_exactly(as_player1.id.to_s, as_player2.id.to_s)
      end

      it 'leaves out their pairings in other tournaments' do
        # Register the user in another tournament as well.
        other_tournament = create(:tournament)
        other_stage = create(:stage, tournament: other_tournament)
        other_round = create(:round, stage: other_stage)
        other_player = create(:player, tournament: other_round.tournament, user: plural)
        create(:pairing, round: other_round, player1: other_player)

        expect(pairing_ids_for(plural.id)).to contain_exactly(as_player1.id.to_s, as_player2.id.to_s)
      end

      it 'returns nothing for a user who is not playing' do
        expect(pairing_ids_for(create(:user).id)).to be_empty
      end
    end
  end

  describe 'GET /api/v1/public/tournaments/:tournament_id/pairings/:id' do
    it 'matches existing record' do
      matches_record(
        "/api/v1/public/tournaments/#{tournament.id}/pairings/#{pairing.id}",
        pairing.id,
        tournament_id: tournament.id,
        stage_id: stage.id,
        round_id: round.id,
        table_number: 1,
        score1: 3,
        score2: 0,
        player1_id: player1.id,
        player2_id: player2.id,
        reported: true,
        intentional_draw: false,
        two_for_one: false
      )
    end

    it 'has expected relationships' do
      has_relationships(
        "/api/v1/public/tournaments/#{tournament.id}/pairings/#{pairing.id}",
        round: 'rounds',
        player1: '/api/v1/public/tournaments/',
        player2: '/api/v1/public/tournaments/',
        self_reports: nil
      )
    end

    it 'does not match missing record' do
      missing_record("/api/v1/public/tournaments/#{tournament.id}/pairings/999999")
    end

    context 'with private tournament' do
      let!(:private_tournament) { create(:tournament, private: true) }
      let!(:private_stage) { create(:stage, tournament: private_tournament) }
      let!(:private_round) { create(:round, tournament: private_tournament, stage: private_stage) }
      let!(:private_pairing) { create(:pairing, round: private_round) }

      it 'does not match a pairing in an unauthorized private tournament' do
        missing_record("/api/v1/public/tournaments/#{private_tournament.id}/pairings/#{private_pairing.id}")
      end
    end
  end

  describe 'pairings page fields' do
    let(:pairing_path) { "/api/v1/public/tournaments/#{tournament.id}/pairings/#{pairing.id}" }

    def pairing_attributes
      get pairing_path
      jsonapi_body['data']['attributes']
    end

    it 'includes side scores and the table label' do
      expect(pairing_attributes).to include(
        'score1_corp' => 3, 'score1_runner' => 0, 'score2_corp' => 0, 'score2_runner' => 0,
        'table_label' => 'Table 1'
      )
    end

    it 'includes which side player 1 is on' do
      expect(pairing_attributes['side']).to eq('player1_is_corp')

      pairing.update!(side: :player1_is_runner)
      expect(pairing_attributes['side']).to eq('player1_is_runner')
    end

    it 'has no scores until the pairing is reported' do
      pairing.update!(score1: nil, score2: nil, score1_corp: nil, score1_runner: nil,
                      score2_corp: nil, score2_runner: nil)

      expect(pairing_attributes).to include('reported' => false, 'score1' => nil, 'score2' => nil)
    end

    it 'reports a bye as a 6-0 win' do
      bye_tournament = create(:tournament, player_count: 1)
      bye = bye_tournament.pair_new_round!.pairings.first

      get "/api/v1/public/tournaments/#{bye_tournament.id}/pairings/#{bye.id}"

      expect(jsonapi_body['data']['attributes']).to include(
        'player1_id' => bye_tournament.players.first.id, 'player2_id' => nil,
        'reported' => true, 'score1' => 6, 'score2' => 0
      )
    end

    it 'labels elimination tables as games' do
      stage.update!(format: :single_elim)
      expect(pairing_attributes['table_label']).to eq('Game 1')
    end

    describe 'viewer_in_pairing' do
      it 'is false for a signed out user' do
        expect(pairing_attributes['viewer_in_pairing']).to be(false)
      end

      it 'is true for one of the players' do
        player1.update!(user: create(:user))
        sign_in_api(player1.user)
        expect(pairing_attributes['viewer_in_pairing']).to be(true)
      end

      it 'is false for another player' do
        sign_in_api(create(:user))
        expect(pairing_attributes['viewer_in_pairing']).to be(false)
      end
    end

    describe 'can_self_report' do
      let(:player_user) { create(:user) }

      before do
        tournament.update!(allow_self_reporting: true)
        player1.update!(user: player_user)
        pairing.update!(score1: nil, score2: nil, score1_corp: nil, score1_runner: nil,
                        score2_corp: nil, score2_runner: nil)
      end

      it 'is true for a player in an unreported pairing' do
        sign_in_api(player_user)
        expect(pairing_attributes['can_self_report']).to be(true)
      end

      it 'is false once the player has reported' do
        SelfReport.create!(tournament:, stage:, round:, pairing:, report_player_id: player_user.id, score1: 3,
                           score2: 0)
        sign_in_api(player_user)
        expect(pairing_attributes['can_self_report']).to be(false)
      end

      it 'is false when the tournament does not allow self reporting' do
        tournament.update!(allow_self_reporting: false)
        sign_in_api(player_user)
        expect(pairing_attributes['can_self_report']).to be(false)
      end

      it 'is false for a signed out user' do
        expect(pairing_attributes['can_self_report']).to be(false)
      end
    end

    describe 'self_reports sideload' do
      let(:evie) { create(:user) }
      let(:sindarin) { create(:user) }
      let!(:evie_report) do
        SelfReport.create!(tournament:, stage:, round:, pairing:, report_player_id: evie.id, score1: 3, score2: 0)
      end
      let!(:sindarin_report) do
        SelfReport.create!(tournament:, stage:, round:, pairing:, report_player_id: sindarin.id, score1: 0, score2: 3)
      end

      def sideloaded_self_reports
        get "#{pairing_path}?include=self_reports"
        (jsonapi_body['included'] || []).select { |r| r['type'] == 'self_reports' }
      end

      it 'shows every report to the tournament organizer' do
        sign_in_api(user)
        expect(sideloaded_self_reports.pluck('id')).to contain_exactly(evie_report.id.to_s,
                                                                       sindarin_report.id.to_s)
      end

      it 'shows a player only their own report' do
        sign_in_api(evie)
        self_reports = sideloaded_self_reports
        expect(self_reports.size).to eq(1)
        expect(self_reports[0]['id'].to_i).to eq(evie_report.id)
        expect(self_reports[0]['attributes']['tournament_id'].to_i).to eq(evie_report.tournament_id)
        expect(self_reports[0]['attributes']['stage_id'].to_i).to eq(evie_report.stage_id)
        expect(self_reports[0]['attributes']['round_id'].to_i).to eq(evie_report.round_id)
        expect(self_reports[0]['attributes']['pairing_id'].to_i).to eq(evie_report.pairing_id)
      end

      it 'shows a signed out user no reports' do
        expect(sideloaded_self_reports).to eq([])
      end
    end
  end
end
