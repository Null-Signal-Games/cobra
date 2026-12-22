# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Api::V1::Public::TournamentsController do
  let!(:user1) { create(:user) }
  let!(:user2) { create(:user) }

  let!(:user1_public_tournament) { create(:tournament, user: user1, private: false) }
  let!(:user1_private_tournament) { create(:tournament, user: user1, private: true) }
  let!(:user2_public_tournament) { create(:tournament, user: user2, private: false) }
  let!(:user2_public_tournament2) { create(:tournament, user: user2, private: false) }
  let!(:user2_private_tournament) { create(:tournament, user: user2, private: true) }

  describe 'GET #index' do
    context 'when authenticated' do
      before do
        session[:user_id] = user1.id
      end

      it "returns 200 OK and all public tournaments and the user's private tournaments" do
        get :index, format: :jsonapi

        expect(response).to have_http_status(:ok)
        expect(response.content_type).to match(%r{application/(json|vnd\.api\+json)})

        json = JSON.parse(response.body) # rubocop:disable Rails/ResponseParsedBody
        tournament_ids = json['data'].map { |t| t['id'] } # rubocop:disable Rails/Pluck

        expect(tournament_ids).to contain_exactly(
          user1_public_tournament.id.to_s,
          user1_private_tournament.id.to_s,
          user2_public_tournament.id.to_s,
          user2_public_tournament2.id.to_s
        )
        expect(tournament_ids).not_to include(
          user2_private_tournament.id.to_s
        )
      end

      it 'returns correct user roles' do
        user1_private_tournament.players = [create(:player, user: user1, tournament: user1_private_tournament)]
        user2_public_tournament.players = [create(:player, user: user1, tournament: user2_public_tournament)]

        get :index, format: :jsonapi

        json = JSON.parse(response.body) # rubocop:disable Rails/ResponseParsedBody

        expect(json['data'].length).to eq(4)
        json['data'].each do |t|
          if t['id'] == user1_public_tournament.id.to_s
            expect(t['attributes']['current_user_roles']).to eq(['organizer'])
          elsif t['id'] == user1_private_tournament.id.to_s
            expect(t['attributes']['current_user_roles']).to eq(%w[organizer player])
          elsif t['id'] == user2_public_tournament.id.to_s
            expect(t['attributes']['current_user_roles']).to eq(['player'])
          else
            expect(t['attributes']['current_user_roles']).to eq([])
          end
        end
      end
    end

    context 'when unauthenticated' do
      before do
        session[:user_id] = nil
      end

      it 'returns 200 OK and all public tournaments' do
        get :index, format: :jsonapi

        expect(response).to have_http_status(:ok)
        expect(response.content_type).to match(%r{application/(json|vnd\.api\+json)})

        json = JSON.parse(response.body) # rubocop:disable Rails/ResponseParsedBody
        tournament_ids = json['data'].map { |t| t['id'] } # rubocop:disable Rails/Pluck

        expect(tournament_ids).to contain_exactly(
          user1_public_tournament.id.to_s,
          user2_public_tournament.id.to_s,
          user2_public_tournament2.id.to_s
        )
        expect(tournament_ids).not_to include(
          user2_private_tournament.id.to_s
        )
      end
    end
  end
end
