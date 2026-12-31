# frozen_string_literal: true

class CreateStageSideIdentityStats < ActiveRecord::Migration[8.1]
  def change
    create_view :stage_side_identity_stats
  end
end
