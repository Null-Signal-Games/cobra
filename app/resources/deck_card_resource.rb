# frozen_string_literal: true

# Cards in a registered deck, currently only sideloaded (no exposed direct API endpoint).
class DeckCardResource < ApplicationResource
  self.validate_endpoints = false
  self.autolink = false

  attribute :id, :integer
  attribute :tournament_id, :integer
  attribute :player_id, :integer
  attribute :deck_id, :integer
  attribute :title, :string
  attribute :quantity, :integer
  attribute :influence, :integer
  attribute :influence_cost, :integer
  attribute :card_type_id, :string
  attribute :faction_id, :string
  attribute :nrdb_card_id, :string
  attribute :nrdb_printing_id, :string
end
