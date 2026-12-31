# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'Public API Decks' do
  let(:organizer) { create(:user) }
  let(:tournament) { create(:tournament, user: organizer) }
  let(:swiss) { tournament.current_stage }
  let!(:plural) { create(:player, tournament:, name: 'plural', user: create(:user)) }
  let!(:spiderbro) { create(:player, tournament:, name: 'spiderbro', user: create(:user)) }
  let!(:plural_corp) { add_deck(plural, 'corp') }
  let!(:plural_runner) { add_deck(plural, 'runner') }
  let!(:spiderbro_corp) { add_deck(spiderbro, 'corp') }
  let(:all_decks) { [plural_corp, plural_runner, spiderbro_corp] }
  let(:path) { "/api/v1/public/tournaments/#{tournament.id}/decks" }

  def add_deck(player, side_id)
    deck = create_deck(player, side_id)
    deck.cards.create!(player:, tournament: player.tournament, title: 'Hedge Fund', quantity: 3, influence: 0,
                       influence_cost: 0, card_type_id: 'operation', faction_id: 'neutral_corp',
                       nrdb_card_id: 'hedge_fund', nrdb_printing_id: '30075')
    deck
  end

  def create_deck(player, side_id)
    Deck.create!(player:, tournament: player.tournament, user: player.user, side_id:,
                 name: "#{player.name} #{side_id}", identity_title: 'An Identity', identity_nrdb_card_id: 'an_identity',
                 identity_nrdb_printing_id: '30001', faction_id: 'nbn', min_deck_size: 45, max_influence: 15,
                 nrdb_uuid: '11111111-1111-1111-1111-111111111111')
  end

  def expect_decks(*decks)
    get path

    expect(response).to have_http_status(:ok)
    expect(jsonapi_ids).to match_array(decks.map { |d| d.id.to_s })
  end

  describe 'GET /api/v1/public/tournaments/:tournament_id/decks' do
    context 'when decks are private' do
      it 'lists every deck for the tournament organizer' do
        sign_in_api(organizer)
        expect_decks(*all_decks)
      end

      it 'lists only their own decks for a player' do
        sign_in_api(plural.user)
        expect_decks(plural_corp, plural_runner)
      end

      it 'is empty for a user who is not playing' do
        sign_in_api(create(:user))
        expect_decks
      end

      it 'is empty for a signed out user, even when a deck has no user' do
        add_deck(create(:player, tournament:, name: 'jo_z', user: nil), 'corp')
        expect_decks
      end
    end

    context 'when Swiss decks are open' do
      before { tournament.update!(swiss_deck_visibility: :swiss_decks_open) }

      it 'lists every deck for a player in the stage' do
        sign_in_api(plural.user)
        expect_decks(*all_decks)
      end

      it 'is empty for a user who is not playing' do
        sign_in_api(create(:user))
        expect_decks
      end

      it 'is empty for a signed out user' do
        expect_decks
      end
    end

    context 'when Swiss decks are public' do
      before { tournament.update!(swiss_deck_visibility: :swiss_decks_public) }

      it 'lists every deck for a signed out user' do
        expect_decks(*all_decks)
      end
    end

    context 'when only cut decks are shared' do
      before do
        cut = create(:stage, tournament:, number: 2, format: :double_elim)
        create(:registration, player: plural, stage: cut)
      end

      it 'lists the decks of players in the cut for a signed out user when they are public' do
        tournament.update!(cut_deck_visibility: :cut_decks_public)
        expect_decks(plural_corp, plural_runner)
      end

      it 'lists the player their own decks and the cut decks when they are public' do
        tournament.update!(cut_deck_visibility: :cut_decks_public)
        sign_in_api(spiderbro.user)
        expect_decks(*all_decks)
      end

      it 'does not list cut decks for a player outside the cut when they are open' do
        tournament.update!(cut_deck_visibility: :cut_decks_open)
        sign_in_api(spiderbro.user)
        expect_decks(spiderbro_corp)
      end
    end

    context 'when the tournament is private' do
      before { tournament.update!(private: true, swiss_deck_visibility: :swiss_decks_public) }

      it 'is empty for a signed out user' do
        expect_decks
      end

      it 'is empty for another user' do
        sign_in_api(create(:user))
        expect_decks
      end

      it 'lists every deck for the tournament organizer' do
        sign_in_api(organizer)
        expect_decks(*all_decks)
      end
    end

    context 'when signed in as the tournament organizer' do
      before { sign_in_api(organizer) }

      it 'filters by player and side' do
        get path, params: { filter: { player_id: plural.id, side_id: 'runner' } }

        expect(jsonapi_ids).to eq([plural_runner.id.to_s])
      end

      it 'does not include decks from other tournaments' do
        other = create(:tournament, user: organizer)
        add_deck(create(:player, tournament: other, name: 'lia'), 'corp')

        get path, params: { filter: { tournament_id: other.id } }

        expect(jsonapi_ids).to match_array(all_decks.map { |d| d.id.to_s })
      end

      it 'includes every card if requested' do
        60.times { |i| plural_corp.cards.create!(player: plural, tournament:, title: "Card #{i}", quantity: 1) }

        get path, params: { include: 'cards' }

        cards = jsonapi_body['included']
        expect(cards.pluck('type').uniq).to eq(['deck_cards'])
        expect(cards.map { |c| c['attributes']['deck_id'] }.tally)
          .to eq(plural_corp.id => 61, plural_runner.id => 1, spiderbro_corp.id => 1)
      end
    end

    it 'includes only the cards of decks the viewer can see' do
      sign_in_api(spiderbro.user)

      get path, params: { include: 'cards' }

      expect(jsonapi_body['included'].pluck('attributes')).to eq(
        [{ 'tournament_id' => tournament.id, 'player_id' => spiderbro.id, 'deck_id' => spiderbro_corp.id,
           'title' => 'Hedge Fund', 'quantity' => 3, 'influence' => 0, 'influence_cost' => 0,
           'card_type_id' => 'operation', 'faction_id' => 'neutral_corp', 'nrdb_card_id' => 'hedge_fund',
           'nrdb_printing_id' => '30075' }]
      )
    end
  end

  describe 'GET /api/v1/public/tournaments/:tournament_id/decks/:id' do
    it 'returns the deck to its player' do
      sign_in_api(plural.user)

      json = matches_record("#{path}/#{plural_corp.id}", plural_corp.id,
                            tournament_id: tournament.id, player_id: plural.id, user_id: plural.user_id,
                            side_id: 'corp', name: 'plural corp', identity_title: 'An Identity',
                            identity_nrdb_card_id: 'an_identity', identity_nrdb_printing_id: '30001',
                            faction_id: 'nbn', min_deck_size: 45, max_influence: 15,
                            nrdb_uuid: '11111111-1111-1111-1111-111111111111')

      expect(json['data']['links']['self']).to eq("#{path}/#{plural_corp.id}")
    end

    it 'has the expected relationships' do
      sign_in_api(plural.user)
      has_relationships("#{path}/#{plural_corp.id}",
                        cards: nil, player: "/tournaments/#{tournament.id}/players/#{plural.id}")
    end

    it 'is not found for another player while decks are private' do
      sign_in_api(spiderbro.user)
      missing_record("#{path}/#{plural_corp.id}")
    end

    it 'is not found under another tournament' do
      sign_in_api(organizer)
      other = create(:tournament, user: organizer)
      missing_record("/api/v1/public/tournaments/#{other.id}/decks/#{plural_corp.id}")
    end
  end
end
