# frozen_string_literal: true

# Some ids were added over time as bigint instead of integer, so fix this inconsistency.
class NormalizeAncestorIdTypes < ActiveRecord::Migration[8.1]
  def up
    change_types(:integer)
  end

  def down
    change_types(:bigint)
  end

  private

  def drop_view_if_exists(name)
    if view_exists?(name)
      drop_view name
    end
  end

  def change_types(new_type)
    change_table :decks, bulk: true do |t|
      t.change :player_id, new_type
      t.change :user_id, new_type
    end
    change_column :custom_prizes, :tournament_id, new_type

    # We need to drop the views that use these fields in order to change their types.
    drop_view_if_exists(:summarized_pairings)
    drop_view_if_exists(:summarized_standings)
    drop_view_if_exists(:cut_conversion_rates)

    change_table :players, bulk: true do |t|
      t.change :user_id, new_type
      t.change :corp_identity_ref_id, new_type
      t.change :runner_identity_ref_id, new_type
    end

    # Recreate the views
    create_view :summarized_pairings, version: 2
    create_view :summarized_standings, version: 2
    create_view :cut_conversion_rates, version: 3

    change_table :round_timer_activations, bulk: true do |t|
      t.change :round_id, new_type
      t.change :tournament_id, new_type
    end
  end
end
