# frozen_string_literal: true

module Private
  # Resource for the decks in the signed-in user's NetrunnerDB account.
  class NrdbPrintingDeckResource < ApplicationResource
    self.model = NrdbPrintingDeck
    self.endpoint_namespace = '/api/v1/private'
    # The decks come from the NRDB V2 API, so there is no database query to filter, sort or page.
    self.adapter = Graphiti::Adapters::Null
    self.attributes_filterable_by_default = false
    self.attributes_sortable_by_default = false

    # Added to self.endpoint_namespace above.
    primary_endpoint '/user/nrdb_printing_decks', %i[index show]

    attribute :id, :uuid, filterable: true
    attribute :name, :string
    attribute :cards, :array
    attribute :created_at, :datetime
    attribute :updated_at, :datetime

    filter :id, only: %i[eq] do
      eq { |decks, ids| decks.select { |deck| ids.include?(deck.id) } }
    end
  end
end
