# frozen_string_literal: true

class NewAncestorKeysNonNullable < ActiveRecord::Migration[8.1]
  ANCESTOR_IDS = {
    deck_cards: %i[player_id tournament_id],
    decks: %i[tournament_id],
    pairings: %i[stage_id tournament_id],
    registrations: %i[tournament_id],
    round_timer_activations: %i[stage_id tournament_id],
    self_reports: %i[round_id stage_id tournament_id],
    standing_rows: %i[tournament_id],
    table_ranges: %i[tournament_id]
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
