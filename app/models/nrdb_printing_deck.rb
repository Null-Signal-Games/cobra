# frozen_string_literal: true

# A deck from the user's NRDB account. It isn't stored in Cobra's database.
# This returns printing ids due to the V2 NRDB API, where the V3 API stores cards instead.
# The id is the deck's UUID, which is the same in the v2 and v3 NRDB APIs.
NrdbPrintingDeck = Struct.new(:id, :name, :cards, :created_at, :updated_at, keyword_init: true) do
  def self.from_nrdb(deck)
    new(
      id: deck[:uuid],
      name: deck[:name],
      cards: deck[:cards].map { |nrdb_printing_id, quantity| { nrdb_printing_id:, quantity: } },
      created_at: deck[:date_creation],
      updated_at: deck[:date_update]
    )
  end
end
