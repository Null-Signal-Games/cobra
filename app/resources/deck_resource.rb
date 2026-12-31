# frozen_string_literal: true

# Public resource for Deck objects. The controller limits these to the decks the viewer may see.
class DeckResource < ApplicationResource
  primary_endpoint '/tournaments/:tournament_id/decks', %i[index show]
  self.validate_endpoints = false

  # Since this is scoped to tournaments, set a larger page size by default.
  self.default_page_size = 1000

  # Construct the self link manually since we have non-standard scoping and
  # the default impl from Graphiti is incorrect in this case.
  link :self do |model|
    "/api/v1/public/tournaments/#{model.tournament_id}/decks/#{model.id}"
  end

  attribute :id, :integer
  attribute :tournament_id, :integer
  attribute :player_id, :integer
  attribute :user_id, :integer
  attribute :side_id, :string
  attribute :name, :string
  attribute :identity_title, :string
  attribute :identity_nrdb_card_id, :string
  attribute :identity_nrdb_printing_id, :string
  attribute :faction_id, :string
  attribute :min_deck_size, :integer
  attribute :max_influence, :integer
  attribute :nrdb_uuid, :string

  attribute :created_at, :datetime
  attribute :updated_at, :datetime

  has_many :cards, resource: DeckCardResource, link: false

  belongs_to :player, resource: PlayerResource do
    params do |hash, decks|
      hash[:filter][:tournament_id] = decks.map(&:tournament_id).uniq.join(',')
    end
    link do |deck|
      "/api/v1/public/tournaments/#{deck.tournament_id}/players/#{deck.player_id}"
    end
  end

  filter :tournament_id, :integer, required: true
end
