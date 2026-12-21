# frozen_string_literal: true

# Set the remaining required foreign keys to be non-nullable.
class SetRemainingRequiredFksToNonNullable < ActiveRecord::Migration[8.1]
  
  ANCESTOR_IDS = {
    deck_cards: %i[deck_id],
    decks: %i[player_id],
    pairings: %i[round_id],
    players: %i[tournament_id],
    registrations: %i[player_id stage_id],
    round_timer_activations: %i[round_id],
    rounds: %i[stage_id],
    self_reports: %i[pairing_id],
    stages: %i[tournament_id],
    standing_rows: %i[player_id stage_id],
    table_ranges: %i[stage_id],
    tournaments: %i[user_id]
  }.freeze
  

  def up
    check_no_missing_ancestor_ids!

    ANCESTOR_IDS.each do |table, columns|
      columns.each { |column| change_column_null table, column, false }
    end
  end

  def down
    ANCESTOR_IDS.each do |table, columns|
      columns.each { |column| change_column_null table, column, true }
    end
  end

  private

  # Verify that there are no missing foreign key values before flipping the fields to non-NULL.
  def check_no_missing_ancestor_ids!
    missing = ANCESTOR_IDS.flat_map do |table, columns|
      columns.filter_map do |column|
        count = select_value(
          "SELECT COUNT(*) FROM #{quote_table_name(table)} WHERE #{quote_column_name(column)} IS NULL"
        )
        "#{table}.#{column}: #{count}" if count.positive?
      end
    end
    return if missing.empty?

    raise "Rows are missing ancestor ids, so they can't be made non-nullable:\n#{missing.join("\n")}"
  end
end
