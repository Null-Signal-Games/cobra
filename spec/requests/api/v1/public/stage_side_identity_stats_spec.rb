# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'Public API Stage Side Identity Stats' do
  let(:organizer) { create(:user) }
  let!(:tournament) { create(:tournament, user: organizer) }
  let!(:swiss) { tournament.current_stage }
  let!(:pd) { create(:id_pd) }
  let!(:ob) { create(:id_ob) }
  let!(:esa) { create(:id_esa) }
  let!(:plural) { add_player('plural', corp: pd) }
  let(:path) { "/api/v1/public/tournaments/#{tournament.id}/stage_side_identity_stats" }

  before { add_player('spiderbro', corp: ob) }

  def add_player(name, corp:)
    create(:player, tournament:, name:, corp_identity: corp.name, runner_identity: esa.name)
  end

  def rows
    jsonapi_body['data'].map { |s| s['attributes'].values_at('stage_id', 'side', 'identity', 'num_players') }
  end

  describe 'GET /api/v1/public/tournaments/:tournament_id/stage_side_identity_stats' do
    context 'when the first round is paired' do
      before { create(:round, stage: swiss) }

      it 'lists the count for each identity in each stage' do
        cut = create(:stage, tournament:, number: 2, format: :single_elim)
        create(:registration, player: plural, stage: cut)

        api_num_results(path, 5)

        expect(rows).to contain_exactly(
          [swiss.id, 'corp', pd.name, 1], [swiss.id, 'corp', ob.name, 1], [swiss.id, 'runner', esa.name, 2],
          [cut.id, 'corp', pd.name, 1], [cut.id, 'runner', esa.name, 1]
        )
      end

      it 'filters by stage and sorts' do
        cut = create(:stage, tournament:, number: 2, format: :single_elim)
        create(:registration, player: plural, stage: cut)

        get path, params: { filter: { stage_id: swiss.id }, sort: '-num_players,identity' }

        expect(rows).to eq([[swiss.id, 'runner', esa.name, 2], [swiss.id, 'corp', pd.name, 1],
                            [swiss.id, 'corp', ob.name, 1]])
      end

      it 'includes the stage if requested' do
        get path, params: { include: 'stage' }

        expect(response).to have_http_status(:ok)
        expect(jsonapi_body['included']).to contain_exactly(include('type' => 'stages', 'id' => swiss.id.to_s))
      end

      it 'does not include other tournaments' do
        other = create(:tournament)
        create(:player, tournament: other, name: 'jo_z')
        create(:round, stage: other.current_stage)

        get path, params: { filter: { tournament_id: other.id } }

        expect(jsonapi_body['data'].map { |s| s['attributes']['tournament_id'] }.uniq).to eq([tournament.id])
      end

      context 'when the tournament is private' do
        before { tournament.update!(private: true) }

        it 'is empty for a signed out user' do
          api_num_results(path, 0)
        end

        it 'is empty for another user' do
          sign_in_api(create(:user))
          api_num_results(path, 0)
        end

        it 'lists the stats for the tournament organizer' do
          sign_in_api(organizer)
          api_num_results(path, 3)
        end
      end
    end

    it 'requires a tournament id' do
      expect { StageSideIdentityStatResource.all({}).to_a }
        .to raise_error(Graphiti::Errors::RequiredFilter, /tournament_id/)
    end

    context 'when no rounds are paired' do
      it 'is empty for a signed out user' do
        api_num_results(path, 0)
      end

      it 'is empty for the tournament organizer' do
        sign_in_api(organizer)
        api_num_results(path, 0)
      end
    end
  end

  describe 'GET /api/v1/public/tournaments/:tournament_id/stage_side_identity_stats/:id' do
    let(:id) { "#{swiss.id}:corp:#{pd.id}" }

    it 'returns the stat' do
      create(:round, stage: swiss)

      get "#{path}/#{id}"

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['data']['id']).to eq(id)
      expect(jsonapi_body['data']['links']['self']).to eq("#{path}/#{id}")
      expect(jsonapi_body['data']['attributes']).to eq(
        'tournament_id' => tournament.id, 'stage_id' => swiss.id, 'stage_number' => 1, 'stage_format' => 'swiss',
        'side' => 'corp', 'identity_id' => pd.id, 'identity' => pd.name, 'faction' => 'haas-bioroid',
        'num_players' => 1
      )
    end

    it 'is not found under another tournament' do
      create(:round, stage: swiss)
      other = create(:tournament)
      create(:round, stage: other.current_stage)

      get "/api/v1/public/tournaments/#{other.id}/stage_side_identity_stats/#{id}"

      expect(response).to have_http_status(:not_found)
    end

    it 'is not found before the first round is paired' do
      get "#{path}/#{id}"

      expect(response).to have_http_status(:not_found)
    end
  end
end
