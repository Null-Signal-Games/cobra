# frozen_string_literal: true

RSpec.describe 'Private API NRDB printing decks' do
  let(:user) { create(:user, nrdb_access_token: 'a_token') }
  let(:url) { '/api/v1/private/user/nrdb_printing_decks' }
  let(:connection) { instance_double(Nrdb::Connection) }

  def nrdb_deck(**overrides)
    { id: 1, uuid: 'uuid-1', name: 'Rush', cards: { '30075' => 3 },
      date_creation: '2026-01-01T10:00:00+00:00', date_update: '2026-01-02T10:00:00+00:00' }.merge(overrides)
  end

  describe 'with a NetrunnerDB response' do
    before do
      allow(Nrdb::Connection).to receive(:new).with(user).and_return(connection)
      sign_in_api(user)
    end

    it "returns the signed-in user's decks" do
      allow(connection).to receive(:decks)
        .and_return([nrdb_deck(cards: { '30077' => 1, '30075' => 3 }, description: 'Not returned')])

      jsonapi_get url

      expect(response).to have_http_status(:ok)
      deck = jsonapi_body['data'].sole
      expect(deck).to include('id' => 'uuid-1', 'type' => 'nrdb_printing_decks')
      expect(deck['attributes']).to eq(
        'name' => 'Rush',
        'cards' => [{ 'nrdb_printing_id' => '30077', 'quantity' => 1 },
                    { 'nrdb_printing_id' => '30075', 'quantity' => 3 }],
        'created_at' => '2026-01-01T10:00:00+00:00',
        'updated_at' => '2026-01-02T10:00:00+00:00'
      )
    end

    it 'returns every deck in one response, keeping their order' do
      uuids = (1..1001).map { |n| "uuid-#{n}" }.reverse
      allow(connection).to receive(:decks).and_return(uuids.map { |uuid| nrdb_deck(uuid:) })

      jsonapi_get url

      expect(jsonapi_ids).to eq(uuids)
      expect(jsonapi_body.dig('links', 'next')).to be_nil
    end

    it 'returns a deck with no cards' do
      # NetrunnerDB sends an empty array, not an empty object.
      allow(connection).to receive(:decks).and_return([nrdb_deck(cards: [])])

      jsonapi_get url

      expect(jsonapi_body['data'].sole['attributes']['cards']).to eq([])
    end

    it 'returns an empty list when the user has no decks' do
      allow(connection).to receive(:decks).and_return([])

      jsonapi_get url

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['data']).to eq([])
    end

    [Nrdb::Connection::Error, Faraday::ConnectionFailed, JSON::ParserError].each do |error|
      it "returns a bad gateway error on #{error}" do
        allow(connection).to receive(:decks).and_raise(error, 'NRDB down')

        jsonapi_get url

        expect(response).to have_http_status(:bad_gateway)
        expect(jsonapi_body['errors'].sole['detail']).to eq('Could not load decks from NetrunnerDB.')
      end
    end
  end

  it 'reads a recorded NetrunnerDB response' do
    sign_in_api(user)

    VCR.use_cassette('nrdb_decks/az_palantir_full_deck') { jsonapi_get url }

    expect(jsonapi_ids).to eq(['a277dce2-fb3f-476f-b8b2-56a4fb409166'])
    attributes = jsonapi_body['data'].sole['attributes']
    expect(attributes['name']).to eq('The Palantir - 1st/Undefeated @ Silver Goblin Store Champs')
    expect(attributes['cards']).to include('nrdb_printing_id' => '10023', 'quantity' => 3)
  end

  it 'is unauthorized for a signed out user, without calling NetrunnerDB' do
    allow(Nrdb::Connection).to receive(:new)

    jsonapi_get url

    expect(response).to have_http_status(:unauthorized)
    expect(Nrdb::Connection).not_to have_received(:new)
  end

  describe 'GET /api/v1/private/user/nrdb_printing_decks/:id' do
    let(:uuid) { '11111111-1111-4111-8111-111111111111' }

    before { allow(Nrdb::Connection).to receive(:new).with(user).and_return(connection) }

    it 'returns the deck, loading only that one from NetrunnerDB' do
      sign_in_api(user)
      allow(connection).to receive(:deck).with(uuid).and_return(nrdb_deck(uuid:))

      jsonapi_get "#{url}/#{uuid}"

      expect(response).to have_http_status(:ok)
      expect(jsonapi_body['data']).to include('id' => uuid, 'type' => 'nrdb_printing_decks')
      expect(jsonapi_body.dig('data', 'attributes', 'cards'))
        .to eq([{ 'nrdb_printing_id' => '30075', 'quantity' => 3 }])
    end

    it 'is not found when the user has no such deck' do
      sign_in_api(user)
      allow(connection).to receive(:deck).and_return(nil)

      jsonapi_get "#{url}/#{uuid}"

      expect(response).to have_http_status(:not_found)
      expect(jsonapi_body['errors'].sole['status']).to eq('404')
    end

    it 'does not send an id that is not a UUID to NetrunnerDB' do
      sign_in_api(user)

      expect { jsonapi_get "#{url}/..%2Faccount%2Finfo" }.to raise_error(ActionController::RoutingError)
      expect(Nrdb::Connection).not_to have_received(:new)
    end

    it 'returns a bad gateway error when NetrunnerDB fails' do
      sign_in_api(user)
      allow(connection).to receive(:deck).and_raise(Nrdb::Connection::Error)

      jsonapi_get "#{url}/#{uuid}"

      expect(response).to have_http_status(:bad_gateway)
    end

    it 'is unauthorized for a signed out user' do
      jsonapi_get "#{url}/#{uuid}"

      expect(response).to have_http_status(:unauthorized)
      expect(Nrdb::Connection).not_to have_received(:new)
    end
  end
end
