# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'Public API Stages' do
  let!(:tournament) { create(:tournament, private: false) }
  let!(:stage) { create(:stage, tournament: tournament, number: 1, format: :swiss) }

  describe 'GET /api/v1/public/tournaments/:tournament_id/stages' do
    it 'succeeds and lists stages for the tournament' do
      json = api_num_results("/api/v1/public/tournaments/#{tournament.id}/stages", 2)
      expect(json['data'].pluck('id')).to include(stage.id.to_s)
    end

    it 'returns the correct self link containing the actual tournament ID' do
      json = api_num_results("/api/v1/public/tournaments/#{tournament.id}/stages", 2)
      expect(json['data'].first['links']['self']).to include("/tournaments/#{tournament.id}/stages/")
      expect(json['data'].first['links']['self']).not_to include(':tournament_id')
    end

    it 'includes the rounds if requested' do
      round = create(:round, stage:)

      get "/api/v1/public/tournaments/#{tournament.id}/stages", params: { include: 'rounds' }

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['included']).to contain_exactly(include('type' => 'rounds', 'id' => round.id.to_s))
    end
  end

  describe 'GET /api/v1/public/tournaments/:tournament_id/stages/:id' do
    it 'matches existing record' do
      matches_record("/api/v1/public/tournaments/#{tournament.id}/stages/#{stage.id}",
                     stage.id, number: 1, format: 'swiss')
    end

    it 'has expected relationships' do
      has_relationships(
        "/api/v1/public/tournaments/#{tournament.id}/stages/#{stage.id}",
        tournament: '/api/v1/public/tournaments/',
        rounds: 'rounds'
      )
    end

    it 'does not match missing record' do
      missing_record("/api/v1/public/tournaments/#{tournament.id}/stages/999999")
    end
  end

  describe 'pairings page fields' do
    def stage_attributes(stage, query = '')
      get "/api/v1/public/tournaments/#{stage.tournament_id}/stages/#{stage.id}#{query}"
      jsonapi_body['data']['attributes']
    end

    it 'describes a swiss stage' do
      expect(stage_attributes(stage)).to include(
        'name' => 'Swiss', 'is_single_sided' => false, 'is_elimination' => false
      )
    end

    it 'describes an elimination stage' do
      cut = create(:stage, tournament:, number: 2, format: :double_elim)
      expect(stage_attributes(cut)).to include(
        'name' => 'Double Elim', 'is_single_sided' => true, 'is_elimination' => true
      )
    end

    it 'shows public decks to a signed out user' do
      tournament.swiss_decks_public!
      expect(stage_attributes(stage)['view_decks']).to be(true)
    end

    it 'shows open decks to the tournament organizer but not to a signed out user' do
      tournament.swiss_decks_open!
      expect(stage_attributes(stage)['view_decks']).to be(false)
      sign_in_api(tournament.user)
      expect(stage_attributes(stage)['view_decks']).to be(true)
    end

    describe 'table_count_warning' do
      let(:current_stage) { tournament.current_stage }
      let(:warning_query) { '?extra_fields[stages]=table_count_warning' }

      before do
        %w[plural spiderbro jo_z lia].each { |name| create(:player, tournament:, name:) }
        TableRange.create!(tournament:, stage: current_stage, first_table: 1, last_table: 1)
      end

      it 'is absent unless requested' do
        sign_in_api(tournament.user)
        expect(stage_attributes(current_stage)).not_to have_key('table_count_warning')
      end

      it 'warns the tournament organizer when the tables do not cover the players' do
        sign_in_api(tournament.user)
        expect(stage_attributes(current_stage, warning_query)['table_count_warning'])
          .to eq('There are not enough tables to cover all players (players without byes: 4, tables: 1).')
      end

      it 'is nil for another player' do
        sign_in_api(create(:user))
        expect(stage_attributes(current_stage, warning_query)['table_count_warning']).to be_nil
      end
    end
  end
end
