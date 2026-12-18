# frozen_string_literal: true

# Add missing ancestor ids to ensure that records have their full ancestry represented.
class AddMissingAncestorIds < ActiveRecord::Migration[8.1]
  def change
    add_reference :pairings, :stage, type: :integer, null: true, foreign_key: true
    add_reference :pairings, :tournament, type: :integer, null: true, foreign_key: true

    up_only do
      connection.exec_update <<~SQL.squish
        UPDATE pairings p
        SET stage_id = r.stage_id,
            tournament_id = r.tournament_id
        FROM rounds r
        WHERE r.id = p.round_id
      SQL
    end

    add_reference :round_timer_activations, :stage, type: :integer, null: true, foreign_key: true

    # round_timer_activations has a tournament_id field already, but it is not populated.
    up_only do
      connection.exec_update <<~SQL.squish
        UPDATE round_timer_activations rt
        SET stage_id = r.stage_id,
            tournament_id = r.tournament_id
        FROM rounds r
        WHERE r.id = rt.round_id
      SQL
    end

    add_reference :registrations, :tournament, type: :integer, null: true, foreign_key: true
    up_only do
      connection.exec_update <<~SQL.squish
        UPDATE registrations r
        SET tournament_id = s.tournament_id
        FROM stages s
        WHERE s.id = r.stage_id
      SQL
    end

    add_reference :standing_rows, :tournament, type: :integer, null: true, foreign_key: true

    up_only do
      connection.exec_update <<~SQL.squish
        UPDATE standing_rows sr
        SET tournament_id = s.tournament_id
        FROM stages s
        WHERE s.id = sr.stage_id
      SQL
    end

    add_reference :table_ranges, :tournament, type: :integer, null: true, foreign_key: true

    up_only do
      connection.exec_update <<~SQL.squish
        UPDATE table_ranges tr
        SET tournament_id = s.tournament_id
        FROM stages s
        WHERE s.id = tr.stage_id
      SQL
    end

    add_reference :decks, :tournament, type: :integer, null: true, foreign_key: true

    up_only do
      connection.exec_update <<~SQL.squish
        UPDATE decks d
        SET tournament_id = p.tournament_id
        FROM players p
        WHERE p.id = d.player_id
      SQL
    end

    add_reference :self_reports, :round, type: :integer, null: true, foreign_key: true
    add_reference :self_reports, :stage, type: :integer, null: true, foreign_key: true
    add_reference :self_reports, :tournament, type: :integer, null: true, foreign_key: true

    up_only do
      connection.exec_update <<~SQL.squish
        UPDATE self_reports sr
        SET round_id = p.round_id,
            stage_id = p.stage_id,
            tournament_id = p.tournament_id
        FROM pairings p
        WHERE sr.pairing_id = p.id
      SQL
    end

    add_reference :deck_cards, :player, type: :integer, null: true, foreign_key: true
    add_reference :deck_cards, :tournament, type: :integer, null: true, foreign_key: true

    up_only do
      connection.exec_update <<~SQL.squish
        UPDATE deck_cards dc
        SET player_id = d.player_id,
            tournament_id = d.tournament_id
        FROM decks d
        WHERE dc.deck_id = d.id
      SQL
    end
  end
end
