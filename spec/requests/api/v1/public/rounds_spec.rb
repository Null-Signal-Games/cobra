# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'Public API Rounds' do
  let!(:tournament) { create(:tournament, private: false) }
  let!(:stage) { create(:stage, tournament: tournament) }
  let!(:round) { create(:round, tournament: tournament, stage: stage, number: 1, completed: false) }

  describe 'GET /api/v1/public/tournaments/:tournament_id/rounds' do
    it 'succeeds and lists rounds for the tournament' do
      json = api_num_results("/api/v1/public/tournaments/#{tournament.id}/rounds", 1)
      expect(json['data'].first['id']).to eq(round.id.to_s)
    end

    it 'returns the correct self link containing the actual tournament ID' do
      json = api_num_results("/api/v1/public/tournaments/#{tournament.id}/rounds", 1)
      expect(json['data'].first['links']['self']).to include("/tournaments/#{tournament.id}/rounds/")
      expect(json['data'].first['links']['self']).not_to include(':tournament_id')
      expect(json['links']['self']).to include("/tournaments/#{tournament.id}/rounds")
      expect(json['links']['self']).not_to include(':tournament_id')
    end

    it 'includes the stages if requested' do
      get "/api/v1/public/tournaments/#{tournament.id}/rounds", params: { include: 'stage' }

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['included']).to contain_exactly(include('type' => 'stages', 'id' => stage.id.to_s))
    end
  end

  describe 'GET /api/v1/public/tournaments/:tournament_id/rounds/:id' do
    it 'matches existing record' do
      matches_record("/api/v1/public/tournaments/#{tournament.id}/rounds/#{round.id}",
                     round.id, number: 1, completed: false)
    end

    it 'has expected relationships' do
      has_relationships(
        "/api/v1/public/tournaments/#{tournament.id}/rounds/#{round.id}",
        stage: 'stages',
        tournament: '/api/v1/public/tournaments/'
      )
    end

    it 'does not match missing record' do
      missing_record("/api/v1/public/tournaments/#{tournament.id}/rounds/999999")
    end
  end

  describe 'timer extra attribute' do
    let(:timer_path) do
      "/api/v1/public/tournaments/#{tournament.id}/rounds?sort=-id&page[size]=1&extra_fields[rounds]=timer"
    end

    def timer_json
      jsonapi_body['data'].first['attributes']['timer']
    end

    before { travel_to Time.zone.local(2026, 12, 1, 15, 0) }

    it 'is absent unless requested' do
      get "/api/v1/public/tournaments/#{tournament.id}/rounds"
      expect(jsonapi_body['data'].first['attributes']).not_to have_key('timer')
    end

    it 'returns only the latest round, even when a cut restarts round numbers' do
      create(:round, tournament:, stage:, number: 2)
      cut_stage = create(:stage, tournament:, number: stage.number + 1)
      cut_round = create(:round, tournament:, stage: cut_stage, number: 1)
      get timer_path
      expect(jsonapi_ids).to eq([cut_round.id.to_s])
    end

    it 'reports a timer that has not started' do
      get timer_path
      expect(timer_json).to eq(
        'show' => false, 'running' => false, 'paused' => false, 'started' => false,
        'state' => { 'started' => false, 'paused' => false, 'length_minutes' => 65 }
      )
    end

    it 'reports a running timer' do
      round.timer.start!
      travel 5.minutes
      get timer_path
      expect(timer_json).to include('show' => true, 'running' => true, 'paused' => false, 'started' => true)
      expect(timer_json['state']).to include('started' => true, 'paused' => false)
      expect(Time.zone.parse(timer_json['state']['finish_time'])).to eq(Time.zone.local(2026, 12, 1, 16, 5))
      expect(timer_json['state']).not_to have_key('remaining_seconds')
    end

    it 'reports a paused timer' do
      round.timer.start!
      travel 5.minutes
      round.timer.stop!
      get timer_path
      expect(timer_json).to include('show' => true, 'running' => false, 'paused' => true, 'started' => true)
      expect(timer_json['state']).to eq('started' => true, 'paused' => true, 'remaining_seconds' => 60 * 60)
    end

    it 'hides the timer on a completed round' do
      round.timer.start!
      round.update!(completed: true)
      get timer_path
      expect(timer_json['show']).to be(false)
    end

    it 'returns no rounds to another player viewing a private tournament' do
      tournament.update!(private: true)
      sign_in_api(create(:user))
      get timer_path
      expect(jsonapi_body['data']).to eq([])
    end
  end
end
